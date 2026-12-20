import type { ComponentProps } from "react";
import { cn } from "./cn";

/** Filter chip. Pass `pressed` for a toggle (sets aria-pressed); omit it for a plain action. */
export function Chip({
  pressed,
  className,
  type = "button",
  ...props
}: ComponentProps<"button"> & { pressed?: boolean }) {
  return (
    <button
      type={type}
      aria-pressed={pressed}
      className={cn(
        "min-h-[44px] rounded-full border px-4 text-sm transition-[border-color,background-color] duration-200 sm:min-h-[40px]",
        pressed ? "border-ink bg-ink text-surface" : "border-line hover:border-bracket",
        className,
      )}
      {...props}
    />
  );
}
