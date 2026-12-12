import { APP_NAME } from "@/lib/brand";

// Infinity loop in two greens: your phone goes in on one side, the new one comes out the other.
// Left loop is drawn first so the right loop crosses over it in the middle.
export function LogoMark({ className = "size-8", tile = true }: { className?: string; tile?: boolean }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <defs>
        <linearGradient id="sd-l" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8ff0b4" />
          <stop offset="1" stopColor="#2fb36e" />
        </linearGradient>
        <linearGradient id="sd-r" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#efff9a" />
          <stop offset="1" stopColor="#c5e33c" />
        </linearGradient>
      </defs>
      {tile && <rect width="64" height="64" rx="16" fill="#0e1410" stroke="#ffffff" strokeOpacity=".1" />}
      <path d="M32 32C28 26 23 22.5 18.5 22.5a9.5 9.5 0 0 0 0 19C23 41.5 28 38 32 32" fill="none" stroke="url(#sd-l)" strokeWidth="6.5" strokeLinecap="round" />
      <path d="M32 32c4-6 9-9.5 13.5-9.5a9.5 9.5 0 0 1 0 19C41 41.5 36 38 32 32" fill="none" stroke="url(#sd-r)" strokeWidth="6.5" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <LogoMark className="size-8 flex-none" />
      <span className="font-display text-xl font-extrabold tracking-tight">{APP_NAME}</span>
    </span>
  );
}
