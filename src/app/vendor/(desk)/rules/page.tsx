import { requireShop } from "@/lib/vendor";
import { RulesEditor } from "./rules-editor";

export default async function RulesPage({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  const shop = await requireShop();
  const { welcome } = await searchParams;
  return (
    <main className="px-5 pt-6">
      {welcome && (
        <div className="mb-5 glass rounded-3xl p-4 text-sm text-muted">
          <div className="font-display text-lg font-bold text-lime">Your shop is ready.</div>
          Next, set what you pay for the phones, iPads and MacBooks people swap in, then add your stock.
        </div>
      )}
      <h1 className="font-display text-2xl font-extrabold tracking-tight">Swap prices</h1>
      <p className="mt-1 text-sm text-muted">
        What you pay for a clean device. Customers only see models you price here.
      </p>
      <RulesEditor initial={shop.rules} />
    </main>
  );
}
