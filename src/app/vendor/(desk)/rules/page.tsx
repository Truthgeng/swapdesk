import { requireShop } from "@/lib/vendor";
import { RulesEditor } from "./rules-editor";
import { PriceMover } from "./price-mover";
import { MarketFill } from "./market-fill";
import { DEMO_SLUG } from "@/lib/demo";
import { MARKET_PRICES_LABEL, missingMarketValues } from "@/lib/market";

export default async function RulesPage({ searchParams }: { searchParams: Promise<{ welcome?: string; q?: string; filled?: string }> }) {
  const shop = await requireShop();
  const { welcome, q, filled } = await searchParams;
  const filledCount = Number(filled) || 0;
  const isDemo = shop.slug === DEMO_SLUG;
  const missing = isDemo ? 0 : Object.keys(missingMarketValues(shop.rules.values)).length;
  const showMarketNote = Boolean(shop.rules.marketAsOf) && !shop.rules.pricesCheckedAt && !isDemo;
  return (
    <main className="px-5 pt-6">
      {welcome && (
        <div className="mb-5 glass rounded-3xl p-4 text-sm text-muted">
          <div className="font-display text-lg font-bold text-lime">Your shop is ready.</div>
          Next, check what you pay for the phones, iPads and MacBooks people swap in, then add your stock.
        </div>
      )}
      <h1 className="font-display text-2xl font-extrabold tracking-tight">Swap prices</h1>
      <p className="mt-1 text-sm text-muted">
        What you pay for a clean device. Customers only see models you price here.
      </p>
      {showMarketNote && (
        <div className="mt-4 rounded-3xl border border-lime/40 bg-lime/10 p-4 text-sm">
          <div className="font-semibold text-lime">These are starting market prices from {MARKET_PRICES_LABEL}</div>
          <p className="mt-1 text-xs text-muted">
            SwapDesk filled in what Nigerian shops commonly pay for each clean device, so your link works from day one. Change any price to what you really pay, then tap Save. Some figures are estimates.
          </p>
        </div>
      )}
      {filledCount > 0 && (
        <p role="status" className="mt-4 rounded-2xl border border-lime/40 bg-lime/10 px-4 py-3 text-sm">
          Added {MARKET_PRICES_LABEL} market prices for {filledCount} models and sizes. Your own prices stay as they were. Change any of them to what you pay, then tap Save.
        </p>
      )}
      {missing > 0 && <MarketFill missing={missing} />}
      <PriceMover />
      {/* Remount when prices change on the server, e.g. after moving them all by a percent. */}
      <RulesEditor key={JSON.stringify(shop.rules.values)} initial={shop.rules} initialQuery={q?.slice(0, 40) ?? ""} />
    </main>
  );
}
