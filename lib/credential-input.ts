import { normalizePhone, phoneError, readCustomerProfile, readText } from "./customer-input";

type Credentials = {
  loginPhone: string;
  password: string;
  profile?: { firstName: string; lastName: string; phoneNumber: string };
};

// Validate the same fields in the browser and in NextAuth before any account lookup.
export function readCredentials(form: FormData, register: boolean): Credentials | { error: string } {
  const rawPhone = readText(form, "phoneNumber");
  const phone = normalizePhone(rawPhone.replace(/[ ()-]/g, "").replace(/^00/, "+"));
  if (!phone || rawPhone.length > 64 || phone.startsWith("+0")) return { error: phoneError };
  const loginPhone = phone.replace(/^\+/, "");

  const password = form.get("password");
  if (typeof password !== "string" || !password.trim() || Array.from(password).length < 8) {
    return { error: "Fjalëkalimi duhet të ketë të paktën 8 karaktere." };
  }
  if (new TextEncoder().encode(password).length > 72 || password.includes("\0")) {
    return { error: "Fjalëkalimi është shumë i gjatë ose i pavlefshëm. Lejohen deri në 72 bajte." };
  }
  if (!register) return { loginPhone, password };
  if (password !== form.get("confirmation")) return { error: "Fjalëkalimet nuk përputhen." };

  form.set("phoneNumber", phone);
  const profile = readCustomerProfile(form);
  if ("error" in profile) return profile;
  return { loginPhone, password, profile };
}
