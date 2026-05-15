"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireRol } from "@/lib/auth";

export async function registrarProduccion(formData: FormData) {
  await requireRol(["admin", "bodega"]);
  const supabase = createClient();

  const { error } = await supabase.rpc("registrar_produccion", {
    p_empresa_id: String(formData.get("empresa_id") || ""),
    p_marca_id: String(formData.get("marca_id") || ""),
    p_cantidad: Number(formData.get("cantidad") || 0),
    p_fecha: String(formData.get("fecha") || new Date().toISOString().slice(0, 10)),
    p_pedido_id: String(formData.get("pedido_id") || "") || null,
    p_observaciones: String(formData.get("observaciones") || "") || null,
  });
  if (error) throw new Error(error.message);

  revalidatePath("/produccion");
  revalidatePath("/dashboard");
}
