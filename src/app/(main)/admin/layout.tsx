import { requireAdmin } from "@/lib/auth/require-admin"; // Adjust path as needed

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // This will throw forbidden() and stop execution if the user is not an admin
  await requireAdmin();

  return (
    <section>     
      <main>{children}</main>
    </section>
  );
}
