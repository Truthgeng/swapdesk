import { siteUrl } from "@/lib/site";
import { requireShop } from "@/lib/vendor";
import { hasRecoveryCode } from "@/lib/auth";
import { DEMO_SLUG } from "@/lib/demo";
import { RecoveryForm } from "./recovery-form";
import { logout, markShared } from "../../actions";
import { SettingsForm } from "./settings-form";
import { LogoForm } from "./logo-form";
import { shopLogo } from "@/lib/logo";
import { CopyLink } from "@/app/q/[id]/copy-link";

export default async function SettingsPage() {
  const shop = await requireShop();
  const link = `${await siteUrl()}/s/${shop.slug}`;
  const has = hasRecoveryCode(shop.pinHash);
  return (
    <main className="px-5 pt-6">
      <h1 className="font-display text-2xl font-extrabold tracking-tight">Your shop</h1>
      <section className="mt-4 glass rounded-3xl p-4">
        <div className="text-xs font-semibold text-lime">Your swap link</div>
        <p className="mt-1 text-sm text-muted">Put it in your bio and status, on your website, or print the poster for your counter.</p>
        <div className="text-ink">
          <CopyLink link={link} onCopy={markShared} />
        </div>
        <a href="/vendor/poster" className="mt-3 flex items-center justify-between rounded-2xl border border-line bg-card px-4 py-3 text-sm font-semibold">
          <span>Print a QR poster for your counter</span>
          <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 18l6-6-6-6" /></svg>
        </a>
      </section>
      <section id="recovery" className="mt-3 scroll-mt-20 glass rounded-3xl p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="text-xs font-semibold text-lime">PIN recovery code</div>
          {shop.slug !== DEMO_SLUG && (
            <span className={`text-xs font-semibold ${has ? "text-lime" : "text-warn"}`}>{has ? "Saved" : "Not made yet"}</span>
          )}
        </div>
        {shop.slug === DEMO_SLUG ? (
          <p className="mt-1 text-sm text-muted">The sample shop keeps its PIN so everyone can try it, so it has no recovery code.</p>
        ) : (
          <>
            <p className="mt-1 text-sm text-muted">
              {has
                ? "If you forget your PIN, use your code on the login page to set a new one. Lost the code? Make a new one here. The old one stops working."
                : "Make a code now. If you ever forget your PIN, it is the only way back into your desk."}
            </p>
            <RecoveryForm has={has} />
          </>
        )}
      </section>
      <LogoForm name={shop.name} logo={shopLogo(shop)} locked={shop.slug === DEMO_SLUG} />
      <SettingsForm locked={shop.slug === DEMO_SLUG} shop={{ name: shop.name, whatsapp: shop.whatsapp, address: shop.address, city: shop.city, hours: shop.hours, mapUrl: shop.mapUrl ?? "", quoteValidHours: shop.quoteValidHours }} />
      <form action={logout} className="mt-3 pb-6">
        <button className="w-full rounded-full border border-line py-3 text-sm font-semibold">Log out</button>
      </form>
    </main>
  );
}
