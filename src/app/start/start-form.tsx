"use client";

import Link from "next/link";
import { Field, FormMessage, inputCls, Submit, useFormAction } from "@/components/form";
import { RecoveryCode } from "@/components/recovery-code";
import { createShop } from "../vendor/actions";

export function StartForm() {
  const { state, onSubmit, pending } = useFormAction(createShop);
  if (state?.code) {
    return (
      <div className="mt-8 space-y-4">
        <p className="text-base font-semibold">Your shop is ready. Save this code before you go on.</p>
        <RecoveryCode code={state.code} />
        <Link href="/vendor/rules?welcome=1" className="flex h-12 w-full items-center justify-center rounded-full bg-lime text-base font-semibold text-night">
          I saved it, set my prices
        </Link>
      </div>
    );
  }
  return (
    <form onSubmit={onSubmit} className="mt-8 space-y-4">
      <Field label="Shop name">
        <input name="name" required maxLength={60} placeholder="Chidi Phones" className={inputCls} />
      </Field>
      <Field label="WhatsApp number" hint="Quotes from customers arrive here.">
        <input name="whatsapp" required inputMode="tel" placeholder="0803 123 4567" className={inputCls} />
      </Field>
      <Field label="City">
        <input name="city" required maxLength={40} placeholder="Asaba" className={inputCls} />
      </Field>
      <Field label="Shop address" hint="Shown on every quote so customers can find you.">
        <input name="address" maxLength={120} placeholder="Shop 4, Computer Village" className={inputCls} />
      </Field>
      <Field label="PIN" hint="4 to 6 digits. You use it to open your desk.">
        <input name="pin" required type="password" inputMode="numeric" pattern="\d{4,6}" autoComplete="new-password" className={`${inputCls} num tracking-[0.4em]`} />
      </Field>
      <FormMessage state={state} />
      <Submit pending="Setting up…" busy={pending}>Create my shop</Submit>
    </form>
  );
}
