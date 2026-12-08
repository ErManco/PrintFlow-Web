begin;

alter table public.pedidos add column modalidad_entrega text
  check (modalidad_entrega in ('envio', 'entrega_local', 'recoleccion'));

create or replace function public.solicitar_envio_catalogo(p_destino jsonb, p_articulos jsonb)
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
    or coalesce(p_destino ->> 'codigoPostalEnvio', '') !~ '^([0-9]{5})?$'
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

create function public.enviar_cotizacion_con_entrega(
  p_pedido_id bigint,
  p_subtotal numeric,
  p_modalidad text,
  p_costo numeric,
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
begin
  if p_modalidad is null or p_modalidad not in ('envio', 'entrega_local', 'recoleccion') then
    raise exception 'Selecciona cómo se entregará el pedido.';
  end if;

  total_cotizado := public.enviar_cotizacion_con_envio(
    p_pedido_id,
    p_subtotal,
    case when p_modalidad = 'recoleccion' then 0 else p_costo end,
    case when p_modalidad = 'envio' then p_fuente else 'manual' end,
    case when p_modalidad = 'envio' then p_servicio else null end
  );

  update public.pedidos set modalidad_entrega = p_modalidad where id = p_pedido_id;
  if not found then
    raise exception 'No se pudo guardar la modalidad de entrega.';
  end if;
  return total_cotizado;
end;
$$;

revoke all on function public.enviar_cotizacion_con_entrega(bigint, numeric, text, numeric, text, text)
  from public, anon, authenticated;
grant execute on function public.enviar_cotizacion_con_entrega(bigint, numeric, text, numeric, text, text)
  to authenticated;

commit;
