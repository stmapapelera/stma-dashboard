import { notFound } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { requireRol } from "@/lib/auth";
import { upsertReceta, eliminarReceta } from "@/app/actions/marcas";

export default async function MarcaDetailPage({ params }: { params: { id: string } }) {
  await requireRol(["admin"]);
  const supabase = createClient();

  const { data: marca } = await supabase
    .from("marcas")
    .select("id, nombre, empresa_id, empresas(nombre)")
    .eq("id", params.id)
    .single();
  if (!marca) notFound();

  const [{ data: receta }, { data: insumos }] = await Promise.all([
    supabase
      .from("marca_insumos")
      .select("insumo_id, cantidad_por_caja, insumos(nombre, unidad, tipo)")
      .eq("marca_id", marca.id),
    supabase
      .from("insumos")
      .select("id, nombre, unidad, tipo")
      .eq("empresa_id", marca.empresa_id)
      .eq("activo", true),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <Link href="/marcas" className="text-xs text-ink/60 hover:underline">← Marcas</Link>
        <h1 className="text-2xl font-semibold tracking-tight mt-1">{(marca as any).nombre}</h1>
        <p className="text-sm text-ink/60">{(marca as any).empresas?.nombre}</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="font-medium">Receta (consumo por caja producida)</h2>
        </div>
        <table className="table">
          <thead>
            <tr><th>Insumo</th><th>Tipo</th><th className="text-right">Cantidad por caja</th><th></th></tr>
          </thead>
          <tbody>
            {(receta || []).map((r: any) => (
              <tr key={r.insumo_id}>
                <td>{r.insumos.nombre}</td>
                <td className="capitalize">{r.insumos.tipo}</td>
                <td className="text-right font-mono">{r.cantidad_por_caja} {r.insumos.unidad}</td>
                <td className="text-right">
                  <form action={eliminarReceta.bind(null, marca.id, r.insumo_id)}>
                    <button className="text-xs text-red-600 hover:underline" type="submit">quitar</button>
                  </form>
                </td>
              </tr>
            ))}
            {(receta || []).length === 0 && (
              <tr><td colSpan={4} className="text-center text-ink/50 py-6">Sin insumos en la receta</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="card">
        <div className="card-header"><h2 className="font-medium">Agregar insumo a la receta</h2></div>
        <form action={upsertReceta} className="card-body grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
          <input type="hidden" name="marca_id" value={marca.id} />
          <div>
            <label className="label">Insumo</label>
            <select name="insumo_id" required className="input">
              <option value="">Selecciona...</option>
              {(insumos || []).map((i: any) => (
                <option key={i.id} value={i.id}>{i.nombre} ({i.unidad})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Cantidad por caja</label>
            <input name="cantidad_por_caja" type="number" step="0.0001" min="0" required className="input" placeholder="ej: 24" />
          </div>
          <button type="submit" className="btn-primary">Guardar</button>
        </form>
      </div>
    </div>
  );
}
