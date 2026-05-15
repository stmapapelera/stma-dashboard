-- ============================================================================
-- Maquila Papel — Schema inicial
-- ============================================================================
-- Multi-tenant por empresa_id. RLS aplica para que:
--   admin  → ve todo
--   bodega → ve todo de operaciones, no toca config
--   cliente → solo ve datos de su propia empresa_id
-- ============================================================================

-- Extensiones
create extension if not exists "uuid-ossp";

-- ============================================================================
-- TABLAS
-- ============================================================================

-- Perfiles (extiende auth.users)
create table profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  email        text not null,
  nombre       text not null,
  rol          text not null check (rol in ('admin','bodega','cliente')),
  empresa_id   uuid,  -- solo para clientes; FK se agrega abajo
  created_at   timestamptz not null default now()
);
create index on profiles(empresa_id);

-- Empresas (clientes de la maquila)
create table empresas (
  id            uuid primary key default uuid_generate_v4(),
  nombre        text not null,
  rut           text unique,
  precio_caja   numeric(12,2) not null default 0,  -- precio por caja para esta empresa
  activa        boolean not null default true,
  created_at    timestamptz not null default now()
);

alter table profiles
  add constraint profiles_empresa_fk
  foreign key (empresa_id) references empresas(id) on delete set null;

-- Marcas (cada marca pertenece a una empresa)
create table marcas (
  id            uuid primary key default uuid_generate_v4(),
  empresa_id    uuid not null references empresas(id) on delete cascade,
  nombre        text not null,
  activa        boolean not null default true,
  created_at    timestamptz not null default now(),
  unique (empresa_id, nombre)
);
create index on marcas(empresa_id);

-- Insumos (también amarrados a empresa: cada cliente trae sus propios insumos)
create table insumos (
  id            uuid primary key default uuid_generate_v4(),
  empresa_id    uuid not null references empresas(id) on delete cascade,
  nombre        text not null,
  unidad        text not null default 'unidad',   -- 'unidad', 'kg', 'rollo', etc.
  tipo          text not null default 'otro' check (tipo in ('bolsa','caja','otro')),
  activo        boolean not null default true,
  created_at    timestamptz not null default now(),
  unique (empresa_id, nombre)
);
create index on insumos(empresa_id);

-- BOM: receta de qué consume cada marca por caja producida
-- Ej: marca "Servilleta Pop" consume 24 bolsas + 1 caja de cartón por cada caja final
create table marca_insumos (
  marca_id              uuid not null references marcas(id) on delete cascade,
  insumo_id             uuid not null references insumos(id) on delete restrict,
  cantidad_por_caja     numeric(12,4) not null check (cantidad_por_caja > 0),
  primary key (marca_id, insumo_id)
);

-- Pedidos
create table pedidos (
  id              uuid primary key default uuid_generate_v4(),
  empresa_id      uuid not null references empresas(id) on delete cascade,
  numero          text not null,
  fecha           date not null default current_date,
  estado          text not null default 'pendiente' check (estado in ('pendiente','en_proceso','completado','cancelado')),
  observaciones   text,
  created_by      uuid references auth.users(id),
  created_at      timestamptz not null default now(),
  unique (empresa_id, numero)
);
create index on pedidos(empresa_id, estado);

create table pedido_items (
  id                      uuid primary key default uuid_generate_v4(),
  pedido_id               uuid not null references pedidos(id) on delete cascade,
  marca_id                uuid not null references marcas(id) on delete restrict,
  cantidad_solicitada     integer not null check (cantidad_solicitada > 0),
  unique (pedido_id, marca_id)
);
create index on pedido_items(pedido_id);
create index on pedido_items(marca_id);

-- Recepciones de insumo (entradas en bodega)
create table recepciones_insumo (
  id              uuid primary key default uuid_generate_v4(),
  empresa_id      uuid not null references empresas(id) on delete cascade,
  insumo_id       uuid not null references insumos(id) on delete restrict,
  cantidad        numeric(12,4) not null check (cantidad > 0),
  fecha           date not null default current_date,
  guia_proveedor  text,
  observaciones   text,
  created_by      uuid references auth.users(id),
  created_at      timestamptz not null default now()
);
create index on recepciones_insumo(empresa_id, fecha);

-- Producción diaria
create table produccion (
  id              uuid primary key default uuid_generate_v4(),
  empresa_id      uuid not null references empresas(id) on delete cascade,
  marca_id        uuid not null references marcas(id) on delete restrict,
  pedido_id       uuid references pedidos(id) on delete set null,
  cantidad_cajas  integer not null check (cantidad_cajas > 0),
  fecha           date not null default current_date,
  observaciones   text,
  created_by      uuid references auth.users(id),
  created_at      timestamptz not null default now()
);
create index on produccion(empresa_id, fecha);
create index on produccion(marca_id);
create index on produccion(pedido_id);

-- Retiros / Guías de despacho
create table retiros (
  id              uuid primary key default uuid_generate_v4(),
  empresa_id      uuid not null references empresas(id) on delete cascade,
  numero_guia     text not null,
  fecha           date not null default current_date,
  observaciones   text,
  created_by      uuid references auth.users(id),
  created_at      timestamptz not null default now(),
  unique (empresa_id, numero_guia)
);
create index on retiros(empresa_id, fecha);

create table retiro_items (
  id                uuid primary key default uuid_generate_v4(),
  retiro_id         uuid not null references retiros(id) on delete cascade,
  marca_id          uuid not null references marcas(id) on delete restrict,
  cantidad_cajas    integer not null check (cantidad_cajas > 0),
  unique (retiro_id, marca_id)
);
create index on retiro_items(retiro_id);

-- Ledger central de movimientos de insumo
-- + (entrada) cuando hay recepción
-- - (salida) cuando hay producción que consume el insumo según receta
create table movimientos_insumo (
  id              uuid primary key default uuid_generate_v4(),
  empresa_id      uuid not null references empresas(id) on delete cascade,
  insumo_id       uuid not null references insumos(id) on delete restrict,
  cantidad        numeric(12,4) not null,    -- positivo entrada, negativo salida
  tipo            text not null check (tipo in ('recepcion','produccion','ajuste')),
  referencia_id   uuid,                       -- id de recepcion o produccion
  fecha           date not null default current_date,
  created_at      timestamptz not null default now()
);
create index on movimientos_insumo(empresa_id, insumo_id);
create index on movimientos_insumo(referencia_id);

-- ============================================================================
-- VISTA DE STOCK
-- ============================================================================
create or replace view stock_insumos as
select
  i.id              as insumo_id,
  i.empresa_id,
  i.nombre,
  i.unidad,
  i.tipo,
  coalesce(sum(m.cantidad), 0) as stock_actual
from insumos i
left join movimientos_insumo m on m.insumo_id = i.id
where i.activo = true
group by i.id, i.empresa_id, i.nombre, i.unidad, i.tipo;

-- Vista de avance de pedidos
create or replace view pedidos_avance as
select
  p.id                                         as pedido_id,
  p.empresa_id,
  p.numero,
  p.fecha,
  p.estado,
  pi.marca_id,
  m.nombre                                     as marca_nombre,
  pi.cantidad_solicitada,
  coalesce(sum(pr.cantidad_cajas), 0)::int     as cantidad_producida,
  greatest(pi.cantidad_solicitada - coalesce(sum(pr.cantidad_cajas), 0), 0)::int as faltante
from pedidos p
join pedido_items pi on pi.pedido_id = p.id
join marcas m on m.id = pi.marca_id
left join produccion pr on pr.pedido_id = p.id and pr.marca_id = pi.marca_id
group by p.id, p.empresa_id, p.numero, p.fecha, p.estado, pi.marca_id, m.nombre, pi.cantidad_solicitada;

-- ============================================================================
-- HELPERS DE AUTH (SECURITY DEFINER para no invocar RLS en sí mismas)
-- ============================================================================

create or replace function current_rol()
returns text language sql stable security definer set search_path = public as $$
  select rol from profiles where id = auth.uid();
$$;

create or replace function current_empresa_id()
returns uuid language sql stable security definer set search_path = public as $$
  select empresa_id from profiles where id = auth.uid();
$$;

create or replace function is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select rol = 'admin' from profiles where id = auth.uid()), false);
$$;

create or replace function is_staff()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select rol in ('admin','bodega') from profiles where id = auth.uid()), false);
$$;

-- ============================================================================
-- TRIGGER: crear profile cuando se crea un usuario en auth.users
-- El admin debe pasar metadata { nombre, rol, empresa_id } al crear el user.
-- ============================================================================

create or replace function handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, email, nombre, rol, empresa_id)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'nombre', new.email),
    coalesce(new.raw_user_meta_data->>'rol', 'cliente'),
    nullif(new.raw_user_meta_data->>'empresa_id','')::uuid
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function handle_new_user();

-- ============================================================================
-- RPC: registrar producción con descuento automático de stock
-- ============================================================================
create or replace function registrar_produccion(
  p_empresa_id    uuid,
  p_marca_id      uuid,
  p_cantidad      integer,
  p_fecha         date default current_date,
  p_pedido_id     uuid default null,
  p_observaciones text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_produccion_id uuid;
  v_user_id uuid := auth.uid();
  rec record;
begin
  -- Validar permisos: admin o bodega
  if not is_staff() then
    raise exception 'No autorizado';
  end if;

  -- Validar que la marca pertenece a la empresa
  if not exists (select 1 from marcas where id = p_marca_id and empresa_id = p_empresa_id) then
    raise exception 'La marca no pertenece a la empresa';
  end if;

  -- Insertar producción
  insert into produccion (empresa_id, marca_id, pedido_id, cantidad_cajas, fecha, observaciones, created_by)
  values (p_empresa_id, p_marca_id, p_pedido_id, p_cantidad, p_fecha, p_observaciones, v_user_id)
  returning id into v_produccion_id;

  -- Generar movimientos de insumo negativos según receta (marca_insumos)
  for rec in
    select mi.insumo_id, mi.cantidad_por_caja
    from marca_insumos mi
    where mi.marca_id = p_marca_id
  loop
    insert into movimientos_insumo (empresa_id, insumo_id, cantidad, tipo, referencia_id, fecha)
    values (
      p_empresa_id,
      rec.insumo_id,
      -1 * rec.cantidad_por_caja * p_cantidad,
      'produccion',
      v_produccion_id,
      p_fecha
    );
  end loop;

  return v_produccion_id;
end;
$$;

-- ============================================================================
-- RPC: registrar recepción de insumo (entrada al ledger)
-- ============================================================================
create or replace function registrar_recepcion(
  p_empresa_id    uuid,
  p_insumo_id     uuid,
  p_cantidad      numeric,
  p_fecha         date default current_date,
  p_guia          text default null,
  p_observaciones text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
  v_user_id uuid := auth.uid();
begin
  if not is_staff() then
    raise exception 'No autorizado';
  end if;

  if not exists (select 1 from insumos where id = p_insumo_id and empresa_id = p_empresa_id) then
    raise exception 'El insumo no pertenece a la empresa';
  end if;

  insert into recepciones_insumo (empresa_id, insumo_id, cantidad, fecha, guia_proveedor, observaciones, created_by)
  values (p_empresa_id, p_insumo_id, p_cantidad, p_fecha, p_guia, p_observaciones, v_user_id)
  returning id into v_id;

  insert into movimientos_insumo (empresa_id, insumo_id, cantidad, tipo, referencia_id, fecha)
  values (p_empresa_id, p_insumo_id, p_cantidad, 'recepcion', v_id, p_fecha);

  return v_id;
end;
$$;

-- ============================================================================
-- ROW LEVEL SECURITY
-- ============================================================================

alter table profiles            enable row level security;
alter table empresas            enable row level security;
alter table marcas              enable row level security;
alter table insumos             enable row level security;
alter table marca_insumos       enable row level security;
alter table pedidos             enable row level security;
alter table pedido_items        enable row level security;
alter table recepciones_insumo  enable row level security;
alter table produccion          enable row level security;
alter table retiros             enable row level security;
alter table retiro_items        enable row level security;
alter table movimientos_insumo  enable row level security;

-- PROFILES
create policy profiles_self_read on profiles for select using (id = auth.uid() or is_admin());
create policy profiles_admin_all on profiles for all using (is_admin()) with check (is_admin());

-- EMPRESAS
create policy empresas_read on empresas for select using (
  is_staff() or id = current_empresa_id()
);
create policy empresas_admin_write on empresas for all using (is_admin()) with check (is_admin());

-- MARCAS
create policy marcas_read on marcas for select using (
  is_staff() or empresa_id = current_empresa_id()
);
create policy marcas_admin_write on marcas for all using (is_admin()) with check (is_admin());

-- INSUMOS
create policy insumos_read on insumos for select using (
  is_staff() or empresa_id = current_empresa_id()
);
create policy insumos_admin_write on insumos for all using (is_admin()) with check (is_admin());

-- MARCA_INSUMOS (BOM)
create policy marca_insumos_read on marca_insumos for select using (
  is_staff() or exists (
    select 1 from marcas m where m.id = marca_id and m.empresa_id = current_empresa_id()
  )
);
create policy marca_insumos_admin_write on marca_insumos for all using (is_admin()) with check (is_admin());

-- PEDIDOS
create policy pedidos_read on pedidos for select using (
  is_staff() or empresa_id = current_empresa_id()
);
create policy pedidos_admin_write on pedidos for all using (is_admin()) with check (is_admin());

create policy pedido_items_read on pedido_items for select using (
  exists (
    select 1 from pedidos p
    where p.id = pedido_id and (is_staff() or p.empresa_id = current_empresa_id())
  )
);
create policy pedido_items_admin_write on pedido_items for all using (is_admin()) with check (is_admin());

-- RECEPCIONES (lectura para staff y cliente dueño; escritura staff)
create policy recepciones_read on recepciones_insumo for select using (
  is_staff() or empresa_id = current_empresa_id()
);
create policy recepciones_staff_write on recepciones_insumo for insert with check (is_staff());
create policy recepciones_admin_modify on recepciones_insumo for update using (is_admin()) with check (is_admin());
create policy recepciones_admin_delete on recepciones_insumo for delete using (is_admin());

-- PRODUCCIÓN (lectura staff + cliente dueño; escritura staff)
create policy produccion_read on produccion for select using (
  is_staff() or empresa_id = current_empresa_id()
);
create policy produccion_staff_write on produccion for insert with check (is_staff());
create policy produccion_admin_modify on produccion for update using (is_admin()) with check (is_admin());
create policy produccion_admin_delete on produccion for delete using (is_admin());

-- RETIROS
create policy retiros_read on retiros for select using (
  is_staff() or empresa_id = current_empresa_id()
);
create policy retiros_staff_write on retiros for insert with check (is_staff());
create policy retiros_admin_modify on retiros for update using (is_admin()) with check (is_admin());
create policy retiros_admin_delete on retiros for delete using (is_admin());

create policy retiro_items_read on retiro_items for select using (
  exists (
    select 1 from retiros r
    where r.id = retiro_id and (is_staff() or r.empresa_id = current_empresa_id())
  )
);
create policy retiro_items_staff_write on retiro_items for insert with check (is_staff());
create policy retiro_items_admin_modify on retiro_items for update using (is_admin()) with check (is_admin());
create policy retiro_items_admin_delete on retiro_items for delete using (is_admin());

-- MOVIMIENTOS DE INSUMO (lectura igual; escritura: solo desde RPCs security definer)
create policy movimientos_read on movimientos_insumo for select using (
  is_staff() or empresa_id = current_empresa_id()
);
-- intencionalmente sin políticas de insert/update/delete para usuarios normales
-- los inserts vienen desde funciones SECURITY DEFINER (registrar_recepcion / registrar_produccion)

-- ============================================================================
-- GRANTS para vistas y RPCs
-- ============================================================================
grant select on stock_insumos to authenticated;
grant select on pedidos_avance to authenticated;
grant execute on function registrar_produccion(uuid, uuid, integer, date, uuid, text) to authenticated;
grant execute on function registrar_recepcion(uuid, uuid, numeric, date, text, text) to authenticated;
grant execute on function current_rol() to authenticated;
grant execute on function current_empresa_id() to authenticated;
grant execute on function is_admin() to authenticated;
grant execute on function is_staff() to authenticated;
