export default function Loading() {
  return (
    <main className="mx-auto max-w-md space-y-4 px-5 pt-6" aria-busy>
      <div className="h-11 w-48 animate-pulse rounded-2xl bg-line" />
      <div className="h-20 animate-pulse rounded-2xl bg-line/60" />
      <div className="grid grid-cols-2 gap-3">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-56 animate-pulse rounded-3xl bg-line/60" />
        ))}
      </div>
    </main>
  );
}
