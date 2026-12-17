import "server-only";

import { createHmac, randomUUID } from "node:crypto";
import { compare, hash } from "bcryptjs";
import CredentialsProvider from "next-auth/providers/credentials";
import { readCredentials } from "./credential-input";
import { getSql } from "./db";

const cost = 12;

// Atomically count attempts per network address and phone across Vercel instances.
async function allowAttempt(register: boolean, ip: string, phone: string) {
  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret) return false;
  const scope = register ? "register" : "login";
  const key = (value: string) => createHmac("sha256", secret).update(scope + ":" + value).digest("hex");
  const addressKey = key("ip:" + ip);
  const phoneKey = key("phone:" + phone);
  const counts = await getSql()`
    WITH expired AS (
      DELETE FROM auth_attempts WHERE expires_at <= now() AND bucket NOT IN (${addressKey}, ${phoneKey})
    )
    INSERT INTO auth_attempts (bucket, attempts, expires_at)
    VALUES (${addressKey}, 1, now() + interval '15 minutes'),
           (${phoneKey}, 1, now() + interval '15 minutes')
    ON CONFLICT (bucket) DO UPDATE SET
      attempts = CASE WHEN auth_attempts.expires_at <= now() THEN 1 ELSE auth_attempts.attempts + 1 END,
      expires_at = CASE WHEN auth_attempts.expires_at <= now() THEN EXCLUDED.expires_at ELSE auth_attempts.expires_at END
    RETURNING bucket, attempts
  `;
  return counts.every(row => row.attempts <= (row.bucket === addressKey ? 30 : 8));
}

// Registration and login share NextAuth's CSRF checks and session issuance.
export const customerCredentials = CredentialsProvider({
  name: "Telefon",
  credentials: {
    phoneNumber: { type: "tel" },
    password: { type: "password" },
    confirmation: { type: "password" },
    firstName: { type: "text" },
    lastName: { type: "text" },
    intent: { type: "text" },
  },
  async authorize(fields, request) {
    if (!fields || (fields.intent !== "register" && fields.intent !== "login")) return null;
    const register = fields.intent === "register";
    const form = new FormData();
    for (const name of ["phoneNumber", "password", "confirmation", "firstName", "lastName"] as const) {
      if (typeof fields[name] === "string") form.set(name, fields[name]);
    }
    const input = readCredentials(form, register);
    if ("error" in input) return null;

    const { loginPhone, password, profile } = input;
    const ip = request.headers?.["x-vercel-forwarded-for"] ?? "local";
    try {
      if (!await allowAttempt(register, ip, loginPhone)) throw new Error("RateLimited");
      const sql = getSql();
      if (profile) {
        const { firstName, lastName, phoneNumber } = profile;
        const displayName = `${firstName} ${lastName}`;
        const passwordHash = await hash(password, cost);
        const [created] = await sql`
          INSERT INTO profiles (auth_provider, provider_account_id, role, login_phone, password_hash,
                                first_name, last_name, phone_number, display_name)
          VALUES ('credentials', ${randomUUID()}, 'Customer', ${loginPhone}, ${passwordHash},
                  ${firstName}, ${lastName}, ${phoneNumber}, ${displayName})
          ON CONFLICT (login_phone) DO NOTHING
          RETURNING provider_account_id AS id
        `;
        return created ? { id: created.id } : null;
      }

      const [account] = await sql`
        SELECT provider_account_id AS id, password_hash FROM profiles
        WHERE auth_provider = 'credentials' AND role = 'Customer' AND login_phone = ${loginPhone}
      `;
      if (!account) {
        // Spend the same bcrypt work for an unknown number.
        await hash(password, cost);
        return null;
      }
      return await compare(password, account.password_hash) ? { id: account.id } : null;
    } catch (error) {
      // NextAuth returns thrown messages to the browser. Never forward database errors.
      if (error instanceof Error && error.message === "RateLimited") throw error;
      throw new Error("AuthUnavailable");
    }
  },
});
