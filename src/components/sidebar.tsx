import Link from "next/link";
import type { Profile } from "@/lib/types";

const ADMIN_LINKS = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/empresas", label: "Empresas" },
  { href: "/clientes", label: "Clientes" },
  { href: "/marcas", label: "Marcas" },
  { href: "/insumos", label: "Insumos" },
  { href: "/recepciones", label: "Recepciones" },
  { href: "/produccion", label: "Producción" },
  { href: "/pedidos", label: "Pedidos" },
  { href: "/retiros", label: "Retiros" },
  { href: "/reportes", label: "Reportes" },
];

const BODEGA_LINKS = [
  { href: "/recepciones", label: "Recepciones" },
  { href: "/produccion", label: "Producción" },
  { href: "/retiros", label: "Retiros" },
];

export default function Sidebar({ profile }: { profile: Profile }) {
  const links = profile.rol === "admin" ? ADMIN_LINKS : BODEGA_LINKS;
  return (
    <aside className="w-56 shrink-0 border-r border-ink/10 bg-white min-h-screen flex flex-col">
      <div className="px-4 py-4 border-b border-ink/10">
        <div className="text-base font-semibold tracking-tight">STMA - Lunch</div>
        <div className="text-xs text-ink/50 mt-0.5 capitalize">{profile.rol}</div>
      </div>
      <nav className="flex-1 px-2 py-3 space-y-0.5">
        {links.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className="block px-3 py-1.5 text-sm rounded hover:bg-ink/5"
          >
            {l.label}
          </Link>
        ))}
      </nav>
      <div className="px-3 py-3 border-t border-ink/10">
        <div className="text-xs text-ink/60 mb-2 truncate">{profile.email}</div>
        <form action="/auth/signout" method="post">
          <button type="submit" className="btn-secondary w-full text-xs">
            Cerrar sesión
          </button>
        </form>
      </div>
    </aside>
  );
}
