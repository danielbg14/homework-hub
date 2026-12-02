import { requireAdmin } from "@/lib/admin";
import { AdminDashboard } from "@/components/admin-dashboard";
export default async function AdminPage() {
  await requireAdmin();
  return <AdminDashboard />;
}