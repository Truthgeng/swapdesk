import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { PhoneArt } from "@/components/phone-art";
import { Chip, Footer, waLink, WhatsAppIcon } from "@/components/ui";
import { phoneTitle } from "@/lib/compare";
import { biometricName, deviceWord, getPhone } from "@/lib/phones";
import { formatNaira } from "@/lib/quote";
import { getStore } from "@/lib/store";
import { GRADE_LABELS, isExpired } from "@/lib/types";
import { Countdown } from "./countdown";
import { CopyLink } from "./copy-link";
import { siteUrl } from "@/lib/site";

type Props = { params: Promise<{ id: string }> };

async function load(id: string) {
  const store = getStore();
  const quote = await store.getQuote(id.toUpperCase());
  if (!quote) return null;
  const shop = await store.getShopById(quote.shopId);
  if (!shop) return null;
  return { quote, shop };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const d = await load((await params).id);
  if (!d) return { title: "Quote not found" };
  const { quote, shop } = d;
  const s = quote.snapshot;
  const title = `Swap quote ${quote.id}: ${formatNaira(Math.abs(quote.topUp))} ${quote.topUp >= 0 ? "top-up" : "back to you"}`;
  const description = `${phoneTitle(s.customerPhone.modelId, s.customerPhone.storageGb)} for ${phoneTitle(s.newPhone.modelId, s.newPhone.storageGb)} at ${shop.name}, ${shop.city}.`;
  return { title, description, openGraph: { title, description }, twitter: { card: "summary_large_image", title, description } };
}

const SCREEN = { perfect: "Perfect screen", scratches: "Scratches on screen", cracked: "Cracked screen", replaced: "Replaced screen" };
const BODY = { clean: "Clean body", dents: "Dents on body", cracked_back: "Cracked back" };

export default async function QuotePage({ params }: Props) {
  const d = await load((await params).id);
  if (!d) notFound();
  const { quote, shop } = d;
  const s = quote.snapshot;
  const r = s.result;
  const expired = isExpired(quote);
  const closed = quote.status === "done" || quote.status === "cancelled";
  const yours = phoneTitle(s.customerPhone.modelId, s.customerPhone.storageGb);
  const theirs = phoneTitle(s.newPhone.modelId, s.newPhone.storageGb);
  const site = await siteUrl();
  const link = `${site}/q/${quote.id}`;
  const message = `Hi ${shop.name}, I want to swap my ${yours} for the ${theirs} (${s.newPhone.colour}). My quote ${quote.id}: ${
    quote.topUp >= 0 ? `top-up ${formatNaira(quote.topUp)}` : `you pay me ${formatNaira(-quote.topUp)}`
  }. ${link}`;
  const yourModel = getPhone(s.customerPhone.modelId);
  const yourWord = yourModel ? deviceWord(yourModel) : "device";
  const phoneFacts = [
    s.customerPhone.batteryHealth != null ? `${s.customerPhone.batteryHealth}% battery` : "Battery not known",
    SCREEN[s.customerPhone.screen],
    BODY[s.customerPhone.body],
    `${yourModel ? biometricName(yourModel) : "Unlock"} ${s.customerPhone.biometricWorks ? "works" : "not working"}`,
    s.customerPhone.repaired ? "Repaired before" : "Never repaired",
    s.customerPhone.hasBox ? "With box" : "No box",
  ];

  return (
    <main className="mx-auto max-w-md pb-32">
      <header className="flex items-center justify-between px-5 pb-2 pt-5">
        <div>
          <div className="text-xs font-medium text-muted">Swap quote</div>
          <div className="num text-2xl font-extrabold">#{quote.id}</div>
        </div>
        {closed ? (
          <Chip tone="dark">{quote.status === "done" ? "Swap done" : "Cancelled"}</Chip>
        ) : expired ? (
          <Chip tone="warn">Expired</Chip>
        ) : quote.status === "came_in" ? (
          <Chip tone="brand">At the shop</Chip>
        ) : (
          <Chip tone="lime">
            Valid for <Countdown expiresAt={quote.expiresAt} />
          </Chip>
        )}
      </header>

      <section className={`mx-5 mt-3 overflow-hidden rounded-[2rem] ${expired || closed ? "bg-line opacity-80" : "glass"} text-ink`}>
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-4 pt-5">
          <div className="text-center">
            <PhoneArt modelId={s.customerPhone.modelId} colour="grey" className="mx-auto h-24" />
            <div className="mt-2 text-xs text-muted">Your {yourWord}</div>
            <div className="text-sm font-semibold leading-tight">{yours}</div>
          </div>
          <svg viewBox="0 0 24 24" className="size-6 text-lime" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
          <div className="text-center">
            <PhoneArt modelId={s.newPhone.modelId} colour={s.newPhone.colour} className="mx-auto h-24" />
            <div className="mt-2 text-xs text-muted">{GRADE_LABELS[s.newPhone.grade]}</div>
            <div className="text-sm font-semibold leading-tight">{theirs}</div>
          </div>
        </div>
        <div className="mx-3 mb-3 mt-5 rounded-3xl bg-lime px-5 py-4 text-night lime-glow">
          <div className="text-xs font-semibold">{quote.topUp >= 0 ? "You pay the shop" : "The shop pays you"}</div>
          <div className="num text-4xl font-extrabold">{formatNaira(Math.abs(quote.topUp))}</div>
          <div className="mt-1 text-xs">plus your {yours}</div>
        </div>
      </section>

      {expired && !closed && (
        <div className="mx-5 mt-3 rounded-2xl bg-warn-soft px-4 py-3 text-sm text-warn">
          This quote has expired and the price may have changed.{" "}
          <Link href={`/s/${shop.slug}`} className="font-semibold underline">
            Get a new quote
          </Link>
        </div>
      )}

      <section className="mt-6 px-5">
        <h2 className="mb-2 font-display text-base font-bold">Breakdown</h2>
        <div className="space-y-2 rounded-3xl glass p-4 text-sm">
          <Row label={`${yours}, clean`} value={formatNaira(r.cleanValue)} />
          {r.lines.map((l) => (
            <Row key={l.key} label={l.label} value={`${l.amount >= 0 ? "−" : "+"} ${formatNaira(Math.abs(l.amount))}`} muted />
          ))}
          <div className="border-t border-dashed border-line pt-2">
            <Row label={`Your ${yourWord}'s value`} value={formatNaira(r.tradeInValue)} bold />
          </div>
          <Row label={`${theirs} price`} value={formatNaira(r.newPrice)} />
          <div className="border-t border-line pt-2">
            <Row label={quote.topUp >= 0 ? "Top-up" : "Shop pays you"} value={formatNaira(Math.abs(quote.topUp))} bold />
          </div>
        </div>
        <ul className="mt-3 flex flex-wrap gap-1.5">
          {phoneFacts.map((f) => (
            <li key={f}>
              <Chip>{f}</Chip>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-muted">{r.notes.join(" ")} Prices were fixed when this quote was made.</p>
      </section>

      <section className="mt-6 px-5">
        <h2 className="mb-2 font-display text-base font-bold">Where to go</h2>
        <div className="rounded-3xl glass p-4 text-sm">
          <div className="font-semibold">{shop.name}</div>
          <div className="text-muted">{shop.address}</div>
          {shop.hours && <div className="text-muted">{shop.hours}</div>}
          {shop.mapUrl && (
            <a href={shop.mapUrl} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block font-semibold text-brand underline underline-offset-2">
              Open in Maps
            </a>
          )}
        </div>
        <CopyLink link={link} />
      </section>

      <Footer />

      {!closed && !expired && (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-paper/95 backdrop-blur">
          <div className="mx-auto max-w-md px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
            <a
              href={waLink(shop.whatsapp, message)}
              className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-brand font-semibold text-night transition active:scale-[0.98]"
            >
              <WhatsAppIcon /> Send quote to {shop.name}
            </a>
          </div>
        </div>
      )}
    </main>
  );
}

function Row({ label, value, muted, bold }: { label: string; value: string; muted?: boolean; bold?: boolean }) {
  return (
    <div className={`flex justify-between gap-4 ${bold ? "font-semibold" : ""}`}>
      <span className={muted ? "text-muted" : ""}>{label}</span>
      <span className={`num shrink-0 ${muted ? "text-warn" : ""}`}>{value}</span>
    </div>
  );
}
