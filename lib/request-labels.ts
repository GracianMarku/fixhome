export const statusLabels = {
  Pending: "Në pritje",
  Accepted: "E pranuar",
  Scheduled: "E planifikuar",
  InProgress: "Në proces",
  Completed: "E përfunduar",
  Rejected: "E refuzuar",
  Cancelled: "E anuluar",
};

export type RequestStatus = keyof typeof statusLabels;

export const categoryLabels: Readonly<Record<string, string>> = {
  Electrical: "Elektrikë",
  Plumbing: "Hidraulikë",
  Sanitary: "Sanitari",
  "Heating and Air Conditioning": "Ngrohje dhe klimatizim",
  "Household Appliances": "Pajisje shtëpiake",
  "General Maintenance": "Mirëmbajtje e përgjithshme",
  Other: "Të tjera",
};

// Translate seeded names without changing their database values.
export function categoryLabel(name: string) {
  return Object.hasOwn(categoryLabels, name) ? categoryLabels[name] : name;
}

// Format timestamps in the business timezone.
export function requestDate(date: Date) {
  return new Intl.DateTimeFormat("sq", { dateStyle: "medium", timeZone: "Europe/Belgrade" }).format(date);
}

export const appointmentFormat = new Intl.DateTimeFormat("sq", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Belgrade" });
