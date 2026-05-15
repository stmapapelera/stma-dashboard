export type Rol = "admin" | "bodega" | "cliente";

export type Profile = {
  id: string;
  email: string;
  nombre: string;
  rol: Rol;
  empresa_id: string | null;
};

export type Empresa = {
  id: string;
  nombre: string;
  rut: string | null;
  precio_caja: number;
  activa: boolean;
};

export type Marca = {
  id: string;
  empresa_id: string;
  nombre: string;
  activa: boolean;
};

export type Insumo = {
  id: string;
  empresa_id: string;
  nombre: string;
  unidad: string;
  tipo: "bolsa" | "caja" | "otro";
  activo: boolean;
};

export type StockRow = {
  insumo_id: string;
  empresa_id: string;
  nombre: string;
  unidad: string;
  tipo: string;
  stock_actual: number;
};
