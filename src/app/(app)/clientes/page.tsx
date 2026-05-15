import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireRol } from "@/lib/auth";
import { crearCliente, eliminarUsuario } from "@/app/actions/clientes";

export default async function ClientesPage() {
  await requireRol(["admin"]);
  const supabase = createClient();
  const admin = createAdminClient();

  const [{ data: profiles }, { data: empresas }] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, email, nombre, rol, empresa_id, empresas(nombre)")
      .order("rol"),
    supabase.from("empresas").select("id, nombre").eq("activa", true).order("nombre"),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Clientes y usuarios</h1>
        <p className="text-sm text-ink/60">Crea cuentas para clientes y staff</p>
      </div>

      <div className="card">
        <div className="card-header"><h2 className="font-medium">Nuevo usuario</h2></div>
        <form action={crearCliente} className="card-body grid grid-cols-1 md:grid-cols-6 gap-3 items-end">
          <div className="md:col-span-2">
            <label className="label">Nombre</label>
            <input name="nombre" required className="input" />
          </div>
          <div className="md:col-span-2">
            <label className="label">Email</label>
            <input name="email" type="email" required className="input" />
          </div>
          <div>
            <label className="label">Password</label>
            <input name="password" type="text" required className="input" minLength={8} />
          </div>
          <div>
            <label className="label">Rol</label>
            <select name="rol" className="input" defaultValue="cliente">
              <option value="cliente">cliente</option>
              <option value="bodega">bodega</option>
              <option value="admin">admin</option>
            </select>
          </div>
          <div className="md:col-span-5">
            <label className="label">Empresa (solo cliente)</label>
            <select name="empresa_id" className="input">
              <option value="">—</option>
              {(empresas || []).map((e: any) => (
                <option key={e.id} value={e.id}>{e.nombre}</option>
              ))}
            </select>
          </div>
          <button type="submit" className="btn-primary">Crear</button>
        </form>
      </div>

      <div className="card">
        <div className="card-header"><h2 className="font-medium">Usuarios existentes</h2></div>
        <table className="table">
          <thead>
            <tr>
              <th>Nombre</th><th>Email</th><th>Rol</th><th>Empresa</th><th></th>
            </tr>
          </thead>
          <tbody>
            {(profiles || []).map((p: any) => (
              <tr key={p.id}>
                <td className="font-medium">{p.nombre}</td>
                <td className="text-xs">{p.email}</td>
                <td><span className="badge bg-ink/5 capitalize">{p.rol}</span></td>
                <td>{p.empresas?.nombre || "—"}</td>
                <td className="text-right">
                  <form action={eliminarUsuario.bind(null, p.id)}>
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
