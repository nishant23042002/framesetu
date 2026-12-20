import Link from "next/link";
import type { ComponentProps } from "react";
import { cn } from "./cn";

type Variant = "primary" | "outline";

/** Pill button from the preview: 46px tall (44px minimum on phones), 15px label. */
export function buttonClass(variant: Variant = "primary", extra?: string): string {
  return cn(
    "inline-flex min-h-[44px] items-center justify-center gap-2 whitespace-nowrap rounded-full border px-[22px] text-[15px] font-medium sm:min-h-[46px]",
    "transition-[transform,background-color,color,border-color] duration-200 hover:-translate-y-px active:translate-y-0",
    variant === "primary" && "border-btn bg-btn text-btn-fg",
    variant === "outline" && "border-ink bg-transparent text-ink",
    extra,
  );
}

export function Button({
  variant = "primary",
  className,
  type = "button",
  ...props
}: ComponentProps<"button"> & { variant?: Variant }) {
  return <button type={type} className={buttonClass(variant, className)} {...props} />;
}

export function ButtonLink({
  variant = "primary",
  className,
  ...props
}: ComponentProps<typeof Link> & { variant?: Variant }) {
  return <Link className={buttonClass(variant, className)} {...props} />;
}
