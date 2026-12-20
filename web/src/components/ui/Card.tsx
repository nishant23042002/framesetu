import type { ComponentProps } from "react";
import { cn } from "./cn";

/** Sharp-edged card from the preview: 3px radius, hairline border, no shadow, no pills. */
export function Card({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("rounded-card border border-line bg-card", className)} {...props} />;
}
