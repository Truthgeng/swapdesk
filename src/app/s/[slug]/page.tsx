import Link from "next/link";
import { shopLogo } from "@/lib/logo";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { StockImage } from "@/components/stock-image";
import { Chip, Footer, ShopBadge, waLink, WhatsAppIcon } from "@/components/ui";
import { getPhone, storageLabel } from "@/lib/phones";
import { cashSettings, formatNaira } from "@/lib/quote";
import { LangToggle } from "@/components/lang-toggle";
import { getLang } from "@/lib/lang";
import { dict } from "@/lib/i18n";
import { getStore } from "@/lib/store";
import { ensureDemoShop, DEMO_SLUG } from "@/lib/demo";
import { GRADE_LABELS } from "@/lib/types";

type Props = { params: Promise<{ slug: string }> };

async function load(slug: string) {
  if (slug === DEMO_SLUG) await ensureDemoShop();
  return getStore().getShopBySlug(slug);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const shop = await load((await params).slug);
  if (!shop) return {};
  return {
    title: `${shop.name}: swap your phone, iPad or MacBook`,
    description: `Pick a gadget at ${shop.name}, ${shop.city}. Enter your own and see your swap top-up in naira before you leave home.`,
  };
}

export default async function ShopPage({ params }: Props) {
  const { slug } = await params;
  const shop = await load(slug);
  if (!shop) notFound();
  const stock = await getStore().listStock(shop.id);
  const lang = await getLang();
  const t = dict(lang);
  const sells = cashSettings(shop.rules).on && Object.values(shop.rules.values).some((v) => v > 0);

  return (
    <main className="mx-auto max-w-md">
      <header className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-line bg-paper/90 px-5 py-3 backdrop-blur">
        <ShopBadge name={shop.name} city={shop.city} hours={shop.hours} logo={shopLogo(shop)} />
        <div className="flex shrink-0 items-center gap-2">
        <LangToggle lang={lang} />
        <a
          href={waLink(shop.whatsapp, `Hi ${shop.name}, I have a question about an item in your shop.`)}
          className="grid size-10 shrink-0 place-items-center rounded-full bg-brand text-night"
          aria-label={`Message ${shop.name} on WhatsApp`}
        >
          <WhatsAppIcon />
        </a>
        </div>
      </header>

      <section className="px-5 pb-4 pt-6">
        <h1 className="font-display text-[2rem] font-extrabold leading-[1.05] tracking-tight">
          {t.shopTitle1}
          <br />
          <span className="text-muted">{t.shopTitle2}</span>
        </h1>
        <p className="mt-3 text-sm text-muted">{t.shopIntro}</p>
      </section>

      <section className="px-5">
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="font-display text-base font-bold">{t.inStock}</h2>
          <span className="text-xs text-muted">{t.items(stock.length)}</span>
        </div>
        {stock.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-line p-8 text-center text-sm text-muted">
            {t.nothingInStock}
          </div>
        ) : (
          <ul className="grid grid-cols-2 gap-3">
            {stock.map((item, i) => {
              const m = getPhone(item.modelId);
              return (
                <li key={item.id} className="rise" style={{ animationDelay: `${i * 40}ms` }}>
                  <Link
                    href={`/s/${shop.slug}/${item.id}`}
                    className="flex h-full flex-col rounded-3xl glass p-3 transition active:scale-[0.98]"
                  >
                    <div className="relative grid h-36 place-items-center overflow-hidden rounded-2xl tile">
                      <StockImage modelId={item.modelId} colour={item.colour} photoUrl={item.photoUrl} alt={`${m?.name ?? "Item"}, photo from the shop`} artClassName="h-28 drop-shadow-md" />
                      <span className="absolute bottom-2 left-2">
                        <Chip tone={item.grade === "new" ? "lime" : "plain"}>{GRADE_LABELS[item.grade]}</Chip>
                      </span>
                    </div>
                    <div className="mt-3 text-sm font-semibold leading-tight">{m?.name}</div>
                    <div className="mt-0.5 text-xs text-muted">
                      {storageLabel(item.storageGb)}
                      {item.batteryHealth && item.grade !== "new" ? ` · ${t.battery(item.batteryHealth)}` : ""}
                    </div>
                    <div className="num mt-auto pt-2 text-base font-bold">{formatNaira(item.price)}</div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {sells && (
        <Link
          href={`/s/${shop.slug}/sell`}
          className="mx-5 mt-6 flex items-center gap-4 rounded-3xl border border-lime/30 bg-lime/[0.06] p-4 transition active:scale-[0.99]"
        >
          <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-lime text-night">
            <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="6" width="18" height="12" rx="2" /><circle cx="12" cy="12" r="2.6" /><path d="M6.5 9.5v5M17.5 9.5v5" /></svg>
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-display text-base font-bold">{t.sellTitle}</span>
            <span className="block text-xs text-muted">{t.sellBody}</span>
          </span>
          <span className="shrink-0 text-sm font-semibold text-lime">{t.sellCta} →</span>
        </Link>
      )}

      <section className="mx-5 mt-8 glass rounded-3xl p-5">
        <h2 className="font-display text-lg font-bold">{t.howTitle}</h2>
        <ol className="mt-3 space-y-2 text-sm text-muted">
          {t.how.map((line, i) => (
            <li key={i}>
              <span className="font-semibold text-lime">{i + 1}.</span> {line}
            </li>
          ))}
        </ol>
        {shop.address && <p className="mt-4 text-xs text-muted">{shop.address}</p>}
      </section>
      <Footer />
    </main>
  );
}
