import { AuthPage } from "./auth-page";

// Offer phone and OAuth sign-in through the same session flow.
export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return <AuthPage searchParams={searchParams} />;
}
