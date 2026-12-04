import { requirePageAdmin } from "@/lib/auth/rbac";
import { AdminShell } from "@/components/admin/AdminShell";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requirePageAdmin();

  return (
    <AdminShell userEmail={user.email} userRole={user.role}>
      {children}
    </AdminShell>
  );
}
