"use client";

import Link from "next/link";
import { Field, FormMessage, inputCls, Submit, useFormAction } from "@/components/form";
import { RecoveryCode } from "@/components/recovery-code";
import { resetPin } from "../actions";

export function ForgotForm() {
  const { state, onSubmit, pending } = useFormAction(resetPin);
  if (state?.code) {
    return (
      <div className="mt-8 space-y-4">
        <p className="text-base font-semibold">Your new PIN is set. Your old recovery code no longer works, so save this new one.</p>
        <RecoveryCode code={state.code} />
        <Link href="/vendor" className="flex h-12 w-full items-center justify-center rounded-full bg-lime text-base font-semibold text-night">
          I saved it, open my desk
        </Link>
      </div>
    );
  }
  return (
    <form onSubmit={onSubmit} className="mt-8 space-y-4">
      <Field label="Shop link or name">
        <input name="shop" required autoCapitalize="none" autoComplete="username" placeholder="chidi-phones-asaba" className={inputCls} />
      </Field>
      <Field label="Recovery code" hint="12 letters and numbers, like 7KD2-XP4M-9QWE.">
        <input name="code" required autoCapitalize="characters" autoComplete="off" spellCheck={false} maxLength={20} className={`${inputCls} num uppercase tracking-[0.1em]`} />
      </Field>
      <Field label="New PIN" hint="4 to 6 digits.">
        <input name="pin" required type="password" inputMode="numeric" pattern="\d{4,6}" autoComplete="new-password" className={`${inputCls} num tracking-[0.4em]`} />
      </Field>
      <FormMessage state={state} />
      <Submit pending="Checking…" busy={pending}>Set new PIN</Submit>
    </form>
  );
}
