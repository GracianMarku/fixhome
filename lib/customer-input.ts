// Read and trim a single text field from a form.
export function readText(form: FormData, name: string) {
  const value = form.get(name);
  return typeof value === "string" ? value.trim() : "";
}

export const phoneError = "Shkruani një numër telefoni me 7 deri në 15 shifra. Mund të përdorni shenjën + në fillim.";

// Keep an optional international prefix and strip permitted formatting.
export function normalizePhone(input: string) {
  const normalized = input.replace(/[ ()-]/g, "");
  return /^\+?[\d ()-]+$/.test(input) && /^\+?\d{7,15}$/.test(normalized) ? normalized : null;
}

// Validate profile fields consistently during onboarding and profile editing.
export function readCustomerProfile(form: FormData): { error: string } | { firstName: string; lastName: string; phoneNumber: string } {
  const firstName = readText(form, "firstName");
  const lastName = readText(form, "lastName");
  const phoneNumber = normalizePhone(readText(form, "phoneNumber"));
  if (!firstName || firstName.length > 80 || firstName.includes("\0")) return { error: "Shkruani një emër të vlefshëm me 1 deri në 80 karaktere." };
  if (!lastName || lastName.length > 80 || lastName.includes("\0")) return { error: "Shkruani një mbiemër të vlefshëm me 1 deri në 80 karaktere." };
  if (!phoneNumber) return { error: phoneError };
  return { firstName, lastName, phoneNumber };
}
