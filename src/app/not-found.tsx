import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center px-6 text-center">
      <div className="font-display text-6xl font-extrabold text-brand">404</div>
      <h1 className="mt-3 font-display text-2xl font-extrabold">This link doesn&apos;t go anywhere</h1>
      <p className="mt-2 text-sm text-muted">The shop or quote may have been removed, or the link was copied wrong. Ask the shop on WhatsApp for a fresh one.</p>
      <Link href="/" className="mt-6 rounded-full bg-lime px-5 py-3 text-sm font-semibold text-night">
        Go home
      </Link>
    </main>
  );
}
