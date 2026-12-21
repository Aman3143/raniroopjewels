"use client";

import React, { useState } from "react";
import Link from "next/link";
import { LogIn } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { loginSchema } from "@/lib/validation/auth";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setError(
        parsed.error.issues[0]?.message ?? "Enter a valid email and password."
      );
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
        const msg =
          typeof json.error === "string"
            ? json.error
            : json.error?.message ?? "Invalid email or password.";
        setError(msg);
        return;
      }
      window.location.href = "/account";
    } catch {
      setError("Network error while signing in. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="min-h-[75vh] bg-ivory py-12">
      <Container>
        <div className="mx-auto max-w-md rounded-3xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="text-center">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-champagne">
              Rani Roop Ornaments
            </p>
            <h1 className="font-editorial mt-1 text-3xl font-semibold text-obsidian">
              Customer Sign In
            </h1>
            <p className="mt-1.5 text-xs text-stone-500">
              Sign in to view your orders, saved addresses, and wishlist.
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

          <form noValidate onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="login-email"
                className="block text-xs font-semibold text-stone-700"
              >
                Email Address *
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1.5 w-full rounded-xl border border-stone-300 bg-ivory/60 px-3.5 py-2.5 text-sm text-obsidian focus:border-champagne focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-xs font-semibold text-stone-700"
              >
                Password *
              </label>
              <input
                id="login-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="mt-1.5 w-full rounded-xl border border-stone-300 bg-ivory/60 px-3.5 py-2.5 text-sm text-obsidian focus:border-champagne focus:bg-white focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-obsidian px-5 py-3 text-xs font-semibold uppercase tracking-widest text-white transition hover:bg-tealDeep disabled:opacity-50 cursor-pointer"
            >
              <LogIn className="h-4 w-4 text-champagneLight" />
              {submitting ? "Signing In..." : "Sign In"}
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-stone-600">
            New to Rani Roop Ornaments?{" "}
            <Link
              href="/register"
              className="font-semibold text-obsidian underline hover:text-champagne"
            >
              Create Account
            </Link>
          </p>
        </div>
      </Container>
    </section>
  );
}
