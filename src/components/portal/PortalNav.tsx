"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** Side navigation of a portal. The current page is marked for screen readers too. */
export function PortalNav({ links, label }: { links: { href: string; label: string; badge?: number }[]; label: string }) {
  const path = usePathname().replace(/\/$/, "");
  // The first link is the portal's start page: only exact matches count for it.
  const current = (href: string, i: number) => (i === 0 ? path === href : path === href || path.startsWith(`${href}/`));
  return (
    <nav className="pnav" aria-label={label}>
      {links.map((l, i) => (
        <Link key={l.href} href={l.href} aria-current={current(l.href, i) ? "page" : undefined}>
          {l.label}
          {!!l.badge && <span className="count">{l.badge}</span>}
        </Link>
      ))}
    </nav>
  );
}
