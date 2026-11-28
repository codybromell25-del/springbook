import type { ReactNode } from "react";
import { site } from "@/lib/site";

export function LegalPage({
  title,
  intro,
  children,
  updated = site.lastUpdated,
}: {
  title: string;
  intro?: string;
  children: ReactNode;
  updated?: string;
}) {
  return (
    <article className="mx-auto max-w-[1100px] px-5 pb-24 pt-16 sm:px-8 sm:pt-24">
      <header className="max-w-[68ch] border-b border-rule pb-10">
        <p className="eyebrow eyebrow-brass">Spring Notes · {updated}</p>
        <h1 className="font-display mt-5 text-[2.5rem] sm:text-[3.5rem]">{title}</h1>
        {intro && (
          <p className="font-heading mt-6 text-xl leading-[1.45] text-ink-soft sm:text-[1.375rem]">
            {intro}
          </p>
        )}
      </header>
      <div className="prose-legal pt-2">{children}</div>
    </article>
  );
}

/** Visible marker for details still to be filled in before launch. */
export function Token({ children }: { children: string }) {
  return <code title="To be completed before launch">{children}</code>;
}
