import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { APP_NAME } from "@/lib/brand";
import { ForgotForm } from "./forgot-form";

export const metadata: Metadata = { title: "Reset your PIN" };

export default function ForgotPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-5 py-8">
      <Link href="/" className="self-start" aria-label={`${APP_NAME} home`}>
        <Logo />
      </Link>
      <h1 className="mt-10 font-display text-3xl font-extrabold leading-tight tracking-tight">Forgot your PIN?</h1>
      <p className="mt-2 text-sm text-muted">
        Use the recovery code you saved when you set up your shop. It also shows in the Shop tab, where you can make a new one while you are logged in.
      </p>
      <ForgotForm />
      <p className="mt-auto pt-10 text-center text-sm text-muted">
        Remembered it?{" "}
        <Link href="/vendor/login" className="font-semibold text-ink underline underline-offset-2">
          Log in
        </Link>
      </p>
    </main>
  );
}
