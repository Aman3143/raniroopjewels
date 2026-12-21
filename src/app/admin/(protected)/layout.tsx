import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Role } from "@prisma/client";
import { ShieldAlert } from "lucide-react";
import { getCurrentSession } from "@/lib/auth/guards";
import { AdminShell } from "@/components/admin/AdminShell";

export const dynamic = "force-dynamic";

export default async function ProtectedAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getCurrentSession();

  if (!session) {
    redirect("/admin/login");
  }

  if (session.user.role !== Role.ADMIN) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center bg-ivory px-4">
        <div className="max-w-md rounded-3xl border border-rose-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h1 className="font-editorial mt-4 text-3xl font-semibold text-obsidian">
            Access Restricted
          </h1>
          <p className="mt-2 text-sm text-stone-600">
            This portal requires Administrator privileges. Customer accounts
            cannot access store management tools.
          </p>
          <Link
            href="/"
            className="mt-6 inline-block rounded-full bg-obsidian px-6 py-2.5 text-xs font-semibold text-white transition hover:bg-tealDeep"
          >
            Return to Storefront
          </Link>
        </div>
      </div>
    );
  }

  return (
    <AdminShell
      adminName={session.user.name}
      adminEmail={session.user.email}
    >
      {children}
    </AdminShell>
  );
}
