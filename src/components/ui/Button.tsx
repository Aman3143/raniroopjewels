import React from "react";
import Link from "next/link";

type ButtonVariant = "primary" | "gold" | "outline" | "ghost";
type ButtonSize = "sm" | "md";

interface BaseProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  children: React.ReactNode;
}

type LinkButtonProps = BaseProps & {
  href: string;
  onClick?: () => void;
};

type NativeButtonProps = BaseProps &
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    href?: undefined;
  };

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-espresso text-ivory border border-espresso hover:bg-espresso/90 active:bg-espresso",
  gold:
    "bg-champagne text-espresso border border-champagne hover:bg-burnished hover:border-burnished hover:text-ivory",
  outline:
    "bg-transparent text-espresso border border-espresso/25 hover:border-burnished hover:text-burnished",
  ghost:
    "bg-transparent text-espresso border border-transparent hover:text-burnished",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "px-4 py-2 text-xs tracking-[0.14em]",
  md: "px-6 py-3 text-xs tracking-[0.16em]",
};

export function Button(props: LinkButtonProps | NativeButtonProps) {
  const { variant = "primary", size = "md", className = "", children } = props;

  const base =
    "inline-flex items-center justify-center gap-2 uppercase font-medium transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-burnished disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer";

  const combined = `${base} ${variantClasses[variant]} ${sizeClasses[size]} ${className}`;

  if (typeof props.href === "string") {
    return (
      <Link href={props.href} onClick={props.onClick} className={combined}>
        {children}
      </Link>
    );
  }

  const {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    variant: _v,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    size: _s,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    className: _c,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    children: _ch,
    ...rest
  } = props;

  return (
    <button className={combined} {...rest}>
      {children}
    </button>
  );
}
