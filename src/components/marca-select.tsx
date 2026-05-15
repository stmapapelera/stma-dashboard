"use client";

import { useMemo, useState } from "react";

type Empresa = { id: string; nombre: string };
type Marca = { id: string; empresa_id: string; nombre: string };

export default function MarcaSelect({
  empresas,
  marcas,
}: {
  empresas: Empresa[];
  marcas: Marca[];
}) {
  const [empresaId, setEmpresaId] = useState("");
  const filtradas = useMemo(
    () => marcas.filter((m) => m.empresa_id === empresaId),
    [marcas, empresaId]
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
        <label className="label">Marca</label>
        <select name="marca_id" required className="input" disabled={!empresaId}>
          <option value="">Selecciona...</option>
          {filtradas.map((m) => (
            <option key={m.id} value={m.id}>{m.nombre}</option>
          ))}
        </select>
      </div>
    </>
  );
}
