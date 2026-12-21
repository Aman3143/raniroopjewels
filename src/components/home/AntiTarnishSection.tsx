import React from "react";
import Image from "next/image";
import { Sparkles } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { Button } from "@/components/ui/Button";

export function AntiTarnishSection() {
  return (
    <section
      aria-label="Anti-tarnish jewellery collection"
      className="border-y border-sand bg-cream/75 py-16 md:py-24"
    >
      <Container>
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-14">
          {/* Editorial Photography */}
          <div className="lg:col-span-6">
            <div className="relative aspect-[4/5] w-full overflow-hidden border border-sand bg-porcelain shadow-[var(--shadow-card)]">
              <Image
                src="/images/spotlight-antitarnish.jpg"
                alt="Rani Roop Jewels anti-tarnish everyday champagne gold chains and cuffs on travertine"
                fill
                sizes="(max-width: 1024px) 100vw, 48vw"
                className="object-cover"
              />
            </div>
          </div>

          {/* Editorial Copy */}
          <div className="lg:col-span-6">
            <div className="max-w-lg">
              <div className="inline-flex items-center gap-2 border border-champagne/50 bg-ivory px-3 py-1.5 text-[11px] font-medium uppercase tracking-[0.2em] text-burnished">
                <Sparkles className="h-3.5 w-3.5" />
                Signature Collection
              </div>

              <h2 className="mt-5 font-serif text-3xl leading-tight font-normal text-espresso sm:text-4xl lg:text-[44px]">
                The Anti-Tarnish Everyday Edit
              </h2>

              <p className="mt-4 text-sm leading-relaxed text-taupe sm:text-[15px]">
                Thoughtfully curated fashion jewellery crafted for modern daily
                wear—from minimalist layered chains and dainty rings to refined
                cuffs that transition seamlessly from workday to celebration.
              </p>

              <ul className="mt-6 space-y-3 border-y border-sand py-5 text-sm text-espresso/90">
                <li className="flex items-start gap-3">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-champagne" />
                  <span>
                    Refined gold and muted rose-gold tones designed for
                    effortless layering.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-champagne" />
                  <span>
                    Curated across necklaces, rings, earrings, and bracelets.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-champagne" />
                  <span>
                    Detailed care guidance and verified specifications will
                    accompany every piece at launch.
                  </span>
                </li>
              </ul>

              <div className="mt-7 flex flex-wrap gap-3.5">
                <Button
                  href="/collections/anti-tarnish-jewellery"
                  variant="primary"
                >
                  Shop Anti-Tarnish Edit
                </Button>
                <Button href="/collections/necklaces-chains" variant="outline">
                  View Necklaces &amp; Chains
                </Button>
              </div>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
