import "server-only";

import { getServerSession, type NextAuthOptions } from "next-auth";
import { decode } from "next-auth/jwt";
import GitHubProvider from "next-auth/providers/github";
import GoogleProvider from "next-auth/providers/google";
import { cache } from "react";
import { io } from "next/cache";
import { customerCredentials } from "@/lib/credentials";
import { getSql } from "@/lib/db";
import { requestDestination } from "@/lib/customer-requests";
import type { SessionUser, UserRole } from "@/types/next-auth";

const sessionLifetime = 2 * 60 * 60;

export const authOptions: NextAuthOptions = {
  providers: [
    customerCredentials,
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID ?? "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
    }),
    GitHubProvider({
      clientId: process.env.GITHUB_ID ?? "",
      clientSecret: process.env.GITHUB_SECRET ?? "",
    }),
  ],
  pages: { signIn: "/login", error: "/login" },
  session: { strategy: "jwt", maxAge: sessionLifetime },
  jwt: {
    // Keep the original sign-in deadline when NextAuth refreshes its cookie.
    async decode(params) {
      const token = await decode(params);
      if (typeof token?.expiresAt !== "number" || token.expiresAt <= Date.now()) {
        return null;
      }

      return token;
    },
  },
  logger: {
    error(code) {
      console.error(`[auth] ${code}`);
    },
  },
  callbacks: {
    // NextAuth may pass the original relative path or its absolute cookie value.
    redirect({ url, baseUrl }) {
      const path = url.startsWith(baseUrl + "/") ? url.slice(baseUrl.length) : url;
      if (path === "/login" || path === "/dashboard") return baseUrl + path;
      return baseUrl + requestDestination(path);
    },

    // Accept verified credential identities or supported OAuth accounts and require Google's verified email claim.
    signIn({ account, profile }) {
      if (!account?.providerAccountId?.trim()) return false;
      if (account.provider === "credentials") return account.type === "credentials";
      if (account.provider === "github") return true;

      return account.provider === "google" && !!profile && "email_verified" in profile
        && profile.email_verified === true && Boolean(profile.email?.trim());
    },

    // Provision by provider identity and preserve the existing profile and role on repeat sign-in.
    async jwt({ token, account, user }) {
      if (!account) return token;
      if (account.provider === "credentials") {
        return { provider: "credentials", providerAccountId: account.providerAccountId, expiresAt: Date.now() + sessionLifetime * 1000 };
      }
      if (account.provider !== "github" && account.provider !== "google") return token;

      const { provider, providerAccountId } = account;
      const displayName = user.name?.trim() || null;
      const sql = getSql();

      if (provider === "github") {
        await sql`
          INSERT INTO profiles (github_user_id, auth_provider, provider_account_id, display_name)
          VALUES (${providerAccountId}, 'github', ${providerAccountId}, ${displayName})
          ON CONFLICT (github_user_id) DO UPDATE
          SET provider_account_id = EXCLUDED.provider_account_id, updated_at = CURRENT_TIMESTAMP
          WHERE profiles.provider_account_id IS NULL
        `;
      } else {
        await sql`
          INSERT INTO profiles (auth_provider, provider_account_id, display_name, email)
          VALUES ('google', ${providerAccountId}, ${displayName}, ${user.email?.trim() ?? null})
          ON CONFLICT (auth_provider, provider_account_id) DO UPDATE
          SET email = EXCLUDED.email, updated_at = CURRENT_TIMESTAMP
          WHERE profiles.email IS DISTINCT FROM EXCLUDED.email
        `;
      }

      return { provider, providerAccountId, expiresAt: Date.now() + sessionLifetime * 1000 };
    },

    // Read current permissions and accept GitHub cookies issued before the migration.
    async session({ session, token }) {
      const provider = token.provider ?? "github";
      const accountId = token.providerAccountId ?? token.githubUserId;
      if (!accountId || typeof token.expiresAt !== "number") {
        return { expires: session.expires };
      }

      const expires = new Date(token.expiresAt).toISOString();
      const [user] = (await getSql()`
        SELECT id, display_name AS name, role,
               CASE WHEN auth_provider = 'google' THEN email END AS email,
               (first_name IS NOT NULL AND last_name IS NOT NULL AND phone_number IS NOT NULL) AS "profileComplete"
        FROM profiles
        WHERE auth_provider = ${provider}
          AND (auth_provider <> 'credentials' OR role = 'Customer')
          AND (provider_account_id = ${accountId} OR github_user_id = ${provider === "github" ? accountId : null})
      `) as SessionUser[];

      return { expires, user };
    },
  },
};

// Resolve the signed-in user's current profile from the server session.
export const getCurrentUser = cache(async () => {
  // NextAuth can generate a CSRF token, which must happen at request time.
  await io();
  const session = await getServerSession(authOptions);
  return session?.user ?? null;
});

// Return a decision that pages and API handlers can use to enforce access.
export async function authorize(requiredRole?: UserRole) {
  const user = await getCurrentUser();
  if (!user) return { user: null, status: 401 } as const;
  if (requiredRole && user.role !== requiredRole) return { user: null, status: 403 } as const;
  if (user.role === "Customer" && !user.profileComplete) return { user: null, status: 428 } as const;

  return { user, status: 200 } as const;
}
