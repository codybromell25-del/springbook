import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, Token } from "@/components/LegalPage";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Terms of use",
  description: "The terms for using the Spring Notes app and website.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of use"
      intro="Spring Notes is in development. These terms cover this website and the waitlist today, and will govern the app when it launches. Final terms will be published before release."
    >
      <h2>1. Who you are dealing with</h2>
      <p>
        Spring Notes (&quot;we&quot;) is operated by <Token>{site.legalName}</Token>,{" "}
        <Token>{site.address}</Token>, Ireland. Contact: <Token>{site.contactEmail}</Token>.
      </p>

      <h2>2. What Spring Notes is</h2>
      <p>
        Spring Notes is a planning, teaching-notes and earnings tool for freelance movement
        instructors. It helps you build classes, record spring settings and cues, keep notes, track
        what each studio owes you and produce invoices. It is a tool for your own professional
        judgement, not a substitute for it.
      </p>

      <h2>3. Your account</h2>
      <ul>
        <li>You must be 16 or over and able to enter a contract.</li>
        <li>Keep your login secure. You are responsible for activity under your account.</li>
        <li>One account per person. Studio and team plans will have their own terms later.</li>
      </ul>

      <h2>4. Subscription, trial and cancellation</h2>
      <ul>
        <li>
          Spring Notes is sold as an auto-renewing subscription: {site.pricing.monthly} per month or{" "}
          {site.pricing.yearly} per year, including VAT. Prices may differ slightly by country and
          store.
        </li>
        <li>
          New subscribers get a {site.pricing.trialDays}-day free trial. If you do not cancel before
          the trial ends, the subscription starts and you are charged for the first period.
        </li>
        <li>
          Subscriptions renew automatically at the end of each period until cancelled. Cancel any
          time in your App Store or Google Play subscription settings (or your Stripe customer
          portal for web purchases). Access continues to the end of the paid period.
        </li>
        <li>
          Purchases made through Apple or Google are governed by their terms and refund policies.
          For web purchases, contact us within 14 days of a first charge for a refund.
        </li>
        <li>
          Promotional and trial codes grant access for the period stated and may be withdrawn if
          misused.
        </li>
      </ul>

      <h2>5. Your content</h2>
      <p>
        Everything you create in Spring Notes — classes, exercises, notes, photos, videos, invoices
        — is yours. You give us only the licence needed to store, back up, display and export it
        for you. You are responsible for having the right to upload anything you add, and for what
        you record about clients (see our <Link href="/privacy">Privacy policy</Link>).
      </p>

      <h2>6. The starter library</h2>
      <p>
        The exercises we ship are a starting point, written by us, and are editable. Spring
        settings and cues are suggestions, not instructions. Always apply your own training and
        the manufacturer&apos;s guidance for the equipment in front of you.
      </p>

      <h2>7. Invoices and money</h2>
      <p>
        Spring Notes helps you produce invoices and totals from the information you enter. You are
        responsible for the accuracy of your rates, your tax position (including whether you must
        charge VAT) and for filing with the relevant authority. We do not provide tax or legal
        advice.
      </p>

      <h2>8. Acceptable use</h2>
      <ul>
        <li>Do not use the service to break the law or someone else&apos;s rights.</li>
        <li>Do not attempt to access other people&apos;s data or interfere with the service.</li>
        <li>Do not resell or share your account.</li>
      </ul>

      <h2>9. Availability and changes</h2>
      <p>
        We aim for the app to work reliably, including offline, but cannot promise it will never
        be interrupted. We may change or add features. If we withdraw a feature you paid for, we
        will tell you in advance and you may cancel.
      </p>

      <h2>10. Liability</h2>
      <p>
        To the extent the law allows, we are not liable for indirect loss, lost income or lost
        data beyond what we have charged you in the previous 12 months. Nothing here limits rights
        you have as a consumer under Irish or EU law.
      </p>

      <h2>11. Ending your account</h2>
      <p>
        You can delete your account at any time (see{" "}
        <Link href="/delete-account">Delete account</Link>). We may suspend or close accounts
        that break these terms, with notice where reasonable.
      </p>

      <h2>12. Law</h2>
      <p>
        These terms are governed by the laws of Ireland. If you are a consumer in the EU you also
        keep the protections of your own country&apos;s law.
      </p>

      <h2>Contact</h2>
      <p>
        <Token>{site.legalName}</Token> · <Token>{site.address}</Token> ·{" "}
        <Token>{site.contactEmail}</Token>
      </p>
    </LegalPage>
  );
}
