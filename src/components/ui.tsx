import Link from "next/link";
import { APP_NAME } from "@/lib/brand";
import { LogoMark } from "./logo";
import { initialsOf } from "@/lib/logo";

export function Chip({ children, tone = "plain" }: { children: React.ReactNode; tone?: "plain" | "lime" | "brand" | "warn" | "dark" }) {
  const tones = {
    plain: "bg-paper text-ink border border-line",
    lime: "bg-lime text-night",
    brand: "bg-brand text-night",
    warn: "bg-warn-soft text-warn",
    dark: "bg-lime text-night",
  };
  return <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${tones[tone]}`}>{children}</span>;
}

export function Footer() {
  return (
    <footer className="mx-auto max-w-md px-5 pb-28 pt-10 text-center text-xs text-muted">
      <Link href="/" className="inline-flex items-center gap-1.5 text-muted hover:text-ink">
        Swap quotes by <LogoMark className="size-4" tile={false} /> <span className="font-semibold text-ink">{APP_NAME}</span>
      </Link>
    </footer>
  );
}

// The shop's logo in a circle, or its initials when it has none.
export function ShopLogo({ name, logo, className = "size-11 text-base" }: { name: string; logo?: string | null; className?: string }) {
  if (logo) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={logo} alt={`${name} logo`} className={`${className} shrink-0 rounded-full border border-lime/25 object-cover`} />;
  }
  return (
    <div aria-hidden className={`${className} grid shrink-0 place-items-center rounded-full border border-lime/25 bg-raised font-display font-bold text-lime`}>
      {initialsOf(name)}
    </div>
  );
}

export function ShopBadge({ name, city, hours, logo }: { name: string; city: string; hours: string; logo?: string | null }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <ShopLogo name={name} logo={logo} />
      <div className="min-w-0">
        <div className="truncate font-display text-lg font-bold leading-tight">{name}</div>
        <div className="truncate text-xs text-muted">
          {city}
          {hours ? ` · ${hours}` : ""}
        </div>
      </div>
    </div>
  );
}

export function waLink(number: string, text: string) {
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}

export function WhatsAppIcon({ className = "size-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.3-.4.8-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.6 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2l-.4-.2Z" />
    </svg>
  );
}
