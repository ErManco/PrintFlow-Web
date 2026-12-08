begin;

create or replace function public.enviar_cotizacion_con_entrega(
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
  preferencia text;
begin
  if p_modalidad is null or p_modalidad not in ('envio', 'entrega_local', 'recoleccion') then
    raise exception 'Selecciona cómo se entregará el pedido.';
  end if;

  if not exists (select 1 from public.profiles where id = auth.uid() and role = 'admin') then
    raise exception 'Solo el administrador puede enviar una cotización.';
  end if;

  select i.configuracion ->> 'modalidadEntrega' into preferencia
  from public.pedidos p
  join public.pedido_items i on i.pedido_id = p.id and i.es_personalizado
  where p.id = p_pedido_id and p.destino_envio is null
    and p.estado <> 'Cancelado' and p.pago_estado in ('revision_cotizacion', 'cotizacion_enviada')
  order by i.id
  limit 1
  for update of p;
  if not found then
    raise exception 'Solo los pedidos personalizados admiten cotización.';
  end if;
  if preferencia is not null and preferencia is distinct from p_modalidad then
    raise exception 'La entrega debe respetar la opción elegida por el cliente.';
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

revoke execute on function public.solicitar_envio_catalogo(jsonb, jsonb) from authenticated;
revoke execute on function public.enviar_cotizacion_con_envio(bigint, numeric, numeric, text, text) from authenticated;

-- Deja disponibles para pago los pedidos de catálogo que estaban esperando un precio de envío.
with precios as (
  select p.id, sum(i.precio * i.cantidad) as subtotal
  from public.pedidos p
  join public.pedido_items i on i.pedido_id = p.id
  where p.destino_envio is not null and p.pago_estado = 'revision_cotizacion'
    and p.estado <> 'Cancelado'
  group by p.id
  having sum(i.precio * i.cantidad) > 0
)
update public.pedidos p
set total = precios.subtotal,
    pago_estado = 'cotizacion_enviada',
    estado = 'Pendiente'
from precios
where p.id = precios.id and p.pago_estado = 'revision_cotizacion';

commit;
