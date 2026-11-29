"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { ScreenEyebrow as Eyebrow, springClass, type Spring } from "@/components/PhoneMock";
import { ShadowPhone } from "@/components/Showcase";

/* ------------------------------------------------------------------ */
/*  Data — a small reformer library in Balanced Body colours           */
/* ------------------------------------------------------------------ */

type Pattern =
  | "footwork"
  | "abdominals"
  | "spinal_articulation"
  | "hip_work"
  | "arm_work"
  | "lateral_flexion"
  | "full_body"
  | "stretch"
  | "standing";

const PATTERN_LABEL: Record<Pattern, string> = {
  footwork: "Footwork",
  abdominals: "Abdominals",
  spinal_articulation: "Spine articulation",
  hip_work: "Hip work",
  arm_work: "Arm work",
  lateral_flexion: "Lateral flexion",
  full_body: "Full body",
  stretch: "Stretch",
  standing: "Standing",
};

type Exercise = {
  id: string;
  name: string;
  pattern: Pattern;
  springs: Spring[];
  /** seconds */
  duration: number;
  setup: string;
  cues: [string, string];
};

const LIBRARY: Exercise[] = [
  { id: "footwork", name: "Footwork", pattern: "footwork", springs: ["red", "red"], duration: 180, setup: "Bar High · Headrest Up", cues: ["Heels stay still as the knees straighten.", "Return slower than you go."] },
  { id: "running", name: "Running", pattern: "footwork", springs: ["red", "red"], duration: 120, setup: "Bar High · Headrest Up", cues: ["One heel drops, the other knee bends.", "Keep the carriage still."] },
  { id: "pelvic-lift", name: "Pelvic Lift", pattern: "footwork", springs: ["red", "red"], duration: 120, setup: "Bar High · Headrest Up", cues: ["Lift the pelvis, not the ribs.", "Keep the height constant as you move."] },
  { id: "hundred", name: "Hundred prep", pattern: "abdominals", springs: ["red", "blue"], duration: 120, setup: "Bar Low · Headrest Up · Straps Short", cues: ["Reach the arms long, pump from the shoulder.", "Eyes on the knees, ribs heavy."] },
  { id: "coord", name: "Coordination", pattern: "abdominals", springs: ["red", "blue"], duration: 120, setup: "Bar Low · Headrest Up · Straps Short", cues: ["Press, open, close, bend.", "Keep the trunk still while the legs move."] },
  { id: "short-spine", name: "Short Spine", pattern: "spinal_articulation", springs: ["blue", "blue"], duration: 180, setup: "Bar Low · Headrest Down · Straps Long", cues: ["Press long through the straps, then roll the spine down bone by bone.", "Keep the carriage still as the legs lower."] },
  { id: "semi", name: "Semi Circle", pattern: "spinal_articulation", springs: ["red", "red"], duration: 180, setup: "Bar High · Headrest Down", cues: ["Lower the spine, then press out.", "Lift the hips, then pull in."] },
  { id: "stomach-massage", name: "Stomach Massage", pattern: "spinal_articulation", springs: ["red", "red"], duration: 180, setup: "Bar High · Headrest Down", cues: ["Round over the belly, not the chest.", "Press out, drop the heels, lift, return."] },
  { id: "long-stretch", name: "Long Stretch", pattern: "full_body", springs: ["red", "blue"], duration: 180, setup: "Bar High · Headrest Up", cues: ["One straight line, head to heel.", "Push the bar away, pull it home."] },
  { id: "elephant", name: "Elephant", pattern: "stretch", springs: ["red", "blue"], duration: 180, setup: "Bar High · Headrest Up", cues: ["Round the back like a hump.", "Pull the carriage in, do not let it slide."] },
  { id: "knee-stretch", name: "Knee Stretches", pattern: "full_body", springs: ["red", "blue"], duration: 120, setup: "Bar High · Headrest Up", cues: ["Knees hover, carriage moves from the hips.", "Keep the arms straight and the chest open."] },
  { id: "arms-straps", name: "Arms in Straps", pattern: "arm_work", springs: ["blue", "blue"], duration: 180, setup: "Bar Low · Headrest Up · Straps Short", cues: ["Shoulders stay wide on the carriage.", "Press from the back of the arm."] },
  { id: "rowing", name: "Rowing", pattern: "arm_work", springs: ["blue"], duration: 180, setup: "Bar Down · Headrest Up · Straps Short", cues: ["Grow taller as the arms press.", "Open wide like a swimmer."] },
  { id: "frog", name: "Frog & Circles", pattern: "hip_work", springs: ["blue", "blue"], duration: 180, setup: "Bar Low · Headrest Down · Straps Long", cues: ["Heels together, knees wide.", "Circle from the hip, pelvis quiet."] },
  { id: "mermaid", name: "Mermaid", pattern: "lateral_flexion", springs: ["yellow"], duration: 120, setup: "Bar Low · Headrest Down", cues: ["Reach up and over, ribs lifted.", "Both sit bones stay heavy."] },
  { id: "side-splits", name: "Side Splits", pattern: "standing", springs: ["green"], duration: 180, setup: "Bar Down · Headrest Down", cues: ["Press the carriage open through the heel.", "Close with the inner thigh, not the knee."] },
];

const STARTER_IDS = ["footwork", "short-spine", "long-stretch", "semi", "arms-straps", "elephant"];

/* ------------------------------------------------------------------ */
/*  Builder maths — mirrors apps/mobile/src/lib/builder.ts             */
/* ------------------------------------------------------------------ */

type Block = "warm_up" | "centre" | "standing" | "finish" | "custom";

const BLOCK_LABEL: Record<Block, string> = {
  warm_up: "Warm-up",
  centre: "Centre",
  standing: "Standing",
  finish: "Finish",
  custom: "",
};

type Row = { key: string; ex: Exercise; block: Block };

const CENTRE = new Set<Pattern>(["abdominals", "spinal_articulation", "hip_work", "arm_work", "lateral_flexion", "full_body"]);
const STANDING = new Set<Pattern>(["standing"]);
const OPENERS = new Set<Pattern>(["footwork", "stretch"]);
const CLOSERS = new Set<Pattern>(["stretch"]);
const TARGET_COUNT = 14;

function blockForPattern(p: Pattern, index: number): Block {
  const nearEnd = index >= Math.max(3, Math.floor(TARGET_COUNT * 0.7));
  const nearStart = index < Math.max(2, Math.floor(TARGET_COUNT * 0.25));
  if (CLOSERS.has(p) && nearEnd) return "finish";
  if (OPENERS.has(p) && (nearStart || !nearEnd)) return p === "footwork" ? "warm_up" : nearStart ? "warm_up" : "centre";
  if (CENTRE.has(p)) return "centre";
  if (STANDING.has(p)) return "standing";
  return "custom";
}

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

function startsBlockRun(rows: Row[], i: number): boolean {
  const r = rows[i];
  if (!r || r.block === "custom") return false;
  return i === 0 || rows[i - 1].block !== r.block;
}

/** Greedy nearest-neighbour by spring equality, within each contiguous block run. */
function tidySprings(rows: Row[]): Row[] {
  if (rows.length < 3) return rows;
  const out: Row[] = [];
  let i = 0;
  while (i < rows.length) {
    let j = i;
    while (j < rows.length && rows[j].block === rows[i].block) j++;
    const run = rows.slice(i, j);
    const remaining = [...run];
    let cur: string | null = out.length ? springKey(out[out.length - 1].ex.springs) : null;
    while (remaining.length) {
      let pick = 0;
      if (cur !== null) {
        const k = remaining.findIndex((r) => springKey(r.ex.springs) === cur);
        if (k >= 0) pick = k;
      }
      const [item] = remaining.splice(pick, 1);
      out.push(item);
      cur = springKey(item.ex.springs);
    }
    i = j;
  }
  const changed = out.some((r, k) => r.key !== rows[k].key);
  if (!changed) return rows;
  return countChanges(out) < countChanges(rows) ? out : rows;
}

function totalMinutes(rows: Row[]): number {
  return Math.round(rows.reduce((n, r) => n + r.ex.duration, 0) / 60);
}

function fmtMin(sec: number): string {
  const m = sec / 60;
  return `${Number.isInteger(m) ? m : m.toFixed(1)} min`;
}

let keyCounter = 0;
function nextKey(id: string) {
  keyCounter += 1;
  return `${id}-${keyCounter}`;
}

function starterRows(): Row[] {
  return STARTER_IDS.map((id, i) => {
    const ex = LIBRARY.find((e) => e.id === id)!;
    return { key: `${id}-0`, ex, block: blockForPattern(ex.pattern, i) };
  });
}

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/* ------------------------------------------------------------------ */
/*  Shared bits                                                        */
/* ------------------------------------------------------------------ */

/** Spring dots at app sizing: 7px dots, 3px gaps. */
function Dots({ springs, size = 7, gap = 3 }: { springs: Spring[]; size?: number; gap?: number }) {
  return (
    <span className="inline-flex shrink-0 items-center" style={{ gap }} aria-hidden="true">
      {springs.map((s, i) => (
        <span key={i} className={`rounded-full ${springClass[s]}`} style={{ width: size, height: size }} />
      ))}
    </span>
  );
}

function springsLabel(springs: Spring[]): string {
  return springs.join(" and ") + (springs.length > 1 ? " springs" : " spring");
}

function PulseNumeral({ value, className = "" }: { value: number; className?: string }) {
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

function Handle() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" className="text-ink-muted" aria-hidden="true">
      <path d="M1.5 3.5h11M1.5 7h11M1.5 10.5h11" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

type Toast = { id: number; text: string; action?: { label: string; onPress: () => void } };

/* ------------------------------------------------------------------ */
/*  The mini-app                                                       */
/* ------------------------------------------------------------------ */

type Progress = { added: number; tidied: boolean; ran: boolean };

function MiniApp({ onProgress }: { onProgress: (p: Partial<Progress>) => void }) {
  const [rows, setRows] = useState<Row[]>(starterRows);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [runOpen, setRunOpen] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);
  const [fresh, setFresh] = useState<string[]>([]);
  const [announce, setAnnounce] = useState("");
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const addedThisSheet = useRef<string[]>([]);
  const addBtnRef = useRef<HTMLButtonElement>(null);
  const runBtnRef = useRef<HTMLButtonElement>(null);

  const showToast = useCallback((t: Omit<Toast, "id">) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    const id = Date.now();
    setToast({ id, ...t });
    toastTimer.current = setTimeout(() => setToast((cur) => (cur?.id === id ? null : cur)), 6000);
  }, []);

  useEffect(() => () => { if (toastTimer.current) clearTimeout(toastTimer.current); }, []);

  function addExercise(ex: Exercise) {
    const key = nextKey(ex.id);
    addedThisSheet.current.push(key);
    setRows((r) => [...r, { key, ex, block: blockForPattern(ex.pattern, r.length) }]);
    setAnnounce(`${ex.name} added.`);
  }

  function openSheet() {
    addedThisSheet.current = [];
    setToast(null);
    setSheetOpen(true);
  }

  function closeSheet() {
    setSheetOpen(false);
    const keys = addedThisSheet.current;
    if (keys.length) {
      setFresh(keys);
      setTimeout(() => setFresh([]), 1500);
      onProgress({ added: keys.length });
    }
    addedThisSheet.current = [];
    requestAnimationFrame(() => addBtnRef.current?.focus());
  }

  function openRun() {
    setToast(null);
    setRunOpen(true);
    onProgress({ ran: true });
  }

  function closeRun() {
    setRunOpen(false);
    requestAnimationFrame(() => runBtnRef.current?.focus());
  }

  function logClass() {
    setRunOpen(false);
    showToast({ text: "Logged. Studio Nine now owes you €135." });
    requestAnimationFrame(() => runBtnRef.current?.focus());
  }

  return (
    <div className="relative -mx-[17px] -mb-[10px] mt-[6px] flex min-h-0 flex-1 flex-col overflow-hidden">
      <Builder
        rows={rows}
        setRows={setRows}
        fresh={fresh}
        inert={sheetOpen || runOpen}
        onAdd={openSheet}
        onRun={openRun}
        onTidied={() => onProgress({ tidied: true })}
        showToast={showToast}
        announce={setAnnounce}
        addBtnRef={addBtnRef}
        runBtnRef={runBtnRef}
      />

      {/* Scrim + sheet */}
      <div className={`pd-scrim absolute inset-0 z-20 bg-ink/35 ${sheetOpen ? "is-open" : ""}`} onClick={closeSheet} aria-hidden="true" />
      <AddSheet open={sheetOpen} rows={rows} onAdd={addExercise} onClose={closeSheet} />

      {/* Run-through pushes in from the right */}
      <RunThrough open={runOpen} rows={rows} onClose={closeRun} onLog={logClass} />

      {/* Toast — absolutely positioned so nothing shifts */}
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
                    setToast(null);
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

      <div className="sr-only" aria-live="polite">
        {announce}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Screen 1 — Builder                                                  */
/* ------------------------------------------------------------------ */

type DragState = { key: string; from: number; to: number; dy: number; h: number };

function Builder({
  rows,
  setRows,
  fresh,
  inert,
  onAdd,
  onRun,
  onTidied,
  showToast,
  announce,
  addBtnRef,
  runBtnRef,
}: {
  rows: Row[];
  setRows: React.Dispatch<React.SetStateAction<Row[]>>;
  fresh: string[];
  inert: boolean;
  onAdd: () => void;
  onRun: () => void;
  onTidied: () => void;
  showToast: (t: Omit<Toast, "id">) => void;
  announce: (s: string) => void;
  addBtnRef: React.RefObject<HTMLButtonElement | null>;
  runBtnRef: React.RefObject<HTMLButtonElement | null>;
}) {
  const [expanded, setExpanded] = useState<string | null>(null);
  const [drag, setDrag] = useState<DragState | null>(null);
  const listRef = useRef<HTMLOListElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const liRefs = useRef(new Map<string, HTMLLIElement>());
  const flipRef = useRef<Map<string, number> | null>(null);
  const dragData = useRef<{
    startY: number;
    startScroll: number;
    scale: number;
    rects: { top: number; height: number; mid: number }[];
  } | null>(null);
  const pendingFocus = useRef<{ key: string; dir: "up" | "down" } | null>(null);

  // New rows from the sheet: bring them into view inside the screen (never the page).
  useEffect(() => {
    const sc = scrollRef.current;
    if (!fresh.length || !sc) return;
    sc.scrollTo({ top: sc.scrollHeight, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  }, [fresh]);

  const changes = countChanges(rows);
  const minutes = totalMinutes(rows);
  const tidied = useMemo(() => tidySprings(rows), [rows]);
  const canTidy = tidied !== rows;
  const tidiedChanges = countChanges(tidied);

  /* FLIP: rows that were snapshotted before an order change slide to their new spot. */
  useLayoutEffect(() => {
    const snap = flipRef.current;
    flipRef.current = null;
    if (snap && !prefersReducedMotion()) {
      const scale = listScale();
      for (const [key, oldTop] of snap) {
        const el = liRefs.current.get(key);
        if (!el) continue;
        const dy = (oldTop - el.getBoundingClientRect().top) / scale;
        if (Math.abs(dy) < 0.5) continue;
        el.animate([{ transform: `translateY(${dy}px)` }, { transform: "none" }], {
          duration: 260,
          easing: "cubic-bezier(0.2, 0.8, 0.2, 1)",
        });
      }
    }
    const p = pendingFocus.current;
    if (p && listRef.current) {
      pendingFocus.current = null;
      const btn = listRef.current.querySelector<HTMLButtonElement>(`[data-key="${p.key}"] [data-move="${p.dir}"]`);
      const fallback = listRef.current.querySelector<HTMLButtonElement>(`[data-key="${p.key}"] [data-move]`);
      (btn && !btn.disabled ? btn : fallback)?.focus();
    }
  }, [rows]);

  function listScale() {
    const el = listRef.current;
    if (!el || !el.offsetWidth) return 1;
    return el.getBoundingClientRect().width / el.offsetWidth;
  }

  function snapshot() {
    const m = new Map<string, number>();
    for (const [key, el] of liRefs.current) m.set(key, el.getBoundingClientRect().top);
    flipRef.current = m;
  }

  function commit(next: Row[]) {
    snapshot();
    setRows(next);
  }

  function move(key: string, dir: "up" | "down") {
    const i = rows.findIndex((r) => r.key === key);
    const j = dir === "up" ? i - 1 : i + 1;
    if (i < 0 || j < 0 || j >= rows.length) return;
    const next = [...rows];
    [next[i], next[j]] = [next[j], next[i]];
    pendingFocus.current = { key, dir };
    commit(next);
    announce(`${rows[i].ex.name} moved to position ${j + 1} of ${rows.length}.`);
  }

  function remove(key: string) {
    const r = rows.find((x) => x.key === key);
    setExpanded(null);
    commit(rows.filter((x) => x.key !== key));
    announce(`${r?.ex.name ?? "Exercise"} removed.`);
  }

  function tidy() {
    if (!canTidy) return;
    const before = changes;
    const after = tidiedChanges;
    const prev = rows;
    commit(tidied);
    onTidied();
    announce(`Springs tidied. ${before} changes became ${after}.`);
    showToast({
      text: `Spring changes ${before} → ${after}`,
      action: {
        label: "Undo",
        onPress: () => {
          commit(prev);
          announce(`Undone. ${before} spring changes.`);
        },
      },
    });
  }

  /* ---- pointer drag on the handle ---- */

  function onHandleDown(e: ReactPointerEvent<HTMLSpanElement>, key: string, from: number) {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const scale = listScale();
    const rects = rows.map((r) => {
      const b = liRefs.current.get(r.key)!.getBoundingClientRect();
      return { top: b.top, height: b.height, mid: b.top + b.height / 2 };
    });
    dragData.current = { startY: e.clientY, startScroll: scrollRef.current?.scrollTop ?? 0, scale, rects };
    setExpanded(null);
    setDrag({ key, from, to: from, dy: 0, h: rects[from].height / scale });
  }

  function onHandleMove(e: ReactPointerEvent<HTMLSpanElement>) {
    const d = dragData.current;
    if (!d || !drag) return;
    const sc = scrollRef.current;
    if (sc) {
      const r = sc.getBoundingClientRect();
      if (e.clientY < r.top + 28) sc.scrollTop -= 8;
      else if (e.clientY > r.bottom - 28) sc.scrollTop += 8;
    }
    const scrollDelta = ((sc?.scrollTop ?? 0) - d.startScroll) * d.scale;
    const dyClient = e.clientY - d.startY + scrollDelta;
    const center = d.rects[drag.from].mid + dyClient;
    let to = 0;
    d.rects.forEach((r, i) => {
      if (i !== drag.from && r.mid < center) to++;
    });
    setDrag((s) => (s ? { ...s, dy: dyClient / d.scale, to } : s));
  }

  function onHandleUp() {
    const s = drag;
    dragData.current = null;
    setDrag(null);
    if (!s) return;
    if (s.from !== s.to) {
      const next = [...rows];
      const [item] = next.splice(s.from, 1);
      next.splice(s.to, 0, item);
      setRows(next);
      announce(`${item.ex.name} moved to position ${s.to + 1} of ${rows.length}.`);
    }
  }

  function rowTransform(i: number): string | undefined {
    if (!drag) return undefined;
    if (i === drag.from) return `translateY(${drag.dy}px) scale(1.02)`;
    if (drag.from < drag.to && i > drag.from && i <= drag.to) return `translateY(-${drag.h}px)`;
    if (drag.from > drag.to && i >= drag.to && i < drag.from) return `translateY(${drag.h}px)`;
    return undefined;
  }

  function onRowKey(e: KeyboardEvent<HTMLDivElement>, key: string) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      setExpanded((x) => (x === key ? null : key));
    } else if (e.key === "Escape" && expanded === key) {
      e.preventDefault();
      setExpanded(null);
    } else if (e.altKey && e.key === "ArrowUp") {
      e.preventDefault();
      move(key, "up");
    } else if (e.altKey && e.key === "ArrowDown") {
      e.preventDefault();
      move(key, "down");
    }
  }

  return (
    <div className={`flex min-h-0 flex-1 flex-col ${drag ? "pd-dragging select-none" : ""}`} aria-hidden={inert || undefined}>
      {/* Header */}
      <div className="px-4 pt-3">
        <div className="flex items-baseline justify-between">
          <Eyebrow brass>Plan · Thursday</Eyebrow>
          <span className="text-[10px] text-ink-muted">Edit</span>
        </div>
        <h3 className="font-display mt-1.5 truncate text-[20px] leading-[1.1] text-ink">
          Reformer 55 <em className="text-ink-soft">· Intermediate</em>
        </h3>

        {/* Stat row */}
        <div className="mt-3 grid grid-cols-[1.15fr_1.2fr_1fr] gap-2 border-y border-rule py-3" role="group" aria-label="Class totals" aria-live="polite" aria-atomic="true">
          <div>
            <p className="font-numeral text-[22px] leading-none text-ink">
              {minutes}
              <span className="text-[13px] text-ink-muted"> / 55</span>
            </p>
            <Eyebrow className="mt-1.5">Minutes</Eyebrow>
          </div>
          <div>
            <p className="font-numeral text-[22px] leading-none text-ink">
              <PulseNumeral value={changes} />
            </p>
            <Eyebrow className="mt-1.5">Spring changes</Eyebrow>
          </div>
          <div>
            <p className="font-numeral text-[22px] leading-none text-ink">{rows.length}</p>
            <Eyebrow className="mt-1.5">Exercises</Eyebrow>
          </div>
        </div>

        {/* Tidy row — height reserved so nothing jumps */}
        <div className="flex h-[36px] items-center justify-end border-b border-rule">
          {canTidy ? (
            <button
              type="button"
              onClick={tidy}
              className="inline-flex h-[24px] items-center gap-1 rounded-full border border-ink px-2.5 text-[10.5px] font-semibold text-ink transition-colors hover:bg-ink hover:text-paper"
            >
              Tidy springs <span aria-hidden="true">→</span>
              <span className="font-numeral text-[11px]">{tidiedChanges}</span>
              <span className="sr-only">spring changes</span>
            </button>
          ) : (
            <span className="text-[10.5px] text-ink-muted">Springs are tidy</span>
          )}
        </div>
      </div>

      {/* List — scrolls inside the screen */}
      <div ref={scrollRef} className="pd-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-3">
        <ol ref={listRef} aria-label="Your class, in order" className="relative">
          {rows.map((r, i) => {
            const prev = rows[i - 1];
            const change = !!prev && springKey(prev.ex.springs) !== springKey(r.ex.springs);
            const header = startsBlockRun(rows, i) ? BLOCK_LABEL[r.block] : null;
            const isDragged = drag?.key === r.key;
            const isOpen = expanded === r.key;
            return (
              <li
                key={r.key}
                data-key={r.key}
                ref={(el) => {
                  if (el) liRefs.current.set(r.key, el);
                  else liRefs.current.delete(r.key);
                }}
                className={`relative ${drag && !isDragged ? "pd-row-shift" : ""} ${isDragged ? "z-10" : ""}`}
                style={{ transform: rowTransform(i) }}
              >
                {header ? (
                  <Eyebrow className={`pt-3 pb-1.5 ${isDragged ? "opacity-0" : ""}`}>{header}</Eyebrow>
                ) : null}
                <div
                  role="button"
                  tabIndex={inert ? -1 : 0}
                  aria-expanded={isOpen}
                  aria-label={`${i + 1}. ${r.ex.name}, ${fmtMin(r.ex.duration)}, ${springsLabel(r.ex.springs)}${change ? ", spring change" : ""}`}
                  onClick={() => setExpanded((x) => (x === r.key ? null : r.key))}
                  onKeyDown={(e) => onRowKey(e, r.key)}
                  className={[
                    "flex items-center gap-2.5 rounded-[6px] border-b border-rule py-[8px] pl-1 transition-colors",
                    isDragged ? "border-transparent bg-white shadow-[0_6px_18px_-6px_rgba(20,18,14,.35)]" : "hover:bg-paper2/70",
                    fresh.includes(r.key) ? "pd-new" : "",
                    isOpen ? "bg-paper2" : "",
                  ].join(" ")}
                >
                  <span className="font-numeral w-3 shrink-0 text-[10px] text-ink-muted" aria-hidden="true">
                    {i + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[12px] leading-tight text-ink">{r.ex.name}</span>
                    {change ? (
                      <Eyebrow brass className="mt-[3px] !text-[7.5px]">
                        Spring change
                      </Eyebrow>
                    ) : null}
                  </span>
                  <span className="shrink-0 text-[10px] text-ink-muted" aria-hidden="true">
                    {fmtMin(r.ex.duration)}
                  </span>
                  <Dots springs={r.ex.springs} />
                  <span
                    className="pd-handle -my-2 grid h-[32px] w-[28px] shrink-0 place-items-center rounded-md"
                    aria-hidden="true"
                    title="Drag to reorder"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      onHandleDown(e, r.key, i);
                    }}
                    onPointerMove={onHandleMove}
                    onPointerUp={onHandleUp}
                    onPointerCancel={onHandleUp}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <Handle />
                  </span>
                </div>
                {isOpen ? (
                  <div className="flex items-center justify-end gap-1 border-b border-rule py-1.5 pr-1" onClick={(e) => e.stopPropagation()}>
                    <span className="mr-auto pl-1 text-[9.5px] text-ink-muted">{PATTERN_LABEL[r.ex.pattern]}</span>
                    <MiniButton label={`Move ${r.ex.name} up`} data-move="up" disabled={i === 0} onClick={() => move(r.key, "up")}>
                      <path d="M12 19V5M5.5 11.5 12 5l6.5 6.5" />
                    </MiniButton>
                    <MiniButton label={`Move ${r.ex.name} down`} data-move="down" disabled={i === rows.length - 1} onClick={() => move(r.key, "down")}>
                      <path d="M12 5v14M5.5 12.5 12 19l6.5-6.5" />
                    </MiniButton>
                    <MiniButton label={`Remove ${r.ex.name}`} onClick={() => remove(r.key)}>
                      <path d="M6 6l12 12M18 6 6 18" />
                    </MiniButton>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ol>
        {rows.length === 0 ? (
          <p className="px-2 pt-6 text-center text-[11px] text-ink-muted">Add exercises from your library to begin.</p>
        ) : null}
      </div>

      {/* Bottom bar */}
      <div className="flex gap-2 border-t border-rule bg-paper px-4 pb-[14px] pt-3">
        <button
          ref={addBtnRef}
          type="button"
          onClick={onAdd}
          tabIndex={inert ? -1 : 0}
          className="inline-flex h-[32px] flex-1 items-center justify-center rounded-full border border-ink text-[11.5px] font-semibold text-ink transition-colors hover:bg-ink hover:text-paper"
        >
          Add exercise
        </button>
        <button
          ref={runBtnRef}
          type="button"
          onClick={onRun}
          disabled={rows.length === 0}
          tabIndex={inert ? -1 : 0}
          className="inline-flex h-[32px] flex-1 items-center justify-center rounded-full bg-ink text-[11.5px] font-semibold text-paper transition-colors hover:bg-ink-hover disabled:opacity-40"
        >
          Run-through
        </button>
      </div>
    </div>
  );
}

function MiniButton({
  label,
  children,
  ...rest
}: { label: string; children: ReactNode } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      aria-label={label}
      className="grid h-[26px] w-[26px] place-items-center rounded-full text-ink-soft transition-colors hover:bg-paper3 hover:text-ink disabled:opacity-30 disabled:hover:bg-transparent"
      {...rest}
    >
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {children}
      </svg>
    </button>
  );
}

/* ------------------------------------------------------------------ */
/*  Screen 2 — Add exercises sheet                                      */
/* ------------------------------------------------------------------ */

function AddSheet({
  open,
  rows,
  onAdd,
  onClose,
}: {
  open: boolean;
  rows: Row[];
  onAdd: (ex: Exercise) => void;
  onClose: () => void;
}) {
  const [search, setSearch] = useState("");
  const [added, setAdded] = useState<Record<string, number>>({});
  const [bouncing, setBouncing] = useState<Set<string>>(() => new Set());
  const inputRef = useRef<HTMLInputElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const titleId = useId();

  const last = rows[rows.length - 1];
  const inClass = useMemo(() => new Set(rows.map((r) => r.ex.id)), [rows]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q
      ? LIBRARY.filter((e) => e.name.toLowerCase().includes(q) || PATTERN_LABEL[e.pattern].toLowerCase().includes(q))
      : LIBRARY;
  }, [search]);

  const suggested = useMemo(() => {
    if (!last) return [];
    const k = springKey(last.ex.springs);
    return LIBRARY.filter((e) => !inClass.has(e.id) && springKey(e.springs) === k).slice(0, 6);
  }, [last, inClass]);

  // Reset per open (adjusting state during render), then focus the search field once the slide finishes.
  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setSearch("");
      setAdded({});
    }
  }
  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => inputRef.current?.focus({ preventScroll: true }), prefersReducedMotion() ? 0 : 270);
    return () => clearTimeout(t);
  }, [open]);

  function pick(e: Exercise) {
    setAdded((a) => ({ ...a, [e.id]: (a[e.id] ?? 0) + 1 }));
    setBouncing((b) => new Set(b).add(e.id));
    onAdd(e);
  }

  const count = Object.values(added).reduce((s, n) => s + n, 0);

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === "Escape") {
      e.preventDefault();
      onClose();
      return;
    }
    if (e.key !== "Tab" || !sheetRef.current) return;
    const focusables = Array.from(
      sheetRef.current.querySelectorAll<HTMLElement>('button:not([disabled]), input, [tabindex]:not([tabindex="-1"])')
    ).filter((el) => el.offsetParent !== null);
    if (!focusables.length) return;
    const first = focusables[0];
    const lastEl = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      lastEl.focus();
    } else if (!e.shiftKey && document.activeElement === lastEl) {
      e.preventDefault();
      first.focus();
    }
  }

  return (
    <div
      ref={sheetRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-hidden={!open || undefined}
      onKeyDown={onKeyDown}
      className={`pd-layer pd-sheet z-30 top-[26px] flex flex-col rounded-t-[18px] border-t border-rule bg-paper shadow-[0_-12px_40px_-16px_rgba(20,18,14,.35)] ${open ? "is-open" : ""}`}
    >
      <div className="mx-auto mt-2 h-[4px] w-[36px] rounded-full bg-paper3" aria-hidden="true" />
      <div className="flex items-center justify-between px-4 pt-2.5">
        <h3 id={titleId} className="font-heading text-[17px] text-ink">
          Add exercises
        </h3>
        <button
          type="button"
          onClick={onClose}
          tabIndex={open ? 0 : -1}
          className="inline-flex h-[28px] items-center rounded-full bg-ink px-3.5 text-[11px] font-semibold text-paper transition-colors hover:bg-ink-hover"
        >
          {count ? `Done (${count})` : "Done"}
        </button>
      </div>

      <div className="px-4 pt-3">
        <label className="flex h-[30px] items-center gap-2 rounded-full border border-rule bg-paper2 px-3 focus-within:border-ink">
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="shrink-0 text-ink-muted" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" />
          </svg>
          <input
            ref={inputRef}
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            tabIndex={open ? 0 : -1}
            placeholder="Search reformer exercises"
            aria-label="Search reformer exercises"
            className="pd-search min-w-0 flex-1 bg-transparent text-[11.5px] text-ink outline-none placeholder:text-ink-muted"
          />
        </label>
      </div>

      {suggested.length > 0 && !search ? (
        <div className="pt-3">
          <div className="flex items-center gap-1.5 px-4">
            <Eyebrow>Same springs as {last?.ex.name}</Eyebrow>
            {last ? <Dots springs={last.ex.springs} size={6} /> : null}
          </div>
          <div className="pd-scroll mt-1.5 flex gap-1.5 overflow-x-auto px-4 pb-0.5">
            {suggested.map((e) => {
              const n = added[e.id] ?? 0;
              return (
                <button
                  key={e.id}
                  type="button"
                  onClick={() => pick(e)}
                  tabIndex={open ? 0 : -1}
                  aria-label={`Add ${e.name}`}
                  className={`inline-flex h-[26px] shrink-0 items-center whitespace-nowrap rounded-full border border-ink px-2.5 text-[10.5px] font-semibold transition-colors ${
                    n ? "bg-ink text-paper" : "text-ink hover:bg-paper2"
                  }`}
                >
                  <span aria-hidden="true" className="mr-1">{n ? "✓" : "+"}</span>
                  {e.name}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      <ul className="pd-scroll mt-2 min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4" aria-label="Reformer library">
        {filtered.map((e) => {
          const n = added[e.id] ?? 0;
          return (
            <li key={e.id}>
              <button
                type="button"
                onClick={() => pick(e)}
                tabIndex={open ? 0 : -1}
                aria-label={`Add ${e.name}${n ? `, added ${n}` : ""}`}
                onAnimationEnd={() =>
                  setBouncing((b) => {
                    if (!b.has(e.id)) return b;
                    const n = new Set(b);
                    n.delete(e.id);
                    return n;
                  })
                }
                className={`flex w-full items-center gap-2.5 border-b border-rule py-[7px] text-left transition-colors hover:bg-paper2/70 ${
                  bouncing.has(e.id) ? "pd-bounce" : ""
                }`}
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[12px] leading-tight text-ink">{e.name}</span>
                  <span className="mt-[2px] block text-[9.5px] leading-tight text-ink-muted">
                    {PATTERN_LABEL[e.pattern]} · {fmtMin(e.duration)}
                  </span>
                </span>
                <Dots springs={e.springs} />
                <span
                  className={`font-numeral grid h-[20px] w-[30px] shrink-0 place-items-center rounded-full text-[10.5px] ${
                    n ? "bg-ink text-paper" : "text-transparent"
                  }`}
                  aria-hidden="true"
                >
                  {n ? `×${n}` : "+"}
                </span>
              </button>
            </li>
          );
        })}
        {filtered.length === 0 ? (
          <li className="pt-6 text-center text-[11px] text-ink-muted">Nothing matches “{search}”.</li>
        ) : null}
      </ul>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Screen 3 — Run-through                                              */
/* ------------------------------------------------------------------ */

function RunThrough({
  open,
  rows,
  onClose,
  onLog,
}: {
  open: boolean;
  rows: Row[];
  onClose: () => void;
  onLog: () => void;
}) {
  const [i, setI] = useState(0);
  const closeRef = useRef<HTMLButtonElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);

  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) setI(0);
  }
  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => nextRef.current?.focus({ preventScroll: true }), prefersReducedMotion() ? 0 : 270);
    return () => clearTimeout(t);
  }, [open]);

  const now = rows[i];
  const next = rows[i + 1];
  const done = i >= rows.length;
  const changeNext = !!now && !!next && springKey(now.ex.springs) !== springKey(next.ex.springs);

  function go(d: 1 | -1) {
    setI((x) => Math.min(rows.length, Math.max(0, x + d)));
  }

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      if (!done) go(1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      go(-1);
    } else if (e.key === "Tab") {
      const focusables = [closeRef.current, nextRef.current].filter((el): el is HTMLButtonElement => !!el && !el.disabled);
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last?.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first?.focus();
      }
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Run-through"
      aria-hidden={!open || undefined}
      onKeyDown={onKeyDown}
      className={`pd-layer pd-push z-30 flex flex-col bg-paper ${open ? "is-open" : ""}`}
    >
      <div className="flex items-center justify-between px-4 pt-3">
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          tabIndex={open ? 0 : -1}
          className="-ml-1 rounded-full px-1 text-[11px] font-medium text-ink-soft hover:text-ink"
        >
          Close
        </button>
        <span className="font-numeral text-[12px] text-ink-soft" aria-live="polite">
          {Math.min(i + 1, rows.length)} <span className="text-ink-muted">/ {rows.length}</span>
        </span>
      </div>

      {done ? (
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center px-5 text-center">
          <div className="w-full rounded-[14px] border border-rule bg-white px-5 py-7 shadow-[0_12px_32px_-16px_rgba(20,18,14,.25)]">
            <Eyebrow>Finished</Eyebrow>
            <p className="font-display mt-2.5 text-[28px] leading-[1] text-ink">That&apos;s the class.</p>
            <p className="mt-2.5 text-[10.5px] text-ink-muted">
              <span className="font-numeral text-ink-soft">{rows.length}</span> exercises ·{" "}
              <span className="font-numeral text-ink-soft">{totalMinutes(rows)}</span> min
            </p>
            <button
              ref={nextRef}
              type="button"
              onClick={onLog}
              tabIndex={open ? 0 : -1}
              className="mt-5 inline-flex h-[36px] w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-ink px-3 text-[11.5px] font-semibold text-paper transition-colors hover:bg-ink-hover"
            >
              Log <span className="text-paper/50" aria-hidden="true">·</span>
              <span className="font-numeral">€45</span> owed by Studio Nine
            </button>
          </div>
        </div>
      ) : (
        <div className="relative flex min-h-0 flex-1 flex-col">
          <div className="flex flex-1 flex-col justify-center px-5 text-center">
            <Eyebrow>Now</Eyebrow>
            <p key={now?.key} className="font-display pd-fade mt-2.5 text-[34px] leading-[1] text-ink">
              {now?.ex.name}
            </p>
            <div className="mt-3.5 flex justify-center">{now ? <Dots springs={now.ex.springs} size={10} gap={4} /> : null}</div>
            <p className="mt-3 text-[10px] tracking-[0.02em] text-ink-muted">{now?.ex.setup}</p>
            <div className="font-serif mt-5 space-y-1.5 text-[13.5px] italic leading-[1.35] tracking-[-0.01em] text-ink-soft">
              <p>{now?.ex.cues[0]}</p>
              <p>{now?.ex.cues[1]}</p>
            </div>
          </div>

          <div className="mx-4 border-t border-rule pt-3 pb-1 text-center">
            <Eyebrow brass>{next ? (changeNext ? "Next · Spring change" : "Next") : "Next · Finish"}</Eyebrow>
            <p className="font-heading mt-1.5 inline-flex items-center gap-2 text-[16px] text-ink">
              {next ? next.ex.name : "That's the class"}
              {next ? <Dots springs={next.ex.springs} size={7} /> : null}
            </p>
          </div>

          {/* Tap zones: left 40% back, right 60% next. Keyboard users have the buttons below. */}
          <div className="absolute inset-0 flex" aria-hidden="true">
            <button type="button" tabIndex={-1} onClick={() => go(-1)} className="w-[40%] cursor-default outline-none" />
            <button type="button" tabIndex={-1} onClick={() => go(1)} className="w-[60%] cursor-default outline-none" />
          </div>
        </div>
      )}

      {!done ? (
        <div className="flex items-center gap-2 px-4 pb-[14px] pt-3">
          <button
            type="button"
            onClick={() => go(-1)}
            disabled={i === 0}
            tabIndex={open ? 0 : -1}
            aria-label="Previous exercise"
            className="grid h-[40px] w-[44px] shrink-0 place-items-center rounded-full text-ink hover:bg-paper2 disabled:opacity-30 disabled:hover:bg-transparent"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M15 5l-7 7 7 7" />
            </svg>
          </button>
          <button
            ref={nextRef}
            type="button"
            onClick={() => go(1)}
            tabIndex={open ? 0 : -1}
            className="inline-flex h-[40px] flex-1 items-center justify-center rounded-full bg-ink text-[14px] font-semibold text-paper transition-colors hover:bg-ink-hover"
          >
            Next
          </button>
        </div>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Section — headline, guided prompts, the phone                       */
/* ------------------------------------------------------------------ */

const STEPS = [
  { title: "Add two exercises", hint: "Tap Add exercise, pick from the library.", short: "Add two" },
  { title: "Tap Tidy springs", hint: "Watch the changes fall.", short: "Tidy" },
  { title: "Start the run-through", hint: "Tap the right side to go next.", short: "Run" },
];

export function PhoneDemo() {
  const [progress, setProgress] = useState<Progress>({ added: 0, tidied: false, ran: false });
  const onProgress = useCallback((p: Partial<Progress>) => {
    setProgress((cur) => ({
      added: cur.added + (p.added ?? 0),
      tidied: cur.tidied || !!p.tidied,
      ran: cur.ran || !!p.ran,
    }));
  }, []);

  const done = [progress.added >= 2, progress.tidied, progress.ran];
  const allDone = done.every(Boolean);
  const current = done.findIndex((d) => !d);

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-center gap-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-14">
      {/* Copy + prompts */}
      <div className="min-w-0 text-center lg:text-left">
        <p className="eyebrow">The builder</p>
        <h2 className="font-headline mt-4 text-[2.5rem] sm:text-[3rem]">
          Try it. <em>No sign-up.</em>
        </h2>
        <p className="mx-auto mt-5 max-w-[26rem] text-ink-soft lg:mx-0">
          This is the real builder. Add a few exercises, tidy the springs, then run it.
        </p>

        {/* Desktop: cards */}
        <ol className="mt-8 hidden gap-3 lg:grid" aria-label="Three things to try">
          {STEPS.map((s, i) => {
            const isDone = done[i];
            const isCurrent = i === current;
            return (
              <li
                key={s.title}
                aria-current={isCurrent ? "step" : undefined}
                className={`flex items-center gap-4 rounded-2xl border bg-white px-4 py-3.5 transition-colors ${
                  isCurrent ? "border-ink" : "border-rule"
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
          {allDone ? (
            <Link href="/#waitlist" className="btn btn-primary pd-toast">
              Join the waitlist <span aria-hidden="true" className="ml-1.5">→</span>
            </Link>
          ) : null}
        </div>
      </div>

      {/* Phone */}
      <div className="min-w-0">
        {/* Mobile: single-line stepper */}
        <ol className="mb-5 flex items-center justify-center gap-1.5 lg:hidden" aria-label="Three things to try">
          {STEPS.map((s, i) => {
            const isDone = done[i];
            const isCurrent = i === current;
            return (
              <li
                key={s.title}
                aria-current={isCurrent ? "step" : undefined}
                className={`inline-flex h-8 min-w-0 items-center gap-1.5 whitespace-nowrap rounded-full border bg-white pl-1.5 pr-2.5 text-[0.75rem] font-semibold ${
                  isCurrent ? "border-ink text-ink" : "border-rule text-ink-muted"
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
            <Link href="/#waitlist" className="btn btn-primary btn-sm pd-toast">
              Join the waitlist <span aria-hidden="true" className="ml-1.5">→</span>
            </Link>
          </div>
        ) : null}

        <div className="mx-auto h-[640px] w-[300px] lg:h-[736px] lg:w-[345px]">
          <div className="origin-top-left lg:scale-[1.15]">
            <ShadowPhone>
              <MiniApp onProgress={onProgress} />
            </ShadowPhone>
          </div>
        </div>
        <p className="mt-5 text-center text-xs text-ink-muted lg:hidden">Nothing here is saved — it&apos;s the app, not a video.</p>
      </div>
    </div>
  );
}

function StepMark({ n, done, current, small = false }: { n: number; done: boolean; current: boolean; small?: boolean }) {
  const size = small ? "h-5 w-5 text-[0.6875rem]" : "h-8 w-8 text-[0.9375rem]";
  if (done) {
    return (
      <span className={`grid ${size} shrink-0 place-items-center rounded-full bg-ink text-white`} aria-label="Done">
        <svg width={small ? 10 : 13} height={small ? 10 : 13} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
      </span>
    );
  }
  return (
    <span
      className={`font-numeral grid ${size} shrink-0 place-items-center rounded-full border ${
        current ? "border-ink text-ink" : "border-rule text-ink-muted"
      }`}
    >
      {n}
    </span>
  );
}
