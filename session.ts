import { getServerSession } from "next-auth/next";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";

export async function getSessionOrRedirect() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/signin");
  if (!session.activeOrgId) redirect("/signin");
  return session;
}
