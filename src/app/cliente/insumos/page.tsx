import { createClient } from "@/lib/supabase/server";
import { requireRol } from "@/lib/auth";

export default async function ClienteInsumos() {
  await requireRol(["cliente"]);
  const supabase = createClient();

  // RLS filtra automáticamente por la empresa del cliente
  const [{ data: stock }, { data: recepciones }] = await Promise.all([
    supabase.from("stock_insumos").select("*").order("nombre"),
    supabase
      .from("recepciones_insumo")
      .select("id, fecha, cantidad, guia_proveedor, observaciones, insumos:insumo_id(nombre, unidad)")
      .order("fecha", { ascending: false })
      .limit(50),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Insumos en nuestras instalaciones</h1>
        <p className="text-sm text-ink/60">Stock actual y recepciones recientes</p>
      </div>

      <div className="card">
        <div className="card-header"><h2 className="font-medium">Stock actual</h2></div>
        <table className="table">
          <thead>
            <tr>
              <th>Insumo</th><th>Tipo</th>
              <th className="text-right">Disponible</th>
            </tr>
          </thead>
          <tbody>
            {(stock || []).map((s: any) => (
              <tr key={s.insumo_id}>
                <td className="font-medium">{s.nombre}</td>
                <td className="capitalize">{s.tipo}</td>
                <td className={`text-right font-mono ${Number(s.stock_actual) < 0 ? "text-red-600" : ""}`}>
                  {Number(s.stock_actual).toLocaleString("es-CL")} {s.unidad}
                </td>
              </tr>
            ))}
            {(stock || []).length === 0 && (
              <tr><td colSpan={3} className="text-center text-ink/50 py-6">Sin insumos registrados</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="card">
        <div className="card-header"><h2 className="font-medium">Últimas recepciones</h2></div>
        <table className="table">
          <thead>
            <tr>
              <th>Fecha</th><th>Insumo</th>
              <th className="text-right">Cantidad</th><th>Guía</th>
            </tr>
          </thead>
          <tbody>
            {(recepciones || []).map((r: any) => (
              <tr key={r.id}>
                <td className="text-xs">{r.fecha}</td>
                <td>{r.insumos?.nombre}</td>
                <td className="text-right font-mono">{Number(r.cantidad).toLocaleString("es-CL")} {r.insumos?.unidad}</td>
                <td className="text-xs">{r.guia_proveedor || "—"}</td>
              </tr>
            ))}
            {(recepciones || []).length === 0 && (
              <tr><td colSpan={4} className="text-center text-ink/50 py-6">Sin recepciones</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
