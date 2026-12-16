import Link from "next/link";
import { notFound } from "next/navigation";
import { getStore } from "@/lib/store";
import { requireShop } from "@/lib/vendor";
import { deleteStock } from "../../../actions";
import { StockForm } from "../stock-form";

export default async function EditStockPage({ params }: { params: Promise<{ id: string }> }) {
  const shop = await requireShop();
  const item = await getStore().getStock((await params).id);
  if (!item || item.shopId !== shop.id) notFound();
  return (
    <main className="px-5 pt-6">
      <Link href="/vendor/stock" className="text-sm font-semibold text-muted">
        ← Stock
      </Link>
      <h1 className="mb-5 mt-2 font-display text-2xl font-extrabold tracking-tight">Edit phone</h1>
      <StockForm item={item} custom={shop.rules.customModels} />
      <form action={deleteStock} className="mt-3">
        <input type="hidden" name="id" value={item.id} />
        <button className="w-full rounded-full py-3 text-sm font-semibold text-warn">Remove from stock</button>
      </form>
    </main>
  );
}
