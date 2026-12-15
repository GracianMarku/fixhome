"use client";

import { useState } from "react";
import type { Team } from "@/lib/admin-teams";
import { AdminForm, button, field } from "../admin-form";

// Use the same validated name field for new and existing teams.
function TeamFields({ team }: { team?: Team }) {
  return (
    <div className="flex flex-wrap items-end gap-3">
      <label className="min-w-0 flex-auto text-sm font-medium">
        {team ? `Emri i ekipit #${team.id}` : "Emri i ekipit të ri"}
        <input className={field} name="name" required maxLength={120} defaultValue={team?.name} />
      </label>
      <button className={button}>{team ? "Ruaj ndryshimet" : "Shto ekipin"}</button>
    </div>
  );
}

// Keep the deletion confirmation visible after the removed row disappears.
export function TeamManager({ teams }: { teams: Team[] }) {
  const [message, setMessage] = useState("");
  const endpoint = "/api/admin/teams";

  return (
    <div className="mt-6 space-y-5">
      <div className="rounded-2xl border border-teal-200 bg-teal-50 p-5">
        <AdminForm endpoint={endpoint} method="POST" onSuccess={() => setMessage("")}>
          <TeamFields />
        </AdminForm>
      </div>
      <p role="status" className="text-sm text-teal-800 empty:hidden">{message}</p>
      <h2 className="text-lg font-semibold">Ekipet e mirëmbajtjes ({teams.length})</h2>
      {!teams.length && <p>Nuk ka ende ekipe. Shtoni ekipin e parë më sipër.</p>}
      <ul className="divide-y divide-stone-200 rounded-2xl border border-stone-200 bg-white empty:hidden">
        {teams.map(team => (
          <li key={team.id} className="grid gap-2 p-5 sm:grid-cols-[1fr_auto] sm:items-start sm:gap-4">
            <AdminForm endpoint={`${endpoint}/${team.id}`} method="PATCH" onSuccess={() => setMessage("")}>
              <TeamFields team={team} />
            </AdminForm>
            <AdminForm endpoint={`${endpoint}/${team.id}`} method="DELETE"
              confirmation={`Dëshironi ta fshini ekipin “${team.name}”?`} onSuccess={setMessage}>
              <button className="min-h-11 rounded-xl border border-red-200 px-4 text-sm font-semibold text-red-800 sm:mt-6">
                Fshi ekipin
              </button>
            </AdminForm>
          </li>
        ))}
      </ul>
    </div>
  );
}
