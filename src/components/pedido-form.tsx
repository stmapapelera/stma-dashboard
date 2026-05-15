"use client";

import { useMemo, useState } from "react";
import { crearPedido } from "@/app/actions/pedidos";

type Empresa = { id: string; nombre: string };
type Marca = { id: string; empresa_id: string; nombre: string };

export default function PedidoForm({
  empresas,
  marcas,
}: {
  empresas: Empresa[];
  marcas: Marca[];
}) {
  const [empresaId, setEmpresaId] = useState("");
  const [rows, setRows] = useState<number[]>([0]);

  const marcasFiltradas = useMemo(
    () => marcas.filter((m) => m.empresa_id === empresaId),
    [marcas, empresaId]
  );

  return (
    <div className="card">
      <div className="card-header"><h2 className="font-medium">Nuevo pedido</h2></div>
      <form action={crearPedido} className="card-body space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div>
            <label className="label">Empresa</label>
            <select
              name="empresa_id"
              required
              className="input"
              value={empresaId}
              onChange={(e) => {
                setEmpresaId(e.target.value);
                setRows([0]);
              }}
            >
              <option value="">Selecciona...</option>
              {empresas.map((e) => (
                <option key={e.id} value={e.id}>{e.nombre}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">N° pedido</label>
            <input name="numero" required className="input" />
          </div>
          <div>
            <label className="label">Fecha</label>
            <input name="fecha" type="date" defaultValue={new Date().toISOString().slice(0, 10)} className="input" />
          </div>
          <div>
            <label className="label">Observaciones</label>
            <input name="observaciones" className="input" />
          </div>
        </div>

        <div>
          <label className="label">Items</label>
          <div className="space-y-2">
            {rows.map((idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2">
                <select name={`marca_id_${idx}`} className="input col-span-8" disabled={!empresaId}>
                  <option value="">Selecciona marca...</option>
                  {marcasFiltradas.map((m) => (
                    <option key={m.id} value={m.id}>{m.nombre}</option>
                  ))}
                </select>
                <input
                  name={`cantidad_${idx}`}
                  type="number"
                  min="1"
                  step="1"
                  placeholder="cajas"
                  className="input col-span-3"
                />
                <button
                  type="button"
                  className="btn-secondary col-span-1"
                  onClick={() => setRows((r) => r.filter((x) => x !== idx))}
                  disabled={rows.length === 1}
                >
                  ×
                </button>
              </div>
            ))}
          </div>
          <button
            type="button"
            className="btn-secondary mt-2 text-xs"
            onClick={() => setRows((r) => [...r, (r.at(-1) ?? 0) + 1])}
          >
            + Agregar marca
          </button>
        </div>

        <button type="submit" className="btn-primary">Crear pedido</button>
      </form>
    </div>
  );
}
