import { redirect } from "next/navigation";
import { isAdminRequest } from "@/lib/admin";
import { AdminLogin } from "@/components/admin-login";
import Link from "next/link";

export default async function LoginPage() {
  if (await isAdminRequest()) {
    redirect("/admin");
  }

  return (
    <main className="login-page">
      <Link className="brand login-brand" href="/">
        <span className="brand-mark">✳</span>
        <span>
          Тетрадка<span className="brand-period">.</span>
        </span>
      </Link>
      <AdminLogin />
      <p className="login-note">Само за упълномощения администратор.</p>
    </main>
  );
}