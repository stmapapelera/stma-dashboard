import { createClient } from "@/lib/supabase/server";
import { requireRol } from "@/lib/auth";
import PedidoForm from "@/components/pedido-form";
import { actualizarEstadoPedido } from "@/app/actions/pedidos";

export default async function PedidosPage() {
  await requireRol(["admin"]);
  const supabase = createClient();

  const [{ data: empresas }, { data: marcas }, { data: pedidos }, { data: avance }] = await Promise.all([
    supabase.from("empresas").select("id, nombre").eq("activa", true).order("nombre"),
    supabase.from("marcas").select("id, empresa_id, nombre").eq("activa", true).order("nombre"),
    supabase
      .from("pedidos")
      .select("id, numero, fecha, estado, empresas:empresa_id(nombre)")
      .order("fecha", { ascending: false })
      .limit(50),
    supabase.from("pedidos_avance").select("*"),
  ]);

  // Agrupar avance por pedido_id
  const avancePorPedido: Record<string, any[]> = {};
  for (const a of avance || []) {
    (avancePorPedido[(a as any).pedido_id] ||= []).push(a);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Pedidos</h1>
        <p className="text-sm text-ink/60">Pedidos por cliente con avance contra producción</p>
      </div>

      <PedidoForm empresas={empresas || []} marcas={marcas || []} />

      <div className="card">
        <div className="card-header"><h2 className="font-medium">Pedidos</h2></div>
        <div className="divide-y divide-ink/5">
          {(pedidos || []).map((p: any) => {
            const items = avancePorPedido[p.id] || [];
            const totalSol = items.reduce((s, i) => s + Number(i.cantidad_solicitada), 0);
            const totalProd = items.reduce((s, i) => s + Number(i.cantidad_producida), 0);
            const pct = totalSol > 0 ? Math.min(100, (totalProd / totalSol) * 100) : 0;
            return (
              <div key={p.id} className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <div className="font-medium">{p.empresas?.nombre} — #{p.numero}</div>
                    <div className="text-xs text-ink/50">{p.fecha}</div>
                  </div>
                  <form action={actualizarEstadoPedido.bind(null, p.id, p.estado === "completado" ? "en_proceso" : "completado")}>
                    <span className={`badge mr-2 ${
                      p.estado === "completado" ? "bg-green-100 text-green-700" :
                      p.estado === "en_proceso" ? "bg-blue-100 text-blue-700" :
                      "bg-ink/10 text-ink/60"
                    }`}>{p.estado}</span>
                    <button type="submit" className="text-xs text-ink/60 hover:underline">cambiar</button>
                  </form>
                </div>
                <div className="h-1.5 bg-ink/5 rounded overflow-hidden mb-3">
                  <div className="h-full bg-accent" style={{ width: `${pct}%` }} />
                </div>
                <table className="table">
                  <thead>
                    <tr><th>Marca</th><th className="text-right">Solicitado</th><th className="text-right">Producido</th><th className="text-right">Faltante</th></tr>
                  </thead>
                  <tbody>
                    {items.map((it: any) => (
                      <tr key={it.marca_id}>
                        <td>{it.marca_nombre}</td>
                        <td className="text-right font-mono">{Number(it.cantidad_solicitada).toLocaleString("es-CL")}</td>
                        <td className="text-right font-mono">{Number(it.cantidad_producida).toLocaleString("es-CL")}</td>
                        <td className={`text-right font-mono ${Number(it.faltante) > 0 ? "text-orange-600" : "text-green-700"}`}>
                          {Number(it.faltante).toLocaleString("es-CL")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          })}
          {(pedidos || []).length === 0 && (
            <div className="p-6 text-center text-ink/50">Sin pedidos</div>
          )}
        </div>
      </div>
    </div>
  );
}
