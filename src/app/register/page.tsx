"use client";

import React, { useState } from "react";
import Link from "next/link";
import { UserPlus } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { registerSchema } from "@/lib/validation/auth";

type RegField = "name" | "email" | "phone" | "password" | "confirmPassword";

export default function RegisterPage() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
  });
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<RegField, string>>
  >({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const validateSingle = (field: RegField, value: string) => {
    const candidate = {
      name: field === "name" ? value : form.name,
      email: field === "email" ? value : form.email,
      phone:
        (field === "phone" ? value : form.phone).trim() === ""
          ? undefined
          : field === "phone"
          ? value
          : form.phone,
      password: field === "password" ? value : form.password,
      confirmPassword:
        field === "confirmPassword" ? value : form.confirmPassword,
    };
    const res = registerSchema.safeParse(candidate);
    if (res.success) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
      return;
    }
    const issue = res.error.issues.find((i) => i.path[0] === field);
    setFieldErrors((prev) => ({ ...prev, [field]: issue?.message }));
  };

  const updateField = (field: RegField, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setServerError(null);

    const candidate = {
      name: form.name,
      email: form.email,
      phone: form.phone.trim() === "" ? undefined : form.phone,
      password: form.password,
      confirmPassword: form.confirmPassword,
    };

    const parsed = registerSchema.safeParse(candidate);
    if (!parsed.success) {
      const next: Partial<Record<RegField, string>> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as RegField;
        if (key && !next[key]) next[key] = issue.message;
      }
      setFieldErrors(next);
      const firstKey = Object.keys(next)[0];
      if (firstKey) document.getElementById(`reg-${firstKey}`)?.focus();
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const json = await res.json();
      if (!res.ok) {
        const msg =
          typeof json.error === "string"
            ? json.error
            : json.error?.message ?? "Unable to create account.";
        setServerError(msg);
        return;
      }
      window.location.href = "/account";
    } catch {
      setServerError("Network error while registering. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass = (field: RegField) =>
    `mt-1.5 w-full rounded-xl border bg-ivory/60 px-3.5 py-2.5 text-sm text-obsidian focus:bg-white focus:outline-none ${
      fieldErrors[field]
        ? "border-rose-500 focus:border-rose-600"
        : "border-stone-300 focus:border-champagne"
    }`;

  return (
    <section className="min-h-[75vh] bg-ivory py-12">
      <Container>
        <div className="mx-auto max-w-md rounded-3xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="text-center">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-champagne">
              Rani Roop Ornaments
            </p>
            <h1 className="font-editorial mt-1 text-3xl font-semibold text-obsidian">
              Create Your Account
            </h1>
            <p className="mt-1.5 text-xs text-stone-500">
              Save delivery addresses, track orders, and sync your wishlist.
            </p>
          </div>

          {serverError && (
            <div
              role="alert"
              className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700"
            >
              {serverError}
            </div>
          )}

          <form noValidate onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="reg-name"
                className="block text-xs font-semibold text-stone-700"
              >
                Full Name *
              </label>
              <input
                id="reg-name"
                type="text"
                autoComplete="name"
                value={form.name}
                aria-invalid={Boolean(fieldErrors.name)}
                onChange={(e) => updateField("name", e.target.value)}
                onBlur={(e) => validateSingle("name", e.target.value)}
                placeholder="Your full name"
                className={inputClass("name")}
              />
              {fieldErrors.name && (
                <p className="mt-1 text-xs text-rose-600">{fieldErrors.name}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="reg-email"
                className="block text-xs font-semibold text-stone-700"
              >
                Email Address *
              </label>
              <input
                id="reg-email"
                type="email"
                autoComplete="email"
                value={form.email}
                aria-invalid={Boolean(fieldErrors.email)}
                onChange={(e) => updateField("email", e.target.value)}
                onBlur={(e) => validateSingle("email", e.target.value)}
                placeholder="you@example.com"
                className={inputClass("email")}
              />
              {fieldErrors.email && (
                <p className="mt-1 text-xs text-rose-600">{fieldErrors.email}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="reg-phone"
                className="block text-xs font-semibold text-stone-700"
              >
                Mobile Number (India, 10 digits)
              </label>
              <input
                id="reg-phone"
                type="tel"
                inputMode="numeric"
                autoComplete="tel"
                value={form.phone}
                aria-invalid={Boolean(fieldErrors.phone)}
                onChange={(e) => updateField("phone", e.target.value)}
                onBlur={(e) => validateSingle("phone", e.target.value)}
                placeholder="e.g. 9876543210"
                className={inputClass("phone")}
              />
              {fieldErrors.phone && (
                <p className="mt-1 text-xs text-rose-600">{fieldErrors.phone}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="reg-password"
                className="block text-xs font-semibold text-stone-700"
              >
                Password *
              </label>
              <input
                id="reg-password"
                type="password"
                autoComplete="new-password"
                value={form.password}
                aria-invalid={Boolean(fieldErrors.password)}
                onChange={(e) => updateField("password", e.target.value)}
                onBlur={(e) => validateSingle("password", e.target.value)}
                placeholder="Min 8 chars, upper, lower, digit & symbol"
                className={inputClass("password")}
              />
              <p className="mt-1 text-[11px] text-stone-500">
                Must include at least 8 characters, 1 uppercase, 1 lowercase, 1
                number, and 1 special character.
              </p>
              {fieldErrors.password && (
                <p className="mt-1 text-xs text-rose-600">
                  {fieldErrors.password}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="reg-confirmPassword"
                className="block text-xs font-semibold text-stone-700"
              >
                Confirm Password *
              </label>
              <input
                id="reg-confirmPassword"
                type="password"
                autoComplete="new-password"
                value={form.confirmPassword}
                aria-invalid={Boolean(fieldErrors.confirmPassword)}
                onChange={(e) => updateField("confirmPassword", e.target.value)}
                onBlur={(e) =>
                  validateSingle("confirmPassword", e.target.value)
                }
                placeholder="Re-enter your password"
                className={inputClass("confirmPassword")}
              />
              {fieldErrors.confirmPassword && (
                <p className="mt-1 text-xs text-rose-600">
                  {fieldErrors.confirmPassword}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-obsidian px-5 py-3 text-xs font-semibold uppercase tracking-widest text-white transition hover:bg-tealDeep disabled:opacity-50 cursor-pointer"
            >
              <UserPlus className="h-4 w-4 text-champagneLight" />
              {submitting ? "Creating Account..." : "Create Account"}
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-stone-600">
            Already have an account?{" "}
            <Link
              href="/login"
              className="font-semibold text-obsidian underline hover:text-champagne"
            >
              Sign In
            </Link>
          </p>
        </div>
      </Container>
    </section>
  );
}
