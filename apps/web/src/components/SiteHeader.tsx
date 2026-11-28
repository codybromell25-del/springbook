import Link from "next/link";
import { nav } from "@/lib/site";
import { Logo } from "./Logo";
import { AuthLink } from "./AuthLink";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-20 border-b border-rule bg-paper/95 supports-[backdrop-filter]:bg-paper/85 supports-[backdrop-filter]:backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-[1100px] items-center justify-between px-5 sm:px-8">
        <Logo />
        <nav aria-label="Primary" className="flex items-center gap-1 sm:gap-6">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="eyebrow hidden py-1.5 transition-colors hover:text-ink sm:inline-block"
            >
              {item.label}
            </Link>
          ))}
          <AuthLink />
          <Link href="/#waitlist" className="btn btn-primary btn-sm ml-1">
            Join the waitlist
          </Link>
        </nav>
      </div>
    </header>
  );
}
