import React from "react";
import type { Metadata } from "next";
import { InfoPageShell } from "@/components/ui/InfoPageShell";

export const metadata: Metadata = {
  title: "Our Story",
};

export default function AboutPage() {
  return (
    <InfoPageShell
      eyebrow="Rani Roop Jewels"
      title="Our Story"
      description="Rani Roop Jewels brings together refined anti-tarnish fashion jewellery, decorative keepsakes, and bespoke gifting for celebrations across India."
      phaseNote="Brand narrative, founder story, and official business details will be populated here once finalized by the business owner."
    />
  );
}
