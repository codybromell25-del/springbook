import Link from "next/link";
import { footerLinks, site } from "@/lib/site";
import { Logo } from "./Logo";

export function SiteFooter() {
  return (
    <footer className="border-t border-rule bg-paper2">
      <div className="mx-auto flex max-w-[1120px] flex-col gap-6 px-5 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <Logo />
        <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-6 gap-y-3">
          {footerLinks.map((item) => (
            <Link key={item.href} href={item.href} className="nav-link text-sm">
              {item.label}
            </Link>
          ))}
        </nav>
        <p className="text-sm text-ink-muted">{site.publisher}</p>
      </div>
    </footer>
  );
}
