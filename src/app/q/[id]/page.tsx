import Link from "next/link";
import { shopLogo } from "@/lib/logo";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { PhoneArt } from "@/components/phone-art";
import { Chip, Footer, ShopLogo, waLink, WhatsAppIcon } from "@/components/ui";
import { phoneTitle } from "@/lib/compare";
import { biometricName, deviceWord, getPhone } from "@/lib/phones";
import { formatNaira } from "@/lib/quote";
import { getStore } from "@/lib/store";
import { GRADE_LABELS, isExpired } from "@/lib/types";
import { Countdown } from "./countdown";
import { CopyLink } from "./copy-link";
import { siteUrl } from "@/lib/site";
import { LangToggle } from "@/components/lang-toggle";
import { getLang } from "@/lib/lang";
import { dict, localNotes } from "@/lib/i18n";
import { idLabel } from "@/lib/imei";
import { quoteKind } from "@/lib/types";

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
  const yours = phoneTitle(s.customerPhone.modelId, s.customerPhone.storageGb);
  const title = s.newPhone
    ? `Swap quote ${quote.id}: ${formatNaira(Math.abs(quote.topUp))} ${quote.topUp >= 0 ? "top-up" : "back to you"}`
    : `Cash offer ${quote.id}: ${formatNaira(-quote.topUp)} for a ${yours}`;
  const description = s.newPhone
    ? `${yours} for ${phoneTitle(s.newPhone.modelId, s.newPhone.storageGb)} at ${shop.name}, ${shop.city}.`
    : `${shop.name}, ${shop.city} buys this ${yours} for cash.`;
  return { title, description, openGraph: { title, description }, twitter: { card: "summary_large_image", title, description } };
}

export default async function QuotePage({ params }: Props) {
  const d = await load((await params).id);
  if (!d) notFound();
  const { quote, shop } = d;
  const lang = await getLang();
  const t = dict(lang);
  const s = quote.snapshot;
  const r = s.result;
  const sell = quoteKind(quote) === "sell" || !s.newPhone;
  const np = s.newPhone;
  const expired = isExpired(quote);
  const closed = quote.status === "done" || quote.status === "cancelled";
  const yours = phoneTitle(s.customerPhone.modelId, s.customerPhone.storageGb);
  const theirs = np ? phoneTitle(np.modelId, np.storageGb) : "";
  const site = await siteUrl();
  const link = `${site}/q/${quote.id}`;
  const message = np
    ? `Hi ${shop.name}, I want to swap my ${yours} for the ${theirs} (${np.colour}). My quote ${quote.id}: ${
        quote.topUp >= 0 ? `top-up ${formatNaira(quote.topUp)}` : `you pay me ${formatNaira(-quote.topUp)}`
      }. ${link}`
    : `Hi ${shop.name}, I want to sell my ${yours}. Your cash offer ${quote.id}: ${formatNaira(-quote.topUp)}. ${link}`;
  const yourModel = getPhone(s.customerPhone.modelId);
  const yourWord = yourModel ? deviceWord(yourModel) : "device";
  const f = t.facts;
  const phoneFacts = [
    s.customerPhone.batteryHealth != null ? t.battery(s.customerPhone.batteryHealth) : f.batteryUnknown,
    f.screen[s.customerPhone.screen],
    f.body[s.customerPhone.body],
    (s.customerPhone.biometricWorks ? f.works : f.broken)(yourModel ? biometricName(yourModel) : "Unlock"),
    s.customerPhone.repaired ? f.repaired : f.neverRepaired,
    s.customerPhone.hasBox ? f.box : f.noBox,
    ...(s.customerPhone.imei ? [`${idLabel(yourModel)} ${s.customerPhone.imei}`] : []),
  ];
  const lineLabel = (l: { key: string; label: string }) => t.lines?.[l.key as keyof NonNullable<typeof t.lines>] ?? l.label;
  const photoCount = Math.min(3, s.photos ?? 0);

  return (
    <main className="mx-auto max-w-md pb-32">
      <header className="flex items-center justify-between px-5 pb-2 pt-5">
        <div>
          <div className="text-xs font-medium text-muted">{sell ? t.cashOffer : t.swapQuote}</div>
          <div className="num text-2xl font-extrabold">#{quote.id}</div>
        </div>
        <div className="flex flex-col items-end gap-2">
          <LangToggle lang={lang} />
          {closed ? (
            <Chip tone="dark">{quote.status === "done" ? (sell ? t.sale : t.swapDone) : t.cancelled}</Chip>
          ) : expired ? (
            <Chip tone="warn">{t.expired}</Chip>
          ) : quote.status === "came_in" ? (
            <Chip tone="brand">{t.atShop}</Chip>
          ) : (
            <Chip tone="lime">
              {t.validFor} <Countdown expiresAt={quote.expiresAt} />
            </Chip>
          )}
        </div>
      </header>

      <section className={`mx-5 mt-3 overflow-hidden rounded-[2rem] ${expired || closed ? "bg-line opacity-80" : "glass"} text-ink`}>
        {np ? (
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-4 pt-5">
            <div className="text-center">
              <PhoneArt modelId={s.customerPhone.modelId} colour="grey" className="mx-auto h-24" />
              <div className="mt-2 text-xs text-muted">{t.yourDevice(yourWord)}</div>
              <div className="text-sm font-semibold leading-tight">{yours}</div>
            </div>
            <svg viewBox="0 0 24 24" className="size-6 text-lime" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
            <div className="text-center">
              <PhoneArt modelId={np.modelId} colour={np.colour} className="mx-auto h-24" />
              <div className="mt-2 text-xs text-muted">{GRADE_LABELS[np.grade]}</div>
              <div className="text-sm font-semibold leading-tight">{theirs}</div>
            </div>
          </div>
        ) : (
          <div className="px-4 pt-5 text-center">
            <PhoneArt modelId={s.customerPhone.modelId} colour="grey" className="mx-auto h-28" />
            <div className="mt-2 text-xs text-muted">{t.yourDevice(yourWord)}</div>
            <div className="text-sm font-semibold leading-tight">{yours}</div>
          </div>
        )}
        <div className="mx-3 mb-3 mt-5 rounded-3xl bg-lime px-5 py-4 text-night lime-glow">
          <div className="text-xs font-semibold">{quote.topUp >= 0 ? t.youPayShop : t.shopPaysYou}</div>
          <div className="num text-4xl font-extrabold">{formatNaira(Math.abs(quote.topUp))}</div>
          <div className="mt-1 text-xs">{sell ? t.forYour(yours) : t.plusYour(yours)}</div>
        </div>
      </section>

      {expired && !closed && (
        <div className="mx-5 mt-3 rounded-2xl bg-warn-soft px-4 py-3 text-sm text-warn">
          {t.expiredNote}{" "}
          <Link href={sell ? `/s/${shop.slug}/sell` : `/s/${shop.slug}`} className="font-semibold underline">
            {t.newQuote}
          </Link>
        </div>
      )}

      {quote.status === "done" && (
        <Link href={`/q/${quote.id}/receipt`} className="mx-5 mt-3 flex items-center justify-between rounded-2xl border border-lime/40 bg-lime/10 px-4 py-3 text-sm font-semibold text-lime">
          {t.seeReceipt}
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 6l6 6-6 6" /></svg>
        </Link>
      )}

      <section className="mt-6 px-5">
        <h2 className="mb-2 font-display text-base font-bold">{t.breakdown}</h2>
        <div className="space-y-2 rounded-3xl glass p-4 text-sm">
          <Row label={t.clean(yours)} value={formatNaira(r.cleanValue)} />
          {r.lines.map((l) => (
            <Row key={l.key} label={lineLabel(l)} value={`${l.amount >= 0 ? "−" : "+"} ${formatNaira(Math.abs(l.amount))}`} muted />
          ))}
          <div className="border-t border-dashed border-line pt-2">
            <Row label={t.yourValue(yourWord)} value={formatNaira(r.tradeInValue)} bold />
          </div>
          {np && (
            <>
              <Row label={t.priceOf(theirs)} value={formatNaira(r.newPrice)} />
              <div className="border-t border-line pt-2">
                <Row label={quote.topUp >= 0 ? t.topUp : t.shopPays} value={formatNaira(Math.abs(quote.topUp))} bold />
              </div>
            </>
          )}
        </div>
        <ul className="mt-3 flex flex-wrap gap-1.5">
          {phoneFacts.map((f) => (
            <li key={f}>
              <Chip>{f}</Chip>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-muted">
          {localNotes(r.notes, t, yourWord).join(" ")} {t.fixedNote}
        </p>
      </section>

      {photoCount > 0 && (
        <section className="mt-6 px-5">
          <h2 className="mb-2 font-display text-base font-bold">{t.yourPhotos}</h2>
          <div className="grid grid-cols-3 gap-2">
            {Array.from({ length: photoCount }, (_, i) => (
              <a key={i} href={`/api/quotes/${quote.id}/photos/${i}`} target="_blank" rel="noopener noreferrer" className="aspect-square overflow-hidden rounded-2xl border border-line bg-card">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/api/quotes/${quote.id}/photos/${i}`} alt={`Photo ${i + 1} of the ${yourWord}`} className="size-full object-cover" loading="lazy" />
              </a>
            ))}
          </div>
        </section>
      )}

      <section className="mt-6 px-5">
        <h2 className="mb-2 font-display text-base font-bold">{t.whereToGo}</h2>
        <div className="rounded-3xl glass p-4 text-sm">
          <div className="flex items-center gap-2.5 font-semibold">
            <ShopLogo name={shop.name} logo={shopLogo(shop)} className="size-9 text-xs" />
            {shop.name}
          </div>
          <div className="mt-1 text-muted">{shop.address}</div>
          {shop.hours && <div className="text-muted">{shop.hours}</div>}
          {shop.mapUrl && (
            <a href={shop.mapUrl} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block font-semibold text-brand underline underline-offset-2">
              {t.openMaps}
            </a>
          )}
        </div>
        <CopyLink link={link} label={t.copyLink} doneLabel={t.copied} />
      </section>

      <Footer />

      {!closed && !expired && (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-paper/95 backdrop-blur">
          <div className="mx-auto max-w-md px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
            <a
              href={waLink(shop.whatsapp, message)}
              className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-brand font-semibold text-night transition active:scale-[0.98]"
            >
              <WhatsAppIcon /> {t.sendTo(shop.name)}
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
