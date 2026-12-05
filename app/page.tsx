import { redirect } from "next/navigation";

// Route visitors through the sign-in entry point.
export default function HomePage() {
  redirect("/login");
}
