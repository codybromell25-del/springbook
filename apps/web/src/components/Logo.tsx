import Link from "next/link";
import { site } from "@/lib/site";

/** Wordmark: Instrument Serif italic, set like a printed masthead. */
export function Logo({ className = "" }: { className?: string }) {
  return (
    <Link
      href="/"
      className={`inline-flex items-baseline gap-2 text-ink ${className}`}
      aria-label={`${site.name} home`}
    >
      <svg width="18" height="18" viewBox="0 0 22 22" aria-hidden="true" className="shrink-0 self-center">
        <path
          d="M4 7c2.5-2 11.5-2 14 0M4 11c2.5-2 11.5-2 14 0M4 15c2.5-2 11.5-2 14 0"
          className="stroke-brass"
          strokeWidth="1.4"
          strokeLinecap="round"
          fill="none"
        />
      </svg>
      <span
        className="font-display italic text-[1.45rem] leading-none tracking-[-0.01em]"
        style={{ fontVariationSettings: '"opsz" 36, "SOFT" 40' }}
      >
        {site.name}
      </span>
    </Link>
  );
}
