import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { getServerSupabase } from "@/lib/supabase/server";
import { StoreBadges } from "@/components/StoreBadges";
import { OpenAppButton } from "@/components/OpenAppButton";
import { formatDate } from "@/lib/format";
import { signOut } from "./actions";

export const metadata: Metadata = {
  title: "Account",
  robots: { index: false, follow: false, nocache: true },
};

export default function AccountPage() {
  return (
    <section className="mx-auto w-full max-w-[720px] px-5 pb-28 pt-16 sm:px-8 sm:pt-24">
      <p className="eyebrow eyebrow-brass">Account</p>
      <Suspense fallback={<AccountSkeleton />}>
        <AccountBody />
      </Suspense>
    </section>
  );
}

type Profile = {
  full_name: string | null;
  email: string | null;
  entitlement_source: "none" | "trial" | "store" | "stripe" | "code" | "admin";
  entitlement_expires_at: string | null;
};

async function AccountBody() {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/account");

  const supabase = await getServerSupabase();
  let profile: Profile | null = null;
  if (supabase) {
    const { data } = await supabase
      .from("profiles")
      .select("full_name, email, entitlement_source, entitlement_expires_at")
      .eq("id", user.id)
      .maybeSingle<Profile>();
    profile = data;
  }

  const email = profile?.email ?? user.email ?? "";
  const name = profile?.full_name?.trim() || email;

  return (
    <>
      <h1 className="font-display mt-4 text-[2.5rem] sm:text-[3.25rem]">{name}</h1>
      {name !== email && <p className="mt-3 text-ink-soft">{email}</p>}

      <div className="mt-12 grid gap-6 sm:grid-cols-2">
        <Card eyebrow="Plan">
          <PlanText profile={profile} />
        </Card>

        <Card eyebrow="Open Spring Notes">
          <p className="text-ink">Plan, teach, library and money — everything the app does, right here in the browser.</p>
          <OpenAppButton className="mt-4" />
          <p className="mt-6 text-sm text-ink-soft">Prefer your phone? Sign in with the same email in the app.</p>
          <StoreBadges className="mt-3" />
        </Card>
      </div>

      <div className="rule mt-12 pt-8">
        <div className="flex flex-wrap items-center gap-4">
          {user.role === "admin" && (
            <Link href="/admin" className="btn btn-outline btn-sm">
              Admin
            </Link>
          )}
          <form action={signOut}>
            <button type="submit" className="btn btn-primary btn-sm">
              Sign out
            </button>
          </form>
        </div>
        <p className="mt-8 text-sm text-ink-muted">
          Want to leave?{" "}
          <Link href="/delete-account" className="link">
            Delete account
          </Link>
        </p>
      </div>
    </>
  );
}

function PlanText({ profile }: { profile: Profile | null }) {
  const source = profile?.entitlement_source ?? "none";
  const expires = profile?.entitlement_expires_at;

  if (source === "code" || source === "admin") {
    return (
      <>
        <p className="font-heading text-2xl text-ink">
          {source === "code" ? "Access code" : "Complimentary access"}
        </p>
        <p className="mt-1 text-sm text-ink-soft">
          {expires ? `Until ${formatDate(expires)}` : "No expiry"}
        </p>
      </>
    );
  }
  if (source === "store" || source === "stripe") {
    return (
      <>
        <p className="font-heading text-2xl text-ink">Subscribed</p>
        <p className="mt-1 text-sm text-ink-soft">
          {expires ? `Renews or ends ${formatDate(expires)}` : "Active"}
        </p>
      </>
    );
  }
  if (source === "trial") {
    return (
      <>
        <p className="font-heading text-2xl text-ink">Free trial</p>
        <p className="mt-1 text-sm text-ink-soft">
          {expires ? `Ends ${formatDate(expires)}` : "Active"}
        </p>
      </>
    );
  }
  return (
    <>
      <p className="font-heading text-2xl text-ink">Free</p>
      <p className="mt-1 text-sm text-ink-soft">14-day trial available in the app</p>
    </>
  );
}

function Card({ eyebrow, children }: { eyebrow: string; children: React.ReactNode }) {
  return (
    <div className="rounded-[4px] border border-rule bg-paper2 px-6 py-6">
      <p className="eyebrow">{eyebrow}</p>
      <div className="mt-4">{children}</div>
    </div>
  );
}

function AccountSkeleton() {
  return (
    <div aria-hidden="true">
      <div className="mt-5 h-10 w-2/3 rounded bg-paper2" />
      <div className="mt-4 h-4 w-1/3 rounded bg-paper2" />
      <div className="mt-12 grid gap-6 sm:grid-cols-2">
        <div className="h-32 rounded-[4px] border border-rule bg-paper2" />
        <div className="h-32 rounded-[4px] border border-rule bg-paper2" />
      </div>
    </div>
  );
}
