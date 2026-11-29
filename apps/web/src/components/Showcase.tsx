import type { CSSProperties, ReactNode } from "react";
import { HomeScreen, Phone, SpringDots } from "@/components/PhoneMock";
import { LibraryScreen, MoneyScreen, PlanScreen, RunThroughScreen } from "@/components/HeroScreens";

/*
 * Marketing-page compositions built from the phone device frame and the five app screens.
 * Everything is CSS/HTML/inline SVG — no images. Phones are decorative (aria-hidden) and each
 * composition carries an sr-only description.
 */

/** A phone with a real drop shadow, positioned by the parent. */
export function ShadowPhone({ children, style, className = "" }: { children: ReactNode; style?: CSSProperties; className?: string }) {
  return (
    <Phone className={`phone-shadow ${className}`} style={style}>
      {children}
    </Phone>
  );
}

/* ---------- Hero stage: three overlapping phones ---------- */

export function HeroStage() {
  return (
    <div className="relative">
      <p className="sr-only">
        Three phones showing Spring Notes: the class builder in the centre with minutes, spring changes and
        exercises counted live; the home screen on the left with the next class and this month&apos;s earnings;
        and run-through mode on the right, showing the current exercise and its springs.
      </p>

      {/* Desktop / tablet: three phones. */}
      <div
        aria-hidden="true"
        className="panel relative hidden h-[560px] overflow-hidden sm:block lg:h-[600px]"
      >
        {/* Left — Home */}
        <div
          className="absolute top-[112px] origin-top transform-gpu"
          style={{ left: "calc(50% - 150px - 272px)", transform: "rotate(-6deg) scale(0.9)" }}
        >
          <ShadowPhone>
            <HomeScreen />
          </ShadowPhone>
        </div>
        {/* Right — Run-through */}
        <div
          className="absolute top-[112px] origin-top transform-gpu"
          style={{ left: "calc(50% + 150px - 28px)", transform: "rotate(6deg) scale(0.9)" }}
        >
          <ShadowPhone>
            <RunThroughScreen />
          </ShadowPhone>
        </div>
        {/* Centre — Builder, upright, in front */}
        <div className="absolute left-1/2 top-[56px] -translate-x-1/2 transform-gpu">
          <ShadowPhone>
            <PlanScreen />
          </ShadowPhone>
        </div>
      </div>

      {/* Mobile: one phone. */}
      <div aria-hidden="true" className="panel relative h-[420px] overflow-hidden sm:hidden">
        <div className="absolute left-1/2 top-[40px] origin-top -translate-x-1/2 transform-gpu scale-[0.82]">
          <ShadowPhone>
            <HomeScreen />
          </ShadowPhone>
        </div>
      </div>
    </div>
  );
}

/* ---------- Proof row: three claims with a tiny UI fragment each ---------- */

function MiniStat({ n, of, label }: { n: string; of?: string; label: string }) {
  return (
    <div className="min-w-0">
      <p className="font-numeral text-[28px] leading-none text-ink">
        {n}
        {of ? <span className="text-[15px] text-ink-muted"> / {of}</span> : null}
      </p>
      <p className="eyebrow mt-2 !text-[10px]">{label}</p>
    </div>
  );
}

const proofs: { title: string; body: string; fragment: ReactNode }[] = [
  {
    title: "Build a class in under 5 minutes",
    body: "Pick the format, drag exercises in, watch the clock fill.",
    fragment: (
      <div className="grid grid-cols-3 gap-3 rounded-2xl border border-rule bg-paper px-5 py-4">
        <MiniStat n="49" of="55" label="Minutes" />
        <MiniStat n="3" label="Changes" />
        <MiniStat n="12" label="Exercises" />
      </div>
    ),
  },
  {
    title: "Spring changes counted live",
    body: "Reorder the class and the count drops in front of you.",
    fragment: (
      <div className="rounded-2xl border border-rule bg-paper px-5 py-4">
        <div className="flex items-center justify-between gap-3">
          <SpringDots springs={["red", "red", "blue", "red", "blue", "yellow", "yellow", "green"]} size={12} />
          <span className="font-numeral text-[28px] leading-none text-ink">3</span>
        </div>
        <div className="mt-3 flex items-center gap-2">
          <span className="h-px flex-1 bg-rule" />
          <span className="eyebrow !text-[10px] text-ink">Spring change</span>
          <span className="h-px flex-1 bg-rule" />
        </div>
      </div>
    ),
  },
  {
    title: "Who owes you, per studio",
    body: "Each class lands against a studio and its rate. Invoice in one tap.",
    fragment: (
      <div className="rounded-2xl border border-rule bg-paper px-5 py-4">
        <div className="flex items-baseline justify-between gap-3">
          <span className="truncate text-[15px] font-medium text-ink">Reform Dublin 2</span>
          <span className="font-numeral text-[28px] leading-none text-ink">€520</span>
        </div>
        <p className="mt-1.5 text-[13px] text-ink-muted">
          13 classes · €40 per class · <span className="text-ink">tap to invoice</span>
        </p>
      </div>
    ),
  },
];

export function ProofRow() {
  return (
    <ul className="grid gap-5 md:grid-cols-3 md:gap-6">
      {proofs.map((p) => (
        <li key={p.title} className="card card-hover flex flex-col justify-between gap-6 p-7">
          <div>
            <h3 className="font-heading text-[1.375rem] text-ink">{p.title}</h3>
            <p className="mt-2 text-[15px] leading-6 text-ink-muted">{p.body}</p>
          </div>
          <div aria-hidden="true">{p.fragment}</div>
        </li>
      ))}
    </ul>
  );
}

/* ---------- Feature cards: App-Store style ---------- */

type Feature = {
  id: string;
  eyebrow: string;
  head: [before: string, em: string, after?: string];
  caption: string;
  tilt: number;
  screen: ReactNode;
};

const features: Feature[] = [
  {
    id: "home",
    eyebrow: "Home",
    head: ["Your whole week, ", "at a glance"],
    caption: "Up next with its springs, who owes you this month, and one tap to teach.",
    tilt: 3,
    screen: <HomeScreen />,
  },
  {
    id: "plan",
    eyebrow: "Plan",
    head: ["Build a class ", "in minutes"],
    caption: "Drag exercises in from your library. Minutes and spring changes add up as you go.",
    tilt: -3,
    screen: <PlanScreen />,
  },
  {
    id: "teach",
    eyebrow: "Teach",
    head: ["Teach the room, ", "not the screen"],
    caption: "Now, next, springs and one big Next button. Readable from across the studio.",
    tilt: 3,
    screen: <RunThroughScreen />,
  },
  {
    id: "library",
    eyebrow: "Library",
    head: ["Your own ", "exercise bank"],
    caption: "Starts full of mat and reformer work. Edit anything, add your own photos and cues.",
    tilt: -3,
    screen: <LibraryScreen />,
  },
];

function FeatureHead({ head, className = "" }: { head: Feature["head"]; className?: string }) {
  return (
    <h3 className={`font-headline text-[2rem] text-ink sm:text-[2.25rem] ${className}`}>
      {head[0]}
      <em>{head[1]}</em>
      {head[2] ?? ""}
    </h3>
  );
}

export function FeatureCards() {
  return (
    <div className="grid gap-6 md:grid-cols-2">
      {features.map((f) => (
        <article
          key={f.id}
          className="card card-hover relative min-h-[520px] overflow-hidden p-8 sm:p-10"
        >
          <p className="eyebrow">{f.eyebrow}</p>
          <FeatureHead head={f.head} className="mt-3" />
          <p className="mt-4 max-w-[26rem] text-[1.0625rem] leading-7 text-ink-soft">{f.caption}</p>
          <div
            aria-hidden="true"
            className="absolute right-[-28px] top-[300px] w-[300px] origin-top-right transform-gpu sm:right-[-8px] sm:top-[272px]"
            style={{ transform: `rotate(${f.tilt}deg) scale(0.82)` }}
          >
            <ShadowPhone>{f.screen}</ShadowPhone>
          </div>
        </article>
      ))}

      {/* Money — full width */}
      <article className="card card-hover relative overflow-hidden md:col-span-2">
        <div className="grid md:grid-cols-[1.05fr_0.95fr]">
          <div className="p-8 sm:p-10 lg:p-12">
            <p className="eyebrow">Money</p>
            <FeatureHead head={["Know what ", "you're owed"]} className="mt-3" />
            <p className="mt-4 max-w-[28rem] text-[1.0625rem] leading-7 text-ink-soft">
              Your timetable does the bookkeeping. Expected earnings before the month starts, taught earnings
              as it goes, and an invoice per studio at the end.
            </p>
            <ol className="mt-8 space-y-5">
              {[
                { Icon: IconStudio, text: "Add your studios and pay rates" },
                { Icon: IconCalendar, text: "Your timetable creates the sessions" },
                { Icon: IconInvoice, text: "Teach, and the invoice writes itself" },
              ].map(({ Icon, text }, i) => (
                <li key={text} className="flex items-center gap-4">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-rule bg-paper text-ink">
                    <Icon />
                  </span>
                  <span className="text-[1.0625rem] font-medium text-ink">{text}</span>
                  {i < 2 ? <span className="sr-only">, then</span> : null}
                </li>
              ))}
            </ol>
          </div>
          <div aria-hidden="true" className="relative h-[300px] overflow-hidden md:h-auto md:min-h-[520px]">
            <div className="absolute left-1/2 top-[48px] origin-top -translate-x-1/2 transform-gpu scale-[0.82] sm:scale-100 md:left-auto md:right-[64px] md:translate-x-0 lg:top-[64px]">
              <ShadowPhone>
                <MoneyScreen />
              </ShadowPhone>
            </div>
          </div>
        </div>
      </article>
    </div>
  );
}

/* ---------- Money showcase: enlarged Money screen with a floating invoice card ---------- */

export function MoneyShowcase() {
  return (
    <div className="relative mx-auto h-[540px] w-full max-w-[480px] sm:h-[620px]">
      <p className="sr-only">
        The Money screen listing what each studio owes this month, with a paid invoice card for Studio Nine,
        €520, overlapping it.
      </p>
      <div aria-hidden="true" className="absolute left-1/2 top-0 origin-top -translate-x-[38%] transform-gpu scale-[0.82] sm:scale-[0.95]">
        <ShadowPhone>
          <MoneyScreen />
        </ShadowPhone>
      </div>
      <div
        aria-hidden="true"
        className="card card-sm absolute bottom-[8px] left-0 w-[250px] p-5 sm:bottom-[24px] sm:w-[290px]"
      >
        <div className="flex items-center justify-between">
          <span className="eyebrow !text-[10px]">Invoice</span>
          <span className="inline-flex h-6 items-center rounded-full bg-ink px-2.5 text-[11px] font-semibold text-white">
            Paid
          </span>
        </div>
        <p className="font-heading mt-3 text-[1.25rem] text-ink">Studio Nine</p>
        <p className="mt-0.5 text-[13px] text-ink-muted">INV SN-0007 · 13 classes · November</p>
        <div className="mt-4 flex items-baseline justify-between border-t border-rule pt-3">
          <span className="text-[13px] text-ink-muted">Total</span>
          <span className="font-numeral text-[28px] leading-none text-ink">€520</span>
        </div>
      </div>
    </div>
  );
}

/* ---------- Final CTA: phone peeking from the bottom ---------- */

export function PeekPhone() {
  return (
    <div aria-hidden="true" className="relative mx-auto mt-14 h-[200px] w-[300px] sm:h-[260px]">
      <div className="absolute left-0 top-0 transform-gpu">
        <Phone
          style={{
            backgroundColor: "#2a2723",
            boxShadow: "inset 0 0 0 1px #4a453d, 0 -24px 64px -24px rgba(0,0,0,0.5)",
          }}
        >
          <HomeScreen />
        </Phone>
      </div>
    </div>
  );
}

/* ---------- Icons ---------- */

const icon = {
  width: 20,
  height: 20,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.6,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

function IconStudio() {
  return (
    <svg {...icon}>
      <path d="M3 20h18M5 20V9l7-5 7 5v11" />
      <path d="M10 20v-5h4v5" />
    </svg>
  );
}
function IconCalendar() {
  return (
    <svg {...icon}>
      <rect x="4" y="5.5" width="16" height="14" rx="2" />
      <path d="M4 10h16M8 3.5v4M16 3.5v4" />
    </svg>
  );
}
function IconInvoice() {
  return (
    <svg {...icon}>
      <path d="M7 3.5h10l2 2v15l-2.5-1.5L14 20.5l-2-1.5-2 1.5-2.5-1.5L5 20.5v-15z" />
      <path d="M9 9h6M9 12.5h6M9 16h3" />
    </svg>
  );
}

export function IconCheck({ className = "" }: { className?: string }) {
  return (
    <svg {...icon} width={18} height={18} strokeWidth={2.2} className={className}>
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}
