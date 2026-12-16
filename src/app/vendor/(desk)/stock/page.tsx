import Link from "next/link";
import { StockImage } from "@/components/stock-image";
import { Chip } from "@/components/ui";
import { getPhone, storageLabel } from "@/lib/phones";
import { formatNaira } from "@/lib/quote";
import { getStore } from "@/lib/store";
import { GRADE_LABELS } from "@/lib/types";
import { requireShop } from "@/lib/vendor";
import { setStockStatus } from "../../actions";
import { ShareCard } from "@/components/share-card";
import { PriceMover } from "../rules/price-mover";
import { siteUrl } from "@/lib/site";

export default async function StockPage() {
  const shop = await requireShop();
  const stock = await getStore().listStock(shop.id, { includeSold: true });
  const available = stock.filter((s) => s.status === "available");
  const sold = stock.filter((s) => s.status === "sold");
  const origin = await siteUrl();

  return (
    <main className="px-5 pt-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-extrabold tracking-tight">Stock</h1>
        <Link href="/vendor/stock/new" className="rounded-full bg-lime px-4 py-2 text-sm font-semibold text-night">
          + Add item
        </Link>
      </div>
      <p className="mt-1 text-sm text-muted">
        {available.length} on your shop page. Tap Share to post an item to your WhatsApp status.{" "}
        <Link href="/vendor/models" className="font-semibold text-lime">
          Gadget not on the list? Add your own model
        </Link>
      </p>
      {available.length > 0 && (
        <div className="mt-3">
          <PriceMover showTarget={false} defaultTarget="stock" />
        </div>
      )}

      {stock.length === 0 && (
        <div className="mt-4 rounded-3xl border border-dashed border-line p-8 text-center text-sm text-muted">
          Add the phones, iPads and MacBooks you have now. Customers pick from these.
        </div>
      )}

      {[
        ["", available],
        ["Sold", sold],
      ].map(([title, items]) =>
        (items as typeof stock).length === 0 ? null : (
          <section key={String(title)} className="mt-4">
            {title && <h2 className="mb-2 mt-6 font-display text-base font-bold text-muted">{title as string}</h2>}
            <ul className="space-y-2">
              {(items as typeof stock).map((item) => {
                const m = getPhone(item.modelId);
                return (
                  <li key={item.id} className={`flex items-center gap-3 rounded-3xl glass p-3 ${item.status === "sold" ? "opacity-60" : ""}`}>
                    <Link href={`/vendor/stock/${item.id}`} className="flex min-w-0 flex-1 items-center gap-3">
                      <div className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-2xl tile">
                        <StockImage modelId={item.modelId} colour={item.colour} photoUrl={item.photoUrl} alt="" artClassName="h-11" photoClassName="size-14 rounded-2xl object-cover" decorative />
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold">
                          {m?.name} {storageLabel(item.storageGb)}
                        </div>
                        <div className="mt-0.5 flex items-center gap-1.5 text-xs text-muted">
                          <Chip tone={item.grade === "new" ? "lime" : "plain"}>{GRADE_LABELS[item.grade]}</Chip>
                          {item.colour && <span className="truncate">{item.colour}</span>}
                        </div>
                        <div className="num mt-1 text-sm font-bold">{formatNaira(item.price)}</div>
                      </div>
                    </Link>
                    <div className="flex shrink-0 flex-col items-end gap-1.5">
                    {item.status === "available" && (
                      <ShareCard
                        cardUrl={`/s/${shop.slug}/${item.id}/card`}
                        pageUrl={`${origin}/s/${shop.slug}/${item.id}`}
                        title={`${m?.name ?? "Item"} ${storageLabel(item.storageGb)} at ${shop.name}`}
                        className="flex items-center gap-1 rounded-full bg-lime px-3 py-1.5 text-xs font-semibold text-night disabled:opacity-60"
                      />
                    )}
                    <form action={setStockStatus}>
                      <input type="hidden" name="id" value={item.id} />
                      <input type="hidden" name="status" value={item.status === "sold" ? "available" : "sold"} />
                      <button className="rounded-full border border-line px-3 py-1.5 text-xs font-semibold">
                        {item.status === "sold" ? "Put back" : "Mark sold"}
                      </button>
                    </form>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ),
      )}
    </main>
  );
}
