"use client";

import Link from "next/link";
import { useEffect, useRef, type ReactNode } from "react";
import { AuthButton } from "@/app/auth-button";
import { InstallButton } from "@/app/pwa";
import { NotificationBell, UnreadCount } from "./notifications/notification-center";

const links = [
  ["/", "Ballina"],
  ["/#services", "Shërbimet"],
  ["/#about", "Rreth nesh"],
  ["/#contact", "Kontakti"],
];
const linkStyle = "block rounded-lg px-3 py-3 text-sm font-medium hover:bg-teal-50 hover:text-teal-900";

// Share the public header and footer without remounting the customer's notification feed.
export function WebsiteLayout({ signedIn, children }: { signedIn: boolean; children: ReactNode }) {
  const menu = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    function dismiss(event: Event) {
      if (menu.current && !menu.current.contains(event.target as Node)) menu.current.open = false;
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
    };
  }, []);

  const navigation = links.map(([href, label]) => (
    <Link key={href} href={href} prefetch={false} className={linkStyle}>{label}</Link>
  ));

  return (
    <div id="home" className="flex min-h-dvh flex-col bg-stone-50 text-stone-950">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:p-3">Kalo te përmbajtja</a>
      <header className="border-b border-stone-200 bg-white">
        <nav aria-label="Navigimi kryesor" className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 sm:px-8 lg:px-12">
          <div className="mr-auto flex min-w-0 flex-col items-start gap-1 sm:flex-row sm:items-center sm:gap-4">
            <Link href="/" className="text-2xl font-bold tracking-tight text-teal-900">FixHome</Link>
            <InstallButton />
          </div>
          <div className="mr-auto hidden items-center lg:flex">{navigation}</div>
          {signedIn ? <NotificationBell /> : (
            <Link href="/login" prefetch={false} className="rounded-xl bg-teal-800 px-4 py-3 text-sm font-semibold text-white hover:bg-teal-900">
              Kyçu
            </Link>
          )}
          <details ref={menu} className={signedIn ? "relative" : "relative lg:hidden"} onKeyDown={event => {
            if (event.key === "Escape") {
              event.currentTarget.open = false;
              event.currentTarget.querySelector("summary")?.focus();
            }
          }}>
            <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-xl border border-stone-200 px-3 font-semibold text-teal-900 hover:bg-teal-50 [&::-webkit-details-marker]:hidden">
              <span className="hidden text-sm lg:inline">Llogaria ime</span>
              <span className="sr-only lg:hidden">Menyja</span>
              <svg aria-hidden="true" className="lg:hidden" width="20" height="20" viewBox="0 0 20 20" stroke="currentColor" strokeWidth="2">
                <path d="M2 5h16M2 10h16M2 15h16" />
              </svg>
              <span aria-hidden="true" className="hidden lg:inline">⌄</span>
            </summary>
            <div className="absolute right-0 z-40 mt-2 max-h-[calc(var(--safe-height)-6rem)] w-60 overflow-auto rounded-2xl border border-stone-200 bg-white p-2 shadow-lg"
              onClick={event => {
                if ((event.target as Element).closest("a") && menu.current) menu.current.open = false;
              }}>
              <div className="lg:hidden">{navigation}</div>
              {signedIn && (
                <div className="border-t border-stone-200 pt-2 lg:border-0 lg:pt-0">
                  <Link href="/requests" prefetch={false} className={linkStyle}>Kërkesat e mia</Link>
                  <Link href="/notifications" prefetch={false} className={linkStyle}>Njoftimet <UnreadCount /></Link>
                  <Link href="/profile" prefetch={false} className={linkStyle}>Profili im</Link>
                  <AuthButton action="sign-out" />
                </div>
              )}
            </div>
          </details>
        </nav>
      </header>
      <main id="main-content" tabIndex={-1} className="flex-1 [&>section]:mx-auto [&>section]:w-[92%] [&>section]:py-10">
        {children}
      </main>
      <footer className="border-t border-stone-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-5 py-6 text-sm text-stone-600 sm:px-8 lg:px-12">
          <p><span className="font-semibold text-teal-950">FixHome</span> · Mirëmbajtje dhe riparime për shtëpi</p>
          <a href="#home" className="font-medium text-teal-800 hover:underline">Kthehu në krye</a>
        </div>
      </footer>
    </div>
  );
}
