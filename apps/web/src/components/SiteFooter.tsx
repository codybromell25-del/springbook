import Link from "next/link";
import { footerLinks } from "@/lib/site";
import { Logo } from "./Logo";

export function SiteFooter() {
  return (
    <footer className="mx-auto max-w-[1100px] px-5 sm:px-8">
      <div className="rule-double pt-12 pb-14 text-center sm:pt-14 sm:pb-16">
        <div className="flex justify-center">
          <Logo />
        </div>
        <p className="mx-auto mt-4 max-w-sm text-sm leading-6 text-ink-soft">
          Class planning, spring settings and earnings for freelance Pilates instructors.
        </p>
        <nav
          aria-label="Footer"
          className="mt-8 flex flex-wrap items-center justify-center gap-x-7 gap-y-3"
        >
          {footerLinks.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="eyebrow transition-colors hover:text-ink"
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <p className="eyebrow eyebrow-brass mt-10">
          Spring Notes <span aria-hidden="true">·</span> Ireland <span aria-hidden="true">·</span>{" "}
          <span className="font-serif text-[0.8125rem] tracking-[0.1em]">MMXXVI</span>
        </p>
      </div>
    </footer>
  );
}
