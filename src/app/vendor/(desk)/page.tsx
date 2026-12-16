import Link from "next/link";
import { PhoneArt } from "@/components/phone-art";
import { Chip } from "@/components/ui";
import { getPhone, storageLabel } from "@/lib/phones";
import { formatNaira } from "@/lib/quote";
import { getStore } from "@/lib/store";
import { isExpired, quoteKind, type DemandAsk, type Quote, type QuoteStatus } from "@/lib/types";
import { idLabel } from "@/lib/imei";
import { requireShop } from "@/lib/vendor";
import { setQuoteStatus } from "../actions";
import { siteUrl } from "@/lib/site";
import { GetStarted } from "./get-started";

const LABEL: Record<QuoteStatus | "expired", string> = {
  sent: "Waiting",
  came_in: "Came in",
  done: "Swapped",
  cancelled: "Cancelled",
  expired: "Expired",
};

function ago(iso: string) {
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  return `${Math.round(h / 24)} d ago`;
}

function StatusButton({ q, status, children, primary }: { q: Quote; status: QuoteStatus; children: React.ReactNode; primary?: boolean }) {
  return (
    <form action={setQuoteStatus}>
      <input type="hidden" name="id" value={q.id} />
      <input type="hidden" name="status" value={status} />
      <button
        className={`rounded-full px-3.5 py-2 text-xs font-semibold transition active:scale-95 ${
          primary ? "bg-lime text-night" : "border border-line bg-card text-ink"
        }`}
      >
        {children}
      </button>
    </form>
  );
}

function DoneButton({ q, show, error }: { q: Quote; show?: string; error: boolean }) {
  const np = q.snapshot.newPhone;
  if (quoteKind(q) === "sell" || !np) {
    return (
      <StatusButton q={q} status="done" primary>
        Bought it
      </StatusButton>
    );
  }
  const label = idLabel(getPhone(np.modelId));
  return (
    <details className="group open:basis-full" open={error}>
      <summary className="cursor-pointer list-none rounded-full bg-lime px-3.5 py-2 text-xs font-semibold text-night group-open:hidden">Swap done</summary>
      <form action={setQuoteStatus} className="space-y-2">
        <input type="hidden" name="id" value={q.id} />
        <input type="hidden" name="status" value="done" />
        <input type="hidden" name="show" value={show ?? ""} />
        <label className="block text-xs font-medium text-muted" htmlFor={`imei-${q.id}`}>
          {label} of the {getPhone(np.modelId)?.name} they take home (optional, for the receipt)
        </label>
        <input
          id={`imei-${q.id}`}
          name="newImei"
          autoComplete="off"
          inputMode={label === "IMEI" ? "numeric" : "text"}
          className="num h-11 w-full rounded-2xl border border-line bg-card px-3 text-sm outline-none focus:border-ink"
          placeholder={label === "IMEI" ? "15 digits" : "Serial number"}
        />
        {error && <p className="text-xs text-warn">That {label} doesn&apos;t look right. Check it, or leave it empty.</p>}
        <button className="h-11 w-full rounded-2xl bg-lime text-sm font-semibold text-night">Confirm swap done</button>
      </form>
    </details>
  );
}

const daysAgo = (n: number) => Date.now() - n * 86_400_000;

// The last 7 days: quotes sent, how many became swaps, and what customers asked for most.
function Week({ quotes }: { quotes: Quote[] }) {
  const since = daysAgo(7);
  const week = quotes.filter((q) => new Date(q.createdAt).getTime() >= since);
  const swapped = week.filter((q) => q.status === "done").length;
  const rate = week.length ? Math.round((swapped / week.length) * 100) : 0;
  const counts = new Map<string, { name: string; n: number }>();
  for (const q of week) {
    const np = q.snapshot.newPhone;
    if (!np) continue;
    const name = `${getPhone(np.modelId)?.name ?? np.modelId} ${storageLabel(np.storageGb)}`;
    const c = counts.get(name);
    if (c) c.n++;
    else counts.set(name, { name, n: 1 });
  }
  const top = [...counts.values()].sort((a, b) => b.n - a.n).slice(0, 3);
  return (
    <section className="mt-3 rounded-3xl glass p-4" aria-label="This week">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="font-display text-base font-bold">This week</h2>
        <span className="text-xs text-muted">Last 7 days</span>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2 text-center">
        <div>
          <div className="num text-2xl font-extrabold">{week.length}</div>
          <div className="text-[11px] text-muted">{week.length === 1 ? "quote" : "quotes"}</div>
        </div>
        <div>
          <div className="num text-2xl font-extrabold text-lime">{swapped}</div>
          <div className="text-[11px] text-muted">became deals</div>
        </div>
        <div>
          <div className="num text-2xl font-extrabold">{rate}%</div>
          <div className="text-[11px] text-muted">closed</div>
        </div>
      </div>
      {top.length > 0 ? (
        <div className="mt-4 border-t border-line pt-3">
          <div className="text-xs font-medium text-muted">Most asked for</div>
          <ol className="mt-2 space-y-1.5">
            {top.map((t, i) => (
              <li key={t.name} className="flex items-center gap-2 text-sm">
                <span className="num w-4 shrink-0 text-xs text-muted">{i + 1}</span>
                <span className="min-w-0 flex-1 truncate font-medium">{t.name}</span>
                <span className="num shrink-0 text-xs text-muted">
                  {t.n} {t.n === 1 ? "quote" : "quotes"}
                </span>
              </li>
            ))}
          </ol>
        </div>
      ) : (
        <p className="mt-3 border-t border-line pt-3 text-xs text-muted">No swap quotes this week yet. The gadgets customers ask for most will show here.</p>
      )}
    </section>
  );
}

// Models customers wanted to bring in that the shop has no price for, most asked first.
function Demand({ asks }: { asks: DemandAsk[] }) {
  const since = daysAgo(30);
  const counts = new Map<string, { label: string; n: number; last: string; modelName: string; listed: boolean }>();
  for (const a of asks) {
    if (new Date(a.createdAt).getTime() < since) continue;
    const m = a.modelId ? getPhone(a.modelId) : undefined;
    const label = m ? `${m.name}${a.storageGb ? ` ${storageLabel(a.storageGb)}` : ""}` : a.text;
    const key = label.toLowerCase();
    const c = counts.get(key);
    if (c) c.n++;
    else counts.set(key, { label, n: 1, last: a.createdAt, modelName: m?.name ?? a.text, listed: Boolean(m) });
  }
  const top = [...counts.values()].sort((a, b) => b.n - a.n || b.last.localeCompare(a.last)).slice(0, 8);
  if (top.length === 0) return null;
  return (
    <section className="mt-8">
      <h2 className="font-display text-lg font-bold">Customers asked about</h2>
      <p className="text-xs text-muted">Models people wanted to bring in this month that you have no price for. One that isn&apos;t on the list can be added as your own model.</p>
      <ul className="mt-3 divide-y divide-line overflow-hidden rounded-3xl glass">
        {top.map((c) => (
          <li key={c.label} className="flex items-center gap-3 px-4 py-3 text-sm">
            <span className="num grid size-8 shrink-0 place-items-center rounded-full bg-lime/15 text-xs font-bold text-lime">{c.n}×</span>
            <div className="min-w-0 flex-1">
              <div className="truncate font-medium">{c.label}</div>
              <div className="text-xs text-muted">Last asked {ago(c.last)}</div>
            </div>
            {c.listed ? (
              <Link href={`/vendor/rules?q=${encodeURIComponent(c.modelName)}`} className="shrink-0 rounded-full border border-line bg-card px-3 py-1.5 text-xs font-semibold">
                Add price
              </Link>
            ) : (
              // Typed in by the customer: not on the list, so add it as the shop's own model first.
              <Link href={`/vendor/models/new?name=${encodeURIComponent(c.modelName)}`} className="shrink-0 rounded-full border border-line bg-card px-3 py-1.5 text-xs font-semibold">
                Add model
              </Link>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

export default async function QuotesPage({ searchParams }: { searchParams: Promise<{ show?: string; imeiError?: string }> }) {
  const shop = await requireShop();
  const { show, imeiError } = await searchParams;
  const [all, asks, stock, base] = await Promise.all([
    getStore().listQuotes(shop.id),
    getStore().listDemand(shop.id),
    getStore().listStock(shop.id, { includeSold: true }),
    siteUrl(),
  ]);
  const state = (q: Quote) => (isExpired(q) ? "expired" : q.status);
  const open = all.filter((q) => state(q) === "sent" || state(q) === "came_in");
  const list = show === "all" ? all : open;
  const done = all.filter((q) => q.status === "done");
  const topUps = done.reduce((s, q) => s + Math.max(0, q.topUp), 0);

  return (
    <main className="px-5 pt-6">
      <h1 className="font-display text-2xl font-extrabold tracking-tight">Swap quotes</h1>
      <GetStarted shop={shop} stockCount={stock.length} hasCustomers={all.length > 0 || asks.length > 0} link={`${base}/s/${shop.slug}`} />
      <div className="mt-4 grid grid-cols-3 gap-2">
        {[
          ["Open", String(open.length)],
          ["Swapped", String(done.length)],
          ["Top-ups", formatNaira(topUps)],
        ].map(([k, v]) => (
          <div key={k} className="rounded-2xl border border-line bg-card px-3 py-3">
            <div className="text-[11px] font-medium text-muted">{k}</div>
            <div className="num mt-0.5 truncate text-base font-bold">{v}</div>
          </div>
        ))}
      </div>
      <Week quotes={all} />

      <div className="mt-6 flex gap-2 text-sm">
        <Link href="/vendor" className={`rounded-full px-3.5 py-1.5 font-semibold ${show !== "all" ? "bg-lime text-night" : "border border-line"}`}>
          Open
        </Link>
        <Link href="/vendor?show=all" className={`rounded-full px-3.5 py-1.5 font-semibold ${show === "all" ? "bg-lime text-night" : "border border-line"}`}>
          All
        </Link>
      </div>

      {list.length === 0 ? (
        <div className="mt-4 rounded-3xl border border-dashed border-line p-8 text-center text-sm text-muted">
          {show === "all" ? "No quotes yet." : "No open quotes."} Share your shop link in your bio and status, or print the QR poster for your counter:
          <div className="mt-2 break-all font-semibold text-ink">/s/{shop.slug}</div>
        </div>
      ) : (
        <ul className="mt-4 space-y-3">
          {list.map((q) => {
            const s = state(q);
            const np = q.snapshot.newPhone;
            const mine = getPhone(q.snapshot.customerPhone.modelId);
            const want = np ? getPhone(np.modelId) : undefined;
            return (
              <li key={q.id} className="rounded-3xl glass p-4">
                <div className="flex items-start gap-3">
                  <div className="flex shrink-0 items-end">
                    <PhoneArt modelId={q.snapshot.customerPhone.modelId} colour="" className="h-12" decorative />
                    {np && <PhoneArt modelId={np.modelId} colour={np.colour} className="-ml-2 h-14" decorative />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <Link href={`/q/${q.id}`} className="num text-sm font-bold underline-offset-2 hover:underline">
                        #{q.id}
                      </Link>
                      <span className="flex items-center gap-1.5">
                        {!np && <Chip tone="plain">Cash</Chip>}
                        <Chip tone={s === "came_in" ? "lime" : s === "done" ? "brand" : s === "sent" ? "plain" : "warn"}>{!np && s === "done" ? "Bought" : LABEL[s]}</Chip>
                      </span>
                    </div>
                    <div className="mt-1 truncate text-sm">
                      {q.customerName || "Customer"}: {mine?.name} {storageLabel(q.snapshot.customerPhone.storageGb)}
                      {want ? ` for ${want.name}` : ", selling"}
                    </div>
                    <div className="mt-0.5 flex items-baseline justify-between text-xs text-muted">
                      <span>{ago(q.createdAt)}</span>
                      <span className="num text-base font-bold text-ink">
                        {q.topUp >= 0 ? formatNaira(q.topUp) : `You pay ${formatNaira(-q.topUp)}`}
                      </span>
                    </div>
                    {((q.snapshot.photos ?? 0) > 0 || q.snapshot.customerPhone.imei || s === "done") && (
                      <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs">
                        {(q.snapshot.photos ?? 0) > 0 && (
                          <Link href={`/q/${q.id}`} className="font-medium text-brand underline-offset-2 hover:underline">
                            {q.snapshot.photos} {q.snapshot.photos === 1 ? "photo" : "photos"}
                          </Link>
                        )}
                        {q.snapshot.customerPhone.imei && <span className="num text-muted">{idLabel(mine)} {q.snapshot.customerPhone.imei}</span>}
                        {s === "done" && (
                          <Link href={`/q/${q.id}/receipt`} className="font-medium text-brand underline-offset-2 hover:underline">
                            Receipt
                          </Link>
                        )}
                      </div>
                    )}
                  </div>
                </div>
                {(s === "sent" || s === "came_in") && (
                  <div className="mt-3 flex flex-wrap justify-end gap-2 border-t border-line pt-3">
                    <StatusButton q={q} status="cancelled">Cancel</StatusButton>
                    {s === "sent" && <StatusButton q={q} status="came_in">Customer is here</StatusButton>}
                    <DoneButton q={q} show={show} error={imeiError === q.id} />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <Demand asks={asks} />
    </main>
  );
}
