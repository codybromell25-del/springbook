import Link from "next/link";
import { site } from "@/lib/site";

/** Wordmark: Bricolage Grotesque 700 with the three-spring glyph. */
export function Logo({ className = "", onDark = false }: { className?: string; onDark?: boolean }) {
  return (
    <Link
      href="/"
      className={`inline-flex items-center gap-2 ${onDark ? "text-white" : "text-ink"} ${className}`}
      aria-label={`${site.name} home`}
    >
      <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true" className="shrink-0">
        <path
          d="M4 7c2.5-2 11.5-2 14 0M4 11c2.5-2 11.5-2 14 0M4 15c2.5-2 11.5-2 14 0"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          fill="none"
        />
      </svg>
      <span className="font-headline !font-bold text-[1.25rem] leading-none !tracking-[-0.03em]">
        {site.name}
      </span>
    </Link>
  );
}
