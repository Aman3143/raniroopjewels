import React from "react";
import {
  listAdminContactEnquiries,
  listAdminHamperEnquiries,
} from "@/lib/enquiries/service";
import {
  AdminEnquiriesClient,
  type SerializedContactEnquiry,
  type SerializedHamperEnquiry,
} from "@/components/admin/AdminEnquiriesClient";

export const dynamic = "force-dynamic";

export default async function AdminEnquiriesPage() {
  const [hampers, contacts] = await Promise.all([
    listAdminHamperEnquiries(),
    listAdminContactEnquiries(),
  ]);

  const serializedHampers: SerializedHamperEnquiry[] = JSON.parse(
    JSON.stringify(hampers)
  );
  const serializedContacts: SerializedContactEnquiry[] = JSON.parse(
    JSON.stringify(contacts)
  );

  return (
    <AdminEnquiriesClient
      initialHampers={serializedHampers}
      initialContacts={serializedContacts}
    />
  );
}
