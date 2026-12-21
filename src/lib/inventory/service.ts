import { InventoryChangeReason, Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { AppError } from "@/lib/errors";

export interface StockReservationRequest {
  variantId: string;
  quantity: number;
}

export interface StockShortage {
  variantId: string;
  sku: string;
  requestedQty: number;
  availableQty: number;
}

export type ReserveInventoryResult =
  | {
      ok: true;
      updatedBalances: Array<{
        variantId: string;
        sku: string;
        balanceAfterQty: number;
      }>;
    }
  | {
      ok: false;
      shortages: StockShortage[];
    };

/**
 * Transaction-safe inventory reservation using deterministic row-level locking
 * (`SELECT ... ORDER BY id FOR UPDATE`) to prevent deadlocks and negative stock.
 *
 * All items are checked BEFORE any deduction occurs:
 * - If every variant has sufficient stock: decrements atomically and logs InventoryLog.
 * - If any variant is short: deducts ZERO stock and returns structured shortages
 *   so callers can cleanly mark an order REFUND_REQUIRED or abort checkout.
 */
export async function reserveInventoryTx(
  tx: Prisma.TransactionClient,
  items: StockReservationRequest[],
  options: {
    reason: InventoryChangeReason;
    referenceId?: string;
    createdById?: string;
  }
): Promise<ReserveInventoryResult> {
  if (items.length === 0) {
    throw new AppError("At least one inventory item is required.", 400, "EMPTY_ITEMS");
  }

  // Aggregate duplicate variant requests and sort by variantId ASC to prevent deadlocks
  const qtyByVariant = new Map<string, number>();
  for (const item of items) {
    if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
      throw new AppError(
        "Reservation quantity must be a positive integer.",
        400,
        "INVALID_QUANTITY"
      );
    }
    qtyByVariant.set(
      item.variantId,
      (qtyByVariant.get(item.variantId) ?? 0) + item.quantity
    );
  }

  const sortedIds = Array.from(qtyByVariant.keys()).sort();

  // Lock all involved variant rows in deterministic order
  const lockedRows = await tx.$queryRaw<
    Array<{ id: string; sku: string; stockQty: number; isActive: boolean }>
  >(
    Prisma.sql`
      SELECT "id", "sku", "stockQty", "isActive"
      FROM "ProductVariant"
      WHERE "id" IN (${Prisma.join(sortedIds)})
      ORDER BY "id" ASC
      FOR UPDATE
    `
  );

  const rowMap = new Map(lockedRows.map((r) => [r.id, r]));
  const shortages: StockShortage[] = [];

  for (const variantId of sortedIds) {
    const requestedQty = qtyByVariant.get(variantId)!;
    const row = rowMap.get(variantId);
    if (!row) {
      shortages.push({
        variantId,
        sku: "MISSING_VARIANT",
        requestedQty,
        availableQty: 0,
      });
    } else if (!row.isActive || row.stockQty < requestedQty) {
      shortages.push({
        variantId,
        sku: row.sku,
        requestedQty,
        availableQty: row.isActive ? row.stockQty : 0,
      });
    }
  }

  if (shortages.length > 0) {
    return { ok: false, shortages };
  }

  const updatedBalances: Array<{
    variantId: string;
    sku: string;
    balanceAfterQty: number;
  }> = [];

  for (const variantId of sortedIds) {
    const requestedQty = qtyByVariant.get(variantId)!;
    const row = rowMap.get(variantId)!;
    const balanceAfterQty = row.stockQty - requestedQty;

    // Atomic guarded update (double-protected by DB CHECK ("stockQty" >= 0))
    const updated = await tx.productVariant.updateMany({
      where: {
        id: variantId,
        stockQty: { gte: requestedQty },
      },
      data: {
        stockQty: { decrement: requestedQty },
      },
    });

    if (updated.count !== 1) {
      throw new AppError(
        `Concurrent stock conflict on variant ${row.sku}.`,
        409,
        "INSUFFICIENT_STOCK"
      );
    }

    await tx.inventoryLog.create({
      data: {
        variantId,
        changeQty: -requestedQty,
        balanceAfterQty,
        reason: options.reason,
        referenceId: options.referenceId ?? null,
        createdById: options.createdById ?? null,
      },
    });

    updatedBalances.push({ variantId, sku: row.sku, balanceAfterQty });
  }

  return { ok: true, updatedBalances };
}

/**
 * Convenience wrapper running reserveInventoryTx inside a standalone transaction.
 */
export async function reserveInventoryAtomic(
  items: StockReservationRequest[],
  options: {
    reason: InventoryChangeReason;
    referenceId?: string;
    createdById?: string;
  }
): Promise<ReserveInventoryResult> {
  return prisma.$transaction((tx) => reserveInventoryTx(tx, items, options));
}

/**
 * Safe admin stock adjustment (restock or manual correction) with negative-stock guard
 * and mandatory InventoryLog audit record.
 */
export async function adjustInventoryByAdmin(params: {
  variantId: string;
  changeQty: number;
  adminUserId: string;
  referenceId?: string;
}) {
  if (!Number.isInteger(params.changeQty) || params.changeQty === 0) {
    throw new AppError(
      "Stock adjustment must be a non-zero integer.",
      400,
      "INVALID_ADJUSTMENT"
    );
  }

  return prisma.$transaction(async (tx) => {
    const rows = await tx.$queryRaw<
      Array<{ id: string; sku: string; stockQty: number }>
    >(
      Prisma.sql`
        SELECT "id", "sku", "stockQty"
        FROM "ProductVariant"
        WHERE "id" = ${params.variantId}
        FOR UPDATE
      `
    );

    const row = rows[0];
    if (!row) {
      throw new AppError("Product variant not found.", 404, "VARIANT_NOT_FOUND");
    }

    const nextQty = row.stockQty + params.changeQty;
    if (nextQty < 0) {
      throw new AppError(
        `Cannot reduce stock below zero (available: ${row.stockQty}, change: ${params.changeQty}).`,
        409,
        "NEGATIVE_STOCK_PREVENTED"
      );
    }

    const updated = await tx.productVariant.update({
      where: { id: params.variantId },
      data: { stockQty: nextQty },
      select: { id: true, sku: true, stockQty: true },
    });

    await tx.inventoryLog.create({
      data: {
        variantId: params.variantId,
        changeQty: params.changeQty,
        balanceAfterQty: nextQty,
        reason: InventoryChangeReason.ADMIN_ADJUSTMENT,
        referenceId: params.referenceId ?? null,
        createdById: params.adminUserId,
      },
    });

    return updated;
  });
}
