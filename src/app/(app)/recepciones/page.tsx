import { createClient } from "@/lib/supabase/server";
import { requireRol } from "@/lib/auth";
import { registrarRecepcion } from "@/app/actions/recepciones";
import InsumoSelect from "@/components/insumo-select";

export default async function RecepcionesPage() {
  await requireRol(["admin", "bodega"]);
  const supabase = createClient();

  const [{ data: empresas }, { data: insumos }, { data: recepciones }] = await Promise.all([
    supabase.from("empresas").select("id, nombre").eq("activa", true).order("nombre"),
    supabase.from("insumos").select("id, empresa_id, nombre, unidad").eq("activo", true).order("nombre"),
    supabase
      .from("recepciones_insumo")
      .select("id, fecha, cantidad, guia_proveedor, empresas:empresa_id(nombre), insumos:insumo_id(nombre, unidad)")
      .order("fecha", { ascending: false })
      .limit(30),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Recepciones de insumos</h1>
        <p className="text-sm text-ink/60">Registra los insumos que llegan a bodega por cliente</p>
      </div>

      <div className="card">
        <div className="card-header"><h2 className="font-medium">Nueva recepción</h2></div>
        <form action={registrarRecepcion} className="card-body grid grid-cols-1 md:grid-cols-6 gap-3 items-end">
          <InsumoSelect empresas={empresas || []} insumos={insumos || []} />
          <div>
            <label className="label">Cantidad</label>
            <input name="cantidad" type="number" step="0.0001" min="0" required className="input" />
          </div>
          <div>
            <label className="label">Fecha</label>
            <input name="fecha" type="date" defaultValue={new Date().toISOString().slice(0, 10)} className="input" />
          </div>
          <div>
            <label className="label">N° guía proveedor</label>
            <input name="guia" className="input" />
          </div>
          <button type="submit" className="btn-primary">Registrar</button>
          <div className="md:col-span-6">
            <label className="label">Observaciones</label>
            <input name="observaciones" className="input" />
          </div>
        </form>
      </div>

      <div className="card">
        <div className="card-header"><h2 className="font-medium">Últimas recepciones</h2></div>
        <table className="table">
          <thead>
            <tr>
              <th>Fecha</th><th>Empresa</th><th>Insumo</th>
              <th className="text-right">Cantidad</th><th>Guía</th>
            </tr>
          </thead>
          <tbody>
            {(recepciones || []).map((r: any) => (
              <tr key={r.id}>
                <td className="text-xs">{r.fecha}</td>
                <td>{r.empresas?.nombre}</td>
                <td>{r.insumos?.nombre}</td>
                <td className="text-right font-mono">{Number(r.cantidad).toLocaleString("es-CL")} {r.insumos?.unidad}</td>
                <td className="text-xs">{r.guia_proveedor || "—"}</td>
              </tr>
            ))}
            {(recepciones || []).length === 0 && (
              <tr><td colSpan={5} className="text-center text-ink/50 py-6">Sin recepciones</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
