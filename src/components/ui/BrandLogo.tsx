import React from "react";
import Image from "next/image";
import Link from "next/link";

interface BrandLogoProps {
  size?: "sm" | "md" | "lg";
  align?: "left" | "center";
}

export function BrandLogo({ size = "md", align = "center" }: BrandLogoProps) {
  const dimensionClasses =
    size === "sm"
      ? "h-12 w-12"
      : size === "lg"
      ? "h-24 w-24"
      : "h-16 w-16 sm:h-[72px] sm:w-[72px]";

  return (
    <Link
      href="/"
      aria-label="Rani Roop Ornaments — Home"
      className={`group inline-flex items-center gap-2.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-burnished ${
        align === "center" ? "justify-center" : "justify-start"
      }`}
    >
      <span
        className={`relative block shrink-0 overflow-hidden transition-transform duration-300 group-hover:scale-[1.03] ${dimensionClasses}`}
      >
        <Image
          src="/images/logo-rani-roop.png"
          alt="Rani Roop Ornaments"
          fill
          priority={size === "md"}
          sizes={size === "lg" ? "96px" : size === "sm" ? "48px" : "76px"}
          className="object-contain mix-blend-multiply"
        />
      </span>
    </Link>
  );
}
