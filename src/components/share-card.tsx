"use client";

import { useState } from "react";

// Shares the item's story picture through the phone's share sheet (WhatsApp status,
// Instagram), or downloads it where sharing files isn't supported.
export function ShareCard({ cardUrl, pageUrl, title, label = "Share", className = "" }: { cardUrl: string; pageUrl: string; title: string; label?: string; className?: string }) {
  const [busy, setBusy] = useState(false);
  const share = async () => {
    setBusy(true);
    try {
      const blob = await (await fetch(cardUrl)).blob();
      const file = new File([blob], `${title.replace(/[^\w]+/g, "-").toLowerCase()}.png`, { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title, text: `${title}\n${pageUrl}` });
      } else {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = file.name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      }
    } catch {
      /* cancelled or offline: nothing to do */
    } finally {
      setBusy(false);
    }
  };
  return (
    <button type="button" onClick={share} disabled={busy} className={className}>
      <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 15V3M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" /></svg>
      {busy ? "…" : label}
    </button>
  );
}
