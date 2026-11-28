import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, Token } from "@/components/LegalPage";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Support",
  description: "Get help with Spring Notes, report a bug, or ask a question.",
  alternates: { canonical: "/support" },
};

export default function SupportPage() {
  return (
    <LegalPage
      title="Support"
      intro="Spring Notes is a small team. You will get a reply from a person, usually within two working days."
    >
      <h2>Email us</h2>
      <p>
        <Token>{site.contactEmail}</Token>
      </p>
      <p>
        Tell us what you were trying to do, what happened instead, and which phone you are on. A
        screenshot helps. If it is about a payment, include the email address on your account and
        whether you bought through the App Store, Google Play or this website.
      </p>

      <h2>Common questions</h2>
      <h3>I have not received my waitlist email</h3>
      <p>
        We send one email when the first builds open. Check spam, and if it is not there, email us
        and we will confirm you are on the list.
      </p>
      <h3>How do I cancel my subscription?</h3>
      <p>
        iPhone: Settings → your name → Subscriptions → Spring Notes → Cancel. Android: Play Store →
        profile → Payments and subscriptions → Subscriptions → Spring Notes → Cancel. Web
        purchases: use the link in your receipt email. Access runs to the end of the paid period.
      </p>
      <h3>How do I restore a purchase on a new phone?</h3>
      <p>
        Sign in with the same account, then open Settings → Restore purchases in the app.
      </p>
      <h3>How do I export my data?</h3>
      <p>Settings → Export data gives you everything as JSON and PDF.</p>
      <h3>How do I delete my account?</h3>
      <p>
        Settings → Delete account in the app, or follow{" "}
        <Link href="/delete-account">these steps</Link>.
      </p>
      <h3>The spring colours are wrong for my studio</h3>
      <p>
        Spring colours are set per studio. Open the studio, change the reformer brand, and every
        class at that studio updates.
      </p>

      <h2>Legal</h2>
      <p>
        <Link href="/privacy">Privacy policy</Link> · <Link href="/terms">Terms of use</Link>
      </p>
    </LegalPage>
  );
}
