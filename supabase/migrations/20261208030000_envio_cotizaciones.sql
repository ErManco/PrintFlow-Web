begin;

alter table public.pedidos
  add column subtotal_cotizacion numeric(12, 2) check (subtotal_cotizacion > 0),
  add column costo_envio numeric(12, 2) check (costo_envio >= 0),
  add column fuente_envio text check (fuente_envio in ('manual', 'plataforma')),
  add column servicio_envio text;

create function public.enviar_cotizacion_con_envio(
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

  update public.pedido_items
  set precio = round(p_subtotal / cantidad, 2)
  where pedido_id = p_pedido_id and es_personalizado and cantidad > 0;
  if not found then
    raise exception 'La cotización no tiene artículos personalizados.';
  end if;

  return total_cotizado;
end;
$$;

revoke all on function public.enviar_cotizacion_con_envio(bigint, numeric, numeric, text, text) from public, anon, authenticated;
grant execute on function public.enviar_cotizacion_con_envio(bigint, numeric, numeric, text, text) to authenticated;

commit;
