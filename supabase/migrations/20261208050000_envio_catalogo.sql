begin;

alter table public.pedidos add column destino_envio jsonb;

create function public.solicitar_envio_catalogo(p_destino jsonb, p_articulos jsonb)
returns bigint
language plpgsql
set search_path = ''
as $$
declare
  nuevo_pedido_id bigint;
  articulo record;
begin
  if auth.uid() is null then
    raise exception 'Inicia sesión para cotizar el envío.';
  end if;

  if jsonb_typeof(p_destino) is distinct from 'object'
    or coalesce(p_destino ->> 'codigoPostalEnvio', '') !~ '^[0-9]{5}$'
    or length(coalesce(p_destino ->> 'direccionEnvio', '')) > 250
    or length(coalesce(p_destino ->> 'ubicacionEnvio', '')) > 2048
  then
    raise exception 'Revisa el destino de envío.';
  end if;

  if jsonb_typeof(p_articulos) is distinct from 'array' then
    raise exception 'El carrito está vacío.';
  end if;
  if jsonb_array_length(p_articulos) = 0 then
    raise exception 'El carrito está vacío.';
  end if;

  insert into public.pedidos (cliente_id, total, estado, pago_estado, pago_metodo, destino_envio)
  values (auth.uid(), 0, 'esperando_pago', 'revision_cotizacion', 'cotizacion', p_destino)
  returning id into nuevo_pedido_id;

  for articulo in
    select i.*, p.titulo, p.precio
    from jsonb_to_recordset(p_articulos) as i(producto_id bigint, cantidad integer, talla text, color text)
    left join public.productos p on p.id = i.producto_id and p.activo is true
  loop
    if articulo.precio is null or articulo.precio <= 0 or coalesce(articulo.cantidad, 0) < 1 then
      raise exception 'Revisa los artículos y las cantidades del carrito.';
    end if;
    insert into public.pedido_items (pedido_id, producto_id, titulo, precio, cantidad, talla, color, es_personalizado)
    values (nuevo_pedido_id, articulo.producto_id, articulo.titulo, articulo.precio, articulo.cantidad,
      articulo.talla, articulo.color, false);
  end loop;

  return nuevo_pedido_id;
end;
$$;

revoke all on function public.solicitar_envio_catalogo(jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.solicitar_envio_catalogo(jsonb, jsonb) to authenticated;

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
    and (new.es_personalizado is true or p.destino_envio is not null)
  on conflict (tipo, evento) do nothing;
  return new;
end;
$$;

create or replace function public.enviar_cotizacion_con_envio(
  p_pedido_id bigint,
  p_subtotal numeric,
  p_envio numeric,
  p_fuente text,
  p_servicio text
)
returns numeric
language plpgsql
security definer
set search_path = ''
as $$
declare
  total_cotizado numeric;
  es_catalogo boolean;
begin
  if not exists (select 1 from public.profiles where id = auth.uid() and role = 'admin') then
    raise exception 'Solo el administrador puede cotizar el envío.';
  end if;

  if p_subtotal is null or p_subtotal <= 0 or p_subtotal >= 10000000000
    or p_envio is null or p_envio < 0 or p_envio >= 10000000000
    or p_subtotal <> round(p_subtotal, 2) or p_envio <> round(p_envio, 2)
    or p_fuente is null or p_fuente not in ('manual', 'plataforma')
    or length(coalesce(p_servicio, '')) > 100
    or (p_fuente = 'plataforma' and nullif(btrim(coalesce(p_servicio, '')), '') is null)
  then
    raise exception 'Revisa los importes y el servicio de envío.';
  end if;

  select destino_envio is not null into es_catalogo
  from public.pedidos
  where id = p_pedido_id and estado <> 'Cancelado'
    and pago_estado in ('revision_cotizacion', 'cotizacion_enviada')
  for update;
  if not found then
    raise exception 'La cotización ya no admite cambios de precio.';
  end if;

  if es_catalogo then
    select sum(precio * cantidad) into p_subtotal from public.pedido_items where pedido_id = p_pedido_id;
    if p_subtotal is null or p_subtotal <= 0 then
      raise exception 'El pedido no tiene un subtotal válido.';
    end if;
  end if;

  total_cotizado := p_subtotal + p_envio;

  update public.pedidos
  set subtotal_cotizacion = p_subtotal,
      costo_envio = p_envio,
      fuente_envio = p_fuente,
      servicio_envio = nullif(btrim(p_servicio), ''),
      total = total_cotizado,
      pago_estado = 'cotizacion_enviada',
      estado = 'Pendiente'
  where id = p_pedido_id and estado <> 'Cancelado'
    and pago_estado in ('revision_cotizacion', 'cotizacion_enviada');
  if not found then
    raise exception 'La cotización ya no admite cambios de precio.';
  end if;

  if not es_catalogo then
    update public.pedido_items
    set precio = round(p_subtotal / cantidad, 2)
    where pedido_id = p_pedido_id and es_personalizado and cantidad > 0;
    if not found then
      raise exception 'La cotización no tiene artículos personalizados.';
    end if;
  end if;

  return total_cotizado;
end;
$$;

revoke all on function public.enviar_cotizacion_con_envio(bigint, numeric, numeric, text, text) from public, anon, authenticated;
grant execute on function public.enviar_cotizacion_con_envio(bigint, numeric, numeric, text, text) to authenticated;

commit;
