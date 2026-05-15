"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireRol } from "@/lib/auth";

export async function crearInsumo(formData: FormData) {
  await requireRol(["admin"]);
  const supabase = createClient();
  const payload = {
    empresa_id: String(formData.get("empresa_id") || ""),
    nombre: String(formData.get("nombre") || "").trim(),
    unidad: String(formData.get("unidad") || "unidad"),
    tipo: String(formData.get("tipo") || "otro"),
  };
  if (!payload.empresa_id || !payload.nombre) throw new Error("Datos inválidos");
  const { error } = await supabase.from("insumos").insert(payload);
  if (error) throw new Error(error.message);
  revalidatePath("/insumos");
}

export async function eliminarInsumo(id: string, _formData?: FormData) {
  await requireRol(["admin"]);
  const supabase = createClient();
  const { error } = await supabase.from("insumos").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/insumos");
}
