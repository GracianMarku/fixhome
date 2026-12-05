import "server-only";

import { getServerSession, type NextAuthOptions } from "next-auth";
import { decode } from "next-auth/jwt";
import GitHubProvider from "next-auth/providers/github";
import { io } from "next/cache";
import { getSql } from "@/lib/db";
import type { SessionUser, UserRole } from "@/types/next-auth";

const sessionLifetime = 2 * 60 * 60;

export const authOptions: NextAuthOptions = {
  providers: [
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
    // Provision the profile once using the account ID verified by GitHub.
    async jwt({ token, account, user }) {
      if (account?.provider !== "github") return token;

      const githubUserId = account.providerAccountId;
      await getSql()`
        INSERT INTO profiles (github_user_id, display_name)
        VALUES (${githubUserId}, ${user.name?.trim() || null})
        ON CONFLICT (github_user_id) DO NOTHING
      `;

      return { githubUserId, expiresAt: Date.now() + sessionLifetime * 1000 };
    },

    // Read the current role from PostgreSQL on every session check.
    async session({ session, token }) {
      if (!token.githubUserId || typeof token.expiresAt !== "number") {
        return { expires: session.expires };
      }

      const expires = new Date(token.expiresAt).toISOString();
      const [user] = (await getSql()`
        SELECT id, display_name AS name, role
        FROM profiles
        WHERE github_user_id = ${token.githubUserId}
      `) as SessionUser[];

      return { expires, user };
    },
  },
};

// Resolve the signed-in user's current profile from the server session.
export async function getCurrentUser() {
  // NextAuth can generate a CSRF token, which must happen at request time.
  await io();
  const session = await getServerSession(authOptions);
  return session?.user ?? null;
}

// Return a decision that pages and API handlers can use to enforce access.
export async function authorize(requiredRole?: UserRole) {
  const user = await getCurrentUser();
  if (!user) return { user: null, status: 401 } as const;
  if (requiredRole && user.role !== requiredRole) return { user: null, status: 403 } as const;

  return { user, status: 200 } as const;
}
