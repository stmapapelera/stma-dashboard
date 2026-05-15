"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireRol } from "@/lib/auth";

export async function crearRetiro(formData: FormData) {
  await requireRol(["admin", "bodega"]);
  const supabase = createClient();

  const empresa_id = String(formData.get("empresa_id") || "");
  const numero_guia = String(formData.get("numero_guia") || "").trim();
  const fecha = String(formData.get("fecha") || new Date().toISOString().slice(0, 10));
  const observaciones = String(formData.get("observaciones") || "") || null;

  const items: { marca_id: string; cantidad_cajas: number }[] = [];
  for (const [key, value] of formData.entries()) {
    const m = key.match(/^marca_id_(\d+)$/);
    if (m) {
      const idx = m[1];
      const cantidad = Number(formData.get(`cantidad_${idx}`) || 0);
      if (value && cantidad > 0) {
        items.push({ marca_id: String(value), cantidad_cajas: cantidad });
      }
    }
  }

  if (!empresa_id || !numero_guia || items.length === 0) {
    throw new Error("Datos inválidos");
  }

  const { data: retiro, error: e1 } = await supabase
    .from("retiros")
    .insert({ empresa_id, numero_guia, fecha, observaciones })
    .select("id")
    .single();
  if (e1 || !retiro) throw new Error(e1?.message || "Error");

  const { error: e2 } = await supabase
    .from("retiro_items")
    .insert(items.map((it) => ({ ...it, retiro_id: retiro.id })));
  if (e2) throw new Error(e2.message);

  revalidatePath("/retiros");
}
