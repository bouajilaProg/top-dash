import { redirect } from "next/navigation";
import { getSessionUser, getUserCount } from "@/lib/auth";
import Dashboard from "./components/Dashboard";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  if ((await getUserCount()) === 0) {
    redirect("/setup");
  }

  if (!(await getSessionUser())) {
    redirect("/login");
  }

  return <Dashboard />;
}
