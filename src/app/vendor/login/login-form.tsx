"use client";

import { Field, FormMessage, inputCls, Submit, useFormAction } from "@/components/form";
import { login } from "../actions";

export function LoginForm() {
  const { state, onSubmit, pending } = useFormAction(login);
  return (
    <form onSubmit={onSubmit} className="mt-8 space-y-4">
      <Field label="Shop link or name">
        <input name="shop" required autoCapitalize="none" autoComplete="username" placeholder="nnebisi-gadget-hub" className={inputCls} />
      </Field>
      <Field label="PIN">
        <input name="pin" required type="password" inputMode="numeric" pattern="\d{4,6}" autoComplete="current-password" placeholder="••••" className={`${inputCls} num tracking-[0.4em]`} />
      </Field>
      <FormMessage state={state} />
      <Submit pending="Checking…" busy={pending}>Log in</Submit>
    </form>
  );
}
