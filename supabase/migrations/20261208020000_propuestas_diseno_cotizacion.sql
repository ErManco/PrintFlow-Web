begin;

alter table public.chat_mensajes add column if not exists propuesta_diseno_path text;

create or replace function printflow_private.validar_propuesta_diseno()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' then
    if old.propuesta_diseno_path is not null or new.propuesta_diseno_path is not null then
      raise exception 'Las propuestas enviadas no se pueden editar.';
    end if;
    return new;
  end if;

  if new.propuesta_diseno_path is null then
    return new;
  end if;

  if new.emisor_id is distinct from auth.uid() or not exists (
    select 1 from public.profiles where id = auth.uid() and role = 'admin'
  ) then
    raise exception 'Solo el administrador puede enviar propuestas de diseño.';
  end if;

  perform 1
  from public.pedidos
  where id = new.pedido_id and estado <> 'Cancelado'
    and pago_estado in ('revision_cotizacion', 'cotizacion_enviada')
  for update;
  if not found then
    raise exception 'La cotización ya no admite propuestas de diseño.';
  end if;

  if new.propuesta_diseno_path !~ ('^chat/' || new.pedido_id || '/[a-f0-9-]+[.](png|jpg|webp)$')
    or not exists (
      select 1 from storage.objects
      where bucket_id = 'chat_imagenes' and name = new.propuesta_diseno_path
        and owner_id = auth.uid()::text
    )
    or not exists (
      select 1 from public.pedido_items where pedido_id = new.pedido_id and es_personalizado
    )
  then
    raise exception 'La imagen de la propuesta no es válida para esta cotización.';
  end if;

  return new;
end;
$$;

revoke all on function printflow_private.validar_propuesta_diseno() from public, anon, authenticated;

drop trigger if exists validar_propuesta_diseno on public.chat_mensajes;
create trigger validar_propuesta_diseno
before insert or update on public.chat_mensajes
for each row execute function printflow_private.validar_propuesta_diseno();

create or replace function public.aceptar_propuesta_diseno(p_pedido_id bigint, p_mensaje_id bigint)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  propuesta_path text;
  item_id public.pedido_items.id%type;
  diseno_vigente text;
begin
  perform 1
  from public.pedidos
  where id = p_pedido_id and cliente_id = auth.uid() and estado <> 'Cancelado'
    and pago_estado in ('revision_cotizacion', 'cotizacion_enviada')
  for update;
  if not found then
    raise exception 'Esta cotización ya no admite cambios de diseño.';
  end if;

  select propuesta_diseno_path into propuesta_path
  from public.chat_mensajes
  where id = p_mensaje_id and pedido_id = p_pedido_id
    and propuesta_diseno_path is not null;
  if not found then
    raise exception 'No se encontró la propuesta de diseño.';
  end if;

  select id, configuracion ->> 'propuestaDisenoPath' into item_id, diseno_vigente
  from public.pedido_items
  where pedido_id = p_pedido_id and es_personalizado
  order by id
  limit 1
  for update;
  if not found then
    raise exception 'La cotización no tiene un artículo personalizado.';
  end if;

  if diseno_vigente is distinct from propuesta_path then
    update public.pedido_items
    set configuracion = coalesce(nullif(configuracion::jsonb, 'null'::jsonb), '{}'::jsonb)
      || jsonb_build_object('propuestaDisenoPath', propuesta_path)
    where id = item_id;

    insert into public.chat_mensajes (pedido_id, emisor_id, mensaje)
    values (p_pedido_id, auth.uid(), 'El cliente actualizó el diseño vigente de la cotización.');
  end if;

  return propuesta_path;
end;
$$;

revoke all on function public.aceptar_propuesta_diseno(bigint, bigint) from public, anon, authenticated;
grant execute on function public.aceptar_propuesta_diseno(bigint, bigint) to authenticated;

commit;
