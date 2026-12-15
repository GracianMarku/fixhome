"use client";

import Link from "next/link";
import type { Team } from "@/lib/admin-teams";
import type { RequestStatus } from "@/lib/request-labels";
import { AdminForm, button, field } from "../../admin-form";

type Props = {
  id: number;
  status: RequestStatus;
  teams: Team[];
  teamId: number | null;
  scheduledAt: string;
  version: string;
};

// Keep feedback visible when the new status removes the previous controls.
export function RequestActions({ id, status, teams, teamId, scheduledAt, version }: Props) {
  const scheduled = status === "Scheduled";
  return (
    <AdminForm endpoint={`/api/admin/requests/${id}`} method="PATCH">
      {status === "Pending" && (
        <>
          <button name="action" value="accept" formNoValidate className={button}>Prano kërkesën</button>
          <label className="block border-t border-stone-200 pt-4 text-sm font-medium">
            Arsyeja e refuzimit
            <textarea name="reason" required maxLength={2000} className={field} />
          </label>
          <button name="action" value="reject" className="min-h-11 rounded-xl bg-red-800 px-4 py-2 text-sm font-semibold text-white">
            Refuzo kërkesën
          </button>
        </>
      )}
      {(status === "Accepted" || scheduled) && (
        <div key={version} className="space-y-3 border-t border-stone-200 pt-4">
          <h2 className="text-lg font-semibold">{scheduled ? "Ndrysho vizitën" : "Planifiko vizitën"}</h2>
          {teams.length ? (
            <>
              <input type="hidden" name="version" value={version} />
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="min-w-0 text-sm font-medium">
                  Ekipi i mirëmbajtjes
                  <select name="teamId" required defaultValue={teamId ?? ""} className={field}>
                    <option value="">Zgjidhni ekipin</option>
                    {teams.map(team => <option key={team.id} value={team.id}>{team.name}</option>)}
                  </select>
                </label>
                <label className="min-w-0 text-sm font-medium">
                  Data dhe ora
                  <input type="datetime-local" name="scheduledAt" required defaultValue={scheduledAt} className={field} />
                </label>
              </div>
              <button name="action" value={scheduled ? "reschedule" : "schedule"} className={button}>
                {scheduled ? "Ruaj ndryshimet" : "Planifiko vizitën"}
              </button>
            </>
          ) : (
            <Link href="/admin/teams" prefetch={false} className="text-teal-800 underline">
              Shtoni një ekip për të planifikuar vizitën
            </Link>
          )}
        </div>
      )}
      {scheduled && (
        <button name="action" value="start" formNoValidate className={button}>Fillo punën</button>
      )}
      {status === "InProgress" && (
        <>
          <label className="block text-sm font-medium">
            Shënimi i përfundimit
            <textarea name="note" required maxLength={2000} className={field} />
          </label>
          <button name="action" value="complete" className={button}>Përfundo punën</button>
        </>
      )}
    </AdminForm>
  );
}
