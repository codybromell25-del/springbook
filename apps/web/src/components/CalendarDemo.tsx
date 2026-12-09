"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ScreenEyebrow as Eyebrow } from "@/components/PhoneMock";
import { CheckGlyph, DemoLayout, SpringSpinner, Tag, ToastBar, prefersReducedMotion, useToast, type Step } from "@/components/phone-ui";

/* ------------------------------------------------------------------ */
/*  Data — four weeks of a calendar, December 2025                     */
/* ------------------------------------------------------------------ */

type Studio = { name: string; rate: number };

const STUDIOS: Studio[] = [
  { name: "Studio Nine", rate: 45 },
  { name: "Reform Dublin 2", rate: 40 },
  { name: "Pilates Loft", rate: 50 },
];

type CalEvent = {
  id: string;
  /** Day of month in December. */
  day: number;
  start: string;
  end?: string;
  title: string;
  /** Looks like a class (title / repeat), so it comes pre-ticked. */
  isClass: boolean;
};

const EVENTS: CalEvent[] = [
  { id: "e1", day: 1, start: "07:30", end: "08:25", title: "Mat 7:30 · Studio Nine", isClass: true },
  { id: "e2", day: 1, start: "10:00", end: "10:55", title: "Reformer · Pilates Loft", isClass: true },
  { id: "e3", day: 1, start: "18:00", end: "18:55", title: "Reformer Flow", isClass: true },
  { id: "e4", day: 2, start: "11:00", title: "Dentist", isClass: false },
  { id: "e5", day: 3, start: "06:45", end: "07:30", title: "Early Mat", isClass: true },
  { id: "e6", day: 3, start: "19:30", title: "Dinner with Aoife", isClass: false },
  { id: "e7", day: 4, start: "12:15", end: "13:00", title: "Lunchtime Reformer", isClass: true },
  { id: "e8", day: 6, start: "09:00", title: "Parkrun", isClass: false },
  { id: "e9", day: 8, start: "07:30", end: "08:25", title: "Mat 7:30 · Studio Nine", isClass: true },
  { id: "e10", day: 8, start: "18:00", end: "18:55", title: "Reformer Flow", isClass: true },
  { id: "e11", day: 9, start: "09:30", title: "Car NCT", isClass: false },
  { id: "e12", day: 10, start: "06:45", end: "07:30", title: "Early Mat", isClass: true },
  { id: "e13", day: 12, start: "13:00", title: "Lunch with Mam", isClass: false },
  { id: "e14", day: 14, start: "10:00", title: "Niamh's birthday", isClass: false },
];

/* 1 December 2025 is a Monday. */
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const weekdayOf = (day: number) => WEEKDAYS[(day - 1) % 7];
const DECEMBER_DAYS = 31;
const TODAY = 1;

const titleCount = new Map<string, number>();
for (const e of EVENTS) titleCount.set(e.title, (titleCount.get(e.title) ?? 0) + 1);
const isWeekly = (title: string) => (titleCount.get(title) ?? 0) >= 2;

/** Studios named in the calendar title are assigned before the user does anything. */
function matchStudio(title: string): string | null {
  const t = title.toLowerCase();
  return STUDIOS.find((s) => t.includes(s.name.toLowerCase()))?.name ?? null;
}

const INITIAL_TICKED = new Set(EVENTS.filter((e) => e.isClass).map((e) => e.id));
const INITIAL_STUDIOS: Record<string, string> = {};
for (const e of EVENTS) {
  const m = matchStudio(e.title);
  if (m && e.isClass) INITIAL_STUDIOS[e.title] = m;
}

type Session = { id: string; day: number; start: string; title: string; studio: Studio; weekly: boolean };

/** Expand ticked events into December's sessions: weekly titles repeat on their weekday, one-offs stay put. */
function buildSessions(ticked: Set<string>, studioFor: Record<string, string>): Session[] {
  const out: Session[] = [];
  const seenWeekly = new Set<string>();
  for (const e of EVENTS) {
    if (!ticked.has(e.id)) continue;
    const studio = STUDIOS.find((s) => s.name === studioFor[e.title]);
    if (!studio) continue;
    if (isWeekly(e.title)) {
      const key = `${e.title}|${weekdayOf(e.day)}|${e.start}`;
      if (seenWeekly.has(key)) continue;
      seenWeekly.add(key);
      for (let d = e.day; d <= DECEMBER_DAYS; d += 7) {
        out.push({ id: `${e.id}-${d}`, day: d, start: e.start, title: e.title, studio, weekly: true });
      }
    } else {
      out.push({ id: e.id, day: e.day, start: e.start, title: e.title, studio, weekly: false });
    }
  }
  return out.sort((a, b) => a.day - b.day || a.start.localeCompare(b.start));
}

const shortTitle = (title: string) => title.split(" · ")[0];
const euro = (n: number) => `€${n.toLocaleString("en-IE")}`;

/* ------------------------------------------------------------------ */
/*  Icons                                                              */
/* ------------------------------------------------------------------ */

function GoogleG({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

function CalendarGlyph({ size = 18, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
      <path d="M3.5 10h17M8 3v4M16 3v4" />
      <path d="M12 13.5v4" />
    </svg>
  );
}

function OutlookGlyph({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3.5" y="5" width="17" height="14" rx="2" />
      <path d="M3.5 8l8.5 5.5L20.5 8" />
    </svg>
  );
}

function Chevron() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-ink-muted" aria-hidden="true">
      <path d="M9 5l7 7-7 7" />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/*  The mini-app                                                       */
/* ------------------------------------------------------------------ */

type Screen = "connect" | "reading" | "pick" | "week";
type Progress = { connected: boolean; added: boolean; seen: boolean };

function MiniApp({ onProgress }: { onProgress: (p: Partial<Progress>) => void }) {
  const [screen, setScreen] = useState<Screen>("connect");
  const [ticked, setTicked] = useState<Set<string>>(() => new Set(INITIAL_TICKED));
  const [studioFor, setStudioFor] = useState<Record<string, string>>(INITIAL_STUDIOS);
  const [taught, setTaught] = useState<Set<string>>(() => new Set());
  const [syncBack, setSyncBack] = useState(false);
  const [toast, showToast, clearToast] = useToast();
  const [announce, setAnnounce] = useState("");
  const readTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => { if (readTimer.current) clearTimeout(readTimer.current); }, []);

  function connect(provider: "Google" | "Apple") {
    if (screen !== "connect") return;
    setScreen("reading");
    setAnnounce(`Reading your ${provider} calendar.`);
    readTimer.current = setTimeout(() => {
      setScreen("pick");
      onProgress({ connected: true });
      setAnnounce("14 events found in the next four weeks. 8 look like classes.");
    }, prefersReducedMotion() ? 200 : 900);
  }

  const sessions = useMemo(() => buildSessions(ticked, studioFor), [ticked, studioFor]);
  const tickedEvents = EVENTS.filter((e) => ticked.has(e.id));
  const weeklyTitles = new Set(tickedEvents.filter((e) => isWeekly(e.title)).map((e) => e.title));

  function addClasses() {
    clearToast();
    setScreen("week");
    onProgress({ added: true });
    showToast({ text: `${tickedEvents.length} classes added · ${weeklyTitles.size} weekly` });
    setAnnounce(`${tickedEvents.length} classes added, ${weeklyTitles.size} weekly. Your week is ready.`);
  }

  function toggleTaught(s: Session) {
    setTaught((prev) => {
      const n = new Set(prev);
      if (n.has(s.id)) n.delete(s.id);
      else n.add(s.id);
      return n;
    });
    if (!taught.has(s.id)) {
      showToast({ text: `${shortTitle(s.title)} taught · ${euro(s.studio.rate)} owed by ${s.studio.name}` });
      onProgress({ seen: true });
    } else {
      clearToast();
    }
  }

  return (
    <div className="relative -mx-[17px] -mb-[10px] mt-[6px] flex min-h-0 flex-1 flex-col overflow-hidden">
      <ConnectScreen reading={screen === "reading"} inert={screen === "pick" || screen === "week"} onConnect={connect} />

      <PickScreen
        open={screen === "pick" || screen === "week"}
        inert={screen === "week"}
        ticked={ticked}
        setTicked={setTicked}
        studioFor={studioFor}
        setStudioFor={setStudioFor}
        announce={setAnnounce}
        onAdd={addClasses}
      />

      <WeekScreen
        open={screen === "week"}
        sessions={sessions}
        taught={taught}
        onToggleTaught={toggleTaught}
        syncBack={syncBack}
        onToggleSync={() => {
          setSyncBack((v) => !v);
          onProgress({ seen: true });
        }}
        onSelectDay={() => onProgress({ seen: true })}
      />

      <ToastBar toast={toast} onDismiss={clearToast} />

      <div className="sr-only" aria-live="polite">
        {announce}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Screen a — Connect                                                 */
/* ------------------------------------------------------------------ */

function ConnectScreen({ reading, inert, onConnect }: { reading: boolean; inert: boolean; onConnect: (p: "Google" | "Apple") => void }) {
  const rows: { label: string; icon: ReactNode; provider?: "Google" | "Apple"; muted?: boolean }[] = [
    { label: "Google Calendar", icon: <GoogleG />, provider: "Google" },
    { label: "Apple Calendar", icon: <CalendarGlyph className="text-ink" />, provider: "Apple" },
    { label: "Outlook", icon: <OutlookGlyph />, muted: true },
  ];
  return (
    <div className="flex min-h-0 flex-1 flex-col" aria-hidden={inert || undefined}>
      <div className="px-4 pt-3">
        <Eyebrow brass>Schedule</Eyebrow>
        <h3 className="font-display mt-1.5 text-[22px] leading-[1.05] text-ink">Import your classes</h3>
        <p className="mt-2 text-[11px] leading-[1.45] text-ink-muted">
          Spring Notes reads the next four weeks, picks out the events that look like classes, and asks which studio each one is at.
        </p>
      </div>

      <ul className="mt-5 space-y-2 px-4" aria-label="Calendars">
        {rows.map((r) => {
          const body = (
            <>
              <span className={`grid h-[34px] w-[34px] shrink-0 place-items-center rounded-[10px] border border-rule ${r.muted ? "bg-paper2 text-ink-muted" : "bg-paper"}`}>{r.icon}</span>
              <span className={`flex-1 text-left text-[13px] font-semibold ${r.muted ? "text-ink-muted" : "text-ink"}`}>{r.label}</span>
              {r.muted ? <Tag tone="muted">Soon</Tag> : <Chevron />}
            </>
          );
          return (
            <li key={r.label}>
              {r.provider ? (
                <button
                  type="button"
                  onClick={() => onConnect(r.provider!)}
                  disabled={reading}
                  tabIndex={inert ? -1 : 0}
                  className="flex h-[56px] w-full items-center gap-3 rounded-[14px] border border-rule bg-white px-3 text-ink shadow-[0_1px_2px_rgba(20,18,14,.05)] transition-colors hover:border-sage disabled:hover:border-rule"
                >
                  {body}
                </button>
              ) : (
                <div className="flex h-[56px] w-full items-center gap-3 rounded-[14px] border border-rule bg-paper2/60 px-3" aria-disabled="true">
                  {body}
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {/* Reading state — height reserved so nothing jumps */}
      <div className="mt-5 flex h-[40px] items-center justify-center gap-2.5 px-4" aria-live="polite">
        {reading ? (
          <>
            <SpringSpinner />
            <span className="pd-fade text-[11px] font-medium text-ink-soft">Reading your calendar…</span>
          </>
        ) : null}
      </div>

      <p className="mt-auto px-6 pb-[18px] text-center text-[9.5px] leading-[1.5] text-ink-muted">
        Read-only. Nothing is written to your calendar unless you turn on sync.
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Screen b — Pick classes                                            */
/* ------------------------------------------------------------------ */

function PickScreen({
  open,
  inert,
  ticked,
  setTicked,
  studioFor,
  setStudioFor,
  announce,
  onAdd,
}: {
  open: boolean;
  inert: boolean;
  ticked: Set<string>;
  setTicked: React.Dispatch<React.SetStateAction<Set<string>>>;
  studioFor: Record<string, string>;
  setStudioFor: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  announce: (s: string) => void;
  onAdd: () => void;
}) {
  const [sweep, setSweep] = useState<string | null>(null);
  const sweepTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (sweepTimer.current) clearTimeout(sweepTimer.current); }, []);

  const focusable = open && !inert;
  const tickedEvents = EVENTS.filter((e) => ticked.has(e.id));
  const missing = new Set(tickedEvents.filter((e) => !studioFor[e.title]).map((e) => e.title));
  const count = tickedEvents.length;

  function toggle(e: CalEvent) {
    setTicked((prev) => {
      const n = new Set(prev);
      if (n.has(e.id)) n.delete(e.id);
      else n.add(e.id);
      return n;
    });
    announce(`${e.title} ${ticked.has(e.id) ? "unticked" : "ticked"}.`);
  }

  function assign(title: string, studio: string) {
    setStudioFor((m) => ({ ...m, [title]: studio }));
    const n = EVENTS.filter((e) => e.title === title).length;
    announce(`${title} at ${studio}${n > 1 ? `, all ${n} events` : ""}.`);
    if (sweepTimer.current) clearTimeout(sweepTimer.current);
    setSweep(null);
    requestAnimationFrame(() => setSweep(title));
    sweepTimer.current = setTimeout(() => setSweep(null), 950);
  }

  const days = [...new Set(EVENTS.map((e) => e.day))];

  return (
    <div
      role="region"
      aria-label="Pick your classes"
      aria-hidden={!open || inert || undefined}
      className={`pd-layer pd-push z-20 flex flex-col bg-paper ${open ? "is-open" : ""}`}
    >
      <div className="px-4 pt-3">
        <div className="flex items-baseline justify-between">
          <Eyebrow brass>Next 4 weeks · 14 events</Eyebrow>
          <span className="text-[10px] text-ink-muted">Google</span>
        </div>
        <h3 className="font-display mt-1.5 text-[20px] leading-[1.1] text-ink">Which ones are classes?</h3>
        <p className="mt-1.5 border-b border-rule pb-2.5 text-[10px] leading-[1.45] text-ink-muted">
          Ticked for you: anything that repeats or reads like a class. Give each a studio.
        </p>
      </div>

      <div className="pd-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-2">
        {days.map((day) => (
          <div key={day}>
            <Eyebrow className="pt-3 pb-1">
              {weekdayOf(day)} {day} Dec
            </Eyebrow>
            <ul>
              {EVENTS.filter((e) => e.day === day).map((e) => {
                const on = ticked.has(e.id);
                const studio = studioFor[e.title];
                const matched = !!studio && matchStudio(e.title) === studio;
                return (
                  <li key={e.id} className={`rounded-[6px] border-b border-rule ${sweep === e.title ? "pd-sweep" : ""}`}>
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={on}
                      onClick={() => toggle(e)}
                      tabIndex={focusable ? 0 : -1}
                      className="flex w-full items-center gap-2.5 py-[7px] pl-1 pr-1 text-left transition-colors hover:bg-paper2/70"
                    >
                      <span
                        className={`grid h-[16px] w-[16px] shrink-0 place-items-center rounded-[4px] border transition-colors ${
                          on ? "border-sage bg-sage text-white" : "border-ink-muted/60 bg-white"
                        }`}
                        aria-hidden="true"
                      >
                        {on ? <CheckGlyph size={10} strokeWidth={3} /> : null}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className={`block truncate text-[12px] leading-tight ${on ? "text-ink" : "text-ink-soft"}`}>{e.title}</span>
                        <span className="mt-[2px] block text-[9.5px] leading-tight text-ink-muted">
                          {e.start}
                          {e.end ? `–${e.end}` : ""}
                        </span>
                      </span>
                      {isWeekly(e.title) ? <Tag>weekly</Tag> : null}
                    </button>
                    {on ? (
                      <div className="flex flex-wrap items-center gap-1 pb-2 pl-[30px] pr-1">
                        {STUDIOS.map((s) => {
                          const sel = studio === s.name;
                          return (
                            <button
                              key={s.name}
                              type="button"
                              aria-pressed={sel}
                              onClick={() => assign(e.title, s.name)}
                              tabIndex={focusable ? 0 : -1}
                              className={`inline-flex h-[20px] items-center whitespace-nowrap rounded-full border px-2 text-[9.5px] font-semibold transition-colors ${
                                sel ? "border-sage bg-sage text-white" : "border-rule bg-white text-ink-soft hover:border-sage hover:text-sage"
                              }`}
                            >
                              {s.name}
                            </button>
                          );
                        })}
                        <span className="inline-flex h-[20px] items-center whitespace-nowrap rounded-full border border-dashed border-rule px-2 text-[9.5px] font-semibold text-ink-muted" aria-hidden="true">
                          + New
                        </span>
                        {matched ? <Tag tone="muted">matched</Tag> : null}
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>

      {/* Bottom bar */}
      <div className="border-t border-rule bg-paper px-4 pb-[14px] pt-3">
        <button
          type="button"
          onClick={onAdd}
          disabled={count === 0 || missing.size > 0}
          tabIndex={focusable ? 0 : -1}
          className="inline-flex h-[36px] w-full items-center justify-center rounded-full bg-ink text-[11.5px] font-semibold text-paper transition-colors hover:bg-sage disabled:bg-paper3 disabled:text-ink-muted"
        >
          {count === 0
            ? "Tick the classes to add"
            : missing.size
              ? `Pick a studio for ${missing.size === 1 ? "1 class" : `${missing.size} classes`}`
              : `Add ${count} ${count === 1 ? "class" : "classes"}`}
        </button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Screen c — Week                                                    */
/* ------------------------------------------------------------------ */

function WeekScreen({
  open,
  sessions,
  taught,
  onToggleTaught,
  syncBack,
  onToggleSync,
  onSelectDay,
}: {
  open: boolean;
  sessions: Session[];
  taught: Set<string>;
  onToggleTaught: (s: Session) => void;
  syncBack: boolean;
  onToggleSync: () => void;
  onSelectDay: () => void;
}) {
  const [selected, setSelected] = useState(TODAY);
  const firstRowRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => firstRowRef.current?.focus({ preventScroll: true }), prefersReducedMotion() ? 0 : 270);
    return () => clearTimeout(t);
  }, [open]);

  const week = Array.from({ length: 7 }, (_, i) => TODAY + i);
  const daySessions = sessions.filter((s) => s.day === selected);
  const expected = sessions.reduce((n, s) => n + s.studio.rate, 0);
  const taughtTotal = sessions.filter((s) => taught.has(s.id)).reduce((n, s) => n + s.studio.rate, 0);
  const perStudio = STUDIOS.map((st) => {
    const mine = sessions.filter((s) => s.studio.name === st.name);
    return { studio: st, n: mine.length, total: mine.length * st.rate };
  }).filter((r) => r.n > 0);

  const dayLabel = selected === TODAY ? "Today · Mon 1 Dec" : `${weekdayOf(selected)} ${selected} Dec`;

  return (
    <div
      role="region"
      aria-label="Your week"
      aria-hidden={!open || undefined}
      className={`pd-layer pd-push z-30 flex flex-col bg-paper ${open ? "is-open" : ""}`}
    >
      <div className="px-4 pt-3">
        <div className="flex items-end justify-between">
          <div>
            <Eyebrow brass>December 2025</Eyebrow>
            <h3 className="font-display mt-1.5 text-[22px] leading-[1.05] text-ink">Week</h3>
          </div>
          <span className="inline-flex h-[24px] items-center rounded-full border border-ink px-2.5 text-[10px] font-semibold text-ink">+ Weekly class</span>
        </div>

        {/* Mon–Sun strip */}
        <div className="mt-3 grid grid-cols-7 gap-[2px]" role="group" aria-label="This week">
          {week.map((d) => {
            const on = d === selected;
            const isToday = d === TODAY;
            const n = sessions.filter((s) => s.day === d).length;
            return (
              <button
                key={d}
                type="button"
                aria-pressed={on}
                aria-label={`${weekdayOf(d)} ${d} December${n ? `, ${n} ${n === 1 ? "class" : "classes"}` : ""}`}
                onClick={() => {
                  setSelected(d);
                  onSelectDay();
                }}
                tabIndex={open ? 0 : -1}
                className={`flex flex-col items-center rounded-[8px] border py-[6px] transition-colors ${
                  on ? "border-ink bg-ink text-paper" : isToday ? "border-sage text-ink" : "border-transparent text-ink hover:bg-paper2"
                }`}
              >
                <span className={`text-[8px] font-medium uppercase tracking-[0.1em] ${on ? "text-paper/70" : "text-ink-muted"}`}>{weekdayOf(d)}</span>
                <span className="font-serif mt-[1px] text-[15px] leading-none">{d}</span>
                <span className={`mt-[4px] h-[4px] w-[4px] rounded-full ${n ? (on ? "bg-paper" : "bg-sage") : "bg-transparent"}`} aria-hidden="true" />
              </button>
            );
          })}
        </div>
      </div>

      <div className="pd-scroll mt-2.5 min-h-0 flex-1 overflow-y-auto overscroll-contain px-4">
        <div className="border-t border-rule pt-2.5">
          <Eyebrow>{dayLabel}</Eyebrow>
        </div>
        {daySessions.length ? (
          <ul aria-label="Classes on this day">
            {daySessions.map((s, i) => {
              const done = taught.has(s.id);
              return (
                <li key={s.id}>
                  <button
                    ref={i === 0 ? firstRowRef : undefined}
                    type="button"
                    aria-pressed={done}
                    onClick={() => onToggleTaught(s)}
                    tabIndex={open ? 0 : -1}
                    className="flex w-full items-center gap-2.5 border-b border-rule py-[8px] text-left transition-colors hover:bg-paper2/70"
                  >
                    <span className="font-serif w-[40px] shrink-0 text-[15px] leading-none text-ink">{s.start}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[12px] leading-tight text-ink">{shortTitle(s.title)}</span>
                      <span className="mt-[2px] block truncate text-[9.5px] leading-tight text-ink-muted">
                        {s.studio.name} · <span className="font-numeral text-ink-soft">{euro(s.studio.rate)}</span>
                        {s.weekly ? " · weekly" : ""}
                      </span>
                    </span>
                    <span
                      className={`inline-flex h-[20px] shrink-0 items-center rounded-full border px-2 text-[8.5px] font-semibold uppercase tracking-[0.06em] transition-colors ${
                        done ? "border-sage bg-sage text-white" : "border-rule text-ink-soft"
                      }`}
                    >
                      {done ? "Taught" : "Planned"}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="py-4 text-[12px] text-ink-muted">Nothing on.</p>
        )}

        {/* This month */}
        <div className="mt-3.5 border-t border-rule pt-3">
          <Eyebrow>This month</Eyebrow>
          <p className="mt-2 flex items-baseline gap-1.5">
            <span className="font-numeral text-[22px] leading-none text-ink">{euro(expected)}</span>
            <span className="text-[10px] text-ink-muted">expected</span>
            <span className="text-[10px] text-ink-muted" aria-hidden="true">·</span>
            <span className={`font-numeral text-[22px] leading-none transition-colors ${taughtTotal ? "text-sage" : "text-ink-muted"}`} aria-live="polite">
              {euro(taughtTotal)}
            </span>
            <span className="text-[10px] text-ink-muted">taught</span>
          </p>
          <ul className="mt-2 border-t border-rule">
            {perStudio.map((r) => (
              <li key={r.studio.name} className="flex items-center gap-2 border-b border-rule py-[5px] text-[11px]">
                <span className="h-[4px] w-[4px] shrink-0 rotate-45 bg-brass" aria-hidden="true" />
                <span className="flex-1 truncate text-ink">{r.studio.name}</span>
                <span className="text-[9.5px] text-ink-muted">
                  <span className="font-numeral text-ink-soft">{r.n}</span> × {euro(r.studio.rate)}
                </span>
                <span className="font-numeral w-[40px] text-right text-[12px] text-ink-soft">{euro(r.total)}</span>
              </li>
            ))}
          </ul>
          <p className="font-serif mt-3 text-[12px] italic leading-[1.4] tracking-[-0.01em] text-ink-soft">
            Tap a class on the day you teach it → taught. Money adds itself up.
          </p>
        </div>
      </div>

      {/* Subscribe link footer */}
      <div className="border-t border-rule bg-paper px-4 pb-[14px] pt-2.5">
        <div className="flex items-center gap-2">
          <CalendarGlyph size={13} className="shrink-0 text-ink-muted" />
          <span className="min-w-0 flex-1 truncate text-[9.5px] text-ink-muted">springbook.vercel.app/api/calendar/…</span>
          <button
            type="button"
            aria-pressed={syncBack}
            onClick={onToggleSync}
            tabIndex={open ? 0 : -1}
            className={`inline-flex h-[24px] shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2.5 text-[9.5px] font-semibold transition-colors ${
              syncBack ? "border-sage bg-sage-soft text-sage" : "border-ink text-ink hover:border-sage hover:text-sage"
            }`}
          >
            Sync back to my calendar
            {syncBack ? <CheckGlyph size={10} strokeWidth={3} /> : null}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Section                                                            */
/* ------------------------------------------------------------------ */

const STEPS: readonly Step[] = [
  { title: "Connect a calendar", hint: "Tap Google or Apple. It reads the next four weeks.", short: "Connect" },
  { title: "Tick your classes", hint: "Give the unmatched ones a studio, then add them.", short: "Tick" },
  { title: "See your week", hint: "Tap today's class to mark it taught.", short: "Week" },
];

export function CalendarDemo() {
  const [progress, setProgress] = useState<Progress>({ connected: false, added: false, seen: false });
  const onProgress = (p: Partial<Progress>) =>
    setProgress((cur) => ({
      connected: cur.connected || !!p.connected,
      added: cur.added || !!p.added,
      seen: cur.seen || !!p.seen,
    }));

  const done = [progress.connected, progress.added, progress.seen];

  return (
    <DemoLayout
      eyebrow="Calendar"
      title={
        <>
          Your timetable, <em>in one tap</em>.
        </>
      }
      blurb="Connect Google or Apple Calendar once. Spring Notes finds your classes, learns your studios, and your week and your money fill themselves in."
      steps={STEPS}
      done={done}
      stepsLabel="Three steps to try"
      note="Sample calendar — nothing here is saved."
    >
      <MiniApp onProgress={onProgress} />
    </DemoLayout>
  );
}
