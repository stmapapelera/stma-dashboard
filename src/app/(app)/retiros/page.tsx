import { createClient } from "@/lib/supabase/server";
import { requireRol } from "@/lib/auth";
import RetiroForm from "@/components/retiro-form";

export default async function RetirosPage() {
  await requireRol(["admin", "bodega"]);
  const supabase = createClient();

  const [{ data: empresas }, { data: marcas }, { data: retiros }] = await Promise.all([
    supabase.from("empresas").select("id, nombre").eq("activa", true).order("nombre"),
    supabase.from("marcas").select("id, empresa_id, nombre").eq("activa", true).order("nombre"),
    supabase
      .from("retiros")
      .select("id, fecha, numero_guia, empresas:empresa_id(nombre), retiro_items(cantidad_cajas, marcas:marca_id(nombre))")
      .order("fecha", { ascending: false })
      .limit(30),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Retiros — Guías de despacho</h1>
        <p className="text-sm text-ink/60">Registro de cajas que salen al cliente</p>
      </div>

      <RetiroForm empresas={empresas || []} marcas={marcas || []} />

      <div className="card">
        <div className="card-header"><h2 className="font-medium">Últimas guías</h2></div>
        <div className="divide-y divide-ink/5">
          {(retiros || []).map((r: any) => {
            const total = (r.retiro_items || []).reduce((s: number, it: any) => s + it.cantidad_cajas, 0);
            return (
              <div key={r.id} className="p-4">
                <div className="flex items-center justify-between mb-1">
                  <div className="font-medium">{r.empresas?.nombre} — Guía #{r.numero_guia}</div>
                  <div className="text-xs text-ink/50">{r.fecha} · {total.toLocaleString("es-CL")} cajas</div>
                </div>
                <div className="text-xs text-ink/70">
                  {r.retiro_items.map((it: any, i: number) => (
                    <span key={i} className="mr-3">
                      {it.marcas?.nombre}: <span className="font-mono">{it.cantidad_cajas}</span>
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
          {(retiros || []).length === 0 && (
            <div className="p-6 text-center text-ink/50">Sin retiros</div>
          )}
        </div>
      </div>
    </div>
  );
}
