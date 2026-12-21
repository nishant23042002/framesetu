"use client";

import { useState } from "react";
import { buttonClass } from "@/components/ui/Button";

export function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className={buttonClass("outline", "min-w-[88px]")}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1500);
        } catch {
          // Clipboard blocked: the code is on screen to type by hand.
        }
      }}
    >
      {copied ? "Copied" : "Copy"}
      <span className="sr-only"> code {value}</span>
    </button>
  );
}
