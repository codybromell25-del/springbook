import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, Token } from "@/components/LegalPage";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Delete your account",
  description:
    "How to delete your Spring Notes account and data, from inside the app or by email request.",
  alternates: { canonical: "/delete-account" },
};

export default function DeleteAccountPage() {
  return (
    <LegalPage
      title="Delete your account"
      intro="You can delete your Spring Notes account and all of its data at any time. There are two ways."
    >
      <h2>Option 1 — In the app (fastest)</h2>
      <ul>
        <li>Open Spring Notes and go to Settings.</li>
        <li>Tap Delete account.</li>
        <li>Confirm. If you want a copy of your data first, tap Export data before you do this.</li>
      </ul>
      <p>
        Deletion is immediate from your point of view. Everything is removed from live systems
        within 30 days and from backups within 90 days.
      </p>

      <h2>Option 2 — By email</h2>
      <p>
        If you cannot access the app, email <Token>{site.contactEmail}</Token> from the address on
        your account with the subject line &quot;Delete my account&quot;. We will verify it is you
        and confirm deletion within 30 days.
      </p>

      <h2>What gets deleted</h2>
      <ul>
        <li>Your account and login, including any Sign in with Apple or Google link.</li>
        <li>All classes, blocks, library entries, photos and videos.</li>
        <li>Studios, pay rates, class logs, after-class notes and client notes.</li>
        <li>Generated invoices and class cards stored in your account.</li>
        <li>Your waitlist entry, if you had one.</li>
      </ul>

      <h2>What we keep, and why</h2>
      <ul>
        <li>
          Purchase and invoice records required by Irish tax law, for six years. These do not
          include your class content.
        </li>
        <li>Anonymised crash and usage statistics that cannot be linked back to you.</li>
      </ul>

      <h2>Your subscription</h2>
      <p>
        Deleting your account does not automatically cancel a subscription bought through the App
        Store or Google Play — those are managed by Apple and Google. Cancel it in your phone&apos;s
        subscription settings before or after deleting. See <Link href="/support">Support</Link>{" "}
        for step-by-step instructions.
      </p>

      <p>
        Full details are in our <Link href="/privacy">Privacy policy</Link>.
      </p>
    </LegalPage>
  );
}
