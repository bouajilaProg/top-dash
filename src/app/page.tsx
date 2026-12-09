import { cookies } from "next/headers";
import { parseTheme, themeCookie } from "@/lib/theme";
import { redirect } from "next/navigation";
import { getSessionUser, getUserCount } from "@/lib/auth";
import Dashboard from "./components/Dashboard";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  if ((await getUserCount()) === 0) {
    redirect("/setup");
  }

  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }

  const theme = parseTheme((await cookies()).get(themeCookie)?.value);
  return <Dashboard username={user.name} initialTheme={theme} />;
}
