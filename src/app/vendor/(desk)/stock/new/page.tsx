import Link from "next/link";
import { StockForm } from "../stock-form";

export default function NewStockPage() {
  return (
    <main className="px-5 pt-6">
      <Link href="/vendor/stock" className="text-sm font-semibold text-muted">
        ← Stock
      </Link>
      <h1 className="mb-5 mt-2 font-display text-2xl font-extrabold tracking-tight">Add a phone</h1>
      <StockForm />
    </main>
  );
}
