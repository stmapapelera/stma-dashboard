# STMA - Lunch — Sistema de gestión

Sistema interno para gestión de maquila de papel (servilletas lunch). Multi-tenant por empresa cliente, con tres roles: admin, bodega y cliente.

Stack: **Next.js 14 (App Router) · Supabase (Postgres + Auth + RLS) · Tailwind · Vercel**.

---

## 1. Setup de Supabase

### 1.1 Crear proyecto

1. Crea un proyecto en [supabase.com](https://supabase.com).
2. En **Project Settings → API**, copia:
   - `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon public` → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` → `SUPABASE_SERVICE_ROLE_KEY` ⚠️ secret, solo en servidor

### 1.2 Correr la migración

En **SQL Editor** de Supabase, pega y ejecuta el contenido de `supabase/migrations/0001_init.sql`. Esto crea:

- Tablas: `profiles`, `empresas`, `marcas`, `insumos`, `marca_insumos` (BOM), `recepciones_insumo`, `produccion`, `retiros`, `retiro_items`, `pedidos`, `pedido_items`, `movimientos_insumo`.
- Vistas: `stock_insumos`, `pedidos_avance`.
- RPCs: `registrar_recepcion`, `registrar_produccion` (descuenta stock automáticamente).
- Trigger en `auth.users` para crear `profiles` con metadata.
- RLS en todas las tablas: admin ve todo, bodega ve operaciones, cliente solo ve su `empresa_id`.

### 1.3 Crear el primer usuario admin

Como aún no tienes admin para crear otros usuarios, créate tú mismo desde el dashboard de Supabase:

1. **Authentication → Users → Add user**
2. Email + password
3. En **User Metadata** (raw JSON):
   ```json
   { "nombre": "Thomas", "rol": "admin" }
   ```
4. Confirma el email (puedes desactivar email confirm en Auth settings para desarrollo).

El trigger `handle_new_user` crea automáticamente el registro en `profiles` con `rol = admin`.

Desde ahí, ya puedes ingresar al sistema y crear el resto de usuarios (Paola con rol `bodega`, clientes con rol `cliente` ligados a su empresa) desde **/clientes**.

---

## 2. Setup local

```bash
cp .env.example .env.local
# llena las 3 variables

npm install
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000).

---

## 3. Deploy a Vercel

1. Push del repo a GitHub.
2. En Vercel: **New Project → Import**.
3. Agrega las 3 variables de entorno en **Settings → Environment Variables**.
4. Deploy. Vercel detecta Next.js automáticamente.

---

## 4. Arquitectura

### 4.1 Multi-tenant vía RLS

Toda tabla que contiene datos por cliente tiene `empresa_id`. Las políticas RLS hacen el filtrado:

```sql
-- Ejemplo: pedidos
create policy pedidos_read on pedidos for select using (
  is_staff() or empresa_id = current_empresa_id()
);
```

Esto significa que **no necesitas filtrar manualmente por empresa_id en el cliente** — Supabase lo hace en la DB. Si el cliente Kristel (empresa Tecnopapel) consulta `SELECT * FROM pedidos`, solo ve los suyos.

### 4.2 Roles y permisos

| Rol | Lectura | Escritura |
|-----|---------|-----------|
| `admin` | todo | todo |
| `bodega` | todo | recepciones, producción, retiros |
| `cliente` | solo su `empresa_id` | nada |

Las funciones `is_admin()`, `is_staff()` y `current_empresa_id()` viven en la DB como `SECURITY DEFINER`, así pueden consultar `profiles` sin entrar en loops de RLS.

### 4.3 Descuento automático de stock

Cuando Paola registra una producción, **no llamamos al insert directo**. Llamamos al RPC `registrar_produccion(...)` que es `SECURITY DEFINER` y dentro de una transacción:

1. Inserta el registro en `produccion`.
2. Itera sobre la receta (`marca_insumos`) de esa marca.
3. Por cada insumo, inserta un movimiento negativo en `movimientos_insumo` con `cantidad = -receta * cajas_producidas`.

Análogo para `registrar_recepcion`: inserta en `recepciones_insumo` + movimiento positivo en el ledger.

El **stock actual** se calcula desde la vista `stock_insumos`:

```sql
select empresa_id, insumo_id, sum(cantidad) as stock_actual
from movimientos_insumo
group by empresa_id, insumo_id;
```

Esto te da auditoría completa: cada cambio de stock tiene su origen (`tipo` + `referencia_id`).

### 4.4 BOM por marca

Cada marca tiene una receta (`marca_insumos`):

```
Marca "Servilleta Pop" (Tecnopapel)
├─ Bolsa Pop:  24 unidades por caja
└─ Caja Pop:    1 unidad por caja
```

Configurable desde **/marcas/[id]**. Si una marca no tiene receta, la producción se registra pero no descuenta nada.

### 4.5 Avance de pedidos

La vista `pedidos_avance` agrupa producción por pedido y marca:

```
Pedido #45 (Tecnopapel) — 6000 cajas
├─ Marca A: 1000 solicitadas → 1000 producidas (✓)
├─ Marca B: 2000 solicitadas → 1400 producidas (faltan 600)
└─ Marca C: 3000 solicitadas →    0 producidas (faltan 3000)
```

Al registrar producción puedes (opcionalmente) asociarla a un `pedido_id`. La barra de progreso en **/pedidos** se actualiza solo.

---

## 5. Estructura del código

```
supabase/migrations/0001_init.sql   ← schema + RLS + RPCs (LEER PRIMERO)

src/
├── middleware.ts                   ← protege rutas, refresca sesión
├── app/
│   ├── layout.tsx
│   ├── page.tsx                    ← redirect según rol
│   ├── login/page.tsx
│   ├── auth/signout/route.ts
│   │
│   ├── (app)/                      ← rutas para admin + bodega
│   │   ├── layout.tsx              ← requireRol(['admin','bodega'])
│   │   ├── dashboard/page.tsx
│   │   ├── empresas/page.tsx
│   │   ├── clientes/page.tsx       ← crear usuarios
│   │   ├── marcas/page.tsx
│   │   ├── marcas/[id]/page.tsx    ← editar receta (BOM)
│   │   ├── insumos/page.tsx
│   │   ├── recepciones/page.tsx
│   │   ├── produccion/page.tsx
│   │   ├── pedidos/page.tsx
│   │   ├── retiros/page.tsx
│   │   └── reportes/page.tsx
│   │
│   ├── cliente/                    ← rutas para clientes
│   │   ├── layout.tsx              ← requireRol(['cliente'])
│   │   ├── dashboard/page.tsx
│   │   ├── insumos/page.tsx
│   │   └── pedidos/page.tsx
│   │
│   └── actions/                    ← server actions (mutaciones)
│       ├── empresas.ts
│       ├── clientes.ts             ← usa service_role
│       ├── marcas.ts
│       ├── insumos.ts
│       ├── recepciones.ts          ← llama RPC
│       ├── produccion.ts           ← llama RPC
│       ├── pedidos.ts
│       └── retiros.ts
│
├── components/
│   ├── sidebar.tsx
│   ├── insumo-select.tsx           ← cascading empresa→insumo
│   ├── marca-select.tsx            ← cascading empresa→marca
│   ├── pedido-form.tsx             ← items dinámicos
│   └── retiro-form.tsx             ← items dinámicos
│
└── lib/
    ├── auth.ts                     ← requireRol() helper
    ├── types.ts
    └── supabase/
        ├── client.ts               ← browser
        ├── server.ts               ← server components / actions
        ├── admin.ts                ← service_role (auth.admin)
        └── middleware.ts
```

---

## 6. Flujo de uso

### Setup inicial (Thomas)

1. Login con tu usuario admin.
2. **/empresas** → crear Tecnopapel ($2.600), Gomex ($2.600), Vega ($2.500).
3. **/clientes** → crear usuario para Paola (rol `bodega`) y un usuario por cliente (rol `cliente`, asociado a su empresa).
4. **/marcas** → crear las marcas de cada empresa.
5. **/insumos** → crear los insumos (bolsa de marca A, caja de marca A, etc.) por empresa.
6. **/marcas/[id]** → definir la receta de cada marca (cuántas bolsas + cajas por caja producida).

### Día a día (Paola)

1. **/recepciones** → registra insumos que llegan. Selecciona empresa, insumo, cantidad. El stock sube.
2. **/produccion** → ingresa producción diaria (empresa, marca, cantidad). El stock baja automáticamente según la receta.
3. **/retiros** → registra guías de despacho con las cajas que salen.

### Día a día (Cliente)

1. **/cliente/dashboard** → ve cuántas cajas se le han producido en el mes y por marca.
2. **/cliente/insumos** → ve stock actual y recepciones recientes.
3. **/cliente/pedidos** → ve avance de cada pedido y guías de despacho.

### Reportes (Thomas)

**/reportes** → selecciona rango de fechas y obtiene facturación por cliente: `cajas_producidas × precio_caja`.

---

## 7. Roadmap — extensiones sugeridas

Sigue el mismo patrón (`page.tsx` + `action.ts` + RLS):

- [ ] **Edición** de empresas/marcas/insumos (hoy solo crear y eliminar).
- [ ] **Exportar reporte a PDF/Excel** — usa `@react-pdf/renderer` o `xlsx`.
- [ ] **Guías de despacho con PDF** — generar PDF del retiro con datos del cliente.
- [ ] **Alertas de stock bajo** — cron job en Supabase + Resend/Twilio.
- [ ] **Audit log** — ya tienes `created_by` en cada tabla; falta una vista.
- [ ] **Productos** distintos a "caja lunch" — agregar tabla `productos` y FK desde `marca_insumos`, `produccion`, `retiro_items`.
- [ ] **Insumos sin empresa** (compartidos) — agregar `empresa_id NULL` + ajustar RLS.
- [ ] **Edición de items de pedido** — hoy creas el pedido completo, no se editan ítems después.
- [ ] **Inventario de producto terminado** — falta el ledger de cajas (produccion +, retiros -).

### Inventario de producto terminado

Una omisión consciente del MVP: hoy registras producción y retiros pero no calculas "stock de cajas terminadas". Si lo quieres, replica el patrón del `movimientos_insumo`:

```sql
create table movimientos_producto (
  id uuid primary key default uuid_generate_v4(),
  empresa_id uuid not null,
  marca_id uuid not null,
  cantidad integer not null,  -- + producción, - retiro
  tipo text not null check (tipo in ('produccion','retiro','ajuste')),
  referencia_id uuid,
  fecha date not null,
  ...
);
```

Y agregas inserts en los RPCs `registrar_produccion` (+) y un nuevo `registrar_retiro` (-).

---

## 8. Notas técnicas

- **Service role**: solo usado en `actions/clientes.ts` para crear usuarios (`auth.admin.createUser`). Nunca lo expongas al cliente.
- **Auth + cookies**: el middleware refresca la sesión en cada request. No lo quites o las sesiones expiran al navegar.
- **RLS bypass**: las RPCs `registrar_*` son `SECURITY DEFINER`, así pueden insertar en `movimientos_insumo` (que no tiene política de insert para usuarios normales). Esto garantiza que el ledger solo se modifica via los RPCs.
- **Server actions con `formData`**: usé `formData` plain en vez de Zod por simplicidad. Si quieres validación robusta, agrega Zod schemas en cada action.
- **Recálculo de stock**: la vista `stock_insumos` se computa en cada query. Si el volumen crece mucho, conviertela en materialized view + refresh por trigger.
