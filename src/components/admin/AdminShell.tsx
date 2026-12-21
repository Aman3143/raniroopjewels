"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ExternalLink,
  Image as ImageIcon,
  Layers,
  LayoutDashboard,
  LogOut,
  Mail,
  Package,
  PlusCircle,
  ShoppingBag,
} from "lucide-react";

interface AdminShellProps {
  adminName: string;
  adminEmail: string;
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/admin/products", label: "Products", icon: Package, exact: false },
  {
    href: "/admin/products/new",
    label: "Add Product",
    icon: PlusCircle,
    exact: true,
  },
  { href: "/admin/orders", label: "Orders", icon: ShoppingBag, exact: false },
  { href: "/admin/enquiries", label: "Enquiries", icon: Mail, exact: false },
  { href: "/admin/banners", label: "Banners", icon: Layers, exact: false },
  { href: "/admin/media", label: "Media", icon: ImageIcon, exact: false },
];

export function AdminShell({
  adminName,
  adminEmail,
  children,
}: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  return (
    <div className="min-h-[82vh] bg-ivory">
      {/* Admin Sub-Header */}
      <div className="border-b border-stone-200 bg-obsidian text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-6">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-champagneLight">
                Admin Portal
              </p>
              <p className="font-editorial text-xl font-semibold leading-none">
                Rani Roop Ornaments
              </p>
            </div>

            <nav aria-label="Admin navigation" className="flex items-center gap-1.5">
              {NAV_ITEMS.map(({ href, label, icon: Icon, exact }) => {
                const active = exact
                  ? pathname === href
                  : pathname === href ||
                    (pathname.startsWith(href + "/") &&
                      href !== "/admin/products/new" &&
                      pathname !== "/admin/products/new");
                return (
                  <Link
                    key={href}
                    href={href}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                      active
                        ? "bg-champagne text-obsidian font-semibold"
                        : "text-stone-200 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <span className="hidden text-stone-300 md:inline">
              {adminName} ({adminEmail})
            </span>
            <Link
              href="/"
              className="inline-flex items-center gap-1 rounded-full border border-white/20 px-3 py-1.5 text-xs text-stone-200 transition hover:border-champagneLight hover:text-white"
            >
              Storefront
              <ExternalLink className="h-3 w-3" />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-rose-600 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </div>

      {/* Main Workspace */}
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {children}
      </div>
    </div>
  );
}
