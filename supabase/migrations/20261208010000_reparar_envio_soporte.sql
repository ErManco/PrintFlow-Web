begin;

alter table public.soporte_mensajes enable row level security;
alter table public.soporte_mensajes
  alter column emisor_id set default auth.uid(),
  alter column created_at set default now();

grant usage on schema printflow_private to authenticated;
grant execute on function printflow_private.es_admin_soporte() to authenticated;
grant select on public.soporte_mensajes to authenticated;
grant insert (id, cliente_id, mensaje) on public.soporte_mensajes to authenticated;

-- Las versiones anteriores de la web envían solo id, cliente_id y mensaje.
-- Antes de evaluar RLS, completa los valores incluso si la API recibió null.
create or replace function printflow_private.completar_mensaje_soporte()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.emisor_id := coalesce(new.emisor_id, auth.uid());
  new.created_at := coalesce(new.created_at, now());
  return new;
end;
$$;

revoke all on function printflow_private.completar_mensaje_soporte() from public, anon, authenticated;

drop trigger if exists completar_mensaje_soporte on public.soporte_mensajes;
create trigger completar_mensaje_soporte
  before insert on public.soporte_mensajes
  for each row execute function printflow_private.completar_mensaje_soporte();

drop policy if exists soporte_leer on public.soporte_mensajes;
create policy soporte_leer on public.soporte_mensajes
  for select to authenticated using (
    cliente_id = (select auth.uid()) or (select printflow_private.es_admin_soporte())
  );

-- La política no puede consultar directamente la misma tabla que protege.
create or replace function printflow_private.puede_responder_soporte(destinatario uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select case when printflow_private.es_admin_soporte() then exists (
    select 1 from public.soporte_mensajes as mensaje
    where mensaje.cliente_id = destinatario
      and mensaje.emisor_id = destinatario
  ) else false end;
$$;

revoke all on function printflow_private.puede_responder_soporte(uuid) from public, anon, authenticated;
grant execute on function printflow_private.puede_responder_soporte(uuid) to authenticated;

drop policy if exists soporte_enviar on public.soporte_mensajes;
create policy soporte_enviar on public.soporte_mensajes
  for insert to authenticated with check (
    emisor_id = (select auth.uid()) and (
      cliente_id = (select auth.uid())
      or printflow_private.puede_responder_soporte(cliente_id)
    )
  );

notify pgrst, 'reload schema';
commit;
