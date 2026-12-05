import "next-auth";
import "next-auth/jwt";

export type UserRole = "Customer" | "Admin";

export type SessionUser = {
  id: number;
  name: string | null;
  role: UserRole;
};

declare module "next-auth" {
  interface Session {
    user?: SessionUser;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    githubUserId?: string;
    expiresAt?: number;
  }
}
