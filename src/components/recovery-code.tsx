"use client";

import { useState } from "react";

// Shows a recovery code once, with a copy button and where to keep it.
export function RecoveryCode({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="rounded-3xl border border-lime/40 bg-lime/10 p-4" role="status">
      <div className="text-xs font-semibold text-lime">Your PIN recovery code</div>
      <div className="num mt-2 select-all text-center text-2xl font-extrabold tracking-[0.12em] text-ink">{code}</div>
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(code);
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
          } catch {
            /* clipboard blocked: the code is still on screen */
          }
        }}
        className="mt-3 w-full rounded-full border border-line bg-card py-2.5 text-sm font-semibold"
      >
        {copied ? "Copied" : "Copy code"}
      </button>
      <p className="mt-3 text-xs leading-relaxed text-muted">
        If you forget your PIN, this code lets you set a new one. Keep it somewhere safe, like your notes app or a WhatsApp message to yourself. You
        will only see it this once.
      </p>
    </div>
  );
}
