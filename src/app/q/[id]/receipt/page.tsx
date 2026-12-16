import { ShopLogo } from "@/components/ui";
import Link from "next/link";
import { shopLogo } from "@/lib/logo";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { LogoMark } from "@/components/logo";
import { APP_NAME } from "@/lib/brand";
import { phoneTitle } from "@/lib/compare";
import { idLabel } from "@/lib/imei";
import { getPhone } from "@/lib/phones";
import { formatNaira } from "@/lib/quote";
import { getStore } from "@/lib/store";
import { GRADE_LABELS, quoteKind } from "@/lib/types";
import { PrintButton } from "./print-button";

type Props = { params: Promise<{ id: string }> };

export const metadata: Metadata = { title: "Receipt", robots: { index: false } };

const when = (iso: string) =>
  new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Lagos" }).format(new Date(iso));

function Row({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return (
    <div className="flex justify-between gap-4 py-1.5">
      <dt className="text-neutral-500">{k}</dt>
      <dd className={`num text-right ${strong ? "font-bold text-neutral-950" : "font-medium text-neutral-800"}`}>{v}</dd>
    </div>
  );
}

// A record of the finished swap or sale: both devices with their IMEI or serial, and the money.
export default async function ReceiptPage({ params }: Props) {
  const id = (await params).id.toUpperCase();
  const store = getStore();
  const quote = await store.getQuote(id);
  if (!quote || quote.status !== "done") notFound();
  const shop = await store.getShopById(quote.shopId);
  if (!shop) notFound();
  const s = quote.snapshot;
  const sell = quoteKind(quote) === "sell" || !s.newPhone;
  const np = s.newPhone;
  const cp = s.customerPhone;
  const theirModel = getPhone(cp.modelId);
  const newModel = np ? getPhone(np.modelId) : undefined;
  const doneAt = s.receipt?.doneAt ?? quote.createdAt;

  return (
    <main className="mx-auto max-w-md px-5 pb-16 pt-6 print:max-w-none print:p-0">
      <div className="mb-4 flex items-center justify-between print:hidden">
        <Link href={`/q/${quote.id}`} className="text-sm font-medium text-muted underline-offset-2 hover:underline">
          Back to the quote
        </Link>
      </div>

      <article className="rounded-[1.75rem] bg-[#f6f7f2] p-6 text-sm text-neutral-800 shadow-2xl print:rounded-none print:shadow-none">
        <header className="flex items-start justify-between gap-4 border-b border-dashed border-neutral-300 pb-4">
          <div className="flex items-center gap-3">
            <ShopLogo name={shop.name} logo={shopLogo(shop)} className="size-11 text-sm" />
            <div>
              <div className="font-display text-xl font-extrabold text-neutral-950">{shop.name}</div>
              <div className="text-xs text-neutral-500">{[shop.address, shop.city].filter(Boolean).join(", ")}</div>
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs font-semibold uppercase tracking-wide text-neutral-500">{sell ? "Sale receipt" : "Swap receipt"}</div>
            <div className="num text-lg font-extrabold text-neutral-950">#{quote.id}</div>
          </div>
        </header>

        <dl className="border-b border-dashed border-neutral-300 py-3">
          <Row k="Date" v={when(doneAt)} />
          {quote.customerName && <Row k="Customer" v={quote.customerName} />}
        </dl>

        <section className="border-b border-dashed border-neutral-300 py-3">
          <h2 className="mb-1 text-xs font-semibold uppercase tracking-wide text-neutral-500">{sell ? "Device sold to the shop" : "Device the customer brought in"}</h2>
          <dl>
            <Row k="Model" v={phoneTitle(cp.modelId, cp.storageGb)} />
            <Row k={idLabel(theirModel)} v={cp.imei ?? "Not recorded"} />
            <Row k="Value" v={formatNaira(s.result.tradeInValue)} />
          </dl>
        </section>

        {np && (
          <section className="border-b border-dashed border-neutral-300 py-3">
            <h2 className="mb-1 text-xs font-semibold uppercase tracking-wide text-neutral-500">Device the customer took home</h2>
            <dl>
              <Row k="Model" v={phoneTitle(np.modelId, np.storageGb)} />
              <Row k="Colour and grade" v={`${np.colour || "Not given"}, ${GRADE_LABELS[np.grade]}`} />
              <Row k={idLabel(newModel)} v={s.receipt?.newImei ?? "Not recorded"} />
              <Row k="Price" v={formatNaira(np.price)} />
            </dl>
          </section>
        )}

        <dl className="py-3 text-base">
          <Row k={quote.topUp >= 0 ? "Top-up paid by the customer" : "Paid to the customer"} v={formatNaira(Math.abs(quote.topUp))} strong />
        </dl>

        <p className="mt-2 text-xs leading-relaxed text-neutral-500">
          Based on quote #{quote.id}, made {when(quote.createdAt)}. Keep this receipt as a record of {sell ? "the sale" : "the swap"} and of each
          device&apos;s {idLabel(theirModel) === "IMEI" ? "IMEI" : "serial number"}.
        </p>
        <footer className="mt-5 flex items-center justify-center gap-1.5 text-xs text-neutral-500">
          Made with <LogoMark className="size-4" tile={false} /> <span className="font-semibold text-neutral-800">{APP_NAME}</span>
        </footer>
      </article>

      <div className="mt-5 flex gap-2 print:hidden">
        <PrintButton label="Print or save as PDF" />
      </div>
    </main>
  );
}
