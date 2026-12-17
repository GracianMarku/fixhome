import { AuthPage } from "../login/auth-page";

// Keep the requested service when switching from login to registration.
export default function RegisterPage({ searchParams }: PageProps<"/register">) {
  return <AuthPage register searchParams={searchParams} />;
}
