"use client";

export function PrintButton({ label }: { label: string }) {
  return (
    <button type="button" onClick={() => window.print()} className="h-12 flex-1 rounded-2xl bg-lime font-semibold text-night print:hidden">
      {label}
    </button>
  );
}
