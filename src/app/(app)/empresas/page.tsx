import { createClient } from "@/lib/supabase/server";
import { requireRol } from "@/lib/auth";
import { crearEmpresa, eliminarEmpresa } from "@/app/actions/empresas";

export default async function EmpresasPage() {
  await requireRol(["admin"]);
  const supabase = createClient();
  const { data: empresas } = await supabase
    .from("empresas")
    .select("*")
    .order("nombre");

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Empresas</h1>
          <p className="text-sm text-ink/60">Clientes de la maquila</p>
        </div>
      </div>

      <div className="card">
        <div className="card-header"><h2 className="font-medium">Nueva empresa</h2></div>
        <form action={crearEmpresa} className="card-body grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
          <div>
            <label className="label">Nombre</label>
            <input name="nombre" required className="input" />
          </div>
          <div>
            <label className="label">RUT</label>
            <input name="rut" className="input" placeholder="76.123.456-7" />
          </div>
          <div>
            <label className="label">Precio por caja (CLP)</label>
            <input name="precio_caja" type="number" step="1" min="0" defaultValue="0" className="input" />
          </div>
          <button type="submit" className="btn-primary">Agregar</button>
        </form>
      </div>

      <div className="card">
        <div className="card-header"><h2 className="font-medium">Listado</h2></div>
        <table className="table">
          <thead>
            <tr>
              <th>Nombre</th>
              <th>RUT</th>
              <th className="text-right">Precio caja</th>
              <th>Estado</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {(empresas || []).map((e: any) => (
              <tr key={e.id}>
                <td className="font-medium">{e.nombre}</td>
                <td className="font-mono text-xs">{e.rut || "—"}</td>
                <td className="text-right">${Number(e.precio_caja).toLocaleString("es-CL")}</td>
                <td>
                  <span className={`badge ${e.activa ? "bg-green-100 text-green-700" : "bg-ink/10 text-ink/60"}`}>
                    {e.activa ? "activa" : "inactiva"}
                  </span>
                </td>
                <td className="text-right">
                  <form action={eliminarEmpresa.bind(null, e.id)}>
                    <button className="text-xs text-red-600 hover:underline" type="submit">eliminar</button>
                  </form>
                </td>
              </tr>
            ))}
            {(empresas || []).length === 0 && (
              <tr><td colSpan={5} className="text-center text-ink/50 py-6">Sin empresas</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
