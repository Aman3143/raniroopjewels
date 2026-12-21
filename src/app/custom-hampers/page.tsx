"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Check } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { Button } from "@/components/ui/Button";
import { customHamperEnquirySchema } from "@/lib/validation/enquiries";

interface SubmittedEnquiry {
  referenceCode: string;
  customerName: string;
  occasion: string;
}

export default function CustomHampersPage() {
  const [form, setForm] = useState({
    customerName: "",
    phone: "",
    email: "",
    occasion: "",
    estimatedQuantity: "",
    targetDate: "",
    budgetRange: "",
    preferencesNotes: "",
  });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<SubmittedEnquiry | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    const candidate = {
      customerName: form.customerName,
      phone: form.phone,
      email: form.email,
      occasion: form.occasion,
      estimatedQuantity: form.estimatedQuantity
        ? Number(form.estimatedQuantity)
        : null,
      targetDate: form.targetDate || null,
      budgetRange: form.budgetRange || null,
      preferencesNotes: form.preferencesNotes || null,
    };

    const parsed = customHamperEnquirySchema.safeParse(candidate);
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "");
        if (key && !next[key]) next[key] = issue.message;
      }
      setFieldErrors(next);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      const res = await fetch("/api/enquiries/hampers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg =
          typeof data.error === "string"
            ? data.error
            : data.error?.message ??
              "Could not submit enquiry. Please check your details.";
        setError(msg);
        return;
      }
      setSubmitted({
        referenceCode: data.enquiry.referenceCode,
        customerName: data.enquiry.customerName,
        occasion: data.enquiry.occasion,
      });
      setForm({
        customerName: "",
        phone: "",
        email: "",
        occasion: "",
        estimatedQuantity: "",
        targetDate: "",
        budgetRange: "",
        preferencesNotes: "",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="py-12 md:py-18">
      <Container>
        <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12">
          {/* Editorial Intro */}
          <div className="lg:col-span-5">
            <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-burnished">
              Bespoke Gifting &middot; Rani Roop Ornaments
            </p>
            <h1 className="mt-3 font-serif text-4xl leading-tight font-normal text-espresso sm:text-5xl">
              Custom Gift Hampers &amp; Wedding Return Gifts
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-taupe">
              From intimate birthday keepsakes to coordinated wedding return
              gifts, share your celebration details and preferred jewellery or
              hamper aesthetic. Our gifting concierge will prepare a bespoke
              proposal for you.
            </p>

            <div className="relative mt-8 aspect-[4/5] w-full overflow-hidden border border-sand bg-cream shadow-[var(--shadow-card)]">
              <Image
                src="/images/spotlight-wedding.jpg"
                alt="Curated ivory and muted rose-gold custom gift hampers"
                fill
                sizes="(max-width: 1024px) 100vw, 40vw"
                className="object-cover"
              />
            </div>
          </div>

          {/* Live Enquiry Form */}
          <div className="lg:col-span-7">
            <div className="border border-sand bg-porcelain p-6 shadow-[var(--shadow-card)] sm:p-10">
              <h2 className="font-serif text-2xl font-normal text-espresso sm:text-3xl">
                Custom Hamper Enquiry
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-taupe">
                Submit your requirements below to receive a unique enquiry
                reference code. Signed-in customers can also track enquiry
                status in{" "}
                <Link href="/account" className="underline hover:text-espresso">
                  My Account
                </Link>
                .
              </p>

              {error && (
                <div className="mt-5 border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
                  {error}
                </div>
              )}

              {submitted ? (
                <div className="mt-8 border border-sage/35 bg-ivory p-6 text-sm text-sage">
                  <div className="flex items-center gap-2 font-medium">
                    <Check className="h-4 w-4" />
                    Enquiry Received — Reference {submitted.referenceCode}
                  </div>
                  <p className="mt-2 text-taupe">
                    Thank you, {submitted.customerName}. Your bespoke hamper
                    enquiry for <strong>{submitted.occasion}</strong> has been
                    recorded with reference code{" "}
                    <strong className="text-espresso">
                      {submitted.referenceCode}
                    </strong>
                    . Our team will reach out shortly with curation options.
                  </p>
                  <div className="mt-5 flex flex-wrap gap-3">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setSubmitted(null)}
                    >
                      Submit Another Enquiry
                    </Button>
                    <Link
                      href="/account"
                      className="inline-flex items-center border border-espresso bg-espresso px-4 py-2 text-xs font-medium text-ivory hover:opacity-90"
                    >
                      View in My Account
                    </Link>
                  </div>
                </div>
              ) : (
                <form noValidate onSubmit={handleSubmit} className="mt-6 space-y-5">
                  {Object.keys(fieldErrors).length > 0 && (
                    <div
                      role="alert"
                      className="border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700 space-y-1"
                    >
                      {Object.values(fieldErrors).map((msg, idx) => (
                        <p key={idx}>• {msg}</p>
                      ))}
                    </div>
                  )}
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="hamper-name"
                        className="block text-[11px] font-medium uppercase tracking-[0.14em] text-espresso"
                      >
                        Full Name *
                      </label>
                      <input
                        id="hamper-name"
                        required
                        type="text"
                        value={form.customerName}
                        onChange={(e) =>
                          setForm({ ...form, customerName: e.target.value })
                        }
                        placeholder="Your name"
                        className="mt-2 w-full border border-sand bg-ivory px-3.5 py-2.5 text-sm text-espresso focus:border-burnished focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="hamper-phone"
                        className="block text-[11px] font-medium uppercase tracking-[0.14em] text-espresso"
                      >
                        Phone / WhatsApp *
                      </label>
                      <input
                        id="hamper-phone"
                        required
                        type="tel"
                        value={form.phone}
                        onChange={(e) =>
                          setForm({ ...form, phone: e.target.value })
                        }
                        placeholder="10-digit Indian mobile number"
                        className="mt-2 w-full border border-sand bg-ivory px-3.5 py-2.5 text-sm text-espresso focus:border-burnished focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="hamper-email"
                        className="block text-[11px] font-medium uppercase tracking-[0.14em] text-espresso"
                      >
                        Email Address *
                      </label>
                      <input
                        id="hamper-email"
                        required
                        type="email"
                        value={form.email}
                        onChange={(e) =>
                          setForm({ ...form, email: e.target.value })
                        }
                        placeholder="you@example.com"
                        className="mt-2 w-full border border-sand bg-ivory px-3.5 py-2.5 text-sm text-espresso focus:border-burnished focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="hamper-occasion"
                        className="block text-[11px] font-medium uppercase tracking-[0.14em] text-espresso"
                      >
                        Occasion *
                      </label>
                      <select
                        id="hamper-occasion"
                        required
                        value={form.occasion}
                        onChange={(e) =>
                          setForm({ ...form, occasion: e.target.value })
                        }
                        className="mt-2 w-full border border-sand bg-ivory px-3.5 py-2.5 text-sm text-espresso focus:border-burnished focus:outline-none"
                      >
                        <option value="" disabled>
                          Select occasion
                        </option>
                        <option value="Wedding Return Gifts">
                          Wedding Return Gifts
                        </option>
                        <option value="Birthday Gifting">Birthday Gifting</option>
                        <option value="Festive Celebrations">
                          Festive Celebrations
                        </option>
                        <option value="Anniversary / Special Occasion">
                          Anniversary / Special Occasion
                        </option>
                        <option value="Other Custom Gifting">
                          Other Custom Gifting
                        </option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
                    <div>
                      <label
                        htmlFor="hamper-qty"
                        className="block text-[11px] font-medium uppercase tracking-[0.14em] text-espresso"
                      >
                        Estimated Qty
                      </label>
                      <input
                        id="hamper-qty"
                        type="number"
                        min={1}
                        value={form.estimatedQuantity}
                        onChange={(e) =>
                          setForm({ ...form, estimatedQuantity: e.target.value })
                        }
                        placeholder="e.g. 25"
                        className="mt-2 w-full border border-sand bg-ivory px-3.5 py-2.5 text-sm text-espresso focus:border-burnished focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="hamper-date"
                        className="block text-[11px] font-medium uppercase tracking-[0.14em] text-espresso"
                      >
                        Target Event Date
                      </label>
                      <input
                        id="hamper-date"
                        type="date"
                        value={form.targetDate}
                        onChange={(e) =>
                          setForm({ ...form, targetDate: e.target.value })
                        }
                        className="mt-2 w-full border border-sand bg-ivory px-3.5 py-2.5 text-sm text-espresso focus:border-burnished focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="hamper-budget"
                        className="block text-[11px] font-medium uppercase tracking-[0.14em] text-espresso"
                      >
                        Budget Range
                      </label>
                      <input
                        id="hamper-budget"
                        type="text"
                        value={form.budgetRange}
                        onChange={(e) =>
                          setForm({ ...form, budgetRange: e.target.value })
                        }
                        placeholder="e.g. ₹500–₹1,200 / box"
                        className="mt-2 w-full border border-sand bg-ivory px-3.5 py-2.5 text-sm text-espresso focus:border-burnished focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="hamper-notes"
                      className="block text-[11px] font-medium uppercase tracking-[0.14em] text-espresso"
                    >
                      Preferences, Theme &amp; Notes
                    </label>
                    <textarea
                      id="hamper-notes"
                      rows={4}
                      value={form.preferencesNotes}
                      onChange={(e) =>
                        setForm({ ...form, preferencesNotes: e.target.value })
                      }
                      placeholder="Share preferred jewellery types, keepsakes, colour theme, or customisation requests..."
                      className="mt-2 w-full border border-sand bg-ivory px-3.5 py-2.5 text-sm text-espresso focus:border-burnished focus:outline-none"
                    />
                  </div>

                  <Button
                    type="submit"
                    variant="primary"
                    disabled={submitting}
                    className="w-full sm:w-auto"
                  >
                    {submitting ? "Submitting Enquiry..." : "Submit Custom Enquiry"}
                  </Button>
                </form>
              )}
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
