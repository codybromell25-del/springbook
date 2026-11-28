import type { Spring } from "@/components/PhoneMock";
import { ScreenEyebrow as Eyebrow, SpringDots } from "@/components/PhoneMock";

/*
 * Screen contents for the hero carousel. Each renders inside <Phone /> below the status row.
 * Everything is CSS/HTML/inline SVG — no images.
 */

type Exercise = { name: string; pattern: string; springs: Spring[]; change?: boolean };

const exercises: Exercise[] = [
  { name: "Footwork", pattern: "Lower body", springs: ["red", "red"] },
  { name: "Hundred prep", pattern: "Abdominals", springs: ["red", "blue"], change: true },
  { name: "Short Spine", pattern: "Spine articulation", springs: ["blue", "blue"] },
  { name: "Semi Circle", pattern: "Hip extension", springs: ["red", "red"], change: true },
  { name: "Long Stretch", pattern: "Full body", springs: ["red", "blue"] },
  { name: "Elephant", pattern: "Posterior chain", springs: ["red", "blue"] },
  { name: "Knee Stretches", pattern: "Lower body", springs: ["red", "blue"] },
  { name: "Mermaid", pattern: "Lateral flexion", springs: ["yellow"] },
];

function Handle() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" className="text-ink-muted" aria-hidden="true">
      <path d="M1 3h10M1 6h10M1 9h10" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

function Stat({ n, of, label }: { n: string; of?: string; label: string }) {
  return (
    <div>
      <p className="font-numeral text-[22px] leading-none text-ink">
        {n}
        {of ? <span className="text-[13px] text-ink-muted"> / {of}</span> : null}
      </p>
      <Eyebrow className="mt-1.5">{label}</Eyebrow>
    </div>
  );
}

/* ---------- 2. Plan: class builder ---------- */

export function PlanScreen() {
  return (
    <>
      <div className="mt-5 flex items-baseline justify-between">
        <Eyebrow brass>Plan · Thursday</Eyebrow>
        <span className="text-[10px] text-ink-muted">Edit</span>
      </div>
      <p className="font-display mt-1.5 text-[22px] leading-[1.05] text-ink">
        Reformer 55 <span className="italic text-ink-soft">· Intermediate</span>
      </p>

      <div className="mt-3.5 grid grid-cols-[1.15fr_1.2fr_1fr] gap-2 border-y border-rule py-3">
        <Stat n="49" of="55" label="Minutes" />
        <Stat n="3" label="Spring changes" />
        <Stat n="12" label="Exercises" />
      </div>

      <ul>
        {exercises.slice(0, 7).map((e, i) => (
          <li key={e.name} className="flex items-center gap-2.5 border-b border-rule py-[7px]">
            <span className="font-numeral w-3 text-[10px] text-ink-muted">{i + 1}</span>
            <span className="flex-1 min-w-0">
              <span className="block truncate text-[12px] leading-tight text-ink">{e.name}</span>
              {e.change ? (
                <Eyebrow brass className="mt-[3px] !text-[7.5px]">
                  Spring change
                </Eyebrow>
              ) : null}
            </span>
            <span className="text-[10px] text-ink-muted">2 min</span>
            <SpringDots springs={e.springs} size={6} />
            <Handle />
          </li>
        ))}
      </ul>

      <div className="mt-3.5 flex gap-2">
        <span className="inline-flex h-[28px] flex-1 items-center justify-center rounded-full bg-ink text-[11px] font-medium text-paper">
          Add exercise
        </span>
        <span className="inline-flex h-[28px] flex-1 items-center justify-center rounded-full border border-ink text-[11px] font-medium text-ink">
          Run-through
        </span>
      </div>
    </>
  );
}

/* ---------- 3. Teach: run-through ---------- */

export function RunThroughScreen() {
  return (
    <>
      <div className="mt-5 flex items-center justify-between">
        <span className="text-[11px] font-medium text-ink-soft">Close</span>
        <span className="font-numeral text-[12px] text-ink-soft">
          4 <span className="text-ink-muted">/ 12</span>
        </span>
      </div>

      <div className="mt-10 text-center">
        <Eyebrow>Now</Eyebrow>
        <p className="font-display mt-3 text-[30px] leading-[1] text-ink">Short Spine</p>
        <div className="mt-4 flex justify-center">
          <SpringDots springs={["blue", "blue"]} size={10} />
        </div>
        <p className="mt-3 text-[10px] tracking-[0.02em] text-ink-muted">
          Bar Low · Headrest Down · Straps Long
        </p>
      </div>

      <div className="font-heading mt-6 space-y-2 text-center text-[13px] leading-[1.35] text-ink-soft">
        <p>Press long through the straps, then roll the spine down bone by bone.</p>
        <p>Keep the carriage still as the legs lower.</p>
      </div>

      <div className="mt-6 border-t border-rule pt-4 text-center">
        <Eyebrow brass>Next · Spring change</Eyebrow>
        <p className="font-heading mt-2 inline-flex items-center gap-2 text-[18px] text-ink">
          Semi Circle
          <SpringDots springs={["red"]} size={8} />
        </p>
      </div>

      <div className="mt-6">
        <span className="flex h-[40px] w-full items-center justify-center rounded-full bg-accent text-[14px] font-medium text-accent-ink">
          Next
        </span>
      </div>
    </>
  );
}

/* ---------- 4. Library ---------- */

export function LibraryScreen() {
  return (
    <>
      <div className="mt-5">
        <Eyebrow brass>Library</Eyebrow>
        <p className="font-display mt-1.5 text-[26px] leading-[1.02] text-ink">Exercises</p>
      </div>

      <div className="mt-3 flex h-[30px] items-center gap-2 rounded-full border border-rule bg-paper2 px-3">
        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="text-ink-muted" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-3.5-3.5" />
        </svg>
        <span className="text-[11px] text-ink-muted">Search reformer exercises</span>
      </div>

      <div className="mt-2.5 grid grid-cols-2 rounded-full border border-rule p-[2px] text-[10.5px] font-medium">
        <span className="rounded-full bg-ink py-[4px] text-center text-paper">Reformer</span>
        <span className="py-[4px] text-center text-ink-soft">Mat</span>
      </div>

      <ul className="mt-2.5">
        {exercises.map((e) => (
          <li key={e.name} className="flex items-center gap-2 border-b border-rule py-[7px]">
            <span className="flex-1 min-w-0">
              <span className="block truncate text-[12px] leading-tight text-ink">{e.name}</span>
              <span className="mt-[2px] block text-[9.5px] leading-tight text-ink-muted">{e.pattern}</span>
            </span>
            <SpringDots springs={e.springs} size={6} />
          </li>
        ))}
      </ul>
    </>
  );
}

/* ---------- 5. Money ---------- */

const owed = [
  { name: "Reform Dublin 2", amount: "€520", classes: 13 },
  { name: "Studio Nine", amount: "€440", classes: 11 },
  { name: "Pilates Loft", amount: "€280", classes: 7 },
];

function Rule() {
  return (
    <div className="ornament" aria-hidden="true">
      <span className="text-[7px] leading-none">◆</span>
    </div>
  );
}

export function MoneyScreen() {
  return (
    <>
      <div className="mt-5">
        <Eyebrow brass>Money</Eyebrow>
        <p className="font-display mt-1.5 text-[26px] leading-[1.02] text-ink">
          November <span className="italic text-ink-soft">· Money</span>
        </p>
      </div>

      <Eyebrow className="mt-4">Who owes you</Eyebrow>
      <ul className="mt-2 space-y-1.5">
        {owed.map((s) => (
          <li key={s.name} className="rounded-[6px] border border-rule bg-paper2 px-3 py-2">
            <div className="flex items-baseline justify-between gap-2">
              <span className="truncate text-[12px] text-ink">{s.name}</span>
              <span className="font-numeral shrink-0 text-[20px] leading-none text-ink">{s.amount}</span>
            </div>
            <p className="mt-1 text-[9.5px] leading-tight text-ink-muted">
              <span className="font-numeral text-ink-soft">{s.classes}</span> classes ·{" "}
              <span className="font-numeral text-ink-soft">€40</span> per class ·{" "}
              <span className="text-accent">tap to invoice</span>
            </p>
          </li>
        ))}
      </ul>

      <div className="mt-4">
        <Rule />
        <div className="py-3 text-center">
          <Eyebrow>2026 so far</Eyebrow>
          <p className="font-numeral mt-2 text-[34px] leading-none text-ink">€4,860</p>
          <p className="mt-1.5 text-[10.5px] text-ink-muted">Running total for your tax return</p>
        </div>
        <Rule />
      </div>
    </>
  );
}
