"use client";

import { useEffect, useState } from "react";
import { PhoneArt } from "./phone-art";
import { LogoMark } from "./logo";

// Shows the mechanism on the landing page: your phone and the shop's phone meet,
// condition deductions slot in, the top-up appears, then it is sent to the shop.
// Sample figures from the demo shop.
const STEPS = 6;

export function SwapDemo() {
  const [step, setStep] = useState(STEPS - 1);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let t: ReturnType<typeof setInterval> | undefined;
    const start = setTimeout(() => {
      setStep(0);
      t = setInterval(() => setStep((s) => (s + 1) % (STEPS + 2)), 1100);
    }, 900);
    return () => {
      clearTimeout(start);
      if (t) clearInterval(t);
    };
  }, []);
  const on = (n: number) => step >= n && step < STEPS + 1;
  const show = (n: number) =>
    `transition-all duration-700 ease-out ${on(n) ? "opacity-100 translate-y-0 translate-x-0 scale-100" : "opacity-0"}`;

  return (
    <div className="glass relative overflow-hidden rounded-[2rem] p-5 sm:p-7" aria-label="Example swap: iPhone 11 for iPhone 13, top-up ₦315,000">
      <div className="pointer-events-none absolute -top-24 left-1/2 size-72 -translate-x-1/2 rounded-full bg-brand-dark/60 blur-3xl" />
      <div className="relative flex items-center justify-between text-xs text-muted">
        <span>Nnebisi Gadget Hub · Asaba</span>
        <span className="rounded-full border border-line px-2 py-0.5">Sample figures</span>
      </div>

      <div className="relative mt-5 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
        <div className={`${show(0)} ${on(0) ? "" : "-translate-x-6"} text-center`}>
          <div className="tile mx-auto grid h-40 w-full max-w-[150px] place-items-center rounded-3xl">
            <PhoneArt modelId="iphone-11" colour="White" className="h-32 -rotate-6" decorative />
          </div>
          <div className="mt-2 text-[11px] text-muted">Your phone</div>
          <div className="text-sm font-semibold">iPhone 11 · 128GB</div>
        </div>
        <div className={`${show(1)} ${on(1) ? "" : "scale-75"}`}>
          <LogoMark className={`size-12 ${on(1) && step < 4 ? "animate-pulse" : ""}`} tile={false} />
        </div>
        <div className={`${show(1)} ${on(1) ? "" : "translate-x-6"} text-center`}>
          <div className="tile mx-auto grid h-40 w-full max-w-[150px] place-items-center rounded-3xl">
            <PhoneArt modelId="iphone-13" colour="Blue" className="h-32 rotate-6" decorative />
          </div>
          <div className="mt-2 text-[11px] text-muted">You get</div>
          <div className="text-sm font-semibold">iPhone 13 · 128GB</div>
        </div>
      </div>

      <ul className="relative mt-5 space-y-2 text-sm">
        {[
          ["Clean iPhone 11 value", "₦140,000", 2],
          ["Battery at 79%", "−₦45,000", 2],
          ["Light scratches on the screen", "−₦15,000", 3],
        ].map(([label, v, n]) => (
          <li key={label as string} className={`${show(n as number)} ${on(n as number) ? "" : "translate-y-2"} flex items-center justify-between gap-3 rounded-2xl border border-line bg-paper/50 px-4 py-2.5`}>
            <span className="text-muted">{label}</span>
            <span className="num font-semibold">{v}</span>
          </li>
        ))}
      </ul>

      <div className={`${show(4)} ${on(4) ? "" : "translate-y-3"} relative mt-4 flex items-center justify-between gap-3 rounded-3xl bg-lime px-5 py-4 text-night lime-glow`}>
        <div>
          <div className="text-xs font-semibold">You pay the shop</div>
          <div className="num text-3xl font-extrabold sm:text-4xl">₦315,000</div>
        </div>
        <div className="text-right text-xs font-medium leading-tight">
          Quote K7M3QX
          <br />
          valid 48 hours
        </div>
      </div>

      <div className={`${show(5)} relative mt-3 flex items-center gap-2 text-sm text-muted`}>
        <svg viewBox="0 0 24 24" className="size-5 text-brand" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M5 12.5l4.5 4.5L19 7.5" strokeDasharray="24" strokeDashoffset={on(5) ? 0 : 24} style={{ transition: "stroke-dashoffset .6s ease-out .2s" }} />
        </svg>
        Sent to the shop on WhatsApp
      </div>
    </div>
  );
}
