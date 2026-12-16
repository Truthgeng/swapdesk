import Link from "next/link";
import { DEMO_SLUG } from "@/lib/demo";
import { batteryText, cameraText, deviceWord, storageLabel } from "@/lib/phones";
import { valueKey } from "@/lib/quote";
import { requireShop } from "@/lib/vendor";
import { removeCustomModel } from "../../actions";

export default async function ModelsPage({ searchParams }: { searchParams: Promise<{ removed?: string; inuse?: string }> }) {
  const shop = await requireShop();
  const { removed, inuse } = await searchParams;
  const models = (shop.rules.customModels ?? []).filter((m) => !m.hidden);
  const inUseName = inuse ? models.find((m) => m.id === inuse)?.name : undefined;
  const isDemo = shop.slug === DEMO_SLUG;

  return (
    <main className="px-5 pt-6">
      <Link href="/vendor/rules" className="text-sm font-semibold text-muted">
        ← Swap prices
      </Link>
      <div className="mt-2 flex items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-extrabold tracking-tight">Your own models</h1>
        {!isDemo && (
          <Link href="/vendor/models/new" className="shrink-0 rounded-full bg-lime px-4 py-2 text-sm font-semibold text-night">
            + Add model
          </Link>
        )}
      </div>
      <p className="mt-1 text-sm text-muted">
        Sell or take in a gadget that isn&apos;t on the list? Add it with its specs. Only your shop sees it, and you can list it in stock, price it for swaps and let customers pick it as their own device.
      </p>
      {isDemo && (
        <p className="mt-4 rounded-2xl border border-line bg-card px-4 py-3 text-sm text-muted">
          The sample shop can&apos;t add models. <Link href="/start" className="font-semibold text-lime">Make your own shop</Link> to try it.
        </p>
      )}
      {removed && (
        <p role="status" className="mt-4 rounded-2xl border border-lime/40 bg-lime/10 px-4 py-3 text-sm">
          Removed. Quotes you already sent still show it.
        </p>
      )}
      {inUseName && (
        <p role="alert" className="mt-4 rounded-2xl bg-warn-soft px-4 py-3 text-sm font-medium text-warn">
          {inUseName} is still in your stock. Delete that stock item first, then remove the model.
        </p>
      )}

      {models.length === 0 ? (
        <div className="mt-4 rounded-3xl border border-dashed border-line p-8 text-center text-sm text-muted">
          No models of your own yet. Add one when a customer brings a gadget you can&apos;t find, like a Nothing Phone, an Oppo or a Lenovo tablet.
        </div>
      ) : (
        <ul className="mt-4 space-y-2">
          {models.map((m) => {
            const priced = m.storages.filter((g) => shop.rules.values[valueKey(m.id, g)] > 0).length;
            return (
              <li key={m.id} className="rounded-3xl glass p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="truncate font-semibold">{m.name}</div>
                    <div className="mt-0.5 text-xs text-muted">
                      {deviceWord(m).replace(/^./, (c) => c.toUpperCase())} · {m.storages.map(storageLabel).join(", ")}
                      {m.chip ? ` · ${m.chip}` : ""}
                      {m.mainCameraMp ? ` · ${cameraText(m)}` : ""}
                      {m.batteryMah || m.batteryWh ? ` · ${batteryText(m)}` : ""}
                    </div>
                    <div className={`mt-1 text-xs font-semibold ${priced ? "text-lime" : "text-warn"}`}>
                      {priced ? `Swap price set for ${priced} of ${m.storages.length} sizes` : "No swap price yet, so customers can't pick it"}
                    </div>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Link href={`/vendor/rules?q=${encodeURIComponent(m.name)}`} className="rounded-full bg-lime px-3.5 py-2 text-sm font-semibold text-night">
                    {priced ? "Edit price" : "Set price"}
                  </Link>
                  <Link href={`/vendor/stock/new?model=${encodeURIComponent(m.id)}`} className="rounded-full border border-line bg-card px-3.5 py-2 text-sm font-semibold">
                    Add to stock
                  </Link>
                  <Link href={`/vendor/models/new?id=${encodeURIComponent(m.id)}`} className="rounded-full border border-line bg-card px-3.5 py-2 text-sm font-semibold">
                    Edit
                  </Link>
                  <form action={removeCustomModel}>
                    <input type="hidden" name="id" value={m.id} />
                    <button type="submit" className="rounded-full px-3.5 py-2 text-sm font-semibold text-muted">
                      Remove
                    </button>
                  </form>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
