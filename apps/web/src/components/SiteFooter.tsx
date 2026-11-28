import Link from "next/link";
import { footerLinks, site } from "@/lib/site";
import { Logo } from "./Logo";

export function SiteFooter() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-5xl flex-col gap-8 px-5 py-12 sm:flex-row sm:items-start sm:justify-between sm:px-8">
        <div className="space-y-3">
          <Logo className="text-[15px]" />
          <p className="max-w-xs text-sm leading-6 text-muted">
            Class planning, spring settings and earnings for freelance Pilates
            instructors.
          </p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
          {footerLinks.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-muted transition-colors hover:text-foreground"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
      <div className="mx-auto max-w-5xl px-5 pb-10 sm:px-8">
        <p className="text-xs text-muted">{site.publisher}</p>
      </div>
    </footer>
  );
}
