import React from "react";
import type { Metadata } from "next";
import { InfoPageShell } from "@/components/ui/InfoPageShell";

export const metadata: Metadata = {
  title: "Frequently Asked Questions",
};

export default function FaqPage() {
  return (
    <InfoPageShell
      eyebrow="Customer Care"
      title="Frequently Asked Questions"
      description="Answers covering pan-India shipping, jewellery care, custom gift hamper lead times, and returns & exchanges will be published here."
      phaseNote="Verified FAQ copy is pending final shipping, return, and care policy confirmation from the business owner."
    />
  );
}
