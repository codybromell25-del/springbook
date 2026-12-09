"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { springClass, type Spring } from "@/components/PhoneMock";
import { ShadowPhone } from "@/components/Showcase";

/*
 * Bits shared by the in-phone demos (PhoneDemo — the builder; CalendarDemo — connect a calendar).
 * Everything here matches the app's sizing inside the 300×640 device: 7px spring dots, ink pills,
 * a floating toast at the top of the screen, and the prompt cards beside the phone.
 */

export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Spring dots at app sizing: 7px dots, 3px gaps. */
export function Dots({ springs, size = 7, gap = 3, className = "" }: { springs: Spring[]; size?: number; gap?: number; className?: string }) {
  return (
    <span className={`inline-flex shrink-0 items-center ${className}`} style={{ gap }} aria-hidden="true">
      {springs.map((s, i) => (
        <span key={i} className={`rounded-full ${springClass[s]}`} style={{ width: size, height: size }} />
      ))}
    </span>
  );
}

/** Three spring dots pulsing in turn — the demo's loading indicator. */
export function SpringSpinner({ size = 8 }: { size?: number }) {
  const springs: Spring[] = ["red", "blue", "yellow"];
  return (
    <span className="inline-flex items-center gap-[5px]" role="img" aria-label="Loading">
      {springs.map((s, i) => (
        <span
          key={s}
          className={`pd-spring-dot rounded-full ${springClass[s]}`}
          style={{ width: size, height: size, animationDelay: `${i * 150}ms` }}
        />
      ))}
    </span>
  );
}

export function PulseNumeral({ value, className = "" }: { value: number; className?: string }) {
  const [pulse, setPulse] = useState(0);
  const prev = useRef(value);
  useEffect(() => {
    if (prev.current !== value) {
      prev.current = value;
      setPulse((k) => k + 1);
    }
  }, [value]);
  return (
    <span key={pulse} className={`inline-block origin-left ${pulse > 0 ? "pd-pulse" : ""} ${className}`}>
      {value}
    </span>
  );
}

/* ---------- Toast ---------- */

export type Toast = { id: number; text: string; action?: { label: string; onPress: () => void } };

/** Returns [toast, showToast, clearToast]. The toast hides itself after 6s. */
export function useToast(): [Toast | null, (t: Omit<Toast, "id">) => void, () => void] {
  const [toast, setToast] = useState<Toast | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const show = (t: Omit<Toast, "id">) => {
    if (timer.current) clearTimeout(timer.current);
    const id = Date.now();
    setToast({ id, ...t });
    timer.current = setTimeout(() => setToast((cur) => (cur?.id === id ? null : cur)), 6000);
  };
  const clear = () => setToast(null);
  return [toast, show, clear];
}

/** The ink toast pill, absolutely positioned at the top of the screen so nothing shifts. */
export function ToastBar({ toast, onDismiss }: { toast: Toast | null; onDismiss: () => void }) {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-2 z-40 flex justify-center px-3" aria-live="polite">
      {toast ? (
        <div key={toast.id} className="pd-toast pointer-events-auto inline-flex h-[30px] max-w-full items-center gap-2 rounded-full bg-ink pl-3.5 pr-1.5 text-[11px] font-medium text-paper shadow-[0_8px_24px_-8px_rgba(20,18,14,.5)]">
          <span className="truncate">{toast.text}</span>
          {toast.action ? (
            <>
              <span className="text-paper/40" aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => {
                  toast.action?.onPress();
                  onDismiss();
                }}
                className="h-[22px] rounded-full px-2 font-semibold text-paper underline decoration-paper/40 underline-offset-2 hover:decoration-paper focus-visible:outline-paper"
              >
                {toast.action.label}
              </button>
            </>
          ) : (
            <span className="w-1" />
          )}
        </div>
      ) : null}
    </div>
  );
}

/* ---------- In-screen pills ---------- */

export function CheckGlyph({ size = 13, strokeWidth = 2.6 }: { size?: number; strokeWidth?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

/** Small rounded tag used for "weekly" / "matched" inside the screens. */
export function Tag({ children, tone = "sage", className = "" }: { children: ReactNode; tone?: "sage" | "muted"; className?: string }) {
  const tones = {
    sage: "bg-sage-soft text-sage",
    muted: "bg-paper2 text-ink-muted",
  };
  return (
    <span className={`inline-flex h-[15px] shrink-0 items-center rounded-full px-[6px] text-[8px] font-semibold uppercase tracking-[0.08em] leading-none ${tones[tone]} ${className}`}>
      {children}
    </span>
  );
}

/* ---------- Prompt cards + section layout ---------- */

export type Step = { title: string; hint: string; short: string };

export function StepMark({ n, done, current, small = false }: { n: number; done: boolean; current: boolean; small?: boolean }) {
  const size = small ? "h-5 w-5 text-[0.6875rem]" : "h-8 w-8 text-[0.9375rem]";
  if (done) {
    return (
      <span className={`grid ${size} shrink-0 place-items-center rounded-full bg-sage text-white`} aria-label="Done">
        <CheckGlyph size={small ? 10 : 13} />
      </span>
    );
  }
  return (
    <span
      className={`font-numeral grid ${size} shrink-0 place-items-center rounded-full border ${
        current ? "border-sage text-sage" : "border-rule text-ink-muted"
      }`}
    >
      {n}
    </span>
  );
}

function WaitlistPill({ small = false }: { small?: boolean }) {
  return (
    <Link href="/#waitlist" className={`btn btn-primary pd-toast ${small ? "btn-sm" : ""}`}>
      Join the waitlist <span aria-hidden="true" className="ml-1.5">→</span>
    </Link>
  );
}

/**
 * Headline + guided prompts on the left, the phone on the right (stepper above the phone on
 * mobile). `done[i]` ticks prompt i; when all are done the waitlist pill appears.
 */
export function DemoLayout({
  eyebrow,
  title,
  blurb,
  steps,
  done,
  stepsLabel,
  note,
  children,
}: {
  eyebrow: string;
  title: ReactNode;
  blurb: ReactNode;
  steps: readonly Step[];
  done: boolean[];
  stepsLabel: string;
  /** Small line under the phone on mobile. */
  note?: ReactNode;
  /** The screen contents, rendered inside <ShadowPhone />. */
  children: ReactNode;
}) {
  const allDone = done.every(Boolean);
  const current = done.findIndex((d) => !d);

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-center gap-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-14">
      {/* Copy + prompts */}
      <div className="min-w-0 text-center lg:text-left">
        <p className="eyebrow eyebrow-dot">{eyebrow}</p>
        <h2 className="font-headline mt-4 text-[2.5rem] sm:text-[3rem]">{title}</h2>
        <p className="mx-auto mt-5 max-w-[26rem] text-ink-soft lg:mx-0">{blurb}</p>

        {/* Desktop: cards */}
        <ol className="mt-8 hidden gap-3 lg:grid" aria-label={stepsLabel}>
          {steps.map((s, i) => {
            const isDone = done[i];
            const isCurrent = i === current;
            return (
              <li
                key={s.title}
                aria-current={isCurrent ? "step" : undefined}
                className={`flex items-center gap-4 rounded-2xl border bg-white px-4 py-3.5 transition-colors ${
                  isCurrent ? "border-sage" : "border-rule"
                } ${isDone ? "text-ink-muted" : "text-ink"}`}
              >
                <StepMark n={i + 1} done={isDone} current={isCurrent} />
                <span className="min-w-0">
                  <span className={`block text-[0.9375rem] font-semibold leading-5 ${isDone ? "line-through decoration-ink-muted/60" : ""}`}>
                    {s.title}
                  </span>
                  <span className="block text-[0.8125rem] leading-5 text-ink-muted">{isDone ? "Done" : s.hint}</span>
                </span>
              </li>
            );
          })}
        </ol>

        <div className="mt-6 hidden h-12 lg:block" aria-live="polite">
          {allDone ? <WaitlistPill /> : null}
        </div>
      </div>

      {/* Phone */}
      <div className="min-w-0">
        {/* Mobile: single-line stepper */}
        <ol className="mb-5 flex items-center justify-center gap-1.5 lg:hidden" aria-label={stepsLabel}>
          {steps.map((s, i) => {
            const isDone = done[i];
            const isCurrent = i === current;
            return (
              <li
                key={s.title}
                aria-current={isCurrent ? "step" : undefined}
                className={`inline-flex h-8 min-w-0 items-center gap-1.5 whitespace-nowrap rounded-full border bg-white pl-1.5 pr-2.5 text-[0.75rem] font-semibold ${
                  isCurrent ? "border-sage text-ink" : "border-rule text-ink-muted"
                }`}
              >
                <StepMark n={i + 1} done={isDone} current={isCurrent} small />
                <span className={isDone ? "line-through decoration-ink-muted/60" : ""}>{s.short}</span>
              </li>
            );
          })}
        </ol>
        {allDone ? (
          <div className="mb-5 flex justify-center lg:hidden">
            <WaitlistPill small />
          </div>
        ) : null}

        <div className="mx-auto h-[640px] w-[300px] lg:h-[736px] lg:w-[345px]">
          <div className="origin-top-left lg:scale-[1.15]">
            <ShadowPhone>{children}</ShadowPhone>
          </div>
        </div>
        {note ? <p className="mt-5 text-center text-xs text-ink-muted lg:hidden">{note}</p> : null}
      </div>
    </div>
  );
}
