import Link from "next/link";
import { site } from "@/lib/site";

export function Logo({ className = "" }: { className?: string }) {
  return (
    <Link
      href="/"
      className={`inline-flex items-center gap-2 font-semibold tracking-tight ${className}`}
      aria-label={`${site.name} home`}
    >
      <svg
        width="22"
        height="22"
        viewBox="0 0 22 22"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect x="1" y="1" width="20" height="20" rx="6" className="fill-foreground" />
        <path
          d="M6.5 7.5c2-1.5 7-1.5 9 0M6.5 11c2-1.5 7-1.5 9 0M6.5 14.5c2-1.5 7-1.5 9 0"
          className="stroke-background"
          strokeWidth="1.6"
          strokeLinecap="round"
          fill="none"
        />
      </svg>
      <span>{site.name}</span>
    </Link>
  );
}
