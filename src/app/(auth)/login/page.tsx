import { redirect } from "next/navigation";
import { getSessionUser, getUserCount } from "@/lib/auth";
import LoginForm from "./LoginForm";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  if ((await getUserCount()) === 0) {
    redirect("/setup");
  }

  if (await getSessionUser()) {
    redirect("/");
  }

  return <LoginForm />;
}
