import { ShopLogo } from "@/components/ui";
import Link from "next/link";
import { shopLogo } from "@/lib/logo";
import type { Metadata } from "next";
import { LogoMark } from "@/components/logo";
import { APP_NAME } from "@/lib/brand";
import { qrSvg } from "@/lib/qr";
import { siteUrl } from "@/lib/site";
import { cashSettings } from "@/lib/quote";
import { requireShop } from "@/lib/vendor";
import { getStore } from "@/lib/store";
import { PrintButton } from "@/app/q/[id]/receipt/print-button";

export const metadata: Metadata = { title: "Shop poster", robots: { index: false } };

// An A4 poster for the shop counter or window: one QR code to the shop's swap page.
export default async function PosterPage() {
  const shop = await requireShop();
  // Opening the poster counts as sharing the link on the first-run checklist.
  if (!shop.rules.sharedAt) {
    await getStore().updateShop(shop.id, { rules: { ...shop.rules, sharedAt: new Date().toISOString() } });
  }
  const link = `${await siteUrl()}/s/${shop.slug}`;
  const svg = await qrSvg(link);
  const cash = cashSettings(shop.rules).on;
  const steps = [
    "Scan the code with your phone camera.",
    "Pick the phone, iPad or MacBook you want, then tell us about yours.",
    "See your top-up at once, and come to the shop to swap.",
  ];

  return (
    <div className="min-h-dvh bg-[#e9ebe4] px-4 py-6 print:bg-white print:p-0">
      <div className="mx-auto mb-4 flex max-w-[210mm] gap-3 print:hidden">
        <Link href="/vendor/settings" className="flex h-12 items-center rounded-2xl border border-neutral-300 bg-white px-5 font-semibold text-neutral-900">
          Back
        </Link>
        <PrintButton label="Print poster" />
      </div>

      <article className="mx-auto flex aspect-[210/297] w-full max-w-[210mm] flex-col items-center bg-white px-[8%] py-[7%] text-center text-neutral-950 shadow-xl print:aspect-auto print:h-[273mm] print:shadow-none">
        <div className="flex items-center gap-2 text-sm font-semibold text-neutral-500">
          <LogoMark className="size-6" />
          {APP_NAME}
        </div>
        <ShopLogo name={shop.name} logo={shopLogo(shop)} className="mt-[5%] size-[clamp(4.5rem,16vw,7rem)] text-2xl" />
        <h1 className="mt-[3%] font-display text-[clamp(1.9rem,7.5vw,3.6rem)] font-extrabold leading-[1.02] tracking-tight">
          Swap your phone
          <br />
          at {shop.name}
        </h1>
        <p className="mt-3 max-w-[30ch] text-[clamp(0.95rem,2.6vw,1.25rem)] text-neutral-600">
          Scan to see what&apos;s in stock and your exact swap top-up, before you walk in.
        </p>

        <div
          className="mt-[6%] w-[58%] rounded-[1.4rem] border-[6px] border-[#c6f432] p-[3%] [&_svg]:h-auto [&_svg]:w-full"
          dangerouslySetInnerHTML={{ __html: svg }}
          role="img"
          aria-label={`QR code for ${link}`}
        />
        <div className="num mt-3 break-all text-sm font-semibold text-neutral-700">{link.replace(/^https?:\/\//, "")}</div>

        <ol className="mt-[6%] grid w-full gap-2 text-left text-[clamp(0.85rem,2.2vw,1.05rem)]">
          {steps.map((s, i) => (
            <li key={s} className="flex items-center gap-3 rounded-2xl bg-neutral-100 px-4 py-3">
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-neutral-950 text-sm font-bold text-[#c6f432]">{i + 1}</span>
              {s}
            </li>
          ))}
        </ol>
        {cash && <p className="mt-3 text-sm font-semibold text-neutral-700">Selling, not swapping? Scan for a cash offer too.</p>}

        <div className="mt-auto pt-4 text-sm text-neutral-600">
          <div className="font-semibold text-neutral-900">{shop.address}{shop.city ? `, ${shop.city}` : ""}</div>
          {shop.hours && <div>{shop.hours}</div>}
        </div>
      </article>
    </div>
  );
}
