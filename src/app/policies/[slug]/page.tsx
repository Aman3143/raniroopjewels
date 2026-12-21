import React from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { InfoPageShell } from "@/components/ui/InfoPageShell";

const POLICY_MAP: Record<string, { title: string; description: string }> = {
  shipping: {
    title: "Shipping & Returns Policy",
    description:
      "Official pan-India dispatch timelines, shipping charges, delivery partners, and return/exchange eligibility for Rani Roop Jewels.",
  },
  returns: {
    title: "Returns & Exchanges Policy",
    description:
      "Return window, unboxing guidelines, and hygiene exclusions for jewellery and custom gift hampers.",
  },
  privacy: {
    title: "Privacy Policy & Terms",
    description:
      "How Rani Roop Jewels collects, safeguards, and uses customer information in alignment with Indian data privacy standards.",
  },
  terms: {
    title: "Terms & Conditions",
    description:
      "Commercial terms governing purchases, custom hamper orders, and website usage on Rani Roop Jewels.",
  },
};

export async function generateStaticParams() {
  return Object.keys(POLICY_MAP).map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const entry = POLICY_MAP[slug];
  if (!entry) return { title: "Policy Not Found" };
  return { title: entry.title };
}

export default async function PolicyPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const entry = POLICY_MAP[slug];
  if (!entry) notFound();

  return (
    <InfoPageShell
      eyebrow="Store Policies"
      title={entry.title}
      description={entry.description}
      phaseNote="Legal and commercial policy text is intentionally left unassumed and will be published once approved by the business owner prior to payment gateway KYC and launch."
    />
  );
}
