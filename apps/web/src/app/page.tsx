import Link from "next/link";
import { DemoBuilder } from "@/components/DemoBuilder";
import { HeroCarousel } from "@/components/HeroCarousel";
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

const differences = [
  ["Your plans, not the studio's", "Everything you build is yours. Take it with you from studio to studio."],
  ["Per-studio spring colours", "Set each studio's reformer brand once. The right colours show up in that room."],
  ["Your pay, by studio", "Different rates for different studios, totalled every month, invoiced in one tap."],
  ["No phone on the reformer", "Print the class card. Run-through mode is readable from across the room."],
];

function Numeral({ n }: { n: number }) {
  return (
    <span className="font-numeral text-brass" aria-hidden="true">
      0{n}
    </span>
  );
}

function Ornament() {
  return (
    <div className="mx-auto max-w-[1100px] px-5 sm:px-8" aria-hidden="true">
      <div className="ornament">
        <span className="text-[0.625rem] leading-none">◆</span>
      </div>
    </div>
  );
}

export default function Home() {
  return (
    <>
      {/* Hero */}
      <section className="mx-auto grid max-w-[1100px] gap-16 px-5 pb-20 pt-16 sm:px-8 sm:pt-24 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:gap-12 lg:pb-28 lg:pt-28">
        <div>
          <p className="eyebrow">For freelance Pilates instructors</p>
          <h1 className="font-display mt-6 text-[2.5rem] sm:text-[3.5rem] lg:text-[4.25rem]">
            The one app a freelance Pilates instructor needs.
          </h1>
          <p className="mt-7 max-w-xl text-lg leading-8 text-ink sm:text-xl sm:leading-9">
            Plan your classes, prep and review them, and keep track of what you&apos;re owed.
          </p>
          <div id="waitlist" className="mt-10 scroll-mt-28">
            <WaitlistForm />
            <StoreBadges className="mt-6" />
          </div>
        </div>
        <div className="flex justify-center lg:justify-self-end">
          <HeroCarousel />
        </div>
      </section>

      <Ornament />

      {/* Try it — live demo builder */}
      <section id="try" className="scroll-mt-20">
        <div className="mx-auto max-w-[1100px] px-5 py-20 sm:px-8 sm:py-28">
          <p className="eyebrow">The builder</p>
          <h2 className="font-display mt-6 text-[2.25rem] sm:text-[3rem]">
            Try it. <span className="italic">No sign-up.</span>
          </h2>
          <p className="mt-5 max-w-lg leading-7 text-ink-soft">
            Add a few exercises and watch the spring changes fall.
          </p>
          <div className="mt-12">
            <DemoBuilder />
          </div>
        </div>
      </section>

      <Ornament />

      {/* Problem */}
      <section className="mx-auto max-w-[1100px] px-5 py-20 sm:px-8 sm:py-28">
        <p className="eyebrow">The problem</p>
        <p className="font-heading mt-6 max-w-3xl text-[1.625rem] leading-[1.35] sm:text-[2.125rem]">
          Most instructors teach for two to five studios a week. The plans are in a notebook,
          the springs are in your head, the phone is propped on the reformer, and who owes what
          is in a spreadsheet. <span className="italic text-accent">Spring Notes puts all four in one place.</span>
        </p>
      </section>

      {/* Benefits */}
      <section id="features" className="scroll-mt-20 border-t border-rule">
        <div className="mx-auto max-w-[1100px] px-5 py-24 sm:px-8 sm:py-32">
          <p className="eyebrow">Four parts, all linked</p>
          <ol className="mt-12 grid gap-14 sm:grid-cols-2 sm:gap-x-14 sm:gap-y-20">
            {benefits.map((b, i) => (
              <li key={b.title} className="flex flex-col border-t border-rule pt-6">
                <h3 className="font-heading flex items-baseline gap-3 text-[1.75rem] sm:text-[2rem]">
                  <Numeral n={i + 1} />
                  <span>{b.title}</span>
                </h3>
                <p className="mt-4 text-lg font-medium leading-7 text-ink">{b.lead}</p>
                <p className="mt-3 leading-7 text-ink-soft">{b.body}</p>
                <ul className="mt-6 space-y-2.5 text-[0.9375rem]">
                  {b.points.map((p) => (
                    <li key={p} className="flex items-start gap-3">
                      <span aria-hidden="true" className="mt-[11px] h-px w-3 shrink-0 bg-brass" />
                      <span>{p}</span>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Instructor, not studio */}
      <section className="border-t border-rule">
        <div className="mx-auto grid max-w-[1100px] gap-12 px-5 py-24 sm:px-8 sm:py-32 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
          <div>
            <p className="eyebrow">Who it is for</p>
            <h2 className="font-display mt-6 text-[2.25rem] sm:text-[3rem]">
              Built for the instructor, not the studio.
            </h2>
            <p className="mt-6 leading-7 text-ink-soft">
              Booking software is built for the studio owner. Coaching apps are built for
              one-to-one gym programmes. Nobody builds for the freelancer who teaches group
              classes across several rooms, with different reformers in each, and gets paid by
              four different people at the end of the month.
            </p>
          </div>
          <dl className="grid border-t border-rule sm:grid-cols-2 sm:gap-x-12">
            {differences.map(([t, d]) => (
              <div key={t} className="border-b border-rule py-6">
                <dt className="font-heading text-xl">{t}</dt>
                <dd className="mt-2 text-[0.9375rem] leading-6 text-ink-soft">{d}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="scroll-mt-20 border-t border-rule">
        <div className="mx-auto grid max-w-[1100px] gap-12 px-5 py-24 sm:px-8 sm:py-32 lg:grid-cols-[1fr_1fr] lg:items-start lg:gap-16">
          <div>
            <p className="eyebrow">Pricing</p>
            <h2 className="font-display mt-6 text-[2.25rem] sm:text-[3rem]">
              Less than a third of one class.
            </h2>
            <p className="mt-5 text-lg leading-8 text-ink">
              {site.pricing.monthly} a month, or {site.pricing.yearly} a year — two months free.
            </p>
            <p className="mt-4 max-w-md leading-7 text-ink-soft">
              One plan, everything included. Start with a {site.pricing.trialDays}-day free trial
              and cancel any time from your phone&apos;s subscription settings.
            </p>
          </div>
          <div className="rounded-[4px] border border-rule bg-paper2 p-7 sm:p-10">
            <p className="eyebrow eyebrow-brass">{site.pricing.trialDays}-day free trial</p>
            <div className="mt-5 flex flex-wrap items-baseline gap-x-8 gap-y-3">
              <p className="flex items-baseline gap-2">
                <span className="font-numeral text-[3.5rem] leading-none sm:text-[4rem]">
                  {site.pricing.monthly}
                </span>
                <span className="eyebrow">per month</span>
              </p>
              <p className="flex items-baseline gap-2">
                <span className="eyebrow">or</span>
                <span className="font-numeral text-[1.75rem] leading-none">{site.pricing.yearly}</span>
                <span className="eyebrow">per year</span>
              </p>
            </div>
            <p className="mt-4 text-sm text-ink-soft">
              Two months free on the yearly plan · Cancel any time · Prices include VAT
            </p>
            <ul className="mt-8 divide-y divide-rule border-y border-rule text-[0.9375rem]">
              {pricingIncludes.map((item) => (
                <li key={item} className="flex items-start gap-3 py-2.5">
                  <span aria-hidden="true" className="mt-[7px] h-[5px] w-[5px] shrink-0 rotate-45 bg-brass" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <div className="mt-8">
              <Link href="/#waitlist" className="btn btn-primary w-full sm:w-auto">
                Join the waitlist
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="scroll-mt-20 border-t border-rule">
        <div className="mx-auto max-w-[1100px] px-5 py-24 sm:px-8 sm:py-32">
          <p className="eyebrow">Questions</p>
          <div className="mt-8 max-w-3xl divide-y divide-rule border-y border-rule">
            {faqs.map((f) => (
              <details key={f.q} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-left [&::-webkit-details-marker]:hidden">
                  <span className="font-heading text-xl sm:text-[1.375rem]">{f.q}</span>
                  <span
                    aria-hidden="true"
                    className="relative h-4 w-4 shrink-0 before:absolute before:left-0 before:top-1/2 before:h-px before:w-4 before:-translate-y-1/2 before:bg-brass after:absolute after:left-1/2 after:top-0 after:h-4 after:w-px after:-translate-x-1/2 after:bg-brass after:transition-transform group-open:after:scale-y-0"
                  />
                </summary>
                <p className="mt-4 max-w-2xl leading-7 text-ink-soft">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <Ornament />

      {/* Closing CTA */}
      <section className="mx-auto max-w-[1100px] px-5 pb-28 pt-20 text-center sm:px-8 sm:pb-36 sm:pt-28">
        <p className="eyebrow eyebrow-brass">Launching</p>
        <h2 className="font-display mx-auto mt-6 max-w-2xl text-[2.25rem] sm:text-[3rem]">
          First instructor builds open in January 2027.
        </h2>
        <p className="mx-auto mt-5 max-w-lg leading-7 text-ink-soft">
          Join the waitlist and we&apos;ll send one email when it&apos;s ready, with a{" "}
          {site.pricing.trialDays}-day trial.
        </p>
        <div className="mx-auto mt-10 flex justify-center">
          <div className="w-full sm:max-w-md">
            <WaitlistForm compact />
          </div>
        </div>
      </section>
    </>
  );
}
