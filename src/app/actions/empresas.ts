"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireRol } from "@/lib/auth";

export async function crearEmpresa(formData: FormData) {
  await requireRol(["admin"]);
  const supabase = createClient();

  const payload = {
    nombre: String(formData.get("nombre") || "").trim(),
    rut: String(formData.get("rut") || "").trim() || null,
    precio_caja: Number(formData.get("precio_caja") || 0),
  };
  if (!payload.nombre) throw new Error("Nombre requerido");

  const { error } = await supabase.from("empresas").insert(payload);
  if (error) throw new Error(error.message);

  revalidatePath("/empresas");
}

export async function actualizarEmpresa(id: string, formData: FormData) {
  await requireRol(["admin"]);
  const supabase = createClient();

  const payload = {
    nombre: String(formData.get("nombre") || "").trim(),
    rut: String(formData.get("rut") || "").trim() || null,
    precio_caja: Number(formData.get("precio_caja") || 0),
    activa: formData.get("activa") === "on",
  };

  const { error } = await supabase.from("empresas").update(payload).eq("id", id);
  if (error) throw new Error(error.message);

  revalidatePath("/empresas");
}

export async function eliminarEmpresa(id: string, _formData?: FormData) {
  await requireRol(["admin"]);
  const supabase = createClient();
  const { error } = await supabase.from("empresas").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/empresas");
}
