# React + Vite

## Soporte en vivo de PrintFlow

1. En el proyecto de Supabase cuyo URL usa PrintFlow, abre **SQL Editor → New query**. Copia todo el archivo [20261207000000_soporte_en_vivo.sql](supabase/migrations/20261207000000_soporte_en_vivo.sql) y ejecuta **Run**. El archivo crea la tabla de mensajes, las funciones de la bandeja, las políticas de acceso y la publicación de Realtime.
2. En **Authentication → Users**, copia el UUID de la cuenta de administrador de PrintFlow que va a responder mensajes. En una consulta nueva del **SQL Editor**, sustituye el UUID de ejemplo y ejecuta:

   ```sql
   update auth.users as u
   set raw_app_meta_data = coalesce(u.raw_app_meta_data, '{}'::jsonb)
     || jsonb_build_object('printflow_soporte_admin', true)
   from public.profiles as p
   where p.id = u.id
     and p.role = 'admin'
     and u.id = '00000000-0000-0000-0000-000000000000'::uuid
   returning u.id, u.email, u.raw_app_meta_data -> 'printflow_soporte_admin' as soporte_habilitado;
   ```

   Debe aparecer una fila con el correo indicado y `soporte_habilitado = true`. Si devuelve cero filas, verifica el UUID y que la cuenta ya sea administradora de PrintFlow.
3. Abre **Administración → Soporte en vivo** con esa cuenta. Para probar el flujo completo, inicia sesión como cliente en otra sesión del navegador, envía un mensaje desde la burbuja de ayuda y responde desde la bandeja.

La función de soporte valida el permiso en `app_metadata` de Supabase Auth. El estampado completo se guarda dentro de la configuración JSON del pedido y usa el esquema de pedidos existente.

Si el cliente puede abrir el chat pero falla al enviar, ejecuta [20261208010000_reparar_envio_soporte.sql](supabase/migrations/20261208010000_reparar_envio_soporte.sql) en el **SQL Editor**, después de la migración inicial de soporte. El parche restaura los permisos de envío, completa el emisor con la identidad de la sesión y elimina la consulta recursiva de la política de envío. Si aplicaste la versión anterior del parche, ejecuta el archivo actualizado de nuevo. Reinicia sesión como cliente y prueba un mensaje.

## Alertas de administración

Aplica [20261208000000_alertas_admin.sql](supabase/migrations/20261208000000_alertas_admin.sql) en el **SQL Editor** después de la migración de soporte. El botón **Alertas** del encabezado usa el mismo permiso `printflow_soporte_admin` descrito arriba. Cada cuenta autorizada tiene su propio conteo de alertas sin leer.

Las alertas se generan al guardar el primer artículo personalizado de una solicitud de cotización y al recibir un mensaje enviado por un cliente en Soporte en vivo. Un clic abre el pedido o la conversación correspondiente. Las alertas quedan guardadas para la próxima visita si la persona administradora tenía PrintFlow cerrado. Para probar la instalación, crea una cotización y envía un mensaje de soporte desde una cuenta cliente después de aplicar la migración.

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and Oxlint's TypeScript related rules in your project.
