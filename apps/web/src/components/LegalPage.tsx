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
    <article className="mx-auto max-w-2xl px-5 py-16 sm:px-8 sm:py-20">
      <header className="border-b border-line pb-8">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>
        {intro && <p className="mt-4 leading-7 text-muted">{intro}</p>}
        <p className="mt-4 text-sm text-muted">Last updated: {updated}</p>
      </header>
      <div className="prose-legal pt-2">{children}</div>
    </article>
  );
}

/** Visible marker for details still to be filled in before launch. */
export function Token({ children }: { children: string }) {
  return <code title="To be completed before launch">{children}</code>;
}
