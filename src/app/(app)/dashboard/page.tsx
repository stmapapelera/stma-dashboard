import { createClient } from "@/lib/supabase/server";
import { requireRol } from "@/lib/auth";

export default async function DashboardPage() {
  await requireRol(["admin", "bodega"]);
  const supabase = createClient();

  const today = new Date();
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1)
    .toISOString().slice(0, 10);

  const [
    { data: prodMes },
    { data: empresas },
    { count: pedidosPendientes },
    { data: stockBajo },
  ] = await Promise.all([
    supabase.from("produccion").select("cantidad_cajas, empresa_id").gte("fecha", monthStart),
    supabase.from("empresas").select("id, nombre, precio_caja, activa").eq("activa", true),
    supabase.from("pedidos").select("*", { count: "exact", head: true }).eq("estado", "pendiente"),
    supabase.from("stock_insumos").select("*").lt("stock_actual", 100).order("stock_actual"),
  ]);

  const cajasMes = (prodMes || []).reduce((s, r: any) => s + r.cantidad_cajas, 0);

  const facturacionPorEmpresa = (empresas || []).map((e: any) => {
    const cajas = (prodMes || [])
      .filter((p: any) => p.empresa_id === e.id)
      .reduce((s, r: any) => s + r.cantidad_cajas, 0);
    return {
      ...e,
      cajas,
      facturacion: cajas * Number(e.precio_caja || 0),
    };
  });
  const totalFacturacion = facturacionPorEmpresa.reduce((s, e: any) => s + e.facturacion, 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        <p className="text-sm text-ink/60">Resumen del mes en curso</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Kpi label="Cajas producidas (mes)" value={cajasMes.toLocaleString("es-CL")} />
        <Kpi label="Facturación (mes)" value={`$${Math.round(totalFacturacion).toLocaleString("es-CL")}`} />
        <Kpi label="Pedidos pendientes" value={String(pedidosPendientes ?? 0)} />
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="font-medium">Facturación por empresa</h2>
        </div>
        <table className="table">
          <thead>
            <tr>
              <th>Empresa</th>
              <th className="text-right">Cajas</th>
              <th className="text-right">Precio</th>
              <th className="text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            {facturacionPorEmpresa.map((e: any) => (
              <tr key={e.id}>
                <td className="font-medium">{e.nombre}</td>
                <td className="text-right">{e.cajas.toLocaleString("es-CL")}</td>
                <td className="text-right">${Number(e.precio_caja).toLocaleString("es-CL")}</td>
                <td className="text-right font-semibold">${Math.round(e.facturacion).toLocaleString("es-CL")}</td>
              </tr>
            ))}
            {facturacionPorEmpresa.length === 0 && (
              <tr><td colSpan={4} className="text-center text-ink/50 py-6">Sin datos</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {stockBajo && stockBajo.length > 0 && (
        <div className="card">
          <div className="card-header">
            <h2 className="font-medium">Stock bajo (&lt; 100)</h2>
          </div>
          <table className="table">
            <thead>
              <tr><th>Insumo</th><th>Tipo</th><th className="text-right">Stock</th></tr>
            </thead>
            <tbody>
              {stockBajo.map((s: any) => (
                <tr key={s.insumo_id}>
                  <td>{s.nombre}</td>
                  <td className="capitalize">{s.tipo}</td>
                  <td className="text-right font-mono">{Number(s.stock_actual).toLocaleString("es-CL")} {s.unidad}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function Kpi({ label, value }: { label: string; value: string }) {
  return (
    <div className="card card-body">
      <div className="text-xs uppercase tracking-wider text-ink/50 font-medium">{label}</div>
      <div className="text-3xl font-semibold mt-2">{value}</div>
    </div>
  );
}
