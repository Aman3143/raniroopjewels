"use client";

import React, { useState } from "react";
import { Check } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { Button } from "@/components/ui/Button";

export function NewsletterSection() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = email.trim();
    if (!cleaned || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
      setError("Please enter a valid email address.");
      return;
    }
    setError("");
    setSubmitted(true);
    setEmail("");
  };

  return (
    <section
      aria-label="Newsletter subscription"
      className="border-t border-sand bg-ivory py-16 md:py-22"
    >
      <Container>
        <div className="mx-auto max-w-2xl border border-sand bg-porcelain/80 px-6 py-12 text-center shadow-[var(--shadow-card)] sm:px-12">
          <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-burnished">
            Private Invitations
          </p>
          <h2 className="mt-2.5 font-serif text-3xl font-normal text-espresso sm:text-4xl">
            Join the Rani Roop Journal
          </h2>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-taupe">
            Receive quiet notes on new jewellery releases, festive gifting
            edits, and launch announcements.
          </p>

          {submitted ? (
            <div className="mx-auto mt-7 inline-flex items-center gap-2.5 border border-sage/35 bg-ivory px-5 py-3 text-sm text-sage">
              <Check className="h-4 w-4" />
              <span>
                Thank you. Newsletter preview confirmed (live mailing list will
                connect in Phase 2).
              </span>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              noValidate
              className="mx-auto mt-7 flex max-w-md flex-col gap-3 sm:flex-row"
            >
              <label htmlFor="newsletter-email" className="sr-only">
                Email address
              </label>
              <input
                id="newsletter-email"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError("");
                }}
                placeholder="Enter your email address"
                className="flex-1 border border-sand bg-ivory px-4 py-3 text-sm text-espresso placeholder:text-taupe/70 focus:border-burnished focus:outline-none"
              />
              <Button type="submit" variant="primary" className="shrink-0">
                Subscribe
              </Button>
            </form>
          )}

          {error && (
            <p role="alert" className="mt-2.5 text-xs text-terracotta">
              {error}
            </p>
          )}
        </div>
      </Container>
    </section>
  );
}
