type Spring = "yellow" | "blue" | "red" | "green";

type Row = {
  name: string;
  minutes: number;
  springs: Spring[];
  change?: boolean;
};

const blocks: { title: string; rows: Row[] }[] = [
  {
    title: "Warm-up",
    rows: [
      { name: "Footwork — toes", minutes: 5, springs: ["red", "red", "blue"] },
      { name: "Footwork — heels", minutes: 4, springs: ["red", "red", "blue"] },
      { name: "Running", minutes: 3, springs: ["red", "red", "blue"] },
    ],
  },
  {
    title: "Centre",
    rows: [
      { name: "Hundred", minutes: 6, springs: ["red", "blue"], change: true },
      { name: "Short spine", minutes: 7, springs: ["red", "blue"] },
      { name: "Feet in straps", minutes: 6, springs: ["red", "blue"] },
    ],
  },
  {
    title: "Standing",
    rows: [
      { name: "Elephant", minutes: 5, springs: ["red", "yellow"], change: true },
      { name: "Knee stretches", minutes: 5, springs: ["red", "yellow"] },
    ],
  },
  {
    title: "Finish",
    rows: [
      { name: "Mermaid", minutes: 5, springs: ["yellow"], change: true },
      { name: "Roll down", minutes: 3, springs: ["yellow"] },
    ],
  },
];

const dot: Record<Spring, string> = {
  yellow: "bg-spring-yellow",
  blue: "bg-spring-blue",
  red: "bg-spring-red",
  green: "bg-spring-green",
};

function SpringDots({ springs }: { springs: Spring[] }) {
  return (
    <span
      className="inline-flex items-center gap-[4px]"
      aria-label={`${springs.length} springs: ${springs.join(", ")}`}
    >
      {springs.map((s, i) => (
        <span key={i} className={`h-[7px] w-[7px] rounded-full ${dot[s]}`} />
      ))}
    </span>
  );
}

/** The hero visual: a printed class card, set on paper. */
export function PhoneMock({ className = "" }: { className?: string }) {
  const total = blocks.flatMap((b) => b.rows).reduce((n, r) => n + r.minutes, 0);
  const changes = blocks.flatMap((b) => b.rows).filter((r) => r.change).length;

  return (
    <div
      className={`relative mx-auto w-full max-w-[340px] select-none ${className}`}
      role="img"
      aria-label="Spring Notes class card showing a reformer class plan with exercise rows, timings and spring settings"
    >
      {/* A second sheet peeking out behind, like a short stack of cards. */}
      <div
        aria-hidden="true"
        className="absolute inset-0 translate-x-2 translate-y-2 rounded-[4px] border border-rule bg-paper3/60"
      />
      <div className="relative rounded-[4px] border border-rule bg-paper2 px-6 pb-6 pt-5 text-[12.5px] leading-tight text-ink">
        {/* Masthead */}
        <div className="flex items-end justify-between gap-4 border-b border-rule pb-3">
          <div className="min-w-0">
            <p className="eyebrow">Tue 6 Jan · Studio Nine</p>
            <p
              className="font-serif mt-1.5 text-[1.125rem] leading-[1.15] tracking-[-0.015em]"
              style={{ fontVariationSettings: '"opsz" 36, "SOFT" 20' }}
            >
              Reformer <span className="italic text-ink-soft">· Intermediate</span>
            </p>
          </div>
          <div className="shrink-0 text-right">
            <p className="font-numeral text-[1.375rem] leading-none text-ink">
              {total}
              <span className="text-ink-muted">&apos;</span>
            </p>
            <p className="eyebrow mt-1">of 55</p>
          </div>
        </div>

        {/* Blocks */}
        <div className="mt-2 space-y-2.5">
          {blocks.map((block, i) => (
            <div key={block.title}>
              <p className="eyebrow pb-1 pt-1.5">
                <span className="font-serif text-[11px] text-brass tracking-normal">
                  0{i + 1}
                </span>{" "}
                {block.title}
              </p>
              <ul className="divide-y divide-rule">
                {block.rows.map((row) => (
                  <li key={row.name} className="flex items-center gap-2 py-[7px]">
                    <span className="flex-1 truncate">{row.name}</span>
                    {row.change && (
                      <span
                        aria-label="spring change"
                        className="h-[5px] w-[5px] rotate-45 bg-accent"
                      />
                    )}
                    <SpringDots springs={row.springs} />
                    <span className="w-6 text-right font-numeral text-[13px] text-ink-soft">
                      {row.minutes}&apos;
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Colophon */}
        <div className="mt-4 flex items-center justify-between border-t border-rule pt-3">
          <span className="eyebrow">Spring changes</span>
          <span className="font-numeral text-[1.125rem] leading-none text-accent">{changes}</span>
        </div>
      </div>
    </div>
  );
}
