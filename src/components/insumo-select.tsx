"use client";

import { useMemo, useState } from "react";

type Empresa = { id: string; nombre: string };
type Insumo = { id: string; empresa_id: string; nombre: string; unidad: string };

export default function InsumoSelect({
  empresas,
  insumos,
}: {
  empresas: Empresa[];
  insumos: Insumo[];
}) {
  const [empresaId, setEmpresaId] = useState("");
  const filtrados = useMemo(
    () => insumos.filter((i) => i.empresa_id === empresaId),
    [insumos, empresaId]
  );

  return (
    <>
      <div>
        <label className="label">Empresa</label>
        <select
          name="empresa_id"
          required
          className="input"
          value={empresaId}
          onChange={(e) => setEmpresaId(e.target.value)}
        >
          <option value="">Selecciona...</option>
          {empresas.map((e) => (
            <option key={e.id} value={e.id}>{e.nombre}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="label">Insumo</label>
        <select name="insumo_id" required className="input" disabled={!empresaId}>
          <option value="">Selecciona...</option>
          {filtrados.map((i) => (
            <option key={i.id} value={i.id}>{i.nombre} ({i.unidad})</option>
          ))}
        </select>
      </div>
    </>
  );
}
