import crypto from "crypto";
import { OutboxEventType, OutboxStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";

/**
 * Enqueues a durable transactional outbox event INSIDE the caller's PostgreSQL transaction.
 * Uses `INSERT ... ON CONFLICT ("idempotencyKey") DO NOTHING` so duplicate enqueues
 * never abort the active transaction or create duplicate follow-up jobs.
 */
export async function enqueueOutboxEventTx(
  tx: Prisma.TransactionClient,
  params: {
    eventType: OutboxEventType;
    aggregateType: "ORDER" | "PAYMENT" | "REFUND";
    aggregateId: string;
    idempotencyKey: string;
    payload: Record<string, unknown>;
  }
): Promise<boolean> {
  const id = `obx_${crypto.randomUUID().replace(/-/g, "")}`;
  const payloadJson = JSON.stringify(params.payload);

  const inserted = await tx.$executeRaw(
    Prisma.sql`
      INSERT INTO "OutboxEvent" (
        "id", "eventType", "aggregateType", "aggregateId", "idempotencyKey",
        "payload", "status", "attempts", "maxAttempts", "nextRetryAt", "createdAt", "updatedAt"
      )
      VALUES (
        ${id},
        ${params.eventType}::"OutboxEventType",
        ${params.aggregateType},
        ${params.aggregateId},
        ${params.idempotencyKey},
        ${payloadJson}::jsonb,
        'PENDING'::"OutboxStatus",
        0,
        5,
        NOW(),
        NOW(),
        NOW()
      )
      ON CONFLICT ("idempotencyKey") DO NOTHING
    `
  );

  return Number(inserted) === 1;
}

export type OutboxEventHandler = (event: {
  id: string;
  eventType: OutboxEventType;
  aggregateType: string;
  aggregateId: string;
  payload: unknown;
}) => Promise<void>;

const defaultOutboxHandler: OutboxEventHandler = async (event) => {
  // Structured, secret-free durable event dispatch log (ready for email/alert providers)
  console.info("[OUTBOX_DISPATCH]", {
    id: event.id,
    eventType: event.eventType,
    aggregateType: event.aggregateType,
    aggregateId: event.aggregateId,
  });
};

/**
 * Processes due PENDING / retryable FAILED outbox events with exponential backoff
 * and idempotent claim locking. Crash-safe: events survive restarts in PostgreSQL.
 */
export async function processPendingOutboxEvents(options?: {
  limit?: number;
  handler?: OutboxEventHandler;
}) {
  const limit = options?.limit ?? 20;
  const handler = options?.handler ?? defaultOutboxHandler;
  const now = new Date();

  const dueEvents = await prisma.outboxEvent.findMany({
    where: {
      status: { in: [OutboxStatus.PENDING, OutboxStatus.FAILED] },
      nextRetryAt: { lte: now },
    },
    orderBy: { createdAt: "asc" },
    take: limit,
  });

  let processedCount = 0;
  let failedCount = 0;

  for (const ev of dueEvents) {
    if (ev.attempts >= ev.maxAttempts) continue;

    // Atomic claim so concurrent workers never process the same outbox event twice
    const claimed = await prisma.outboxEvent.updateMany({
      where: {
        id: ev.id,
        status: { in: [OutboxStatus.PENDING, OutboxStatus.FAILED] },
      },
      data: {
        status: OutboxStatus.PROCESSING,
        attempts: { increment: 1 },
      },
    });
    if (claimed.count !== 1) continue;

    try {
      await handler({
        id: ev.id,
        eventType: ev.eventType,
        aggregateType: ev.aggregateType,
        aggregateId: ev.aggregateId,
        payload: ev.payload,
      });

      await prisma.outboxEvent.update({
        where: { id: ev.id },
        data: {
          status: OutboxStatus.PROCESSED,
          processedAt: new Date(),
          lastError: null,
        },
      });
      processedCount++;
    } catch (err) {
      const nextAttempts = ev.attempts + 1;
      const backoffMs = Math.min(60_000 * 30, 15_000 * Math.pow(2, nextAttempts));
      await prisma.outboxEvent.update({
        where: { id: ev.id },
        data: {
          status: OutboxStatus.FAILED,
          lastError: err instanceof Error ? err.message.slice(0, 500) : "Handler error",
          nextRetryAt: new Date(Date.now() + backoffMs),
        },
      });
      failedCount++;
    }
  }

  return { scanned: dueEvents.length, processedCount, failedCount };
}

export async function listOutboxEvents(limit = 30) {
  return prisma.outboxEvent.findMany({
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}
