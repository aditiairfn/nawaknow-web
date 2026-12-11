import { redirect } from "next/navigation";

import { AdminShell } from "@/components/admin/admin-shell";
import { getSessionFromCookies } from "@/lib/auth/session";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSessionFromCookies();
  if (!session || (session.role !== "admin" && session.role !== "author")) {
    redirect("/login");
  }

  return <AdminShell>{children}</AdminShell>;
}
