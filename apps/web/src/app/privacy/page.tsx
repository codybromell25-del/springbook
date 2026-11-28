import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, Token } from "@/components/LegalPage";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy policy",
  description:
    "How Spring Notes collects, stores and protects your data. EU-hosted, GDPR-first, with export and deletion built in.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy policy"
      intro="Spring Notes is in development. This policy describes how we handle data today and how the app will handle it at launch. It will be finalised before the app is released on the App Store and Google Play."
    >
      <h2>Who we are</h2>
      <p>
        Spring Notes is published by <Token>{site.legalName}</Token>, <Token>{site.address}</Token>,
        Ireland. For anything about your data, email <Token>{site.contactEmail}</Token>. We are
        the data controller for your account and for this website. For notes you choose to write
        about your clients, you are the controller and we are the processor (see below).
      </p>

      <h2>What we collect</h2>
      <h3>Website</h3>
      <ul>
        <li>
          <strong>Waitlist:</strong> your email address and the fact you signed up from the web.
          Used only to tell you when the app is ready. Deleted on request, or within 12 months of
          launch.
        </li>
        <li>
          <strong>Hosting logs:</strong> our host (Vercel) records standard request logs, including
          IP address, for security and reliability. We do not run advertising trackers.
        </li>
      </ul>
      <h3>App</h3>
      <ul>
        <li>
          <strong>Account:</strong> email address, name if you give one, and a sign-in identifier
          from Apple or Google if you use those to log in.
        </li>
        <li>
          <strong>Your content:</strong> classes, exercise library entries, photos or videos you
          add, studios, pay rates, class logs, invoices and after-class notes.
        </li>
        <li>
          <strong>Subscription status:</strong> whether your trial or subscription is active. We
          never see your card number. Purchases are handled by Apple, Google or Stripe.
        </li>
        <li>
          <strong>Diagnostics:</strong> crash reports and basic usage events so we can fix bugs.
          No advertising identifiers.
        </li>
      </ul>

      <h2>Notes about clients</h2>
      <p>
        After-class notes may describe how a client moved or what they need next time. Depending
        on what you write, this can be health data under Article 9 GDPR. You decide what to record;
        we store it for you. In GDPR terms you are the <strong>controller</strong> of client notes
        and Spring Notes is your <strong>processor</strong>. We recommend:
      </p>
      <ul>
        <li>Record only what you need to teach the next class well.</li>
        <li>Use first names or initials rather than full names where you can.</li>
        <li>Tell clients you keep brief teaching notes and delete them if asked.</li>
      </ul>
      <p>
        Client notes are encrypted in transit and at rest, are only visible to your account, and
        are never used by us for any other purpose. You can export or delete notes for an
        individual client from inside the app.
      </p>

      <h2>Where your data lives</h2>
      <p>
        Your account and content are stored with <strong>Supabase</strong> in the European Union
        (Ireland region). Supabase&apos;s data processing agreement applies. Data stays inside the
        EU unless one of the providers below needs it to do their job, in which case standard
        contractual clauses or an adequacy decision cover the transfer.
      </p>

      <h2>Providers we use</h2>
      <ul>
        <li>
          <strong>Supabase</strong> (EU, Ireland) — database, authentication and file storage.
        </li>
        <li>
          <strong>Apple</strong> and <strong>Google</strong> — app distribution, Sign in with
          Apple / Google, and in-app subscriptions. Their own privacy policies apply to purchases.
        </li>
        <li>
          <strong>RevenueCat</strong> — confirms your subscription status across iOS, Android and
          web. Receives an anonymous app user ID and purchase receipts, not your card details.
        </li>
        <li>
          <strong>Stripe</strong> — payments made on this website. Stripe receives your card and
          billing details directly; we receive a confirmation and a customer ID.
        </li>
        <li>
          <strong>Resend</strong> — sends transactional email (waitlist confirmation, sign-in
          links, receipts). Receives your email address and the message content.
        </li>
        <li>
          <strong>Vercel</strong> — hosts this website.
        </li>
      </ul>

      <h2>Why we process it (legal bases)</h2>
      <ul>
        <li>
          <strong>Contract:</strong> providing the app and your subscription.
        </li>
        <li>
          <strong>Legitimate interests:</strong> security, fraud prevention, fixing bugs.
        </li>
        <li>
          <strong>Consent:</strong> the waitlist, and any optional marketing email. You can
          withdraw at any time.
        </li>
        <li>
          <strong>Legal obligation:</strong> keeping invoice and tax records.
        </li>
      </ul>

      <h2>How long we keep it</h2>
      <p>
        Your content stays while your account exists. When you delete your account, your content
        is removed from live systems within 30 days and from backups within 90 days. Purchase
        records needed for tax are kept for six years as required by Irish law. Diagnostics are
        kept for 90 days.
      </p>

      <h2>Your rights</h2>
      <p>
        You can access, correct, export and delete your data, object to processing, and complain
        to a supervisory authority. In Ireland that is the Data Protection Commission
        (dataprotection.ie).
      </p>
      <ul>
        <li>
          <strong>Export:</strong> Settings → Export data in the app gives you everything in
          portable formats (JSON and PDF).
        </li>
        <li>
          <strong>Delete:</strong> Settings → Delete account in the app, or follow the steps on{" "}
          <Link href="/delete-account">Delete account</Link>.
        </li>
        <li>
          <strong>Anything else:</strong> email <Token>{site.contactEmail}</Token>. We reply
          within 30 days.
        </li>
      </ul>

      <h2>Children</h2>
      <p>Spring Notes is for working instructors and is not intended for anyone under 16.</p>

      <h2>Changes</h2>
      <p>
        We will post any changes here and update the date above. If a change is significant we
        will email account holders before it takes effect.
      </p>

      <h2>Contact</h2>
      <p>
        <Token>{site.legalName}</Token>
        <br />
        <Token>{site.address}</Token>
        <br />
        <Token>{site.contactEmail}</Token>
      </p>
    </LegalPage>
  );
}
