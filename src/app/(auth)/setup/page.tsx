import { redirect } from "next/navigation";
import { getUserCount } from "@/lib/auth";
import SetupForm from "./SetupForm";

export const dynamic = "force-dynamic";

export default async function SetupPage() {
  if ((await getUserCount()) > 0) {
    redirect("/login");
  }

  return <SetupForm />;
}
