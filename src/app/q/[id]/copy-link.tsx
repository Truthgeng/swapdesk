"use client";

import { useState } from "react";

export function CopyLink({ link, label = "Copy link", doneLabel = "Copied", onCopy }: { link: string; label?: string; doneLabel?: string; onCopy?: () => void }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(link);
          setCopied(true);
          onCopy?.();
          setTimeout(() => setCopied(false), 1800);
        } catch {
          /* clipboard blocked: the link is still on screen */
        }
      }}
      className="mt-3 flex w-full items-center justify-between rounded-2xl border border-line bg-card px-4 py-3 text-left text-sm"
    >
      <span className="truncate text-muted">{link.replace(/^https?:\/\//, "")}</span>
      <span className="ml-3 shrink-0 font-semibold">{copied ? doneLabel : label}</span>
    </button>
  );
}
