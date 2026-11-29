import Link from "next/link";
import { nav } from "@/lib/site";
import { Logo } from "./Logo";
import { AuthLink } from "./AuthLink";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-20 border-b border-rule bg-white/90 supports-[backdrop-filter]:bg-white/75 supports-[backdrop-filter]:backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1120px] items-center justify-between px-5 sm:px-8">
        <Logo />
        <nav aria-label="Primary" className="flex items-center gap-2 sm:gap-7">
          {nav.map((item) => (
            <Link key={item.href} href={item.href} className="nav-link hidden py-1.5 md:inline-block">
              {item.label}
            </Link>
          ))}
          <AuthLink />
          <Link href="/#waitlist" className="btn btn-primary btn-sm">
            Join the waitlist
          </Link>
        </nav>
      </div>
    </header>
  );
}
