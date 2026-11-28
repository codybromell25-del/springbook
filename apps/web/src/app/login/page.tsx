import type { Metadata } from "next";
import { Suspense } from "react";
import { getSupabaseEnv } from "@/lib/supabase/env";
import { safeNextPath } from "@/lib/safe-next";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = {
  title: "Log in",
  robots: { index: false, follow: false, nocache: true },
};

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  const configured = getSupabaseEnv() !== null;

  return (
    <section className="mx-auto w-full max-w-[420px] px-5 pb-28 pt-20 sm:pt-28">
      <p className="eyebrow eyebrow-brass">Spring Notes</p>
      <h1 className="font-display mt-4 text-[2.75rem] sm:text-[3.25rem]">Log in</h1>
      <p className="mt-5 text-ink-soft">
        Enter your email and we&apos;ll send you a one-time code. No password to remember.
      </p>

      <div className="mt-10">
        {configured ? (
          <Suspense fallback={<LoginForm next="/account" />}>
            <LoginFormWithNext searchParams={searchParams} />
          </Suspense>
        ) : (
          <div className="rounded-[4px] border border-rule bg-paper2 px-5 py-4 text-sm leading-6 text-ink-soft">
            Sign-in isn&apos;t configured on this site yet. If you&apos;re seeing this on the live
            site, something is wrong on our side — please try again later.
          </div>
        )}
      </div>

      <p className="mt-8 text-center text-sm text-ink-muted">Same account as the app.</p>
    </section>
  );
}

async function LoginFormWithNext({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  const params = await searchParams;
  const next = safeNextPath(params.next);
  const initialError =
    params.error === "link" ? "That sign-in link has expired or was already used. Request a new code below." : null;
  return <LoginForm next={next} initialError={initialError} />;
}
