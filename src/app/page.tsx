import Link from "next/link";
import { Logo } from "@/components/logo";
import { SwapDemo } from "@/components/swap-demo";
import { WhatsAppIcon } from "@/components/ui";
import { DEMO_SLUG, ensureDemoShop } from "@/lib/demo";

const wrap = "mx-auto w-full max-w-[1240px] px-5 sm:px-8";

export default async function Home() {
  await ensureDemoShop();
  return (
    <div className="overflow-x-clip">
      <header className="sticky top-0 z-30 border-b border-white/5 bg-paper/70 backdrop-blur-xl">
        <nav className={`${wrap} flex h-16 flex-nowrap items-center justify-between gap-4`}>
          <Link href="/" className="flex-none" aria-label="SwapDesk home">
            <Logo />
          </Link>
          <div className="flex flex-nowrap items-center gap-2 whitespace-nowrap text-sm">
            <a href="#how" className="hidden rounded-full px-3 py-2 text-muted hover:text-ink md:inline">How it works</a>
            <Link href="/vendor/login" className="rounded-full px-3 py-2 text-muted hover:text-ink">Vendor login</Link>
            <Link href="/start" className="hidden flex-none rounded-full bg-lime px-4 py-2 font-semibold text-night sm:inline">Set up your shop</Link>
          </div>
        </nav>
      </header>

      <main>
        <section className={`${wrap} grid items-center gap-10 pb-16 pt-10 sm:pt-16 lg:grid-cols-[1.05fr_1fr] lg:gap-16 lg:pb-24 lg:pt-20`}>
          <div className="rise">
            <p className="glass inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium text-muted">
              <span className="size-1.5 rounded-full bg-lime" />
              For every gadget seller, online or on the street
            </p>
            <h1 className="mt-5 font-display text-[2.85rem] font-extrabold leading-[0.98] tracking-[-0.035em] sm:text-6xl lg:text-[4.6rem]">
              Swap prices without the back and forth.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
              Your shop, your market stall or your online page gets one swap link. Customers pick a phone, iPad or MacBook from your stock, enter their own, and get
              your swap top-up in naira, worked out with your own rules. The quote lands in your WhatsApp.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href={`/s/${DEMO_SLUG}`} className="lime-glow flex h-14 items-center justify-center rounded-2xl bg-lime px-7 font-semibold text-night transition active:scale-[0.98]">
                Try the demo shop
              </Link>
              <Link href="/start" className="glass flex h-14 items-center justify-center rounded-2xl px-7 font-semibold transition active:scale-[0.98]">
                Set up your shop
              </Link>
            </div>
            <dl className="mt-10 grid max-w-lg grid-cols-3 gap-4 border-t border-line pt-6">
              {[
                ["2 min", "to set up a shop"],
                ["24/7", "your link takes quotes"],
                ["0 apps", "for customers to install"],
              ].map(([k, v]) => (
                <div key={v}>
                  <dt className="num text-2xl font-extrabold">{k}</dt>
                  <dd className="mt-1 text-xs text-muted">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
          <SwapDemo />
        </section>

        <section id="how" className={`${wrap} scroll-mt-20 pb-16 lg:pb-24`}>
          <h2 className="max-w-2xl font-display text-3xl font-extrabold tracking-tight sm:text-4xl">One link does the haggling for you.</h2>
          <p className="mt-3 max-w-xl text-muted">You set the prices once. Every customer gets the same fair answer, any time of day.</p>

          <div className="mt-8 grid gap-4 md:grid-cols-6">
            <article className="glass rounded-3xl p-6 md:col-span-4">
              <h3 className="font-display text-xl font-bold">Your rules, in naira</h3>
              <p className="mt-1 max-w-md text-sm text-muted">Set what you pay for each clean phone, iPad or MacBook, then how much comes off for low battery, a cracked screen, no box and more.</p>
              <div className="mt-5 grid gap-2 sm:grid-cols-2">
                {[
                  ["Battery under 80%", "−₦45,000"],
                  ["Cracked screen", "−30%"],
                  ["Face ID not working", "−25%"],
                  ["No box", "−₦5,000"],
                ].map(([a, b]) => (
                  <div key={a} className="flex items-center justify-between rounded-2xl border border-line bg-paper/50 px-4 py-3 text-sm">
                    <span className="text-muted">{a}</span>
                    <span className="num font-semibold">{b}</span>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-xs text-muted">Starting figures. Every shop sets its own.</p>
            </article>

            <article className="glass rounded-3xl p-6 md:col-span-2">
              <h3 className="font-display text-xl font-bold">A price nobody can edit</h3>
              <p className="mt-1 text-sm text-muted">Each quote is saved with a short code, so the figure can&apos;t be changed, and it expires when you say.</p>
              <div className="mt-5 rounded-2xl bg-lime px-4 py-3 text-night">
                <div className="text-xs font-semibold">Quote K7M3QX</div>
                <div className="num text-2xl font-extrabold">₦315,000</div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-night/15">
                  <div className="h-full w-2/3 rounded-full bg-night/70" />
                </div>
                <div className="mt-1 text-[11px]">32 hours left</div>
              </div>
            </article>

            <article className="glass rounded-3xl p-6 md:col-span-3">
              <h3 className="font-display text-xl font-bold">Straight to your WhatsApp</h3>
              <p className="mt-1 text-sm text-muted">The customer sends the quote to you in one tap, with the device, the condition and the code.</p>
              <div className="mt-5 max-w-sm rounded-2xl rounded-tl-md border border-line bg-[#0f2a1c] px-4 py-3 text-sm">
                <div className="mb-1 flex items-center gap-1.5 text-xs text-brand">
                  <WhatsAppIcon className="size-3.5" /> Chidera
                </div>
                Hi Nnebisi Gadget Hub, I want to swap my iPhone 11 128GB for the iPhone 13 128GB (Midnight). My quote K7M3QX: I pay ₦315,000.
              </div>
            </article>

            <article className="glass rounded-3xl p-6 md:col-span-3">
              <h3 className="font-display text-xl font-bold">Every quote on one desk</h3>
              <p className="mt-1 text-sm text-muted">See who is coming in, mark swaps done, and keep your stock list fresh from your phone.</p>
              <ul className="mt-5 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-paper/50 text-sm">
                {[
                  ["Chidera", "iPhone 11 → iPhone 13", "Open"],
                  ["Emeka", "Galaxy S21 → S23 Ultra", "Done"],
                  ["Amaka", "iPhone XR → iPhone 12", "Open"],
                ].map(([n, d, s]) => (
                  <li key={n} className="flex items-center justify-between gap-3 px-4 py-3">
                    <span>
                      <span className="font-semibold">{n}</span>
                      <span className="block text-xs text-muted">{d}</span>
                    </span>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${s === "Open" ? "bg-lime text-night" : "border border-line text-muted"}`}>{s}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-xs text-muted">Sample names.</p>
            </article>
          </div>
        </section>

        <section className={`${wrap} pb-16 lg:pb-24`}>
          <h2 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">How a swap goes</h2>
          <ol className="mt-8 grid gap-4 md:grid-cols-3">
            {[
              ["Pick an item", "The customer opens your link and taps a phone, iPad or MacBook from your stock."],
              ["Describe theirs", "Model, storage, battery and condition, in under a minute."],
              ["Come in and pay", "They bring the quote and their device, pay the top-up, and leave with the new one."],
            ].map(([t, d], i) => (
              <li key={t} className="glass rounded-3xl p-6">
                <span className="num grid size-9 place-items-center rounded-full bg-lime text-sm font-extrabold text-night">{i + 1}</span>
                <h3 className="mt-4 font-display text-lg font-bold">{t}</h3>
                <p className="mt-1 text-sm text-muted">{d}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className={`${wrap} pb-20`}>
          <div className="glass relative overflow-hidden rounded-[2rem] px-6 py-12 text-center sm:px-12">
            <div className="pointer-events-none absolute -bottom-32 left-1/2 size-96 -translate-x-1/2 rounded-full bg-lime/15 blur-3xl" />
            <h2 className="relative mx-auto max-w-3xl font-display text-3xl font-extrabold tracking-tight sm:text-5xl">Your swap desk, open all night.</h2>
            <p className="relative mx-auto mt-3 max-w-md text-muted">Set your prices tonight. Put the link in your bio and status, and the QR poster on your counter.</p>
            <div className="relative mt-7 flex flex-col justify-center gap-3 sm:flex-row">
              <Link href="/start" className="lime-glow flex h-14 items-center justify-center rounded-2xl bg-lime px-7 font-semibold text-night">Set up your shop</Link>
              <Link href={`/s/${DEMO_SLUG}`} className="flex h-14 items-center justify-center rounded-2xl border border-line px-7 font-semibold">Try the demo shop</Link>
            </div>
          </div>
        </section>
      </main>

      <footer className={`${wrap} flex flex-col items-center justify-between gap-3 border-t border-line py-8 text-xs text-muted sm:flex-row`}>
        <Logo className="scale-90" />
        <span>Built for Zura Hack 2026 in Asaba.</span>
      </footer>
    </div>
  );
}
