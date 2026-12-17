import type { ReactNode } from "react";
import { Suspense } from "react";
import Link from "next/link";
import { AuthButton } from "@/app/auth-button";
import { InstallButton } from "@/app/pwa";
import { requireWorkspaceUser } from "./workspace-access";
import { getRequestVersion } from "@/lib/notifications";
import { NotificationBell, NotificationCenter } from "./notifications/notification-center";
import { WorkspaceNav } from "./workspace-nav";

const roleLabels = { Customer: "Klient", Admin: "Administrator" };

// Keep account details out of the prerendered shell.
export default function WorkspaceLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<p className="p-6 font-sans text-sm text-stone-600">Po ngarkohet paneli…</p>}>
      <WorkspaceShell>{children}</WorkspaceShell>
    </Suspense>
  );
}

// Show the shared navigation and account controls for the signed-in user.
async function WorkspaceShell({ children }: { children: ReactNode }) {
  const user = await requireWorkspaceUser();
  const identity = `${user.id}:${user.role}`;
  const initialVersion = await getRequestVersion(user);

  return (
    <NotificationCenter key={identity} identity={identity} role={user.role} initialVersion={initialVersion}>
      <div className="min-h-dvh bg-stone-100 font-sans text-stone-950 lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:grid-rows-[auto_1fr]">
        <a href="#workspace-content" className="sr-only focus:not-sr-only focus:absolute focus:z-10 focus:m-3 focus:rounded-lg focus:bg-white focus:p-3">
          Kalo te përmbajtja
        </a>
        <header className="flex min-h-16 items-center justify-between gap-3 border-b border-stone-200 bg-white px-4 py-3 sm:px-7 lg:col-start-2 lg:row-start-1 lg:justify-end">
          <Link href="/dashboard" prefetch={false} className="shrink-0 text-xl font-bold tracking-tight text-teal-900 lg:hidden">
            FixHome
          </Link>
          <div className="flex min-w-0 items-center gap-3 sm:gap-4">
            <div className="min-w-0 text-right">
              <p className="break-words text-sm font-semibold">{user.name ?? "Përdorues i FixHome"}</p>
              <p className="text-xs font-medium text-teal-800">{roleLabels[user.role]}</p>
            </div>
            <NotificationBell />
            <div className="shrink-0">
              <AuthButton action="sign-out" />
            </div>
          </div>
        </header>

        <aside className="border-b border-stone-200 bg-white px-3 py-2 sm:px-5 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:sticky lg:top-(--safe-top) lg:h-(--safe-height) lg:overflow-y-auto lg:border-r lg:border-b-0 lg:px-4 lg:py-6">
          <Link href="/dashboard" prefetch={false} className="mb-8 hidden rounded-lg px-3 text-2xl font-bold tracking-tight text-teal-900 lg:block">
            FixHome
          </Link>
          <WorkspaceNav role={user.role} />
          <InstallButton />
        </aside>

        <main id="workspace-content" tabIndex={-1} className="w-full px-4 py-7 sm:px-7 sm:py-10 lg:col-start-2 lg:row-start-2 lg:px-10">
          <div className="mx-auto max-w-6xl">{children}</div>
        </main>
      </div>
    </NotificationCenter>
  );
}
