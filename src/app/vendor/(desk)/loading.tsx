export default function Loading() {
  return (
    <main className="space-y-3 px-5 pt-6" aria-busy>
      <div className="h-8 w-40 animate-pulse rounded-xl bg-line" />
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-24 animate-pulse rounded-3xl bg-line/60" />
      ))}
    </main>
  );
}
