import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";

export async function requireAdmin() {
  const session = await auth.api.getSession({ headers: await headers() });
  const allowedEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (!session || !allowedEmail || session.user.email.trim().toLowerCase() !== allowedEmail) {
    redirect("/admin/login");
  }
  return session;
}

export async function isAdminRequest() {
  const session = await auth.api.getSession({ headers: await headers() });
  const allowedEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  return Boolean(session && allowedEmail && session.user.email.trim().toLowerCase() === allowedEmail);
}
