import Link from "next/link";
import { PhoneMock } from "@/components/PhoneMock";
import { StoreBadges } from "@/components/StoreBadges";
import { WaitlistForm } from "@/components/WaitlistForm";
import { site } from "@/lib/site";

const benefits = [
  {
    title: "Plan",
    lead: "Build a class in minutes.",
    body: "Pick mat or reformer, 45 or 55 minutes, and a level. Drag exercises in from your library and watch the time add up. Springs, bar, headrest and straps are saved per exercise, and a spring-change counter shows how often the room changes springs so you can reorder to cut it down.",
    points: ["Blocks: warm-up, centre, standing, finish", "Duplicate last week's class", "Build a 6-week block that progresses"],
  },
  {
    title: "Prep and review",
    lead: "Teach the people in front of you, not a screen.",
    body: "Flick through order, springs and key cues before class. Print a one-page class card and leave the phone off the reformer. Afterwards, note what worked and who needs what next time.",
    points: ["Run-through mode", "One-page printable class card", "After-class notes"],
  },
  {
    title: "Library",
    lead: "Your own exercise bank.",
    body: "Every exercise with its set-up, springs, the why, cues, progressions and regressions. Grouped by movement pattern, searchable, and seeded with a ready-made library you can edit from day one.",
    points: ["Starter set of mat and reformer exercises", "Everything editable", "Add your own photos or videos"],
  },
  {
    title: "Money",
    lead: "Know what you've earned and who owes you.",
    body: "Add each studio with its pay rate. Every class you teach is logged against a studio automatically, so you can see what each one owes you this month and send an invoice in one tap.",
    points: ["Per-studio totals", "One-tap invoice, ready to send", "Running yearly total for your tax return"],
  },
];

const faqs = [
  {
    q: "Does it work offline?",
    a: "Yes. Your classes, library and notes live on your phone first and sync in the background when you have signal. Bad studio wifi won't stop a class card from opening.",
  },
  {
    q: "Which reformers and spring colours does it support?",
    a: "Springs are stored as light, medium and heavy plus a count, and shown in the colours of the reformer brand at each studio. A red spring on a Balanced Body bed and a red on a Merrithew mean different things, so you set the brand once per studio and Spring Notes shows the right colours for that room. Any brand you can describe will work.",
  },
  {
    q: "Can I invoice studios from the app?",
    a: "Yes. Each studio has a pay rate, each class you teach is logged against it, and you can generate a one-tap PDF invoice for the month with your details, line items, totals and bank details. Invoices default to no VAT line; a VAT option is planned for registered instructors.",
  },
  {
    q: "How do I cancel?",
    a: "Any time, from your App Store or Google Play subscription settings. Your plan runs to the end of the paid period and does not renew. You can export your data before you go.",
  },
  {
    q: "Where is my data stored, and is it GDPR-compliant?",
    a: "Your data is hosted in the EU (Supabase, Ireland region). You stay the controller of anything you write about clients; we act as processor. You can export or delete your account and data at any time from inside the app, or by emailing us. See the Privacy page for the detail.",
  },
  {
    q: "Is there a free trial?",
    a: `Yes, ${site.pricing.trialDays} days, on both iOS and Android. You'll be reminded before it ends and you can cancel before you're charged.`,
  },
];

const pricingIncludes = [
  "Unlimited classes, blocks and exercises",
  "Run-through mode and printable class cards",
  "Studios, pay rates and monthly totals",
  "One-tap invoices and yearly total",
  "Works offline, syncs across your devices",
  "iOS and Android",
];

export default function Home() {
  return (
    <>
      {/* Hero */}
      <section className="mx-auto grid max-w-5xl gap-14 px-5 pb-20 pt-16 sm:px-8 sm:pt-24 lg:grid-cols-[1.15fr_0.85fr] lg:items-center lg:gap-10 lg:pb-28">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-muted">
            For freelance Pilates instructors
          </p>
          <h1 className="mt-4 text-[2.5rem] font-semibold leading-[1.05] tracking-[-0.03em] sm:text-6xl">
            The one app a freelance Pilates instructor needs.
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-muted">
            Plan your classes, prep and review them, and keep track of what you&apos;re
            owed.
          </p>
          <div id="waitlist" className="mt-10 scroll-mt-28">
            <WaitlistForm />
            <StoreBadges className="mt-6" />
          </div>
        </div>
        <div className="lg:justify-self-end">
          <PhoneMock />
        </div>
      </section>

      {/* Problem */}
      <section className="border-y border-line bg-surface">
        <div className="mx-auto max-w-5xl px-5 py-16 sm:px-8 sm:py-20">
          <p className="max-w-3xl text-xl leading-9 tracking-tight sm:text-2xl sm:leading-10">
            Most instructors teach for two to five studios a week. The plans are in a
            notebook, the springs are in your head, the phone is propped on the
            reformer, and who owes what is in a spreadsheet. Spring Notes puts all
            four in one place.
          </p>
        </div>
      </section>

      {/* Benefits */}
      <section id="features" className="mx-auto max-w-5xl scroll-mt-20 px-5 py-20 sm:px-8 sm:py-28">
        <h2 className="text-sm font-medium uppercase tracking-[0.14em] text-muted">
          Four parts, all linked
        </h2>
        <ol className="mt-10 grid gap-12 sm:grid-cols-2 sm:gap-x-12 sm:gap-y-16">
          {benefits.map((b, i) => (
            <li key={b.title} className="flex flex-col">
              <p className="text-sm tabular-nums text-muted">0{i + 1}</p>
              <h3 className="mt-2 text-2xl font-semibold tracking-tight">{b.title}</h3>
              <p className="mt-2 text-lg font-medium leading-7">{b.lead}</p>
              <p className="mt-3 leading-7 text-muted">{b.body}</p>
              <ul className="mt-5 space-y-2 text-sm">
                {b.points.map((p) => (
                  <li key={p} className="flex items-start gap-3">
                    <span aria-hidden="true" className="mt-[9px] h-1 w-3 shrink-0 bg-foreground" />
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </section>

      {/* Instructor, not studio */}
      <section className="border-y border-line">
        <div className="mx-auto grid max-w-5xl gap-10 px-5 py-20 sm:px-8 sm:py-28 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <h2 className="text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
              Built for the instructor, not the studio.
            </h2>
            <p className="mt-5 leading-7 text-muted">
              Booking software is built for the studio owner. Coaching apps are built
              for one-to-one gym programmes. Nobody builds for the freelancer who
              teaches group classes across several rooms, with different reformers in
              each, and gets paid by four different people at the end of the month.
            </p>
          </div>
          <dl className="grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-2">
            {[
              ["Your plans, not the studio's", "Everything you build is yours. Take it with you from studio to studio."],
              ["Per-studio spring colours", "Set each studio's reformer brand once. The right colours show up in that room."],
              ["Your pay, by studio", "Different rates for different studios, totalled every month, invoiced in one tap."],
              ["No phone on the reformer", "Print the class card. Run-through mode is readable from across the room."],
            ].map(([t, d]) => (
              <div key={t} className="bg-background p-6">
                <dt className="font-medium">{t}</dt>
                <dd className="mt-2 text-sm leading-6 text-muted">{d}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="mx-auto max-w-5xl scroll-mt-20 px-5 py-20 sm:px-8 sm:py-28">
        <div className="grid gap-10 lg:grid-cols-[1fr_1fr] lg:items-start">
          <div>
            <h2 className="text-sm font-medium uppercase tracking-[0.14em] text-muted">Pricing</h2>
            <p className="mt-4 text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
              Less than a third of one class fee.
            </p>
            <p className="mt-5 max-w-md leading-7 text-muted">
              One plan, everything included. Start with a {site.pricing.trialDays}-day free
              trial and cancel any time from your phone&apos;s subscription settings.
            </p>
          </div>
          <div className="rounded-2xl border border-foreground p-7 sm:p-9">
            <div className="flex flex-wrap items-baseline gap-x-6 gap-y-2">
              <p>
                <span className="text-4xl font-semibold tracking-tight">{site.pricing.monthly}</span>
                <span className="text-muted"> / month</span>
              </p>
              <p className="text-muted">
                or <span className="font-medium text-foreground">{site.pricing.yearly}</span> / year
                <span className="text-sm"> (two months free)</span>
              </p>
            </div>
            <p className="mt-3 text-sm text-muted">
              {site.pricing.trialDays}-day free trial · Cancel any time · Prices include VAT
            </p>
            <ul className="mt-7 space-y-3 text-sm">
              {pricingIncludes.map((item) => (
                <li key={item} className="flex items-start gap-3">
                  <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" className="mt-[3px] shrink-0">
                    <path d="M3 8.5l3 3 7-7" fill="none" className="stroke-foreground" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <div className="mt-8">
              <Link
                href="/#waitlist"
                className="inline-flex h-12 w-full items-center justify-center rounded-full bg-foreground px-6 text-[15px] font-medium text-background transition-opacity hover:opacity-85 sm:w-auto"
              >
                Join the waitlist
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="border-t border-line">
        <div className="mx-auto max-w-5xl scroll-mt-20 px-5 py-20 sm:px-8 sm:py-28">
          <h2 className="text-sm font-medium uppercase tracking-[0.14em] text-muted">Questions</h2>
          <div className="mt-8 divide-y divide-line border-y border-line">
            {faqs.map((f) => (
              <details key={f.q} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-left font-medium [&::-webkit-details-marker]:hidden">
                  <span>{f.q}</span>
                  <span
                    aria-hidden="true"
                    className="relative h-4 w-4 shrink-0 before:absolute before:left-0 before:top-1/2 before:h-px before:w-4 before:-translate-y-1/2 before:bg-foreground after:absolute after:left-1/2 after:top-0 after:h-4 after:w-px after:-translate-x-1/2 after:bg-foreground after:transition-transform group-open:after:scale-y-0"
                  />
                </summary>
                <p className="mt-3 max-w-2xl leading-7 text-muted">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Closing CTA */}
      <section className="mx-auto max-w-5xl px-5 pb-24 pt-8 sm:px-8">
        <div className="rounded-2xl bg-surface px-6 py-12 sm:px-12 sm:py-16">
          <h2 className="text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
            First instructor builds open in January 2027.
          </h2>
          <p className="mt-4 max-w-lg leading-7 text-muted">
            Join the waitlist and we&apos;ll send one email when it&apos;s ready, with a{" "}
            {site.pricing.trialDays}-day trial.
          </p>
          <div className="mt-8">
            <WaitlistForm />
          </div>
        </div>
      </section>
    </>
  );
}
