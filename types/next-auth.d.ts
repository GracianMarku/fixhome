import "next-auth";
import "next-auth/jwt";

export type UserRole = "Customer" | "Admin";
export type AuthProvider = "google" | "github";

export type SessionUser = {
  id: number;
  name: string | null;
  role: UserRole;
  profileComplete: boolean;
  email: string | null;
};

declare module "next-auth" {
  interface Session {
    user?: SessionUser;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    provider?: AuthProvider | "credentials";
    providerAccountId?: string;
    githubUserId?: string;
    expiresAt?: number;
  }
}
