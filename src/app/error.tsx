"use client";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center px-6 text-center">
      <h1 className="font-display text-2xl font-extrabold">Something went wrong</h1>
      <p className="mt-2 text-sm text-muted">Check your connection and try again.</p>
      <button onClick={reset} className="mt-6 rounded-full bg-lime px-5 py-3 text-sm font-semibold text-night">
        Try again
      </button>
    </main>
  );
}
