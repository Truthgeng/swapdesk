import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { APP_NAME } from "@/lib/brand";
import { StartForm } from "./start-form";

export const metadata: Metadata = { title: `Set up your shop · ${APP_NAME}` };

export default function StartPage() {
  return (
    <main className="mx-auto max-w-md px-5 py-8">
      <Link href="/" className="self-start" aria-label={`${APP_NAME} home`}>
        <Logo />
      </Link>
      <h1 className="mt-10 font-display text-3xl font-extrabold leading-tight tracking-tight">Set up your swap desk</h1>
      <p className="mt-2 text-sm text-muted">
        Takes two minutes. You get one swap link for your shop, stall or online page, and customers send you quotes on WhatsApp.
      </p>
      <StartForm />
    </main>
  );
}
