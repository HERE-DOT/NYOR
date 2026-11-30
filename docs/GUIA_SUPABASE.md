# Guía: conectar NYOR a Supabase (paso a paso)

Con esto el panel `/admin` empieza a funcionar: crear productos con fotos, categorías y ofertas.
**Tiempo aproximado: 15 minutos.** Todo es gratis en el plan Free de Supabase.

> Regla de oro: **nunca pegues llaves en el chat.** Solo en Vercel y en tu archivo `.env.local`.

## 1. Crear el proyecto (EXCLUSIVO de NYOR)

1. Entra a https://supabase.com con tu cuenta y pulsa **New project**.
2. Nombre: `nyor`. Región: la más cercana (por ejemplo _South America (São Paulo)_).
3. Crea una contraseña de base de datos fuerte y guárdala en tu gestor de contraseñas.
4. No uses los proyectos de Distrimart ni de HERE: NYOR debe tener el suyo.

## 2. Crear las tablas y la seguridad

1. En Supabase abre **SQL Editor → New query**.
2. Copia TODO el contenido de `supabase/migrations/20261118000000_catalogo.sql`, pégalo y pulsa **Run**.
   Debe terminar con "Success". (Crea categorías, productos, fotos, el control de acceso y el
   almacenamiento de fotos, todo con seguridad RLS.)
3. _(Opcional)_ Repite con `supabase/seed.sql` para cargar las 6 categorías iniciales.

## 3. Crear tu usuario administrador

1. En Supabase: **Authentication → Users → Add user → Create new user**.
2. Escribe tu correo y una contraseña fuerte. Marca **Auto Confirm User**.
3. Vuelve al **SQL Editor** y ejecuta (cambiando el correo por el tuyo):
   ```sql
   insert into public.staff (user_id)
   select id from auth.users where email = 'TU_CORREO@ejemplo.com';
   ```
   Esto te da permiso de administradora. Nadie puede darse ese permiso desde la web: solo se hace aquí.
4. Para sumar a otra persona del equipo, repite pasos 1 y 3 con su correo.

## 4. Copiar las dos llaves públicas

En Supabase: **Project Settings → API** (o **API Keys**). Necesitas:

- **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
- **Publishable key** (o la llave **anon** en proyectos antiguos) → `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`

Estas dos SON públicas por diseño. **No uses ni copies la `service_role` / `secret`**: en esta fase no se necesita.

## 5. Ponerlas en Vercel y volver a desplegar

1. Vercel → tu proyecto → **Settings → Environment Variables**.
2. Agrega las dos variables (Production, Preview y Development).
3. **Deployments → ⋯ → Redeploy** (las variables `NEXT_PUBLIC_*` se incrustan al construir).

## 6. Probar

1. Entra a `https://TU-SITIO.vercel.app/admin` e inicia sesión.
2. Crea una categoría (si no cargaste el seed), luego **Nuevo producto**, sube fotos, ponle precio y publícalo.
3. Mira la tienda: el producto aparece en `/tienda` (puede tardar hasta 1 minuto la primera vez).

## Para trabajar en tu computador (opcional)

Copia `.env.example` a `.env.local`, completa las dos variables y ejecuta `npm run dev`.

## Seguridad: lo que ya está resuelto

- Todas las tablas tienen RLS: el público solo lee productos y categorías **activos**.
- Solo quien está en la tabla `staff` puede crear, editar o borrar y subir fotos.
- No existe forma de volverse administrador desde la aplicación.
- No hay llaves secretas en el código del navegador ni en esta fase.
- El panel no se indexa en buscadores y exige sesión.

## Pendiente recomendado antes del lanzamiento

- Activar verificación en dos pasos (MFA) para las cuentas admin.
- Política de contraseñas y límite de intentos en Supabase (Authentication → Settings).
- Content-Security-Policy.
