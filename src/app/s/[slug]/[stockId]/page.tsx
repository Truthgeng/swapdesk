import Link from "next/link";
import { shopLogo } from "@/lib/logo";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { StockImage } from "@/components/stock-image";
import { Chip, Footer, ShopLogo, waLink, WhatsAppIcon } from "@/components/ui";
import { batteryText, biometricName, cameraText, deviceWord, getPhone, kindOf, storageLabel } from "@/lib/phones";
import { formatNaira } from "@/lib/quote";
import { getStore } from "@/lib/store";
import { GRADE_LABELS } from "@/lib/types";
import { LangToggle } from "@/components/lang-toggle";
import { ShareCard } from "@/components/share-card";
import { getLang } from "@/lib/lang";
import { dict } from "@/lib/i18n";
import { siteUrl } from "@/lib/site";

type Props = { params: Promise<{ slug: string; stockId: string }> };

async function load(slug: string, stockId: string) {
  const store = getStore();
  const shop = await store.getShopBySlug(slug);
  if (!shop) return null;
  const item = await store.getStock(stockId);
  if (!item || item.shopId !== shop.id) return null;
  return { shop, item, model: getPhone(item.modelId) };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, stockId } = await params;
  const d = await load(slug, stockId);
  if (!d?.model) return {};
  return { title: `${d.model.name} ${storageLabel(d.item.storageGb)} at ${d.shop.name}` };
}

export default async function PhonePage({ params }: Props) {
  const { slug, stockId } = await params;
  const d = await load(slug, stockId);
  if (!d || !d.model) notFound();
  const { shop, item, model } = d;
  const sold = item.status !== "available";
  const lang = await getLang();
  const t = dict(lang);
  const pageUrl = `${await siteUrl()}/s/${shop.slug}/${item.id}`;

  const specs: [string, string][] = [
    ["Storage", storageLabel(item.storageGb)],
    ["Colour", item.colour || "Ask the shop"],
    ["Condition", GRADE_LABELS[item.grade]],
    ["Battery health", item.grade === "new" ? "New" : item.batteryHealth ? `${item.batteryHealth}%` : "Checked at shop"],
    ["Screen", model.display],
    ["Chip", model.chip],
    [kindOf(model) === "phone" ? "Main camera" : "Camera", cameraText(model)],
    ["Battery size", batteryText(model)],
    [kindOf(model) === "laptop" ? "Memory" : "RAM", `${model.ramGb}GB`],
    ...(kindOf(model) === "phone" ? ([["5G", model.fiveG ? "Yes" : "No"]] as [string, string][]) : []),
    ["Unlock", biometricName(model)],
    ["Released", String(model.year)],
  ];

  return (
    <main className="mx-auto max-w-md">
      <header className="flex items-center gap-3 px-5 py-3">
        <Link href={`/s/${shop.slug}`} className="grid size-10 shrink-0 place-items-center rounded-full border border-line bg-card" aria-label={t.backToShop}>
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2"><path d="M15 18l-6-6 6-6" /></svg>
        </Link>
        <span className="flex min-w-0 flex-1 items-center gap-2">
          <ShopLogo name={shop.name} logo={shopLogo(shop)} className="size-7 text-[0.65rem]" />
          <span className="truncate text-sm font-medium text-muted">{shop.name}</span>
        </span>
        <LangToggle lang={lang} />
      </header>

      <section className="px-5">
        <div className="relative grid h-72 place-items-center overflow-hidden rounded-[2rem] bg-card">
          {!item.photoUrl && <div className="absolute size-56 rounded-full bg-lime/40 blur-2xl" />}
          <StockImage modelId={item.modelId} colour={item.colour} photoUrl={item.photoUrl} alt={`${model.name}, photo from ${shop.name}`} artClassName="relative h-56 drop-shadow-xl" />
          <span className="absolute left-4 top-4">
            <Chip tone={item.grade === "new" ? "lime" : "dark"}>{GRADE_LABELS[item.grade]}</Chip>
          </span>
          {sold && (
            <span className="absolute right-4 top-4">
              <Chip tone="warn">{t.sold}</Chip>
            </span>
          )}
        </div>
        <div className="mt-5 flex items-start justify-between gap-3">
          <h1 className="font-display text-3xl font-extrabold tracking-tight">{model.name}</h1>
          <ShareCard
            cardUrl={`/s/${shop.slug}/${item.id}/card`}
            pageUrl={pageUrl}
            title={`${model.name} ${storageLabel(item.storageGb)} at ${shop.name}`}
            label={t.share}
            className="mt-1 flex shrink-0 items-center gap-1.5 rounded-full border border-line bg-card px-3 py-1.5 text-xs font-semibold disabled:opacity-60"
          />
        </div>
        <p className="text-sm text-muted">
          {storageLabel(item.storageGb)} · {item.colour}
        </p>
        <p className="num mt-3 text-3xl font-bold">{formatNaira(item.price)}</p>
        {item.note && <p className="mt-3 rounded-2xl bg-card px-4 py-3 text-sm">{item.note}</p>}
      </section>

      <section className="mt-6 px-5">
        <h2 className="mb-2 font-display text-base font-bold">{t.specs}</h2>
        <dl className="divide-y divide-line overflow-hidden rounded-3xl glass">
          {specs.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 px-4 py-3 text-sm">
              <dt className="text-muted">{k}</dt>
              <dd className="text-right font-medium">{v}</dd>
            </div>
          ))}
        </dl>
      </section>

      <Footer />

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-paper/95 backdrop-blur">
        <div className="mx-auto flex max-w-md gap-2 px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
          <a
            href={waLink(shop.whatsapp, `Hi ${shop.name}, is the ${model.name} ${storageLabel(item.storageGb)} (${item.colour}) for ${formatNaira(item.price)} still available?`)}
            className="grid size-14 shrink-0 place-items-center rounded-2xl border border-line bg-card text-brand"
            aria-label={t.askShop}
          >
            <WhatsAppIcon className="size-6" />
          </a>
          {sold ? (
            <span className="flex h-14 flex-1 items-center justify-center rounded-2xl bg-line font-semibold text-muted">{t.soldBanner(deviceWord(model))}</span>
          ) : (
            <Link
              href={`/s/${shop.slug}/${item.id}/swap`}
              className="flex h-14 flex-1 items-center justify-center gap-2 rounded-2xl bg-lime font-semibold text-night transition active:scale-[0.98]"
            >
              {t.swapMine}
              <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2"><path d="M7 7h11l-3-3M17 17H6l3 3" /></svg>
            </Link>
          )}
        </div>
      </div>
    </main>
  );
}
