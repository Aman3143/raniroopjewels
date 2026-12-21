import React from "react";
import { listAdminOrders } from "@/lib/orders/service";
import { listOutboxEvents } from "@/lib/outbox/service";
import {
  AdminOrdersClient,
  type SerializedAdminOrder,
  type SerializedOutboxEvent,
} from "@/components/admin/AdminOrdersClient";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage() {
  const [orders, outboxEvents] = await Promise.all([
    listAdminOrders(),
    listOutboxEvents(25),
  ]);

  const serializedOrders: SerializedAdminOrder[] = JSON.parse(
    JSON.stringify(orders)
  );
  const serializedOutbox: SerializedOutboxEvent[] = JSON.parse(
    JSON.stringify(outboxEvents)
  );

  return (
    <AdminOrdersClient
      initialOrders={serializedOrders}
      initialOutbox={serializedOutbox}
    />
  );
}
