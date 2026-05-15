import { createClient } from "@/lib/supabase/server";
import { requireRol } from "@/lib/auth";

export default async function ClienteDashboard() {
  await requireRol(["cliente"]);
  const supabase = createClient();

  const today = new Date();
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1)
    .toISOString().slice(0, 10);

  // RLS asegura que solo ve datos de su empresa
  const [{ data: prod }, { data: pedidos }, { data: stock }] = await Promise.all([
    supabase.from("produccion")
      .select("cantidad_cajas, marcas:marca_id(nombre)")
      .gte("fecha", monthStart),
    supabase.from("pedidos").select("*", { count: "exact", head: true }).eq("estado", "pendiente"),
    supabase.from("stock_insumos").select("*").order("nombre"),
  ]);

  const cajasMes = (prod || []).reduce((s, p: any) => s + p.cantidad_cajas, 0);
  const porMarca = new Map<string, number>();
  for (const p of (prod || []) as any[]) {
    const m = p.marcas?.nombre || "—";
    porMarca.set(m, (porMarca.get(m) || 0) + p.cantidad_cajas);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Mi resumen</h1>
        <p className="text-sm text-ink/60">Producción del mes en curso</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="card card-body">
          <div className="text-xs uppercase tracking-wider text-ink/50 font-medium">Cajas producidas (mes)</div>
          <div className="text-3xl font-semibold mt-2">{cajasMes.toLocaleString("es-CL")}</div>
        </div>
        <div className="card card-body">
          <div className="text-xs uppercase tracking-wider text-ink/50 font-medium">Insumos diferentes en bodega</div>
          <div className="text-3xl font-semibold mt-2">{(stock || []).length}</div>
        </div>
      </div>

      <div className="card">
        <div className="card-header"><h2 className="font-medium">Producción por marca (mes)</h2></div>
        <table className="table">
          <thead><tr><th>Marca</th><th className="text-right">Cajas</th></tr></thead>
          <tbody>
            {Array.from(porMarca.entries()).map(([marca, cajas]) => (
              <tr key={marca}>
                <td>{marca}</td>
                <td className="text-right font-mono">{cajas.toLocaleString("es-CL")}</td>
              </tr>
            ))}
            {porMarca.size === 0 && (
              <tr><td colSpan={2} className="text-center text-ink/50 py-6">Sin producción este mes</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
