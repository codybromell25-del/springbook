"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { HomeScreen, Phone } from "@/components/PhoneMock";
import { LibraryScreen, MoneyScreen, PlanScreen, RunThroughScreen } from "@/components/HeroScreens";

/* ---------- Slide data ---------- */

type Slide = {
  id: string;
  eyebrow: string;
  /** Headline split around the emphasised word(s). */
  head: [before: string, em: string, after?: string];
  caption: string;
  tilt: number; // degrees
  centred?: boolean;
  glyph: ReactNode;
  screen: ReactNode;
};

const g = {
  width: 20,
  height: 20,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.4,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

const slides: Slide[] = [
  {
    id: "home",
    eyebrow: "Home",
    head: ["Your whole week, ", "at a glance"],
    caption: "Up next, who owes you, and one tap to teach.",
    tilt: -4,
    glyph: (
      <svg {...g}>
        <circle cx="12" cy="12" r="3.5" />
        <path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1" />
      </svg>
    ),
    screen: <HomeScreen />,
  },
  {
    id: "plan",
    eyebrow: "Plan",
    head: ["Build a class ", "in minutes"],
    caption: "Drag exercises in. Watch the time and spring changes add up.",
    tilt: 3,
    glyph: (
      <svg {...g}>
        <path d="M4 7h16M4 12h16M4 17h16" />
      </svg>
    ),
    screen: <PlanScreen />,
  },
  {
    id: "teach",
    eyebrow: "Teach",
    head: ["Teach the room, ", "not the screen"],
    caption: "Now, next, springs. One big Next. Readable from across the studio.",
    tilt: 0,
    centred: true,
    glyph: (
      <svg {...g}>
        <path d="M7 4.5v15l12-7.5z" />
      </svg>
    ),
    screen: <RunThroughScreen />,
  },
  {
    id: "library",
    eyebrow: "Library",
    head: ["Your own ", "exercise bank"],
    caption: "Starts full. Edit anything. Add your own photos and cues.",
    tilt: -3,
    glyph: (
      <svg {...g}>
        <path d="M12 6.5c-1.6-1.3-3.8-1.8-7-1.5v13c3.2-.3 5.4.2 7 1.5 1.6-1.3 3.8-1.8 7-1.5V5c-3.2-.3-5.4.2-7 1.5z" />
        <path d="M12 6.5V20" />
      </svg>
    ),
    screen: <LibraryScreen />,
  },
  {
    id: "money",
    eyebrow: "Money",
    head: ["Know what ", "you're owed"],
    caption: "Every class logs against a studio. One tap to invoice.",
    tilt: 2,
    glyph: (
      <svg {...g}>
        <circle cx="12" cy="12" r="9" />
        <path d="M15 9.3a3.4 3.4 0 0 0-2.9-1.4c-2.1 0-3.7 1.8-3.7 4.1s1.6 4.1 3.7 4.1a3.4 3.4 0 0 0 2.9-1.4M7 11h5.2M7 13.2h5.2" />
      </svg>
    ),
    screen: <MoneyScreen />,
  },
];

const N = slides.length;
const AUTO_MS = 6000;
const SWIPE_PX = 40;

/** Which side an inactive slide waits on, by shortest circular distance from the active one. */
function offsetFor(i: number, active: number) {
  const d = (i - active + N) % N;
  return d === 0 ? 0 : d <= N / 2 ? 1 : -1;
}

/* ---------- Component ---------- */

export function HeroCarousel({ className = "" }: { className?: string }) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [stopped, setStopped] = useState(false);
  const startX = useRef<number | null>(null);
  const swiped = useRef(false);

  const go = useCallback((to: number) => setActive(((to % N) + N) % N), []);
  const next = useCallback(() => setActive((a) => (a + 1) % N), []);
  const prev = useCallback(() => setActive((a) => (a - 1 + N) % N), []);

  /* Any deliberate user action stops auto-advance for good. */
  const userNext = () => {
    setStopped(true);
    next();
  };
  const userPrev = () => {
    setStopped(true);
    prev();
  };
  const userGo = (i: number) => {
    setStopped(true);
    go(i);
  };

  /* Auto-advance: 6s, paused on hover/focus, off after interaction or under reduced motion. */
  useEffect(() => {
    if (paused || stopped) return;
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = window.setTimeout(next, AUTO_MS);
    return () => window.clearTimeout(t);
  }, [active, paused, stopped, next]);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      userNext();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      userPrev();
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      userNext();
    }
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    startX.current = e.clientX;
    swiped.current = false;
  };
  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (startX.current === null) return;
    const dx = e.clientX - startX.current;
    startX.current = null;
    if (Math.abs(dx) >= SWIPE_PX) {
      swiped.current = true;
      if (dx < 0) userNext();
      else userPrev();
    }
  };
  const onClick = () => {
    if (swiped.current) {
      swiped.current = false;
      return;
    }
    userNext();
  };

  return (
    <div
      className={`w-full select-none sm:w-[380px] ${className}`}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      {/* Slide area: no card — headline, caption and phone sit directly on the page. Tap anywhere to advance. */}
      <div
        role="button"
        tabIndex={0}
        aria-label="Next feature"
        onClick={onClick}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => (startX.current = null)}
        className="relative h-[700px] w-full cursor-pointer touch-pan-y sm:h-[790px]"
        style={{ WebkitTapHighlightColor: "transparent" }}
      >
        <div aria-live="polite" className="absolute inset-0">
          {slides.map((s, i) => {
            const isActive = i === active;
            const side = offsetFor(i, active);
            return (
              <div
                key={s.id}
                aria-hidden={!isActive}
                // React 19: inert keeps hidden slides out of the tab order / AT tree.
                inert={!isActive}
                className={`absolute inset-0 ${isActive ? "" : "pointer-events-none"}`}
              >
                {/* Headline block: crossfade + 8px rise */}
                <div
                  className="absolute left-0 right-0 top-0 transition-[opacity,transform] duration-[350ms] ease-out motion-reduce:transition-none"
                  style={{
                    opacity: isActive ? 1 : 0,
                    transform: isActive ? "translateY(0)" : "translateY(8px)",
                  }}
                >
                  <div className="flex items-center justify-between">
                    <p className="eyebrow">{s.eyebrow}</p>
                    <span className="text-ink-muted">{s.glyph}</span>
                  </div>
                  <h2 className="font-display mt-3 text-[32px] text-ink sm:text-[42px]">
                    {s.head[0]}
                    <em className="italic text-accent">{s.head[1]}</em>
                    {s.head[2]}
                  </h2>
                  <p className="mt-3 max-w-[32ch] text-[15px] font-medium leading-[1.5] text-ink-soft sm:text-[16px]">
                    {s.caption}
                  </p>
                </div>

                {/* Phone: shown in full (no crop), 24px horizontal slide + fade */}
                <div
                  className={`absolute top-[216px] transition-[opacity,transform] duration-[350ms] ease-out motion-reduce:transition-none sm:top-[252px] ${
                    s.centred ? "left-1/2" : "right-9 sm:right-4"
                  }`}
                  style={{
                    opacity: isActive ? 1 : 0,
                    transform: `translateX(${isActive ? 0 : side * 24}px)${s.centred ? " translateX(-50%)" : ""}`,
                  }}
                >
                  <div
                    className={`scale-[0.72] sm:scale-[0.8] ${s.centred ? "origin-top" : "origin-top-right"}`}
                    style={{ rotate: `${s.tilt}deg` }}
                  >
                    {/* Flat paper "shadow sheet" behind the device — no blur, as on the original mock */}
                    <div className="absolute inset-0 translate-x-[14px] translate-y-[16px] rounded-[44px] border border-rule bg-paper2" />
                    <Phone className="shadow-none">{s.screen}</Phone>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Controls */}
      <div className="mt-5 flex items-center justify-center gap-4">
        <button
          type="button"
          aria-label="Previous feature"
          onClick={userPrev}
          className="hidden h-8 w-8 items-center justify-center rounded-full border border-rule text-ink-soft transition-colors hover:border-ink hover:text-ink sm:inline-flex"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M14.5 5.5L8 12l6.5 6.5" />
          </svg>
        </button>

        <div className="flex items-center gap-2" role="tablist" aria-label="Features">
          {slides.map((s, i) => (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={i === active}
              aria-label={`${s.eyebrow}, ${i + 1} of ${N}`}
              onClick={() => userGo(i)}
              className="group flex h-6 items-center"
            >
              <span
                className={`block h-[6px] rounded-full transition-[width,background-color] duration-300 motion-reduce:transition-none ${
                  i === active ? "w-5 bg-accent" : "w-[6px] bg-rule group-hover:bg-ink-muted"
                }`}
              />
            </button>
          ))}
        </div>

        <button
          type="button"
          aria-label="Next feature"
          onClick={userNext}
          className="hidden h-8 w-8 items-center justify-center rounded-full border border-rule text-ink-soft transition-colors hover:border-ink hover:text-ink sm:inline-flex"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M9.5 5.5L16 12l-6.5 6.5" />
          </svg>
        </button>
      </div>
    </div>
  );
}
