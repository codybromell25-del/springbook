import Link from "next/link";
import { CalendarDemo } from "@/components/CalendarDemo";
import { PhoneDemo } from "@/components/PhoneDemo";
import {
  FeatureCards,
  HeroStage,
  IconCheck,
  MoneyShowcase,
  PeekPhone,
  ProofRow,
} from "@/components/Showcase";
import { StoreBadges } from "@/components/StoreBadges";
import { WaitlistForm } from "@/components/WaitlistForm";
import { site } from "@/lib/site";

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

const moneySteps = [
  {
    title: "Set each studio's rate once",
    body: "Different studios, different pay. Add them with their reformer brand and what they pay per class.",
  },
  {
    title: "Your timetable logs the classes",
    body: "Recurring sessions land on the calendar. Teach one and it's counted; cancel one and it isn't.",
  },
  {
    title: "Invoice in one tap",
    body: "At month end each studio has a total, a PDF with your details, and a Paid toggle when the money lands.",
  },
];

function Container({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-[1120px] px-5 sm:px-8 ${className}`}>{children}</div>;
}

export default function Home() {
  return (
    <>
      {/* 2. Hero */}
      <section className="pt-16 sm:pt-24">
        <Container className="text-center">
          <p className="eyebrow eyebrow-dot">For freelance Pilates instructors</p>
          <h1 className="font-headline mx-auto mt-5 max-w-[16ch] text-[2.5rem] sm:text-[4rem] lg:text-[5rem]">
            The one app a freelance Pilates instructor <em>needs</em>.
          </h1>
          <p className="mx-auto mt-6 max-w-[34rem] text-[1.0625rem] leading-7 text-ink-soft sm:text-lg sm:leading-8">
            Plan your classes, teach from one clear screen, and know exactly what every studio owes you.
          </p>
          <div id="waitlist" className="mt-9 scroll-mt-28">
            <WaitlistForm align="center" />
            <StoreBadges className="mt-6 justify-center" />
          </div>
        </Container>
        <Container className="mt-14 sm:mt-16">
          <HeroStage />
        </Container>
      </section>

      {/* 3. Proof row */}
      <section className="pt-6 sm:pt-8">
        <Container>
          <ProofRow />
        </Container>
      </section>

      {/* 4. Feature cards */}
      <section id="features" className="scroll-mt-20 py-18 sm:py-24">
        <Container>
          <div className="mx-auto max-w-[40rem] text-center">
            <p className="eyebrow eyebrow-dot">What&apos;s inside</p>
            <h2 className="font-headline mt-4 text-[2.5rem] sm:text-[3rem]">
              Four parts, <em>all linked</em>.
            </h2>
            <p className="mt-5 text-ink-soft">
              The plans, the springs, the room and the money — in one place, on the phone already in your bag.
            </p>
          </div>
          <div className="mt-12 sm:mt-14">
            <FeatureCards />
          </div>
        </Container>
      </section>

      {/* 5. Try it */}
      <section id="try" className="scroll-mt-20 pb-18 sm:pb-24">
        <Container>
          <div className="panel overflow-hidden px-5 py-12 sm:px-10 sm:py-16 lg:px-14">
            <PhoneDemo />
          </div>
        </Container>
      </section>

      {/* 5b. Connect your calendar */}
      <section id="calendar" className="scroll-mt-20 pb-18 sm:pb-24">
        <Container>
          <div className="overflow-hidden rounded-[2rem] bg-sage-soft px-5 py-12 sm:px-10 sm:py-16 lg:px-14">
            <CalendarDemo />
          </div>
          <p className="mx-auto mt-5 max-w-[40rem] text-center text-sm text-ink-muted">
            On your phone this reads your Google or Apple calendar directly — no copy-paste. Two-way Google sync is on
            the roadmap.
          </p>
        </Container>
      </section>

      {/* 6. How your money works */}
      <section className="bg-paper2 py-18 sm:py-24">
        <Container>
          <div className="grid items-center gap-12 lg:grid-cols-[1fr_1fr] lg:gap-16">
            <div>
              <p className="eyebrow eyebrow-dot">How your money works</p>
              <h2 className="font-headline mt-4 text-[2.5rem] sm:text-[3rem]">
                Money that <em>adds itself up</em>.
              </h2>
              <p className="mt-5 max-w-[30rem] text-ink-soft">
                Expected earnings before the month starts. Taught earnings as it goes. Nothing to re-type.
              </p>
              <ol className="mt-10 space-y-8">
                {moneySteps.map((s, i) => (
                  <li key={s.title} className="flex gap-5">
                    <span className="font-numeral grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white text-[1.0625rem] text-ink shadow-[0_1px_2px_rgba(20,18,14,.06)]">
                      {i + 1}
                    </span>
                    <div>
                      <h3 className="font-heading text-[1.25rem] text-ink">{s.title}</h3>
                      <p className="mt-1.5 max-w-[26rem] text-[1.0625rem] leading-7 text-ink-soft">{s.body}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
            <MoneyShowcase />
          </div>
        </Container>
      </section>

      {/* 7. Pricing */}
      <section id="pricing" className="scroll-mt-20 py-18 sm:py-24">
        <Container>
          <div className="mx-auto max-w-[40rem] text-center">
            <p className="eyebrow eyebrow-dot">Pricing</p>
            <h2 className="font-headline mt-4 text-[2.5rem] sm:text-[3rem]">
              Less than a third of <em>one class</em>.
            </h2>
            <p className="mt-5 text-ink-soft">
              One plan, everything included. {site.pricing.trialDays}-day free trial, cancel any time from your
              phone.
            </p>
          </div>
          <div className="card mx-auto mt-12 max-w-[760px] overflow-hidden text-center">
            <p className="eyebrow !text-ink border-b border-butter bg-butter-soft py-2.5">{site.pricing.trialDays}-day free trial</p>
            <div className="p-8 sm:p-12">
              <p className="flex flex-wrap items-baseline justify-center gap-x-2">
                <span className="font-headline text-[4.5rem] !tracking-[-0.05em] text-ink sm:text-[6rem]">
                  {site.pricing.monthly}
                </span>
                <span className="text-lg font-medium text-ink-muted">/month</span>
              </p>
              <p className="mt-2 text-ink-soft">
                or <span className="font-semibold text-ink">{site.pricing.yearly}</span> a year — two months free
              </p>
              <ul className="mx-auto mt-10 grid max-w-[600px] gap-x-8 gap-y-4 text-left sm:grid-cols-2">
                {pricingIncludes.map((item) => (
                  <li key={item} className="flex items-start gap-3 text-[1.0625rem] leading-7">
                    <span className="mt-1 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-sage text-white">
                      <IconCheck className="h-3 w-3" />
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-10">
                <Link href="/#waitlist" className="btn btn-primary w-full sm:w-auto sm:min-w-[220px]">
                  Join the waitlist
                </Link>
              </div>
              <p className="mt-4 text-sm text-ink-muted">Prices include VAT · Cancel any time</p>
            </div>
          </div>
        </Container>
      </section>

      {/* 8. FAQ */}
      <section id="faq" className="scroll-mt-20 bg-paper2 py-18 sm:py-24">
        <Container>
          <div className="mx-auto max-w-[40rem] text-center">
            <p className="eyebrow eyebrow-dot">Questions</p>
            <h2 className="font-headline mt-4 text-[2.5rem] sm:text-[3rem]">
              Asked <em>often</em>.
            </h2>
          </div>
          <div className="mt-12 grid gap-4 md:grid-cols-2 md:gap-5">
            {faqs.map((f) => (
              <details key={f.q} className="faq card card-sm group self-start p-6 sm:p-7">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-left">
                  <span className="font-heading text-[1.125rem] text-ink sm:text-[1.25rem]">{f.q}</span>
                  <span aria-hidden="true" className="faq-icon relative h-3.5 w-3.5 shrink-0" />
                </summary>
                <p className="mt-4 text-[1.0625rem] leading-7 text-ink-soft">{f.a}</p>
              </details>
            ))}
          </div>
        </Container>
      </section>

      {/* 9. Final CTA */}
      <section className="overflow-hidden bg-ink pt-18 text-white sm:pt-24">
        <Container className="text-center">
          <p className="eyebrow !text-white/60">Launching</p>
          <h2 className="font-headline mx-auto mt-4 max-w-[18ch] text-[2.5rem] text-white sm:text-[3.5rem]">
            First instructor builds open <em className="text-butter">January 2027</em>.
          </h2>
          <p className="mx-auto mt-5 max-w-[30rem] text-white/70">
            Join the waitlist and we&apos;ll send one email when it&apos;s ready, with a {site.pricing.trialDays}
            -day trial.
          </p>
          <div className="mt-9">
            <WaitlistForm tone="dark" align="center" />
          </div>
          <PeekPhone />
        </Container>
      </section>
    </>
  );
}
