import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import {
  SPRING_COLOURS,
  SPRING_WEIGHTS,
  countSpringChanges,
  springSettingLabel,
  type ReformerBrand,
  type SpringSetting,
} from "@springnotes/shared";
import { loadSharedClass, type SharedItem } from "@/lib/share";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Class card",
  robots: { index: false, follow: false, nocache: true },
};

const BLOCK_LABEL: Record<SharedItem["block"], string> = {
  warm_up: "Warm-up",
  centre: "Centre",
  standing: "Standing",
  finish: "Finish",
  custom: "Custom",
};

const LEVEL_LABEL = { beginner: "Beginner", intermediate: "Intermediate", advanced: "Advanced" } as const;

/** Blocking (no prerendered shell) so a missing or revoked link answers with a real 404. */
export const instant = false;

export default async function SharedClassPage({ params }: PageProps<"/c/[token]">) {
  const { token } = await params;
  await connection();
  const c = await loadSharedClass(token);
  if (!c) notFound();

  const brand: ReformerBrand = c.studio?.reformer_brand ?? "generic";
  const totalSec = c.items.reduce((n, i) => n + (i.duration_sec ?? 0), 0);
  const totalMin = Math.round(totalSec / 60);
  const changes = countSpringChanges(c.items.map((i) => i.springs));

  // Group consecutive rows by block, keeping the class order.
  const groups: { key: string; label: string; items: SharedItem[] }[] = [];
  for (const item of c.items) {
    const label = item.block_label?.trim() || BLOCK_LABEL[item.block];
    const last = groups[groups.length - 1];
    if (last && last.label === label) last.items.push(item);
    else groups.push({ key: `${item.block}-${groups.length}`, label, items: [item] });
  }

  const meta = [
    c.apparatus === "reformer" ? "Reformer" : "Mat",
    `${c.length_min} min`,
    LEVEL_LABEL[c.level],
    c.studio?.name ?? null,
  ].filter(Boolean) as string[];

  let n = 0;
  let prevSprings: SpringSetting | null = null;

  return (
    <article className="share-card mx-auto w-full max-w-[820px] px-5 pb-24 pt-14 sm:px-8 sm:pt-20">
      <header className="border-b border-ink pb-6">
        <p className="eyebrow eyebrow-brass">Class card</p>
        <h1 className="font-display mt-4 text-[2.25rem] sm:text-[3rem]">{c.title}</h1>
        <p className="mt-4 flex flex-wrap gap-x-3 gap-y-1 text-[0.9375rem] text-ink-soft">
          {meta.map((m, i) => (
            <span key={m} className="flex items-center gap-3">
              {i > 0 && <span aria-hidden="true" className="h-[3px] w-[3px] rotate-45 bg-brass" />}
              {m}
            </span>
          ))}
        </p>
        {c.notes && <p className="cue mt-5 max-w-2xl text-lg leading-7 text-ink">{c.notes}</p>}
      </header>

      <dl className="mt-6 grid grid-cols-3 gap-4 border-b border-rule pb-6">
        <Stat label="Minutes" value={totalMin} />
        <Stat label="Spring changes" value={changes} />
        <Stat label="Exercises" value={c.items.length} />
      </dl>

      {groups.length === 0 ? (
        <p className="py-14 text-center text-sm text-ink-muted">This class has no exercises yet.</p>
      ) : (
        groups.map((g) => (
          <section key={g.key} className="share-block mt-8">
            <h2 className="eyebrow border-b border-rule pb-2">{g.label}</h2>
            <table className="w-full border-collapse">
              <tbody className="divide-y divide-rule">
                {g.items.map((item) => {
                  n += 1;
                  const change =
                    !!item.springs && !!prevSprings && springSettingLabel(prevSprings) !== springSettingLabel(item.springs);
                  if (item.springs) prevSprings = item.springs;
                  const setup = [item.bar && `Bar ${item.bar}`, item.headrest && `Headrest ${item.headrest}`, item.straps && `Straps ${item.straps}`]
                    .filter(Boolean)
                    .join(" · ");
                  return (
                    <tr key={item.id} className="align-top">
                      <td className="w-10 py-3 pr-3">
                        <span className="font-numeral text-xl leading-none text-ink-muted">
                          {String(n).padStart(2, "0")}
                        </span>
                      </td>
                      <td className="py-3 pr-4">
                        <p className="text-[1.0625rem] font-medium leading-6">{item.name}</p>
                        {(setup || change) && (
                          <p className="mt-0.5 text-sm text-ink-soft">
                            {setup}
                            {setup && change && " · "}
                            {change && <span className="text-ink">Spring change</span>}
                          </p>
                        )}
                        {item.cues.length > 0 && (
                          <ul className="mt-2 space-y-0.5">
                            {item.cues.map((cue, i) => (
                              <li key={i} className="cue text-[1.0625rem] leading-6 text-ink-soft">
                                {cue}
                              </li>
                            ))}
                          </ul>
                        )}
                        {item.note && <p className="mt-2 text-sm text-ink-soft">{item.note}</p>}
                      </td>
                      <td className="w-28 py-3 pr-2 text-right">
                        <SpringRow springs={item.springs} brand={brand} />
                      </td>
                      <td className="w-16 py-3 text-right">
                        <span className="font-numeral text-base text-ink-soft">{formatDuration(item.duration_sec)}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </section>
        ))
      )}

      <footer className="mt-12 flex flex-wrap items-center justify-between gap-3 border-t border-ink pt-4 text-xs text-ink-muted">
        <span>
          Shared from {site.name} · <span className="text-ink-soft">springbook.vercel.app</span>
        </span>
        <span className="print-hidden">
          <a href={site.url} className="link">
            Plan your own classes
          </a>
        </span>
      </footer>
    </article>
  );
}

function SpringRow({ springs, brand }: { springs: SpringSetting | null; brand: ReformerBrand }) {
  if (!springs) return <span className="text-xs text-ink-muted">—</span>;
  const dots: string[] = [];
  for (const w of SPRING_WEIGHTS) {
    for (let i = 0; i < (springs[w] ?? 0); i++) dots.push(SPRING_COLOURS[brand][w]);
  }
  if (dots.length === 0) return <span className="text-xs text-ink-muted">No springs</span>;
  return (
    <span className="inline-flex items-center justify-end gap-[5px]" title={springSettingLabel(springs)}>
      <span className="sr-only">{springSettingLabel(springs)}</span>
      {dots.map((colour, i) => (
        <span
          key={i}
          aria-hidden="true"
          className="inline-block h-[9px] w-[9px] rounded-full"
          style={{ backgroundColor: colour, boxShadow: "inset 0 0 0 1px rgba(0,0,0,0.15)" }}
        />
      ))}
    </span>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="min-w-0">
      <dt className="eyebrow truncate">{label}</dt>
      <dd className="font-numeral mt-1 text-[2.25rem] leading-none sm:text-[2.75rem]">{value}</dd>
    </div>
  );
}

function formatDuration(sec: number): string {
  const m = sec / 60;
  if (Number.isInteger(m)) return `${m}′`;
  const whole = Math.floor(m);
  const s = Math.round(sec - whole * 60);
  return whole > 0 ? `${whole}′${String(s).padStart(2, "0")}″` : `${s}″`;
}
