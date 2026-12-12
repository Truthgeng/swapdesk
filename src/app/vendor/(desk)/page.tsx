import Link from "next/link";
import { PhoneArt } from "@/components/phone-art";
import { Chip } from "@/components/ui";
import { getPhone, storageLabel } from "@/lib/phones";
import { formatNaira } from "@/lib/quote";
import { getStore } from "@/lib/store";
import { isExpired, type Quote, type QuoteStatus } from "@/lib/types";
import { requireShop } from "@/lib/vendor";
import { setQuoteStatus } from "../actions";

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
          primary ? "bg-ink text-white" : "border border-line bg-card text-ink"
        }`}
      >
        {children}
      </button>
    </form>
  );
}

export default async function QuotesPage({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  const shop = await requireShop();
  const { show } = await searchParams;
  const all = await getStore().listQuotes(shop.id);
  const state = (q: Quote) => (isExpired(q) ? "expired" : q.status);
  const open = all.filter((q) => state(q) === "sent" || state(q) === "came_in");
  const list = show === "all" ? all : open;
  const done = all.filter((q) => q.status === "done");
  const topUps = done.reduce((s, q) => s + Math.max(0, q.topUp), 0);

  return (
    <main className="px-5 pt-6">
      <h1 className="font-display text-2xl font-extrabold tracking-tight">Swap quotes</h1>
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

      <div className="mt-6 flex gap-2 text-sm">
        <Link href="/vendor" className={`rounded-full px-3.5 py-1.5 font-semibold ${show !== "all" ? "bg-ink text-white" : "border border-line"}`}>
          Open
        </Link>
        <Link href="/vendor?show=all" className={`rounded-full px-3.5 py-1.5 font-semibold ${show === "all" ? "bg-ink text-white" : "border border-line"}`}>
          All
        </Link>
      </div>

      {list.length === 0 ? (
        <div className="mt-4 rounded-3xl border border-dashed border-line p-8 text-center text-sm text-muted">
          {show === "all" ? "No quotes yet." : "No open quotes."} Share your shop link in your bio and on your WhatsApp status:
          <div className="mt-2 break-all font-semibold text-ink">/s/{shop.slug}</div>
        </div>
      ) : (
        <ul className="mt-4 space-y-3">
          {list.map((q) => {
            const s = state(q);
            const mine = getPhone(q.snapshot.customerPhone.modelId);
            const want = getPhone(q.snapshot.newPhone.modelId);
            return (
              <li key={q.id} className="rounded-3xl border border-line bg-card p-4">
                <div className="flex items-start gap-3">
                  <div className="flex shrink-0 items-end">
                    <PhoneArt modelId={q.snapshot.customerPhone.modelId} colour="" className="h-12" decorative />
                    <PhoneArt modelId={q.snapshot.newPhone.modelId} colour={q.snapshot.newPhone.colour} className="-ml-2 h-14" decorative />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <Link href={`/q/${q.id}`} className="num text-sm font-bold underline-offset-2 hover:underline">
                        #{q.id}
                      </Link>
                      <Chip tone={s === "came_in" ? "lime" : s === "done" ? "brand" : s === "sent" ? "plain" : "warn"}>{LABEL[s]}</Chip>
                    </div>
                    <div className="mt-1 truncate text-sm">
                      {q.customerName || "Customer"}: {mine?.name} {storageLabel(q.snapshot.customerPhone.storageGb)} for {want?.name}
                    </div>
                    <div className="mt-0.5 flex items-baseline justify-between text-xs text-muted">
                      <span>{ago(q.createdAt)}</span>
                      <span className="num text-base font-bold text-ink">
                        {q.topUp >= 0 ? formatNaira(q.topUp) : `You pay ${formatNaira(-q.topUp)}`}
                      </span>
                    </div>
                  </div>
                </div>
                {(s === "sent" || s === "came_in") && (
                  <div className="mt-3 flex flex-wrap justify-end gap-2 border-t border-line pt-3">
                    <StatusButton q={q} status="cancelled">Cancel</StatusButton>
                    {s === "sent" && <StatusButton q={q} status="came_in">Customer is here</StatusButton>}
                    <StatusButton q={q} status="done" primary>
                      Swap done
                    </StatusButton>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
