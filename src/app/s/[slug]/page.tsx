import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { PhoneArt } from "@/components/phone-art";
import { Chip, Footer, ShopBadge, waLink, WhatsAppIcon } from "@/components/ui";
import { getPhone, storageLabel } from "@/lib/phones";
import { formatNaira } from "@/lib/quote";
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

  return (
    <main className="mx-auto max-w-md">
      <header className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-line bg-paper/90 px-5 py-3 backdrop-blur">
        <ShopBadge name={shop.name} city={shop.city} hours={shop.hours} />
        <a
          href={waLink(shop.whatsapp, `Hi ${shop.name}, I have a question about an item in your shop.`)}
          className="grid size-10 shrink-0 place-items-center rounded-full bg-brand text-night"
          aria-label={`Message ${shop.name} on WhatsApp`}
        >
          <WhatsAppIcon />
        </a>
      </header>

      <section className="px-5 pb-4 pt-6">
        <h1 className="font-display text-[2rem] font-extrabold leading-[1.05] tracking-tight">
          Swap your gadget.
          <br />
          <span className="text-muted">Know the top-up before you leave home.</span>
        </h1>
        <p className="mt-3 text-sm text-muted">
          Pick what you want below, tell us about yours, and get a fixed quote you can bring to the shop.
        </p>
      </section>

      <section className="px-5">
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="font-display text-base font-bold">In stock</h2>
          <span className="text-xs text-muted">{stock.length} {stock.length === 1 ? "item" : "items"}</span>
        </div>
        {stock.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-line p-8 text-center text-sm text-muted">
            Nothing in stock right now. Message the shop on WhatsApp to ask what&apos;s coming.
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
                    <div className="relative grid h-36 place-items-center rounded-2xl tile">
                      <PhoneArt modelId={item.modelId} colour={item.colour} className="h-28 drop-shadow-md" />
                      <span className="absolute bottom-2 left-2">
                        <Chip tone={item.grade === "new" ? "lime" : "plain"}>{GRADE_LABELS[item.grade]}</Chip>
                      </span>
                    </div>
                    <div className="mt-3 text-sm font-semibold leading-tight">{m?.name}</div>
                    <div className="mt-0.5 text-xs text-muted">
                      {storageLabel(item.storageGb)}
                      {item.batteryHealth && item.grade !== "new" ? ` · ${item.batteryHealth}% battery` : ""}
                    </div>
                    <div className="num mt-auto pt-2 text-base font-bold">{formatNaira(item.price)}</div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="mx-5 mt-8 glass rounded-3xl p-5">
        <h2 className="font-display text-lg font-bold">How the swap works</h2>
        <ol className="mt-3 space-y-2 text-sm text-muted">
          <li><span className="font-semibold text-lime">1.</span> Pick the item you want.</li>
          <li><span className="font-semibold text-lime">2.</span> Tell us the model and condition of yours.</li>
          <li><span className="font-semibold text-lime">3.</span> Get your top-up and a quote link for the shop.</li>
          <li><span className="font-semibold text-lime">4.</span> Bring yours in, pay the top-up, leave with the new one.</li>
        </ol>
        {shop.address && <p className="mt-4 text-xs text-muted">{shop.address}</p>}
      </section>
      <Footer />
    </main>
  );
}
