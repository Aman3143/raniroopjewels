"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Check, Clock, Mail, MessageSquare } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { Button } from "@/components/ui/Button";
import { contactEnquirySchema } from "@/lib/validation/enquiries";

type ContactFields = "name" | "email" | "phone" | "subject" | "message";

export default function ContactPage() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    subject: "",
    message: "",
  });
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<ContactFields, string>>
  >({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const validateField = (field: ContactFields, value: string) => {
    const candidate = {
      ...form,
      [field]: value,
      phone: (field === "phone" ? value : form.phone) || null,
    };
    const parsed = contactEnquirySchema.safeParse(candidate);
    if (parsed.success) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
      return;
    }
    const issue = parsed.error.issues.find((i) => i.path[0] === field);
    setFieldErrors((prev) => ({ ...prev, [field]: issue?.message }));
  };

  const updateField = (field: ContactFields, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    const parsed = contactEnquirySchema.safeParse({
      name: form.name,
      email: form.email,
      phone: form.phone || null,
      subject: form.subject,
      message: form.message,
    });

    if (!parsed.success) {
      const nextErrors: Partial<Record<ContactFields, string>> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as ContactFields;
        if (key && !nextErrors[key]) nextErrors[key] = issue.message;
      }
      setFieldErrors(nextErrors);
      const firstKey = Object.keys(nextErrors)[0];
      if (firstKey) {
        document.getElementById(`contact-${firstKey}`)?.focus();
      }
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/enquiries/contact", {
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
              "Unable to send message. Please check your details.";
        setError(msg);
        return;
      }
      setSubmitted(true);
      setFieldErrors({});
      setForm({ name: "", email: "", phone: "", subject: "", message: "" });
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass = (field: ContactFields) =>
    `mt-2 w-full border bg-ivory px-3.5 py-2.5 text-sm text-espresso focus:outline-none ${
      fieldErrors[field]
        ? "border-rose-500 focus:border-rose-600"
        : "border-sand focus:border-burnished"
    }`;

  return (
    <section className="py-12 md:py-18">
      <Container>
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Left Support Info */}
          <div className="space-y-6 lg:col-span-5">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-burnished">
                Customer Care &middot; Rani Roop Ornaments
              </p>
              <h1 className="mt-3 font-serif text-4xl font-normal text-espresso sm:text-5xl">
                Contact &amp; Support
              </h1>
              <p className="mt-4 text-sm leading-relaxed text-taupe">
                Have a question about an order, anti-tarnish care, or bespoke
                gifting? Send us a message and our support desk will assist you
                promptly.
              </p>
            </div>

            <div className="space-y-4 border border-sand bg-porcelain p-6 text-xs text-taupe">
              <div className="flex items-start gap-3">
                <MessageSquare className="mt-0.5 h-4 w-4 text-burnished" />
                <div>
                  <p className="font-medium text-espresso">Order Assistance</p>
                  <p className="mt-0.5">
                    Looking for dispatch updates? Try our{" "}
                    <Link
                      href="/track-order"
                      className="underline hover:text-espresso"
                    >
                      live Order Tracking
                    </Link>{" "}
                    page first.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Mail className="mt-0.5 h-4 w-4 text-burnished" />
                <div>
                  <p className="font-medium text-espresso">
                    Bespoke &amp; Wedding Gifting
                  </p>
                  <p className="mt-0.5">
                    For bulk wedding return gifts or curated hampers, use the{" "}
                    <Link
                      href="/custom-hampers"
                      className="underline hover:text-espresso"
                    >
                      Custom Hamper Enquiry
                    </Link>{" "}
                    form.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="mt-0.5 h-4 w-4 text-burnished" />
                <div>
                  <p className="font-medium text-espresso">Response Window</p>
                  <p className="mt-0.5">
                    All messages are logged directly to our support queue for
                    timely follow-up.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Form */}
          <div className="lg:col-span-7">
            <div className="border border-sand bg-porcelain p-6 shadow-[var(--shadow-card)] sm:p-10">
              <h2 className="font-serif text-2xl font-normal text-espresso sm:text-3xl">
                Send a Support Message
              </h2>

              {error && (
                <div
                  role="alert"
                  className="mt-5 border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700"
                >
                  {error}
                </div>
              )}

              {submitted ? (
                <div className="mt-6 border border-sage/35 bg-ivory p-6 text-sm text-sage">
                  <div className="flex items-center gap-2 font-medium">
                    <Check className="h-4 w-4" />
                    Message Received
                  </div>
                  <p className="mt-2 text-taupe">
                    Thank you for contacting Rani Roop Ornaments. Your support
                    request has been saved and our team will respond shortly.
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="mt-5"
                    onClick={() => setSubmitted(false)}
                  >
                    Send Another Message
                  </Button>
                </div>
              ) : (
                <form
                  noValidate
                  onSubmit={handleSubmit}
                  className="mt-6 space-y-5"
                >
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="contact-name"
                        className="block text-[11px] font-medium uppercase tracking-[0.14em] text-espresso"
                      >
                        Full Name *
                      </label>
                      <input
                        id="contact-name"
                        type="text"
                        value={form.name}
                        aria-invalid={Boolean(fieldErrors.name)}
                        onChange={(e) => updateField("name", e.target.value)}
                        onBlur={(e) => validateField("name", e.target.value)}
                        placeholder="Your name"
                        className={inputClass("name")}
                      />
                      {fieldErrors.name && (
                        <p className="mt-1 text-xs text-rose-600">
                          {fieldErrors.name}
                        </p>
                      )}
                    </div>
                    <div>
                      <label
                        htmlFor="contact-email"
                        className="block text-[11px] font-medium uppercase tracking-[0.14em] text-espresso"
                      >
                        Email Address *
                      </label>
                      <input
                        id="contact-email"
                        type="email"
                        value={form.email}
                        aria-invalid={Boolean(fieldErrors.email)}
                        onChange={(e) => updateField("email", e.target.value)}
                        onBlur={(e) => validateField("email", e.target.value)}
                        placeholder="you@example.com"
                        className={inputClass("email")}
                      />
                      {fieldErrors.email && (
                        <p className="mt-1 text-xs text-rose-600">
                          {fieldErrors.email}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="contact-phone"
                        className="block text-[11px] font-medium uppercase tracking-[0.14em] text-espresso"
                      >
                        Phone (Optional, 10-digit Indian mobile)
                      </label>
                      <input
                        id="contact-phone"
                        type="tel"
                        inputMode="numeric"
                        maxLength={10}
                        value={form.phone}
                        aria-invalid={Boolean(fieldErrors.phone)}
                        onChange={(e) => updateField("phone", e.target.value)}
                        onBlur={(e) => validateField("phone", e.target.value)}
                        placeholder="e.g. 9876543210"
                        className={inputClass("phone")}
                      />
                      {fieldErrors.phone && (
                        <p className="mt-1 text-xs text-rose-600">
                          {fieldErrors.phone}
                        </p>
                      )}
                    </div>
                    <div>
                      <label
                        htmlFor="contact-subject"
                        className="block text-[11px] font-medium uppercase tracking-[0.14em] text-espresso"
                      >
                        Subject *
                      </label>
                      <input
                        id="contact-subject"
                        type="text"
                        value={form.subject}
                        aria-invalid={Boolean(fieldErrors.subject)}
                        onChange={(e) => updateField("subject", e.target.value)}
                        onBlur={(e) => validateField("subject", e.target.value)}
                        placeholder="Order help, product query..."
                        className={inputClass("subject")}
                      />
                      {fieldErrors.subject && (
                        <p className="mt-1 text-xs text-rose-600">
                          {fieldErrors.subject}
                        </p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="contact-message"
                      className="block text-[11px] font-medium uppercase tracking-[0.14em] text-espresso"
                    >
                      Message *
                    </label>
                    <textarea
                      id="contact-message"
                      rows={5}
                      value={form.message}
                      aria-invalid={Boolean(fieldErrors.message)}
                      onChange={(e) => updateField("message", e.target.value)}
                      onBlur={(e) => validateField("message", e.target.value)}
                      placeholder="Please share your order number (if applicable) and how we can help..."
                      className={inputClass("message")}
                    />
                    {fieldErrors.message && (
                      <p className="mt-1 text-xs text-rose-600">
                        {fieldErrors.message}
                      </p>
                    )}
                  </div>

                  <Button
                    type="submit"
                    variant="primary"
                    disabled={submitting}
                    className="w-full sm:w-auto"
                  >
                    {submitting ? "Sending..." : "Send Message"}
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
