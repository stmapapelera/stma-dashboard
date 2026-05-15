import { createClient } from "@/lib/supabase/server";
import { requireRol } from "@/lib/auth";
import { crearInsumo, eliminarInsumo } from "@/app/actions/insumos";

export default async function InsumosPage() {
  await requireRol(["admin"]);
  const supabase = createClient();

  const [{ data: stock }, { data: empresas }] = await Promise.all([
    supabase
      .from("stock_insumos")
      .select("*, empresas:empresa_id(nombre)")
      .order("nombre"),
    supabase.from("empresas").select("id, nombre").eq("activa", true).order("nombre"),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Insumos</h1>
        <p className="text-sm text-ink/60">Insumos por empresa. El stock se calcula desde recepciones - consumo de producción.</p>
      </div>

      <div className="card">
        <div className="card-header"><h2 className="font-medium">Nuevo insumo</h2></div>
        <form action={crearInsumo} className="card-body grid grid-cols-1 md:grid-cols-5 gap-3 items-end">
          <div>
            <label className="label">Empresa</label>
            <select name="empresa_id" required className="input">
              <option value="">Selecciona...</option>
              {(empresas || []).map((e: any) => (
                <option key={e.id} value={e.id}>{e.nombre}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Nombre</label>
            <input name="nombre" required className="input" />
          </div>
          <div>
            <label className="label">Unidad</label>
            <input name="unidad" defaultValue="unidad" className="input" />
          </div>
          <div>
            <label className="label">Tipo</label>
            <select name="tipo" className="input" defaultValue="otro">
              <option value="bolsa">bolsa</option>
              <option value="caja">caja</option>
              <option value="otro">otro</option>
            </select>
          </div>
          <button type="submit" className="btn-primary">Crear</button>
        </form>
      </div>

      <div className="card">
        <div className="card-header"><h2 className="font-medium">Stock actual</h2></div>
        <table className="table">
          <thead>
            <tr>
              <th>Insumo</th><th>Empresa</th><th>Tipo</th>
              <th className="text-right">Stock</th><th></th>
            </tr>
          </thead>
          <tbody>
            {(stock || []).map((s: any) => (
              <tr key={s.insumo_id}>
                <td className="font-medium">{s.nombre}</td>
                <td>{s.empresas?.nombre}</td>
                <td className="capitalize">{s.tipo}</td>
                <td className={`text-right font-mono ${Number(s.stock_actual) < 0 ? "text-red-600" : ""}`}>
                  {Number(s.stock_actual).toLocaleString("es-CL")} {s.unidad}
                </td>
                <td className="text-right">
                  <form action={eliminarInsumo.bind(null, s.insumo_id)}>
                    <button className="text-xs text-red-600 hover:underline" type="submit">eliminar</button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
