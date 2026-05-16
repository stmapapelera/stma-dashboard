import Link from "next/link";
import { requireRol } from "@/lib/auth";

export default async function ClienteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const profile = await requireRol(["cliente"]);

  return (
    <div className="flex">
      <aside className="w-56 shrink-0 border-r border-ink/10 bg-white min-h-screen flex flex-col">
        <div className="px-4 py-4 border-b border-ink/10">
          <div className="text-base font-semibold tracking-tight">STMA - Lunch</div>
          <div className="text-xs text-ink/50 mt-0.5">Portal cliente</div>
        </div>
        <nav className="flex-1 px-2 py-3 space-y-0.5">
          <Link href="/cliente/dashboard" className="block px-3 py-1.5 text-sm rounded hover:bg-ink/5">Dashboard</Link>
          <Link href="/cliente/insumos" className="block px-3 py-1.5 text-sm rounded hover:bg-ink/5">Insumos recibidos</Link>
          <Link href="/cliente/pedidos" className="block px-3 py-1.5 text-sm rounded hover:bg-ink/5">Pedidos</Link>
        </nav>
        <div className="px-3 py-3 border-t border-ink/10">
          <div className="text-xs text-ink/60 mb-2 truncate">{profile.email}</div>
          <form action="/auth/signout" method="post">
            <button type="submit" className="btn-secondary w-full text-xs">Cerrar sesión</button>
          </form>
        </div>
      </aside>
      <main className="flex-1 min-h-screen">
        <div className="max-w-6xl mx-auto px-6 py-6">{children}</div>
      </main>
    </div>
  );
}
