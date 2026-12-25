"use client";

import { useEffect, useState } from "react";
import { useConsole } from "./ConsoleProvider";

/** How long this sign-in still lasts, and the way to confirm with a new code before a run of decisions. */
export function SessionCard({ until }: { until: number | null }) {
  const { left, requestReauth } = useConsole();
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = window.setTimeout(tick, 0);
    const every = window.setInterval(tick, 30_000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(every);
    };
  }, []);
  const rest = until && now ? Math.max(0, until - now) : null;
  const hours = rest === null ? null : Math.floor(rest / 3_600_000);
  const minutes = rest === null ? null : Math.floor((rest % 3_600_000) / 60_000);
  return (
    <>
      <p>
        {rest === null ? "Team sign-ins end after 12 hours." : rest === 0 ? "Your sign-in has ended." : `Signed out automatically in ${hours} h ${minutes} min.`}
      </p>
      <p className="pt-muted">
        {(left ?? 0) > 0 ? "Verified just now: sensitive actions will not ask for a code yet." : "Sensitive actions will ask for a new code."}
      </p>
      <div className="pt-row">
        <button type="button" className="pt-btn pt-btn-quiet" onClick={() => void requestReauth()}>
          Confirm with a new code
        </button>
      </div>
    </>
  );
}
