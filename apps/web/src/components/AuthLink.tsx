import Link from "next/link";
import { Suspense } from "react";
import { getSessionUser } from "@/lib/auth";

const className = "eyebrow py-1.5 transition-colors hover:text-ink";

function LoginLink() {
  return (
    <Link href="/login" className={className}>
      Log in
    </Link>
  );
}

async function SessionAwareLink() {
  const user = await getSessionUser();
  if (!user) return <LoginLink />;
  return (
    <Link href="/account" className={className}>
      Account
    </Link>
  );
}

/**
 * "Log in" / "Account" header link. Reads the session on the server behind a
 * Suspense boundary so the rest of the layout stays in the static shell.
 */
export function AuthLink() {
  return (
    <Suspense fallback={<LoginLink />}>
      <SessionAwareLink />
    </Suspense>
  );
}
