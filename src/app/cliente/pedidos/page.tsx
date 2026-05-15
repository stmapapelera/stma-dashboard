import { createClient } from "@/lib/supabase/server";
import { requireRol } from "@/lib/auth";

export default async function ClientePedidos() {
  await requireRol(["cliente"]);
  const supabase = createClient();

  // RLS filtra por empresa del cliente
  const [{ data: pedidos }, { data: avance }, { data: retiros }] = await Promise.all([
    supabase
      .from("pedidos")
      .select("id, numero, fecha, estado, observaciones")
      .order("fecha", { ascending: false }),
    supabase.from("pedidos_avance").select("*"),
    supabase
      .from("retiros")
      .select("id, fecha, numero_guia, retiro_items(cantidad_cajas, marcas:marca_id(nombre))")
      .order("fecha", { ascending: false })
      .limit(20),
  ]);

  const avancePorPedido: Record<string, any[]> = {};
  for (const a of avance || []) {
    (avancePorPedido[(a as any).pedido_id] ||= []).push(a);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Mis pedidos</h1>
        <p className="text-sm text-ink/60">Estado y avance de producción</p>
      </div>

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
                    <div className="font-medium">Pedido #{p.numero}</div>
                    <div className="text-xs text-ink/50">{p.fecha}</div>
                  </div>
                  <span className={`badge ${
                    p.estado === "completado" ? "bg-green-100 text-green-700" :
                    p.estado === "en_proceso" ? "bg-blue-100 text-blue-700" :
                    "bg-ink/10 text-ink/60"
                  }`}>{p.estado}</span>
                </div>
                <div className="h-1.5 bg-ink/5 rounded overflow-hidden mb-3">
                  <div className="h-full bg-accent" style={{ width: `${pct}%` }} />
                </div>
                <table className="table">
                  <thead>
                    <tr>
                      <th>Marca</th>
                      <th className="text-right">Solicitado</th>
                      <th className="text-right">Producido</th>
                      <th className="text-right">Faltante</th>
                    </tr>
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
            <div className="p-6 text-center text-ink/50">Aún no hay pedidos registrados</div>
          )}
        </div>
      </div>

      <div className="card">
        <div className="card-header"><h2 className="font-medium">Últimos retiros</h2></div>
        <div className="divide-y divide-ink/5">
          {(retiros || []).map((r: any) => {
            const total = (r.retiro_items || []).reduce((s: number, it: any) => s + it.cantidad_cajas, 0);
            return (
              <div key={r.id} className="p-4">
                <div className="flex items-center justify-between mb-1">
                  <div className="font-medium">Guía #{r.numero_guia}</div>
                  <div className="text-xs text-ink/50">{r.fecha} · {total.toLocaleString("es-CL")} cajas</div>
                </div>
                <div className="text-xs text-ink/70">
                  {r.retiro_items.map((it: any, i: number) => (
                    <span key={i} className="mr-3">
                      {it.marcas?.nombre}: <span className="font-mono">{it.cantidad_cajas}</span>
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
          {(retiros || []).length === 0 && (
            <div className="p-6 text-center text-ink/50">Sin retiros registrados</div>
          )}
        </div>
      </div>
    </div>
  );
}
