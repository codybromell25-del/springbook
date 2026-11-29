"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type DragEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import Link from "next/link";
import { SpringDots, type Spring } from "@/components/PhoneMock";

/* ---------- Data ---------- */

type Exercise = {
  id: string;
  name: string;
  pattern: string;
  springs: Spring[];
  /** seconds */
  duration: number;
};

/** A small reformer library, in the colours of a Balanced Body bed. */
const LIBRARY: Exercise[] = [
  { id: "footwork", name: "Footwork", pattern: "Lower body", springs: ["red", "red"], duration: 300 },
  { id: "hundred", name: "Hundred prep", pattern: "Abdominals", springs: ["red", "blue"], duration: 150 },
  { id: "coord", name: "Coordination", pattern: "Abdominals", springs: ["red", "blue"], duration: 150 },
  { id: "short-spine", name: "Short Spine", pattern: "Spine articulation", springs: ["blue", "blue"], duration: 180 },
  { id: "frog", name: "Frog & Circles", pattern: "Hip work", springs: ["blue", "blue"], duration: 180 },
  { id: "semi", name: "Semi Circle", pattern: "Hip extension", springs: ["red", "red"], duration: 150 },
  { id: "stomach-massage", name: "Stomach Massage", pattern: "Spine articulation", springs: ["red", "red"], duration: 240 },
  { id: "long-stretch", name: "Long Stretch", pattern: "Full body", springs: ["red", "blue"], duration: 150 },
  { id: "elephant", name: "Elephant", pattern: "Posterior chain", springs: ["red", "blue"], duration: 120 },
  { id: "knee-stretch", name: "Knee Stretches", pattern: "Lower body", springs: ["red", "blue"], duration: 180 },
  { id: "running", name: "Running", pattern: "Lower body", springs: ["red", "red"], duration: 120 },
  { id: "pelvic-lift", name: "Pelvic Lift", pattern: "Posterior chain", springs: ["red", "red"], duration: 120 },
  { id: "arms-straps", name: "Arms in Straps", pattern: "Upper body", springs: ["blue"], duration: 180 },
  { id: "rowing", name: "Rowing", pattern: "Upper body", springs: ["blue"], duration: 180 },
  { id: "mermaid", name: "Mermaid", pattern: "Lateral flexion", springs: ["yellow"], duration: 120 },
  { id: "side-splits", name: "Side Splits", pattern: "Standing", springs: ["green"], duration: 180 },
];

const STARTER_IDS = ["footwork", "short-spine", "long-stretch", "semi", "arms-straps", "elephant"];

type Row = { key: string; ex: Exercise };

/* ---------- Spring maths (mirrors packages/shared countSpringChanges) ---------- */

function springKey(s: Spring[]): string {
  return [...s].sort().join("+");
}

function countChanges(rows: Row[]): number {
  let changes = 0;
  let prev: string | null = null;
  for (const r of rows) {
    const k = springKey(r.ex.springs);
    if (prev !== null && prev !== k) changes++;
    prev = k;
  }
  return changes;
}

/** Greedy, stable: keep the first exercise, then always prefer the earliest remaining
 *  exercise on the same springs; when none is left, take the earliest remaining. */
function tidy(rows: Row[]): Row[] {
  const remaining = [...rows];
  const out: Row[] = [];
  let current: string | null = null;
  while (remaining.length) {
    let idx = current === null ? 0 : remaining.findIndex((r) => springKey(r.ex.springs) === current);
    if (idx < 0) idx = 0;
    const [next] = remaining.splice(idx, 1);
    out.push(next);
    current = springKey(next.ex.springs);
  }
  return out;
}

function totalMinutes(rows: Row[]): number {
  return Math.round(rows.reduce((n, r) => n + r.ex.duration, 0) / 60);
}

function fmtDuration(sec: number): string {
  const m = sec / 60;
  return Number.isInteger(m) ? `${m} min` : `${m.toFixed(1)} min`;
}

/* ---------- Component ---------- */

let keyCounter = 0;
function nextKey(id: string) {
  keyCounter += 1;
  return `${id}-${keyCounter}`;
}

function starterRows(): Row[] {
  return STARTER_IDS.map((id) => ({ key: `${id}-0`, ex: LIBRARY.find((e) => e.id === id)! }));
}

export function DemoBuilder() {
  const [rows, setRows] = useState<Row[]>(starterRows);
  const [dragKey, setDragKey] = useState<string | null>(null);
  const [overKey, setOverKey] = useState<string | null>(null);
  const [tidied, setTidied] = useState<{ from: number; to: number } | null>(null);
  const [announce, setAnnounce] = useState("");
  const pendingFocus = useRef<{ key: string; dir: "up" | "down" } | null>(null);
  const listRef = useRef<HTMLOListElement>(null);

  const changes = countChanges(rows);
  const minutes = totalMinutes(rows);
  const canTidy = countChanges(tidy(rows)) < changes;

  // Keep keyboard focus on the button the user just pressed after a move.
  useLayoutEffect(() => {
    const p = pendingFocus.current;
    if (!p || !listRef.current) return;
    pendingFocus.current = null;
    const btn = listRef.current.querySelector<HTMLButtonElement>(`[data-key="${p.key}"] [data-move="${p.dir}"]`);
    const fallback = listRef.current.querySelector<HTMLButtonElement>(`[data-key="${p.key}"] [data-move]`);
    (btn && !btn.disabled ? btn : fallback)?.focus();
  }, [rows]);

  // Any change to the order clears the "7 → 3" note.
  const clearTidy = () => setTidied(null);

  function add(ex: Exercise) {
    setRows((r) => [...r, { key: nextKey(ex.id), ex }]);
    clearTidy();
    setAnnounce(`${ex.name} added. ${rows.length + 1} exercises.`);
  }

  function remove(key: string) {
    const name = rows.find((r) => r.key === key)?.ex.name;
    setRows((r) => r.filter((x) => x.key !== key));
    clearTidy();
    setAnnounce(`${name ?? "Exercise"} removed.`);
  }

  function move(key: string, dir: "up" | "down") {
    setRows((r) => {
      const i = r.findIndex((x) => x.key === key);
      const j = dir === "up" ? i - 1 : i + 1;
      if (i < 0 || j < 0 || j >= r.length) return r;
      const next = [...r];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
    pendingFocus.current = { key, dir };
    clearTidy();
    const i = rows.findIndex((x) => x.key === key);
    const j = dir === "up" ? i : i + 2;
    setAnnounce(`${rows[i]?.ex.name} moved to position ${j} of ${rows.length}.`);
  }

  function reorder(fromKey: string, toKey: string) {
    if (fromKey === toKey) return;
    setRows((r) => {
      const from = r.findIndex((x) => x.key === fromKey);
      const to = r.findIndex((x) => x.key === toKey);
      if (from < 0 || to < 0) return r;
      const next = [...r];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      return next;
    });
    clearTidy();
  }

  function onTidy() {
    const before = changes;
    const next = tidy(rows);
    const after = countChanges(next);
    setRows(next);
    setTidied({ from: before, to: after });
    setAnnounce(`Springs tidied. ${before} changes became ${after}.`);
  }

  /* Native HTML5 drag — pointer-only; keyboard users have the arrow buttons. */
  function onDragStart(e: DragEvent<HTMLLIElement>, key: string) {
    setDragKey(key);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", key);
  }
  function onDragOver(e: DragEvent<HTMLLIElement>, key: string) {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (overKey !== key) setOverKey(key);
  }
  function onDrop(e: DragEvent<HTMLLIElement>, key: string) {
    e.preventDefault();
    const from = e.dataTransfer.getData("text/plain") || dragKey;
    if (from) reorder(from, key);
    setDragKey(null);
    setOverKey(null);
  }
  function onDragEnd() {
    setDragKey(null);
    setOverKey(null);
  }

  function onRowKey(e: KeyboardEvent<HTMLLIElement>, key: string) {
    // Alt+Arrow on the row itself also reorders, for anyone who tabs onto the row.
    if (!e.altKey) return;
    if (e.key === "ArrowUp") {
      e.preventDefault();
      move(key, "up");
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      move(key, "down");
    }
  }

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[0.95fr_1.05fr]">
      {/* Library */}
      <div className="card min-w-0 p-4 sm:p-8">
        <div className="flex items-baseline justify-between border-b border-ink pb-3">
          <h3 className="eyebrow !text-ink">Reformer library</h3>
          <span className="eyebrow">{LIBRARY.length} exercises</span>
        </div>
        <ul className="divide-y divide-rule">
          {LIBRARY.map((ex) => (
            <li key={ex.id} className="flex items-center gap-3 py-2.5 sm:gap-4">
              <SpringDots springs={ex.springs} size={8} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[0.9375rem] leading-6">{ex.name}</p>
                <p className="truncate text-xs text-ink-muted">
                  {ex.pattern} · {fmtDuration(ex.duration)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => add(ex)}
                className="btn btn-outline btn-xs shrink-0"
                aria-label={`Add ${ex.name}`}
              >
                Add
              </button>
            </li>
          ))}
        </ul>
      </div>

      {/* Your class */}
      <div className="card min-w-0 p-4 sm:p-8">
        <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-ink pb-3">
          <h3 className="eyebrow !text-ink">Your class</h3>
          <button
            type="button"
            onClick={onTidy}
            disabled={!canTidy}
            className="btn btn-primary btn-xs"
            aria-describedby="demo-tidy-note"
          >
            Tidy springs
          </button>
        </div>

        {/* Stats */}
        <dl className="mt-5 grid grid-cols-3 gap-3 border-b border-rule pb-5 sm:gap-4">
          <Stat label="Minutes" value={minutes} />
          <Stat label="Changes" longLabel="Spring changes" value={changes} animate note={tidied ? `${tidied.from} → ${tidied.to}` : null} />
          <Stat label="Exercises" value={rows.length} />
        </dl>
        <p id="demo-tidy-note" className="sr-only">
          Reorders the class so neighbouring exercises share springs.
        </p>

        {rows.length === 0 ? (
          <p className="py-10 text-center text-sm text-ink-muted">Add an exercise from the library to begin.</p>
        ) : (
          <ol ref={listRef} className="mt-1 divide-y divide-rule" aria-label="Your class, in order">
            {rows.map((r, i) => {
              const prev = rows[i - 1];
              const change = prev && springKey(prev.ex.springs) !== springKey(r.ex.springs);
              const isOver = overKey === r.key && dragKey !== r.key;
              return (
                <li
                  key={r.key}
                  data-key={r.key}
                  draggable
                  tabIndex={-1}
                  onDragStart={(e) => onDragStart(e, r.key)}
                  onDragOver={(e) => onDragOver(e, r.key)}
                  onDrop={(e) => onDrop(e, r.key)}
                  onDragEnd={onDragEnd}
                  onKeyDown={(e) => onRowKey(e, r.key)}
                  className={[
                    "demo-row relative flex items-center gap-2 py-2.5 sm:gap-4",
                    dragKey === r.key ? "opacity-40" : "",
                    isOver ? "demo-row-over" : "",
                  ].join(" ")}
                >
                  <span
                    aria-hidden="true"
                    className="demo-grip hidden w-3 shrink-0 cursor-grab text-ink-muted sm:block"
                    title="Drag to reorder"
                  >
                    <svg width="10" height="16" viewBox="0 0 10 16" fill="currentColor">
                      <circle cx="2.5" cy="3" r="1.3" />
                      <circle cx="7.5" cy="3" r="1.3" />
                      <circle cx="2.5" cy="8" r="1.3" />
                      <circle cx="7.5" cy="8" r="1.3" />
                      <circle cx="2.5" cy="13" r="1.3" />
                      <circle cx="7.5" cy="13" r="1.3" />
                    </svg>
                  </span>
                  <span className="font-numeral w-5 shrink-0 text-base leading-none text-ink-muted sm:w-6 sm:text-lg" aria-hidden="true">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <SpringDots springs={r.ex.springs} size={8} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[0.9375rem] leading-6">
                      <span className="sr-only">{i + 1}. </span>
                      {r.ex.name}
                    </p>
                    <p className="truncate text-xs text-ink-muted">
                      {fmtDuration(r.ex.duration)}
                      {change && (
                        <>
                          {" · "}
                          <span className="text-ink-soft">Spring change</span>
                        </>
                      )}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-0 sm:gap-1">
                    <IconButton
                      label={`Move ${r.ex.name} up`}
                      data-move="up"
                      disabled={i === 0}
                      onClick={() => move(r.key, "up")}
                    >
                      <path d="M12 19V5M5.5 11.5 12 5l6.5 6.5" />
                    </IconButton>
                    <IconButton
                      label={`Move ${r.ex.name} down`}
                      data-move="down"
                      disabled={i === rows.length - 1}
                      onClick={() => move(r.key, "down")}
                    >
                      <path d="M12 5v14M5.5 12.5 12 19l6.5-6.5" />
                    </IconButton>
                    <IconButton label={`Remove ${r.ex.name}`} onClick={() => remove(r.key)}>
                      <path d="M6 6l12 12M18 6 6 18" />
                    </IconButton>
                  </div>
                </li>
              );
            })}
          </ol>
        )}

        <p className="mt-5 text-xs text-ink-muted">
          Drag to reorder, or use the arrows. Nothing here is saved — it&apos;s a taste of the app.
        </p>
        <div aria-live="polite" className="sr-only">
          {announce}
        </div>
      </div>

      <div className="flex min-w-0 justify-center pt-2 lg:col-span-2">
        <Link href="/#waitlist" className="btn btn-primary">
          Join the waitlist
        </Link>
      </div>
    </div>
  );
}

/* ---------- Bits ---------- */

function Stat({
  label,
  longLabel,
  value,
  animate = false,
  note = null,
}: {
  label: string;
  /** Fuller label shown from the sm breakpoint up. */
  longLabel?: string;
  value: number;
  animate?: boolean;
  note?: string | null;
}) {
  const [pulseKey, setPulseKey] = useState(0);
  const prevValue = useRef(value);
  useEffect(() => {
    if (animate && prevValue.current !== value) setPulseKey((k) => k + 1);
    prevValue.current = value;
  }, [value, animate]);
  return (
    <div className="min-w-0">
      <dt className="eyebrow whitespace-nowrap leading-tight">
        {longLabel ? (
          <>
            <span className="sm:hidden">{label}</span>
            <span className="hidden sm:inline">{longLabel}</span>
          </>
        ) : (
          label
        )}
      </dt>
      <dd className="mt-1 flex flex-wrap items-baseline gap-x-2">
        <span
          key={animate ? pulseKey : undefined}
          className={`font-numeral block text-[2rem] leading-none sm:text-[2.75rem] ${animate && pulseKey > 0 ? "demo-pulse" : ""}`}
        >
          {value}
        </span>
        {note && (
          <span className="font-numeral whitespace-nowrap text-sm text-ink-soft" aria-hidden="true">
            {note}
          </span>
        )}
      </dd>
    </div>
  );
}

function IconButton({
  label,
  children,
  ...rest
}: { label: string; children: ReactNode } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      aria-label={label}
      className="grid h-8 w-7 place-items-center rounded-full sm:w-8 text-ink-soft transition-colors hover:bg-paper2 hover:text-ink disabled:opacity-30 disabled:hover:bg-transparent"
      {...rest}
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {children}
      </svg>
    </button>
  );
}
