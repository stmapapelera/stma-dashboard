import { createClient } from "@/lib/supabase/server";
import { requireRol } from "@/lib/auth";

export default async function ReportesPage({
  searchParams,
}: {
  searchParams: { desde?: string; hasta?: string };
}) {
  await requireRol(["admin"]);
  const supabase = createClient();

  const now = new Date();
  const defaultDesde = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10);
  const defaultHasta = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().slice(0, 10);
  const desde = searchParams.desde || defaultDesde;
  const hasta = searchParams.hasta || defaultHasta;

  const [{ data: empresas }, { data: prod }] = await Promise.all([
    supabase.from("empresas").select("id, nombre, precio_caja").eq("activa", true).order("nombre"),
    supabase
      .from("produccion")
      .select("empresa_id, marca_id, cantidad_cajas, marcas:marca_id(nombre)")
      .gte("fecha", desde)
      .lte("fecha", hasta),
  ]);

  type Empresa = { id: string; nombre: string; precio_caja: number };
  type Detalle = { marca: string; cajas: number };
  const porEmpresa = new Map<string, { empresa: Empresa; cajas: number; detalle: Map<string, Detalle> }>();

  for (const e of (empresas || []) as Empresa[]) {
    porEmpresa.set(e.id, { empresa: e, cajas: 0, detalle: new Map() });
  }
  for (const p of (prod || []) as any[]) {
    const slot = porEmpresa.get(p.empresa_id);
    if (!slot) continue;
    slot.cajas += p.cantidad_cajas;
    const marca = p.marcas?.nombre || "—";
    const d = slot.detalle.get(marca) || { marca, cajas: 0 };
    d.cajas += p.cantidad_cajas;
    slot.detalle.set(marca, d);
  }

  const filas = Array.from(porEmpresa.values());
  const totalGeneral = filas.reduce((s, f) => s + f.cajas * Number(f.empresa.precio_caja), 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Reportes de facturación</h1>
        <p className="text-sm text-ink/60">Facturación por cliente según producción del periodo</p>
      </div>

      <form className="card card-body grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
        <div>
          <label className="label">Desde</label>
          <input name="desde" type="date" defaultValue={desde} className="input" />
        </div>
        <div>
          <label className="label">Hasta</label>
          <input name="hasta" type="date" defaultValue={hasta} className="input" />
        </div>
        <button type="submit" className="btn-primary">Aplicar</button>
      </form>

      <div className="card">
        <div className="card-header">
          <h2 className="font-medium">Resumen</h2>
          <div className="text-sm">
            Total: <span className="font-semibold">${Math.round(totalGeneral).toLocaleString("es-CL")}</span>
          </div>
        </div>
        <div className="divide-y divide-ink/5">
          {filas.map((f) => {
            const facturacion = f.cajas * Number(f.empresa.precio_caja);
            return (
              <div key={f.empresa.id} className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="font-medium">{f.empresa.nombre}</div>
                  <div className="text-sm">
                    <span className="font-mono">{f.cajas.toLocaleString("es-CL")}</span> cajas ×
                    <span className="font-mono ml-1">${Number(f.empresa.precio_caja).toLocaleString("es-CL")}</span> =
                    <span className="font-semibold ml-1">${Math.round(facturacion).toLocaleString("es-CL")}</span>
                  </div>
                </div>
                {f.detalle.size > 0 && (
                  <table className="table mt-1">
                    <thead>
                      <tr><th>Marca</th><th className="text-right">Cajas</th></tr>
                    </thead>
                    <tbody>
                      {Array.from(f.detalle.values()).map((d) => (
                        <tr key={d.marca}>
                          <td>{d.marca}</td>
                          <td className="text-right font-mono">{d.cajas.toLocaleString("es-CL")}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
