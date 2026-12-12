"use client";

import { useState } from "react";
import { useFormAction } from "@/components/form";
import { adjustPrices } from "../../actions";

// When the dollar moves, a vendor can move every price at once instead of one by one.
export function PriceMover({ showTarget = true, defaultTarget = "both" }: { showTarget?: boolean; defaultTarget?: "swap" | "stock" | "both" }) {
  const { state, onSubmit, pending } = useFormAction(adjustPrices);
  const [dir, setDir] = useState<"up" | "down">("up");
  return (
    <details className="group mt-4 rounded-3xl glass">
      <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-sm font-semibold">
        Move all prices by a percent
        <svg viewBox="0 0 24 24" className="size-4 transition group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 9l6 6 6-6" /></svg>
      </summary>
      <form onSubmit={onSubmit} className="space-y-3 border-t border-line px-4 pb-4 pt-3 text-sm">
        <p className="text-xs text-muted">For when the rate moves. Prices round to the nearest ₦1,000. Quotes already sent keep their price.</p>
        <div className="flex items-center gap-2">
          <div className="flex overflow-hidden rounded-full border border-line text-xs font-bold">
            {(["up", "down"] as const).map((d) => (
              <button key={d} type="button" onClick={() => setDir(d)} aria-pressed={dir === d} className={`px-3 py-1.5 ${dir === d ? "bg-lime text-night" : ""}`}>
                {d === "up" ? "Up" : "Down"}
              </button>
            ))}
          </div>
          <input type="hidden" name="direction" value={dir} />
          <input
            name="percent"
            inputMode="decimal"
            required
            placeholder="5"
            aria-label="Percent"
            className="num w-20 rounded-xl border border-line bg-paper px-2 py-1.5 text-right font-semibold outline-none focus:border-ink"
          />
          <span className="font-semibold">%</span>
        </div>
        {showTarget ? (
          <select name="target" defaultValue={defaultTarget} aria-label="Which prices" className="w-full rounded-xl border border-line bg-paper px-2 py-2 font-semibold">
            <option value="both">Swap prices and stock prices</option>
            <option value="swap">Swap prices only</option>
            <option value="stock">Stock prices only</option>
          </select>
        ) : (
          <input type="hidden" name="target" value={defaultTarget} />
        )}
        {state && <p role={state.error ? "alert" : "status"} className={`rounded-2xl px-3 py-2 text-xs font-semibold ${state.error ? "bg-warn-soft text-warn" : "bg-lime/15 text-lime"}`}>{state.error ?? state.ok}</p>}
        <button disabled={pending} className="h-11 w-full rounded-2xl bg-lime font-semibold text-night disabled:opacity-60">
          {pending ? "Moving prices…" : `Move prices ${dir}`}
        </button>
      </form>
    </details>
  );
}
