"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireRol } from "@/lib/auth";

// Crea un usuario cliente asociado a una empresa.
// Usa service_role (bypassa RLS) — solo después de validar que el caller es admin.
export async function crearCliente(formData: FormData) {
  await requireRol(["admin"]);

  const email = String(formData.get("email") || "").trim();
  const password = String(formData.get("password") || "");
  const nombre = String(formData.get("nombre") || "").trim();
  const empresa_id = String(formData.get("empresa_id") || "");
  const rol = (String(formData.get("rol") || "cliente")) as "cliente" | "bodega" | "admin";

  if (!email || !password || !nombre) throw new Error("Email, password y nombre requeridos");
  if (rol === "cliente" && !empresa_id) throw new Error("Empresa requerida para rol cliente");

  const admin = createAdminClient();
  const { error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: {
      nombre,
      rol,
      empresa_id: rol === "cliente" ? empresa_id : "",
    },
  });
  if (error) throw new Error(error.message);

  revalidatePath("/clientes");
}

export async function eliminarUsuario(userId: string, _formData?: FormData) {
  await requireRol(["admin"]);
  const admin = createAdminClient();
  const { error } = await admin.auth.admin.deleteUser(userId);
  if (error) throw new Error(error.message);
  revalidatePath("/clientes");
}
