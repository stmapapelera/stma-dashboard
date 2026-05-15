"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireRol } from "@/lib/auth";

export async function crearPedido(formData: FormData) {
  await requireRol(["admin"]);
  const supabase = createClient();

  const empresa_id = String(formData.get("empresa_id") || "");
  const numero = String(formData.get("numero") || "").trim();
  const fecha = String(formData.get("fecha") || new Date().toISOString().slice(0, 10));
  const observaciones = String(formData.get("observaciones") || "") || null;

  // items vienen como pares marca_id_N + cantidad_N
  const items: { marca_id: string; cantidad_solicitada: number }[] = [];
  for (const [key, value] of formData.entries()) {
    const m = key.match(/^marca_id_(\d+)$/);
    if (m) {
      const idx = m[1];
      const cantidad = Number(formData.get(`cantidad_${idx}`) || 0);
      if (value && cantidad > 0) {
        items.push({ marca_id: String(value), cantidad_solicitada: cantidad });
      }
    }
  }

  if (!empresa_id || !numero || items.length === 0) {
    throw new Error("Empresa, número y al menos un ítem requeridos");
  }

  const { data: pedido, error: e1 } = await supabase
    .from("pedidos")
    .insert({ empresa_id, numero, fecha, observaciones, estado: "pendiente" })
    .select("id")
    .single();
  if (e1 || !pedido) throw new Error(e1?.message || "Error creando pedido");

  const { error: e2 } = await supabase
    .from("pedido_items")
    .insert(items.map((it) => ({ ...it, pedido_id: pedido.id })));
  if (e2) throw new Error(e2.message);

  revalidatePath("/pedidos");
}

export async function actualizarEstadoPedido(id: string, estado: string, _formData?: FormData) {
  await requireRol(["admin"]);
  const supabase = createClient();
  const { error } = await supabase.from("pedidos").update({ estado }).eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/pedidos");
}
