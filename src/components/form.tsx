"use client";

import { startTransition, useActionState, type FormEvent } from "react";
import { useFormStatus } from "react-dom";

type State = { error?: string; ok?: string; code?: string } | undefined;

// Like useActionState, but the form keeps what the person typed when the
// server sends back an error (React resets forms passed to `action`).
export function useFormAction(fn: (prev: State, f: FormData) => Promise<State>) {
  const [state, run, pending] = useActionState(fn, undefined);
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(() => run(data));
  };
  return { state, onSubmit, pending };
}

export const inputCls =
  "w-full rounded-2xl border border-line bg-card px-4 py-3 text-base outline-none transition focus:border-ink focus:ring-2 focus:ring-lime";

export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

export function Submit({ children, pending: pendingText = "Saving…", busy, className = "" }: { children: React.ReactNode; pending?: string; busy?: boolean; className?: string }) {
  const status = useFormStatus();
  const pending = busy ?? status.pending;
  return (
    <button
      type="submit"
      disabled={pending}
      className={`w-full rounded-full bg-lime px-5 py-3.5 text-base font-semibold text-night transition active:scale-[0.98] disabled:opacity-60 ${className}`}
    >
      {pending ? pendingText : children}
    </button>
  );
}

export function FormMessage({ state }: { state?: { error?: string; ok?: string } }) {
  if (state?.error)
    return (
      <p role="alert" className="rounded-2xl bg-warn-soft px-4 py-3 text-sm font-medium text-warn">
        {state.error}
      </p>
    );
  if (state?.ok)
    return (
      <p role="status" className="rounded-2xl bg-lime px-4 py-3 text-sm font-semibold text-night">
        {state.ok}
      </p>
    );
  return null;
}
