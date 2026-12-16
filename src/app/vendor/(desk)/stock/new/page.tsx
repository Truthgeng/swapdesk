import Link from "next/link";
import { requireShop } from "@/lib/vendor";
import { StockForm } from "../stock-form";

export default async function NewStockPage({ searchParams }: { searchParams: Promise<{ model?: string }> }) {
  const shop = await requireShop();
  const { model } = await searchParams;
  return (
    <main className="px-5 pt-6">
      <Link href="/vendor/stock" className="text-sm font-semibold text-muted">
        ← Stock
      </Link>
      <h1 className="mb-5 mt-2 font-display text-2xl font-extrabold tracking-tight">Add a gadget</h1>
      <StockForm custom={shop.rules.customModels} startModel={model?.slice(0, 80)} />
    </main>
  );
}
