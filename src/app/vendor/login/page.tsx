import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { redirect } from "next/navigation";
import { sessionShopId } from "@/lib/auth";
import { APP_NAME } from "@/lib/brand";
import { DEMO_PIN, DEMO_SLUG, ensureDemoShop } from "@/lib/demo";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Vendor login" };

export default async function LoginPage() {
  if (await sessionShopId()) redirect("/vendor");
  await ensureDemoShop();
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-5 py-8">
      <Link href="/" className="self-start" aria-label={`${APP_NAME} home`}>
        <Logo />
      </Link>
      <h1 className="mt-10 font-display text-3xl font-extrabold leading-tight tracking-tight">Open your swap desk</h1>
      <p className="mt-2 text-sm text-muted">Enter your shop link or name and your PIN.</p>
      <LoginForm />
      <Link href="/vendor/forgot" className="mt-4 self-center text-sm font-semibold text-muted underline underline-offset-2">
        Forgot your PIN?
      </Link>
      <div className="mt-6 rounded-3xl border border-dashed border-line p-4 text-sm text-muted">
        Trying it out? Use the sample shop <span className="font-semibold text-ink">{DEMO_SLUG}</span> with PIN{" "}
        <span className="num font-semibold text-ink">{DEMO_PIN}</span>.
      </div>
      <p className="mt-auto pt-10 text-center text-sm text-muted">
        New here?{" "}
        <Link href="/start" className="font-semibold text-ink underline underline-offset-2">
          Set up your shop
        </Link>
      </p>
    </main>
  );
}
