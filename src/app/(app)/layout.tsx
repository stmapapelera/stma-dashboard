import { requireRol } from "@/lib/auth";
import Sidebar from "@/components/sidebar";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const profile = await requireRol(["admin", "bodega"]);
  return (
    <div className="flex">
      <Sidebar profile={profile} />
      <main className="flex-1 min-h-screen">
        <div className="max-w-6xl mx-auto px-6 py-6">{children}</div>
      </main>
    </div>
  );
}
