import Link from "next/link";
import { CopyLink } from "@/app/q/[id]/copy-link";
import { hasRecoveryCode } from "@/lib/auth";
import { DEMO_SLUG } from "@/lib/demo";
import type { Shop } from "@/lib/types";
import { markShared } from "../actions";

type Step = { key: string; done: boolean; title: string; hint: string; href?: string; cta?: string };

// A short checklist for a new shop. Each step ticks itself off from what the shop
// has done, and the whole card goes away once all four are done.
export function GetStarted({ shop, stockCount, hasCustomers, link }: { shop: Shop; stockCount: number; hasCustomers: boolean; link: string }) {
  const steps: Step[] = [
    {
      key: "stock",
      done: stockCount > 0,
      title: "Add your first gadget",
      hint: "A phone, iPad or MacBook you have now, with its price and a photo.",
      href: "/vendor/stock/new",
      cta: "Add a gadget",
    },
    {
      key: "prices",
      // A shop filled with market prices still needs the vendor to look them over and save.
      done: Boolean(shop.rules.pricesCheckedAt) || (!shop.rules.marketAsOf && Object.values(shop.rules.values).some((v) => v > 0)),
      title: "Check your swap prices",
      hint: "We filled in December 2026 market prices. Change them to what you pay for each clean gadget, then save.",
      href: "/vendor/rules",
      cta: "Check prices",
    },
    {
      key: "recovery",
      done: shop.slug === DEMO_SLUG || hasRecoveryCode(shop.pinHash),
      title: "Save your PIN recovery code",
      hint: "Your way back into the desk if you forget your PIN.",
      href: "/vendor/settings#recovery",
      cta: "Make my code",
    },
    {
      key: "share",
      done: Boolean(shop.rules.sharedAt) || hasCustomers,
      title: "Share your swap link",
      hint: "Put it in your bio and status, or print the QR poster for your counter.",
    },
  ];
  const doneCount = steps.filter((s) => s.done).length;
  if (doneCount === steps.length) return null;
  const next = steps.find((s) => !s.done)!;

  return (
    <section className="mt-4 rounded-3xl glass p-4" aria-label="Get your shop ready">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="font-display text-base font-bold">Get your shop ready</h2>
        <span className="num text-xs text-muted">
          {doneCount} of {steps.length} done
        </span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line" aria-hidden>
        <div className="h-full rounded-full bg-lime transition-all" style={{ width: `${(doneCount / steps.length) * 100}%` }} />
      </div>
      <ol className="mt-3 space-y-1">
        {steps.map((s, i) => {
          const open = s.key === next.key;
          return (
            <li key={s.key} className={`rounded-2xl px-3 py-2.5 ${open ? "bg-card" : ""}`}>
              <div className="flex items-center gap-3">
                <span
                  className={`num grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold ${
                    s.done ? "bg-lime text-night" : open ? "border border-lime text-lime" : "border border-line text-muted"
                  }`}
                  aria-hidden
                >
                  {s.done ? (
                    <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
                      <path d="M5 12.5l4.5 4.5L19 7.5" />
                    </svg>
                  ) : (
                    i + 1
                  )}
                </span>
                <span className={`text-sm font-semibold ${s.done ? "text-muted line-through" : ""}`}>
                  {s.title}
                  <span className="sr-only">{s.done ? " (done)" : ""}</span>
                </span>
              </div>
              {open && (
                <div className="pl-9">
                  <p className="mt-1 text-xs text-muted">{s.hint}</p>
                  {s.href ? (
                    <Link href={s.href} className="mt-3 inline-flex rounded-full bg-lime px-4 py-2 text-xs font-semibold text-night">
                      {s.cta}
                    </Link>
                  ) : (
                    <div className="text-ink">
                      <CopyLink link={link} onCopy={markShared} />
                      <a href="/vendor/poster" className="mt-2 inline-flex text-xs font-semibold text-muted underline underline-offset-2">
                        Or print the QR poster
                      </a>
                    </div>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
