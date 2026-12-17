"use client";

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
      {(status === "Accepted" || scheduled || status === "InProgress") && (
        <div key={version} className="space-y-3 border-t border-stone-200 pt-4">
          <input type="hidden" name="version" value={version} />
          {teams.length > 0 && (
            <div className="flex flex-wrap items-end gap-3">
              <label className="min-w-0 flex-1 basis-48 text-sm font-medium">
                Ekipi i mirëmbajtjes (opsional)
                <select name="teamId" defaultValue={teamId ?? ""} className={field}>
                  <option value="">Pa ekip të caktuar</option>
                  {teams.map(team => <option key={team.id} value={team.id}>{team.name}</option>)}
                </select>
              </label>
              <button name="action" value="assign" formNoValidate
                className="min-h-11 rounded-xl border border-teal-200 px-4 text-sm font-semibold text-teal-900 hover:bg-teal-50">
                Ruaj ekipin
              </button>
            </div>
          )}
          {status !== "InProgress" && (
            <>
              <label className="block min-w-0 text-sm font-medium">
                Data dhe ora e vizitës
                <input type="datetime-local" name="scheduledAt" required defaultValue={scheduledAt} className={field} />
              </label>
              <button name="action" value={scheduled ? "reschedule" : "schedule"} className={button}>
                {scheduled ? "Ruaj ndryshimet" : "Planifiko vizitën"}
              </button>
            </>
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
