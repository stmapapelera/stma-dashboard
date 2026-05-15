import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { requireRol } from "@/lib/auth";
import { crearMarca, eliminarMarca } from "@/app/actions/marcas";

export default async function MarcasPage() {
  await requireRol(["admin"]);
  const supabase = createClient();

  const [{ data: marcas }, { data: empresas }] = await Promise.all([
    supabase
      .from("marcas")
      .select("id, nombre, activa, empresa_id, empresas(nombre)")
      .order("nombre"),
    supabase.from("empresas").select("id, nombre").eq("activa", true).order("nombre"),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Marcas</h1>
        <p className="text-sm text-ink/60">Cada marca pertenece a una empresa. Define la receta de insumos por marca.</p>
      </div>

      <div className="card">
        <div className="card-header"><h2 className="font-medium">Nueva marca</h2></div>
        <form action={crearMarca} className="card-body grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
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
          <button type="submit" className="btn-primary">Crear</button>
        </form>
      </div>

      <div className="card">
        <div className="card-header"><h2 className="font-medium">Listado</h2></div>
        <table className="table">
          <thead>
            <tr><th>Marca</th><th>Empresa</th><th></th></tr>
          </thead>
          <tbody>
            {(marcas || []).map((m: any) => (
              <tr key={m.id}>
                <td>
                  <Link href={`/marcas/${m.id}`} className="font-medium hover:underline">{m.nombre}</Link>
                </td>
                <td>{m.empresas?.nombre}</td>
                <td className="text-right space-x-3">
                  <Link href={`/marcas/${m.id}`} className="text-xs hover:underline">receta</Link>
                  <form action={eliminarMarca.bind(null, m.id)} className="inline">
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
