import type { CSSProperties, ReactNode } from "react";

export type Spring = "yellow" | "blue" | "red" | "green";

export const springClass: Record<Spring, string> = {
  yellow: "bg-spring-yellow",
  blue: "bg-spring-blue",
  red: "bg-spring-red",
  green: "bg-spring-green",
};

/* The spring sequence of the "up next" class, left to right through the hour. */
const sequence: Spring[] = ["red", "red", "blue", "red", "blue", "yellow", "yellow", "green"];

const studios = [
  { name: "Reform Dublin 2", amount: "€520" },
  { name: "Studio Nine", amount: "€440" },
  { name: "Pilates Loft", amount: "€280" },
];

/* ---------- Tiny line icons (currentColor strokes) ---------- */

type IconProps = { size?: number; className?: string };

function iconProps(size: number) {
  return {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.5,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
}

function IconPlus({ size = 16, className }: IconProps) {
  return (
    <svg {...iconProps(size)} className={className}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

function IconCheckCircle({ size = 16, className }: IconProps) {
  return (
    <svg {...iconProps(size)} className={className}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M8.5 12.2l2.3 2.3 4.7-5" />
    </svg>
  );
}

function IconBooks({ size = 16, className }: IconProps) {
  return (
    <svg {...iconProps(size)} className={className}>
      <path d="M5 4.5h4v15H5zM11 4.5h4v15h-4z" />
      <path d="M16.2 5.6l3.6-.9 3 14.5-3.6.9z" transform="translate(-2 0)" />
    </svg>
  );
}

function IconHome({ size = 14, className }: IconProps) {
  return (
    <svg {...iconProps(size)} className={className}>
      <path d="M4 11l8-7 8 7" />
      <path d="M6 10v10h12V10" />
    </svg>
  );
}

function IconCalendar({ size = 14, className }: IconProps) {
  return (
    <svg {...iconProps(size)} className={className}>
      <rect x="4" y="5.5" width="16" height="14" rx="1.5" />
      <path d="M4 10h16M8 3.5v4M16 3.5v4" />
    </svg>
  );
}

function IconLibrary({ size = 14, className }: IconProps) {
  return (
    <svg {...iconProps(size)} className={className}>
      <path d="M5 4.5h4v15H5zM10 4.5h4v15h-4z" />
      <path d="M15.3 5.3l3.5-.8 3 14.4-3.5.8z" transform="translate(-2 0)" />
    </svg>
  );
}

function IconCoin({ size = 14, className }: IconProps) {
  return (
    <svg {...iconProps(size)} className={className}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M15 9.5a3.2 3.2 0 0 0-2.8-1.3c-2 0-3.6 1.7-3.6 3.8s1.6 3.8 3.6 3.8A3.2 3.2 0 0 0 15 14.5M7 11h5M7 13h5" />
    </svg>
  );
}

function IconPerson({ size = 14, className }: IconProps) {
  return (
    <svg {...iconProps(size)} className={className}>
      <circle cx="12" cy="8.5" r="3.5" />
      <path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5" />
    </svg>
  );
}

/** A row of spring-colour dots, shared by every screen. */
export function SpringDots({ springs, size = 7 }: { springs: Spring[]; size?: number }) {
  return (
    <span className="inline-flex items-center gap-[5px]">
      {springs.map((s, i) => (
        <span
          key={i}
          className={`rounded-full ${springClass[s]}`}
          style={{ width: size, height: size }}
        />
      ))}
    </span>
  );
}

/* ---------- Status-bar glyphs ---------- */

export function StatusGlyphs() {
  return (
    <span className="inline-flex items-center gap-[5px] text-ink">
      {/* Signal */}
      <svg width="14" height="10" viewBox="0 0 14 10" fill="currentColor">
        <rect x="0" y="6.5" width="2.4" height="3.5" rx="0.5" />
        <rect x="3.7" y="4.5" width="2.4" height="5.5" rx="0.5" />
        <rect x="7.4" y="2.5" width="2.4" height="7.5" rx="0.5" />
        <rect x="11.1" y="0" width="2.4" height="10" rx="0.5" />
      </svg>
      {/* Wi-Fi */}
      <svg width="13" height="10" viewBox="0 0 13 10" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
        <path d="M1 3.6a8 8 0 0 1 11 0" />
        <path d="M3.3 6a4.8 4.8 0 0 1 6.4 0" />
        <circle cx="6.5" cy="8.6" r="0.5" fill="currentColor" />
      </svg>
      {/* Battery */}
      <svg width="20" height="10" viewBox="0 0 20 10" fill="none" stroke="currentColor" strokeWidth="1">
        <rect x="0.5" y="0.5" width="16" height="9" rx="2.2" />
        <rect x="2" y="2" width="12" height="6" rx="1" fill="currentColor" stroke="none" />
        <path d="M18 3.5v3" strokeLinecap="round" />
      </svg>
    </span>
  );
}

/* ---------- Screen sections ---------- */

export function ScreenEyebrow({
  children,
  brass = false,
  className = "",
}: {
  children: ReactNode;
  brass?: boolean;
  className?: string;
}) {
  return (
    <p
      className={`eyebrow !text-[9px] !tracking-[0.16em] leading-none ${brass ? "eyebrow-brass" : ""} ${className}`}
    >
      {children}
    </p>
  );
}

const Eyebrow = ScreenEyebrow;

function UpNext() {
  return (
    <div className="rounded-[6px] border border-rule bg-paper2 px-3 pt-2 pb-2.5">
      <div className="flex items-baseline justify-between gap-2">
        <span className="truncate text-[10.5px] text-ink-soft">Reform Dublin 2</span>
        <span className="font-numeral shrink-0 text-[12px] leading-none text-ink">18:00</span>
      </div>
      <p
        className="font-serif mt-1 text-[15px] leading-[1.15] tracking-[-0.01em] text-ink"
        style={{ fontVariationSettings: '"opsz" 36, "SOFT" 20' }}
      >
        Reformer 55 <span className="italic text-ink-soft">· Intermediate</span>
      </p>
      <div className="mt-2 flex items-center gap-[5px]">
        {sequence.map((s, i) => (
          <span key={i} className={`h-[7px] w-[7px] rounded-full ${springClass[s]}`} />
        ))}
      </div>
      <p className="mt-2 text-[10.5px] leading-tight text-ink-muted">
        <span className="font-numeral text-ink-soft">12</span> exercises ·{" "}
        <span className="font-numeral text-ink-soft">3</span> spring changes ·{" "}
        <span className="font-numeral text-ink-soft">54</span> min
      </p>
      <div className="mt-2.5 flex gap-1.5">
        <span className="inline-flex h-[22px] items-center rounded-full bg-ink px-3 text-[10.5px] font-medium text-paper">
          Run-through
        </span>
        <span className="inline-flex h-[22px] items-center rounded-full border border-ink px-3 text-[10.5px] font-medium text-ink">
          Card
        </span>
      </div>
    </div>
  );
}

function ThisMonth() {
  return (
    <div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <p className="font-numeral text-[24px] leading-none text-ink">€1,240</p>
          <p className="mt-1.5 text-[10.5px] leading-tight text-ink-muted">
            owed across <span className="font-numeral text-ink-soft">3</span> studios
          </p>
        </div>
        <div className="border-l border-rule pl-3">
          <p className="font-numeral text-[24px] leading-none text-ink">€4,860</p>
          <p className="mt-1.5 text-[10.5px] leading-tight text-ink-muted">
            earned in <span className="font-numeral text-ink-soft">2026</span>
          </p>
        </div>
      </div>
      <ul className="mt-2.5 border-t border-rule">
        {studios.map((s) => (
          <li key={s.name} className="flex items-center gap-2 border-b border-rule py-[5px] text-[11px]">
            <span className="h-[4px] w-[4px] shrink-0 rotate-45 bg-brass" />
            <span className="flex-1 truncate text-ink">{s.name}</span>
            <span className="font-numeral text-[12px] text-ink-soft">{s.amount}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Quick() {
  const tiles = [
    { label: "New class", Icon: IconPlus },
    { label: "Log a class", Icon: IconCheckCircle },
    { label: "Library", Icon: IconBooks },
  ];
  return (
    <div className="grid grid-cols-3 gap-2">
      {tiles.map(({ label, Icon }) => (
        <div
          key={label}
          className="flex aspect-[3/2] flex-col items-start justify-between rounded-[4px] border border-rule bg-paper2 p-2.5 text-ink"
        >
          <Icon size={16} className="text-ink-soft" />
          <span className="text-[10.5px] font-medium leading-tight">{label}</span>
        </div>
      ))}
    </div>
  );
}

function TabBar() {
  const tabs = [
    { label: "Home", Icon: IconHome, active: true },
    { label: "Plan", Icon: IconCalendar },
    { label: "Library", Icon: IconLibrary },
    { label: "Money", Icon: IconCoin },
    { label: "You", Icon: IconPerson },
  ];
  return (
    <div className="grid grid-cols-5 border-t border-rule px-1 pt-2.5">
      {tabs.map(({ label, Icon, active }) => (
        <div
          key={label}
          className={`flex flex-col items-center gap-[4px] ${active ? "text-accent" : "text-ink-muted"}`}
        >
          <Icon size={15} />
          <span className="text-[8px] font-medium uppercase tracking-[0.12em]">{label}</span>
        </div>
      ))}
    </div>
  );
}

/* ---------- Device frame ---------- */

/** Phone body: 300×640 CSS device. Children render inside the screen (status row included). */
export function Phone({
  children,
  className = "",
  style,
}: {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <div
      className={`relative h-[640px] w-[300px] rounded-[44px] p-[9px] ${className}`}
      style={{
        backgroundColor: "var(--phone-bezel)",
        boxShadow: "inset 0 0 0 1px var(--phone-bezel-edge)",
        ...style,
      }}
    >
      {/* Screen */}
      <div className="relative flex h-full w-full flex-col overflow-hidden rounded-[36px] bg-paper px-[17px] pb-[10px] pt-[12px] text-ink">
        {/* Dynamic island */}
        <div
          className="absolute left-1/2 top-[10px] h-[20px] w-[76px] -translate-x-1/2 rounded-full"
          style={{ backgroundColor: "var(--phone-bezel)" }}
        />

        {/* Status row */}
        <div className="flex items-center justify-between px-1 pt-[2px]">
          <span className="font-numeral text-[12px] leading-none text-ink">9:41</span>
          <StatusGlyphs />
        </div>

        {children}
      </div>
    </div>
  );
}

/** The Home dashboard screen content (goes inside <Phone />). */
export function HomeScreen() {
  return (
    <>
      {/* Greeting */}
      <div className="mt-5">
        <Eyebrow brass>Friday 28 November</Eyebrow>
        <p className="font-display mt-1.5 text-[26px] leading-[1.02] text-ink">
          Good morning, Catherine
        </p>
      </div>

      {/* Up next */}
      <div className="mt-4">
        <Eyebrow>Up next</Eyebrow>
        <div className="mt-2">
          <UpNext />
        </div>
      </div>

      {/* This month */}
      <div className="mt-4 border-t border-rule pt-3">
        <Eyebrow>This month</Eyebrow>
        <div className="mt-2.5">
          <ThisMonth />
        </div>
      </div>

      {/* Quick */}
      <div className="mt-4">
        <Eyebrow>Quick</Eyebrow>
        <div className="mt-2">
          <Quick />
        </div>
      </div>

      {/* Tab bar pinned to the bottom */}
      <div className="mt-auto">
        <TabBar />
      </div>
    </>
  );
}

/** The original hero visual: a tilted phone showing the Spring Notes Home dashboard. */
export function PhoneMock({ className = "" }: { className?: string }) {
  return (
    <div className={`relative mx-auto w-fit select-none ${className}`}>
      <p className="sr-only">
        A phone showing the Spring Notes home screen: a good-morning greeting, the next class with its
        spring sequence, this month&apos;s earnings across three studios, and quick actions to plan or
        log a class.
      </p>

      <div
        aria-hidden="true"
        className="relative origin-center scale-[0.88] py-4 sm:scale-100 sm:py-6 sm:pr-5"
      >
        <div className="relative -rotate-3 transform-gpu">
          {/* Flat paper "shadow sheet" behind the device — no blur. */}
          <div className="absolute inset-0 translate-x-[14px] translate-y-[16px] rounded-[44px] border border-rule bg-paper2" />
          <Phone>
            <HomeScreen />
          </Phone>
        </div>
      </div>
    </div>
  );
}
