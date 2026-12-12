"use client";

import { useSyncExternalStore } from "react";

function left(ms: number) {
  if (ms <= 0) return null;
  const h = Math.floor(ms / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  const s = Math.floor((ms % 60_000) / 1000);
  return h > 0 ? `${h}h ${String(m).padStart(2, "0")}m` : `${m}m ${String(s).padStart(2, "0")}s`;
}

function subscribe(tick: () => void) {
  const t = setInterval(tick, 1000);
  return () => clearInterval(t);
}

export function Countdown({ expiresAt }: { expiresAt: string }) {
  const end = new Date(expiresAt).getTime();
  const sec = useSyncExternalStore(subscribe, () => Math.floor(Date.now() / 1000), () => null);
  const now = sec === null ? null : sec * 1000;
  if (now === null) return <span className="num">…</span>;
  const text = left(end - now);
  if (!text) return <span>Expired</span>;
  return <span className="num">{text}</span>;
}
