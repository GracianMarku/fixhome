"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/dashboard", label: "Paneli" },
  { href: "/admin/requests", label: "Të gjitha kërkesat" },
  { href: "/admin/teams", label: "Ekipet" },
  { href: "/notifications", label: "Njoftimet" },
  { href: "/profile", label: "Profili im" },
];

// Highlight the current administration section on nested pages.
export function WorkspaceNav() {
  const pathname = usePathname();
  const active = links
    .filter(({ href }) => pathname === href || pathname.startsWith(`${href}/`))
    .reduce((best, link) => (link.href.length > best.length ? link.href : best), "");

  return (
    <nav aria-label="Navigimi i panelit">
      <ul className="flex flex-wrap gap-1 lg:flex-col lg:gap-1.5">
        {links.map(({ href, label }) => {
          const isActive = href === active;

          return (
            <li key={href}>
              <Link
                href={href}
                prefetch={false}
                aria-current={isActive ? (pathname === href ? "page" : "location") : undefined}
                className={`block rounded-lg px-3 py-2.5 text-sm font-medium outline-offset-2 focus-visible:outline-2 focus-visible:outline-teal-700 ${
                  isActive ? "bg-teal-100 text-teal-950" : "text-stone-600 hover:bg-stone-100 hover:text-stone-950"
                }`}
              >
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
