import { createClient } from "@/lib/supabase/server";
import { requireRol } from "@/lib/auth";
import { registrarProduccion } from "@/app/actions/produccion";
import MarcaSelect from "@/components/marca-select";

export default async function ProduccionPage() {
  await requireRol(["admin", "bodega"]);
  const supabase = createClient();

  const [{ data: empresas }, { data: marcas }, { data: produccion }] = await Promise.all([
    supabase.from("empresas").select("id, nombre").eq("activa", true).order("nombre"),
    supabase.from("marcas").select("id, empresa_id, nombre").eq("activa", true).order("nombre"),
    supabase
      .from("produccion")
      .select("id, fecha, cantidad_cajas, empresas:empresa_id(nombre), marcas:marca_id(nombre), pedido_id, pedidos:pedido_id(numero)")
      .order("fecha", { ascending: false })
      .limit(30),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Producción</h1>
        <p className="text-sm text-ink/60">
          Al registrar producción, se descuentan automáticamente los insumos según la receta de la marca.
        </p>
      </div>

      <div className="card">
        <div className="card-header"><h2 className="font-medium">Nueva producción</h2></div>
        <form action={registrarProduccion} className="card-body grid grid-cols-1 md:grid-cols-5 gap-3 items-end">
          <MarcaSelect empresas={empresas || []} marcas={marcas || []} />
          <div>
            <label className="label">Cantidad de cajas</label>
            <input name="cantidad" type="number" step="1" min="1" required className="input" />
          </div>
          <div>
            <label className="label">Fecha</label>
            <input name="fecha" type="date" defaultValue={new Date().toISOString().slice(0, 10)} className="input" />
          </div>
          <button type="submit" className="btn-primary">Registrar</button>
          <div className="md:col-span-5">
            <label className="label">Observaciones</label>
            <input name="observaciones" className="input" />
          </div>
        </form>
      </div>

      <div className="card">
        <div className="card-header"><h2 className="font-medium">Últimas producciones</h2></div>
        <table className="table">
          <thead>
            <tr>
              <th>Fecha</th><th>Empresa</th><th>Marca</th>
              <th className="text-right">Cajas</th><th>Pedido</th>
            </tr>
          </thead>
          <tbody>
            {(produccion || []).map((p: any) => (
              <tr key={p.id}>
                <td className="text-xs">{p.fecha}</td>
                <td>{p.empresas?.nombre}</td>
                <td className="font-medium">{p.marcas?.nombre}</td>
                <td className="text-right font-mono">{p.cantidad_cajas.toLocaleString("es-CL")}</td>
                <td className="text-xs">{p.pedidos?.numero || "—"}</td>
              </tr>
            ))}
            {(produccion || []).length === 0 && (
              <tr><td colSpan={5} className="text-center text-ink/50 py-6">Sin producción registrada</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
