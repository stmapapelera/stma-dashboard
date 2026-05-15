"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireRol } from "@/lib/auth";

export async function crearMarca(formData: FormData) {
  await requireRol(["admin"]);
  const supabase = createClient();

  const payload = {
    empresa_id: String(formData.get("empresa_id") || ""),
    nombre: String(formData.get("nombre") || "").trim(),
  };
  if (!payload.empresa_id || !payload.nombre) throw new Error("Empresa y nombre requeridos");

  const { error } = await supabase.from("marcas").insert(payload);
  if (error) throw new Error(error.message);
  revalidatePath("/marcas");
}

export async function eliminarMarca(id: string, _formData?: FormData) {
  await requireRol(["admin"]);
  const supabase = createClient();
  const { error } = await supabase.from("marcas").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/marcas");
}

// Receta (BOM): vincula un insumo a la marca con la cantidad consumida por caja
export async function upsertReceta(formData: FormData) {
  await requireRol(["admin"]);
  const supabase = createClient();

  const marca_id = String(formData.get("marca_id") || "");
  const insumo_id = String(formData.get("insumo_id") || "");
  const cantidad_por_caja = Number(formData.get("cantidad_por_caja") || 0);

  if (!marca_id || !insumo_id || cantidad_por_caja <= 0) {
    throw new Error("Datos inválidos");
  }

  const { error } = await supabase
    .from("marca_insumos")
    .upsert({ marca_id, insumo_id, cantidad_por_caja });
  if (error) throw new Error(error.message);

  revalidatePath(`/marcas/${marca_id}`);
}

export async function eliminarReceta(marca_id: string, insumo_id: string, _formData?: FormData) {
  await requireRol(["admin"]);
  const supabase = createClient();
  const { error } = await supabase
    .from("marca_insumos")
    .delete()
    .eq("marca_id", marca_id)
    .eq("insumo_id", insumo_id);
  if (error) throw new Error(error.message);
  revalidatePath(`/marcas/${marca_id}`);
}
