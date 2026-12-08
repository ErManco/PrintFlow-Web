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

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and Oxlint's TypeScript related rules in your project.
