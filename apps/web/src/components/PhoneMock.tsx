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
      className="inline-flex items-center gap-[3px]"
      aria-label={`${springs.length} springs: ${springs.join(", ")}`}
    >
      {springs.map((s, i) => (
        <span key={i} className={`h-[7px] w-[7px] rounded-full ${dot[s]}`} />
      ))}
    </span>
  );
}

export function PhoneMock({ className = "" }: { className?: string }) {
  const total = blocks.flatMap((b) => b.rows).reduce((n, r) => n + r.minutes, 0);
  const changes = blocks.flatMap((b) => b.rows).filter((r) => r.change).length;

  return (
    <div
      className={`relative mx-auto w-[280px] select-none ${className}`}
      role="img"
      aria-label="Spring Notes class card showing a reformer class plan with exercise rows, timings and spring settings"
    >
      {/* Device shell */}
      <div className="rounded-[2.4rem] border border-line bg-foreground p-[7px] shadow-[0_30px_80px_-30px_rgba(0,0,0,0.35)] dark:bg-surface">
        <div className="relative overflow-hidden rounded-[2rem] bg-background">
          {/* Notch */}
          <div className="absolute left-1/2 top-2 h-[22px] w-[90px] -translate-x-1/2 rounded-full bg-foreground dark:bg-surface" />

          <div className="px-5 pb-6 pt-12 text-[12px] leading-tight text-foreground">
            {/* Header */}
            <div className="flex items-end justify-between border-b border-line pb-3">
              <div>
                <p className="text-[10px] uppercase tracking-[0.12em] text-muted">
                  Tue 6 Jan · Studio Nine
                </p>
                <p className="mt-1 text-[15px] font-semibold tracking-tight">
                  Reformer · Intermediate
                </p>
              </div>
              <div className="text-right">
                <p className="text-[15px] font-semibold tabular-nums">{total}&apos;</p>
                <p className="text-[10px] text-muted">of 55</p>
              </div>
            </div>

            {/* Rows */}
            <div className="mt-2 space-y-3">
              {blocks.map((block) => (
                <div key={block.title}>
                  <p className="pb-1 pt-1 text-[10px] font-medium uppercase tracking-[0.12em] text-muted">
                    {block.title}
                  </p>
                  <ul className="divide-y divide-line">
                    {block.rows.map((row) => (
                      <li key={row.name} className="flex items-center gap-2 py-[7px]">
                        <span className="flex-1 truncate">{row.name}</span>
                        <SpringDots springs={row.springs} />
                        <span className="w-6 text-right tabular-nums text-muted">
                          {row.minutes}&apos;
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            {/* Footer */}
            <div className="mt-4 flex items-center justify-between rounded-xl bg-surface px-3 py-2.5">
              <span className="text-muted">Spring changes</span>
              <span className="font-semibold tabular-nums">{changes}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
