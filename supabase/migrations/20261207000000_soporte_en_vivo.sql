begin;

create schema if not exists printflow_private;

-- Read trusted metadata directly so granting or revoking access takes effect immediately.
create or replace function printflow_private.es_admin_soporte()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from auth.users as usuario
    where usuario.id = auth.uid()
      and usuario.raw_app_meta_data ->> 'printflow_soporte_admin' = 'true'
  );
$$;

revoke all on function printflow_private.es_admin_soporte() from public, anon, authenticated;
grant usage on schema printflow_private to authenticated;
grant execute on function printflow_private.es_admin_soporte() to authenticated;

create table if not exists public.soporte_mensajes (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references auth.users(id) on delete cascade,
  emisor_id uuid not null default auth.uid(),
  mensaje text not null check (
    char_length(mensaje) <= 2000 and mensaje ~ '[^[:space:]]'
  ),
  created_at timestamptz not null default now()
);

create index if not exists soporte_mensajes_cliente_fecha
  on public.soporte_mensajes (cliente_id, created_at desc, id desc);

alter table public.soporte_mensajes enable row level security;
revoke all on public.soporte_mensajes from public, anon, authenticated;
grant select on public.soporte_mensajes to authenticated;
grant insert (id, cliente_id, mensaje) on public.soporte_mensajes to authenticated;

drop policy if exists soporte_leer on public.soporte_mensajes;
create policy soporte_leer on public.soporte_mensajes
  for select to authenticated using (
    cliente_id = (select auth.uid()) or (select printflow_private.es_admin_soporte())
  );

drop policy if exists soporte_enviar on public.soporte_mensajes;
create policy soporte_enviar on public.soporte_mensajes
  for insert to authenticated with check (
    emisor_id = (select auth.uid()) and (
      cliente_id = (select auth.uid()) or (
        (select printflow_private.es_admin_soporte()) and exists (
          select 1 from public.soporte_mensajes as propio
          where propio.cliente_id = soporte_mensajes.cliente_id
            and propio.emisor_id = propio.cliente_id
        )
      )
    )
  );

create or replace function public.soporte_bandeja()
returns table (
  cliente_id uuid,
  nombre text,
  mensaje text,
  created_at timestamptz,
  por_responder boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select ultimo.cliente_id, coalesce(nullif(perfil.nombre::text, ''), 'Cliente'),
    ultimo.mensaje, ultimo.created_at, ultimo.emisor_id = ultimo.cliente_id
  from (
    select distinct on (m.cliente_id) m.*
    from public.soporte_mensajes as m
    where (select printflow_private.es_admin_soporte())
    order by m.cliente_id, m.created_at desc, m.id desc
  ) as ultimo
  left join public.profiles as perfil on perfil.id = ultimo.cliente_id
  order by (ultimo.emisor_id = ultimo.cliente_id) desc, ultimo.created_at desc, ultimo.cliente_id;
$$;

revoke all on function public.soporte_bandeja() from public, anon, authenticated;
grant execute on function public.soporte_bandeja() to authenticated;

-- Expose the actual permission to the UI without depending on editable profile data.
create or replace function public.soporte_puede_administrar()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select printflow_private.es_admin_soporte();
$$;

revoke all on function public.soporte_puede_administrar() from public, anon, authenticated;
grant execute on function public.soporte_puede_administrar() to authenticated;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'soporte_mensajes'
  ) then
    alter publication supabase_realtime add table public.soporte_mensajes;
  end if;
end;
$$;

commit;

