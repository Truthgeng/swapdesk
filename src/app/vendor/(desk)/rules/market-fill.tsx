"use client";

import { useFormAction, Submit } from "@/components/form";
import { fillMarketPrices } from "../../actions";

// For a shop that has models with no price yet: one tap fills only those.
export function MarketFill({ missing }: { missing: number }) {
  const { state, onSubmit, pending } = useFormAction(fillMarketPrices);
  return (
    <form onSubmit={onSubmit} className="mt-4 rounded-3xl glass p-4 text-sm">
      <div className="font-semibold">{missing} models and sizes have no swap price yet</div>
      <p className="mt-1 text-xs text-muted">
        Customers can&apos;t pick those. Fill them with December 2026 market prices, then adjust them to what you pay. Prices you already set stay as they are.
      </p>
      <div className="mt-3">
        <Submit busy={pending} pending="Filling…">Fill with market prices</Submit>
      </div>
      {state?.error && <p role="alert" className="mt-2 text-xs text-warn">{state.error}</p>}
      {state?.ok && <p className="mt-2 text-xs text-lime">{state.ok}</p>}
    </form>
  );
}
