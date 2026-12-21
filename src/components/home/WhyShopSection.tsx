import React from "react";
import { Gem, Gift, ShieldCheck, Truck } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { WHY_SHOP_PILLARS } from "@/data/sample-catalog";

const ICONS = [Gem, ShieldCheck, Gift, Truck];

export function WhyShopSection() {
  return (
    <section
      aria-label="Why shop with Rani Roop Jewels"
      className="border-t border-sand bg-ivory py-16 md:py-22"
    >
      <Container>
        <SectionHeading
          eyebrow="The Rani Roop Promise"
          title="Why Shop With Us"
          description="Built around refined curation, thoughtful packaging, and a trustworthy pan-India shopping experience."
          align="center"
        />

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {WHY_SHOP_PILLARS.map((pillar, idx) => {
            const Icon = ICONS[idx % ICONS.length];
            return (
              <div
                key={pillar.title}
                className="flex flex-col border border-sand bg-porcelain/75 p-7 transition-colors duration-200 hover:border-champagne/80"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-full border border-champagne/60 bg-ivory text-burnished">
                  <Icon className="h-4 w-4 stroke-[1.5]" />
                </span>
                <h3 className="mt-5 font-serif text-2xl font-normal text-espresso">
                  {pillar.title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-taupe">
                  {pillar.description}
                </p>
              </div>
            );
          })}
        </div>
      </Container>
    </section>
  );
}
