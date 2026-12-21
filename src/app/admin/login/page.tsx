"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock } from "lucide-react";
import { loginSchema } from "@/lib/validation/auth";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Enter a valid email and password.");
      return;
    }

    setSubmitting(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const json = await res.json();

      if (!res.ok) {
        setError(json.error?.message || "Invalid email or password.");
        return;
      }

      if (json.user?.role !== "ADMIN") {
        await fetch("/api/auth/logout", { method: "POST" });
        setError("Administrator privileges are required to access this portal.");
        return;
      }

      router.push("/admin");
      router.refresh();
    } catch {
      setError("Network error while signing in. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-[75vh] items-center justify-center bg-ivory px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-stone-200 bg-white p-8 shadow-lg">
        <div className="flex flex-col items-center text-center">
          <div className="relative h-16 w-16 overflow-hidden">
            <Image
              src="/images/logo-rani-roop.png"
              alt="Rani Roop Ornaments"
              fill
              sizes="64px"
              className="object-contain mix-blend-multiply"
            />
          </div>
          <p className="mt-3 text-[11px] font-semibold uppercase tracking-[0.22em] text-champagne">
            Rani Roop Ornaments
          </p>
          <h1 className="font-editorial mt-1 text-3xl font-semibold text-obsidian">
            Admin Portal Sign In
          </h1>
          <p className="mt-1.5 text-xs text-stone-500">
            Authorised store administrators only.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="admin-email"
              className="mb-1.5 block text-xs font-semibold text-stone-700"
            >
              Admin Email
            </label>
            <input
              id="admin-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@raniroop.in"
              className="w-full rounded-xl border border-stone-300 bg-ivory/60 px-3.5 py-2.5 text-sm text-obsidian focus:border-champagne focus:bg-white focus:ring-2 focus:ring-champagne/30 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="mb-1.5 block text-xs font-semibold text-stone-700"
            >
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
              className="w-full rounded-xl border border-stone-300 bg-ivory/60 px-3.5 py-2.5 text-sm text-obsidian focus:border-champagne focus:bg-white focus:ring-2 focus:ring-champagne/30 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-obsidian py-3 text-sm font-semibold text-white transition hover:bg-tealDeep disabled:opacity-60 cursor-pointer"
          >
            <Lock className="h-4 w-4 text-champagneLight" />
            {submitting ? "Signing in..." : "Sign In to Admin"}
          </button>
        </form>

        <div className="mt-6 border-t border-stone-200 pt-4 text-center">
          <Link
            href="/"
            className="text-xs font-medium text-stone-500 transition hover:text-obsidian"
          >
            &larr; Return to Storefront
          </Link>
        </div>
      </div>
    </div>
  );
}
