import React from "react";
import { Container } from "@/components/ui/Container";
import { Button } from "@/components/ui/Button";

interface InfoPageShellProps {
  eyebrow: string;
  title: string;
  description: string;
  phaseNote: string;
}

export function InfoPageShell({
  eyebrow,
  title,
  description,
  phaseNote,
}: InfoPageShellProps) {
  return (
    <section className="py-16 md:py-22">
      <Container>
        <div className="mx-auto max-w-2xl border border-sand bg-porcelain p-8 shadow-[var(--shadow-card)] sm:p-12">
          <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-burnished">
            {eyebrow}
          </p>
          <h1 className="mt-3 font-serif text-4xl font-normal text-espresso">
            {title}
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-taupe">
            {description}
          </p>
          <div className="mt-6 border-l-2 border-champagne bg-ivory p-4 text-xs leading-relaxed text-taupe">
            {phaseNote}
          </div>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button href="/" variant="primary" size="sm">
              Return Home
            </Button>
            <Button href="/shop" variant="outline" size="sm">
              Explore Catalogue
            </Button>
          </div>
        </div>
      </Container>
    </section>
  );
}
