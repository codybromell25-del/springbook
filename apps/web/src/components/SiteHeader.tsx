import Link from "next/link";
import { nav } from "@/lib/site";
import { Logo } from "./Logo";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/75">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-5 sm:px-8">
        <Logo className="text-[15px]" />
        <nav aria-label="Primary" className="flex items-center gap-1 sm:gap-2">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="hidden rounded-md px-3 py-1.5 text-sm text-muted transition-colors hover:text-foreground sm:inline-block"
            >
              {item.label}
            </Link>
          ))}
          <Link
            href="/#waitlist"
            className="ml-1 rounded-full bg-foreground px-4 py-1.5 text-sm font-medium text-background transition-opacity hover:opacity-85"
          >
            Join the waitlist
          </Link>
        </nav>
      </div>
    </header>
  );
}
