import type { UserRole } from "@/types/next-auth";
import { requireWorkspaceUser } from "./workspace-access";

type PlaceholderProps = { title: string; message: string; role?: UserRole };

// Check access at the page before rendering its placeholder.
export async function WorkspacePlaceholder({ title, message, role }: PlaceholderProps) {
  await requireWorkspaceUser(role);

  return (
    <section aria-labelledby="page-title">
      <h1 id="page-title" className="text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>
      <div className="mt-6 rounded-2xl border border-stone-200 bg-white p-6 sm:p-8">
        <p className="text-sm leading-6 text-stone-600">{message}</p>
      </div>
    </section>
  );
}
