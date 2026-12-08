begin;

create table if not exists public.alertas_admin (
  id bigint generated always as identity primary key,
  tipo text not null check (tipo in ('cotizacion', 'soporte')),
  evento text not null,
  destino text not null,
  created_at timestamptz not null default now(),
  unique (tipo, evento)
);

create table if not exists public.alertas_admin_leidas (
  usuario_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  alerta_id bigint not null references public.alertas_admin(id) on delete cascade,
  primary key (usuario_id, alerta_id)
);

alter table public.alertas_admin enable row level security;
alter table public.alertas_admin_leidas enable row level security;
revoke all on public.alertas_admin, public.alertas_admin_leidas from public, anon, authenticated;
grant select on public.alertas_admin, public.alertas_admin_leidas to authenticated;
grant insert (alerta_id) on public.alertas_admin_leidas to authenticated;

drop policy if exists alertas_admin_select on public.alertas_admin;
create policy alertas_admin_select on public.alertas_admin for select to authenticated
  using ((select printflow_private.es_admin_soporte()));

drop policy if exists alertas_leidas_select on public.alertas_admin_leidas;
create policy alertas_leidas_select on public.alertas_admin_leidas for select to authenticated
  using (usuario_id = (select auth.uid()) and (select printflow_private.es_admin_soporte()));

drop policy if exists alertas_leidas_insert on public.alertas_admin_leidas;
create policy alertas_leidas_insert on public.alertas_admin_leidas for insert to authenticated
  with check (usuario_id = (select auth.uid()) and (select printflow_private.es_admin_soporte()));

create or replace function public.alertas_admin_bandeja()
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  with recientes as (
    select a.id, a.tipo, a.destino, a.created_at, l.alerta_id is not null as leida
    from public.alertas_admin a
    left join public.alertas_admin_leidas l on l.alerta_id = a.id and l.usuario_id = (select auth.uid())
    order by leida, a.id desc
    limit 30
  )
  select jsonb_build_object(
    'habilitada', printflow_private.es_admin_soporte(),
    'sin_leer', (
      select count(*) from public.alertas_admin a
      where not exists (
        select 1 from public.alertas_admin_leidas l
        where l.usuario_id = (select auth.uid()) and l.alerta_id = a.id
      )
    ),
    'alertas', coalesce((select jsonb_agg(r order by r.leida, r.id desc) from recientes r), '[]'::jsonb)
  );
$$;

create or replace function public.alertas_admin_marcar(ids bigint[])
returns void
language sql
security invoker
set search_path = ''
as $$
  insert into public.alertas_admin_leidas (alerta_id)
  select a.id from public.alertas_admin a where a.id = any(ids)
  on conflict do nothing;
$$;

revoke all on function public.alertas_admin_bandeja(), public.alertas_admin_marcar(bigint[]) from public, anon, authenticated;
grant execute on function public.alertas_admin_bandeja(), public.alertas_admin_marcar(bigint[]) to authenticated;

create or replace function printflow_private.alertar_cotizacion()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.alertas_admin (tipo, evento, destino)
  select 'cotizacion', p.id::text, p.id::text
  from public.pedidos p
  where p.id = new.pedido_id and p.pago_estado = 'revision_cotizacion'
    and new.es_personalizado is true
  on conflict (tipo, evento) do nothing;
  return new;
end;
$$;

create or replace function printflow_private.alertar_soporte()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.emisor_id = new.cliente_id then
    insert into public.alertas_admin (tipo, evento, destino)
    values ('soporte', new.id::text, new.cliente_id::text)
    on conflict (tipo, evento) do nothing;
  end if;
  return new;
end;
$$;

revoke all on function printflow_private.alertar_cotizacion(), printflow_private.alertar_soporte()
  from public, anon, authenticated;

drop trigger if exists emitir_alerta_cotizacion on public.pedido_items;
create trigger emitir_alerta_cotizacion after insert on public.pedido_items
  for each row execute function printflow_private.alertar_cotizacion();

drop trigger if exists emitir_alerta_soporte on public.soporte_mensajes;
create trigger emitir_alerta_soporte after insert on public.soporte_mensajes
  for each row execute function printflow_private.alertar_soporte();

do $$
begin
  if not exists (
    select 1 from pg_catalog.pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'alertas_admin'
  ) then
    alter publication supabase_realtime add table public.alertas_admin;
  end if;
end;
$$;

commit;
