begin;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('facturas_pedidos', 'facturas_pedidos', false, 10485760, array['application/pdf', 'application/xml', 'text/xml'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create function printflow_private.acceso_factura_pedido(p_path text, p_editar boolean)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select auth.uid() is not null
    and p_path ~ '^[0-9]+/factura[.](xml|pdf)$'
    and exists (
      select 1 from public.pedidos p
      where p.id::text = split_part(p_path, '/', 1)
        and (exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
          and (not p_editar or (p.pago_estado = 'pagado' and p.estado <> 'Cancelado'))
          or (not p_editar and p.cliente_id = auth.uid()))
    );
$$;

revoke all on function printflow_private.acceso_factura_pedido(text, boolean) from public, anon, authenticated;
grant execute on function printflow_private.acceso_factura_pedido(text, boolean) to authenticated;

create policy consultar_factura_pedido on storage.objects
for select to authenticated using (
  bucket_id = 'facturas_pedidos' and printflow_private.acceso_factura_pedido(name, false)
);
create policy adjuntar_factura_pedido on storage.objects
for insert to authenticated with check (
  bucket_id = 'facturas_pedidos' and printflow_private.acceso_factura_pedido(name, true)
);
create policy actualizar_factura_pedido on storage.objects
for update to authenticated using (
  bucket_id = 'facturas_pedidos' and printflow_private.acceso_factura_pedido(name, true)
) with check (
  bucket_id = 'facturas_pedidos' and printflow_private.acceso_factura_pedido(name, true)
);

commit;
