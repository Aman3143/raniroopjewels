import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

interface SectionHeadingProps {
  eyebrow: string;
  title: string;
  description?: string;
  align?: "left" | "center";
  actionLabel?: string;
  actionHref?: string;
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "center",
  actionLabel,
  actionHref,
}: SectionHeadingProps) {
  const isCenter = align === "center";

  return (
    <div
      className={`mb-10 md:mb-12 ${
        isCenter
          ? "mx-auto max-w-2xl text-center"
          : "flex flex-col gap-4 md:flex-row md:items-end md:justify-between"
      }`}
    >
      <div className={isCenter ? "" : "max-w-xl"}>
        <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-burnished">
          {eyebrow}
        </p>
        <h2 className="mt-2.5 font-serif text-3xl font-normal tracking-tight text-espresso sm:text-4xl">
          {title}
        </h2>
        {description && (
          <p className="mt-3 text-sm leading-relaxed text-taupe sm:text-[15px]">
            {description}
          </p>
        )}
      </div>

      {actionLabel && actionHref && (
        <div className={isCenter ? "mt-5" : "shrink-0"}>
          <Link
            href={actionHref}
            className="group inline-flex items-center gap-2 border-b border-champagne/60 pb-1 text-xs font-medium uppercase tracking-[0.16em] text-espresso transition-colors hover:border-burnished hover:text-burnished"
          >
            {actionLabel}
            <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
          </Link>
        </div>
      )}
    </div>
  );
}
