import Link from "next/link";
import { PhoneArt } from "@/components/phone-art";
import { APP_NAME } from "@/lib/brand";
import { DEMO_SLUG, ensureDemoShop } from "@/lib/demo";

export default async function Home() {
  await ensureDemoShop();
  return (
    <main className="mx-auto max-w-md px-5 pb-16">
      <header className="flex items-center justify-between py-5">
        <span className="font-display text-xl font-extrabold tracking-tight">
          {APP_NAME}
          <span className="text-brand">.</span>
        </span>
        <Link href="/vendor/login" className="text-sm font-medium text-muted underline-offset-2 hover:underline">
          Vendor login
        </Link>
      </header>

      <section className="pt-6">
        <p className="inline-block rounded-full bg-lime px-3 py-1 text-xs font-semibold">For gadget vendors on Instagram and WhatsApp</p>
        <h1 className="mt-4 font-display text-[2.6rem] font-extrabold leading-[1.02] tracking-tight">
          Swap prices without the back and forth.
        </h1>
        <p className="mt-4 text-base text-muted">
          Put one link in your bio. Customers pick a phone from your stock, enter their own, and get your swap top-up in naira, worked out with
          your own rules. The quote lands in your WhatsApp.
        </p>
      </section>

      <section className="relative mt-8 grid h-64 place-items-center overflow-hidden rounded-[2rem] bg-ink">
        <div className="absolute size-64 rounded-full bg-brand/60 blur-3xl" />
        <div className="relative flex items-end gap-4">
          <PhoneArt modelId="iphone-11" colour="Black" className="h-36 -rotate-6 opacity-80" />
          <div className="mb-16 rounded-2xl bg-lime px-3 py-2 text-ink shadow-lg">
            <div className="text-[10px] font-semibold uppercase tracking-wider">Top-up</div>
            <div className="num text-xl font-extrabold">₦440,000</div>
          </div>
          <PhoneArt modelId="iphone-13" colour="Midnight" className="h-44 rotate-6" />
        </div>
      </section>

      <section className="mt-6 grid gap-3">
        <Link href={`/s/${DEMO_SLUG}`} className="flex h-14 items-center justify-center rounded-2xl bg-ink font-semibold text-white">
          Try the demo shop
        </Link>
        <Link href="/start" className="flex h-14 items-center justify-center rounded-2xl border border-line bg-card font-semibold">
          Set up your shop
        </Link>
      </section>

      <section className="mt-10 space-y-4">
        {[
          ["Your rules, in naira", "Set what you pay for each clean phone, then how much comes off for low battery, a cracked screen, no box and more."],
          ["A price nobody can edit", "Each quote is saved on our side with a short code, so the customer can't change the figure, and it expires when you say."],
          ["Straight to WhatsApp", "The customer sends the quote to you in one tap. You see every quote and mark it when they come in."],
        ].map(([t, d]) => (
          <div key={t} className="rounded-3xl border border-line bg-card p-5">
            <h2 className="font-display text-lg font-bold">{t}</h2>
            <p className="mt-1 text-sm text-muted">{d}</p>
          </div>
        ))}
      </section>
    </main>
  );
}
