# Estado del proyecto

Última actualización: 2026-11-17 · **Fase 1 — Fundaciones: terminada.** Fase 2 pendiente de aprobación.

## Fase 1.1 (correcciones de la auditoría del 17-nov-2026)

- Tarjetas de categoría de Inicio: ya no son enlaces ni tienen efecto hover (aún no hay filtros); se vuelven `Link` con filtro en la Fase 3.
- Sección de promesas de Inicio reescrita en futuro y rotulada «Muy pronto», porque checkout, pagos y entregas aún no existen.
- Arco decorativo del hero más bajo en móvil.
- README: los pasos ya no dependen de `.env.example`.
- Pendiente fuera del código (acciones del propietario): subir a GitHub los archivos con punto (`.gitignore`, `.env.example`, `.github/workflows/ci.yml`, `.prettierrc.json`, `.prettierignore`), eliminar `next-env.d.ts` del repositorio, pasar el repositorio a privado y activar verificación en dos pasos en GitHub y Vercel.

## Fase 1: terminado y verificado

| Elemento                                                                               | Verificación                    |
| -------------------------------------------------------------------------------------- | ------------------------------- |
| Proyecto Next.js + TypeScript estricto (`noUncheckedIndexedAccess`) + Tailwind 4       | `npm run typecheck` sin errores |
| ESLint (reglas de Next + imports de tipos + `no-console`)                              | `npm run lint` sin errores      |
| Pruebas unitarias y de componentes: formato COP, configuración, navegación, menú móvil | `npm test`: 14 de 14 pasan      |
| Compilación de producción; 9 rutas estáticas                                           | `npm run build` correcto        |
| Sitio base: Inicio, Tienda, Novedades, Ofertas, Nosotras, 404 y página de error        | e2e                             |
| Accesibilidad automática (axe, WCAG 2.0/2.1 A y AA) en 5 páginas, móvil y escritorio   | e2e: 10 de 10 sin violaciones   |
| Menú móvil: abre, navega, cierra con Escape y al elegir enlace                         | unitaria + e2e                  |
| Cabeceras de seguridad básicas, `X-Powered-By` desactivado                             | e2e                             |
| Sitio con `noindex` y `robots.txt` bloqueando todo hasta el lanzamiento                | e2e                             |
| Paleta de marca intacta y reglas de contraste documentadas                             | cálculo WCAG en `globals.css`   |
| `npm audit --omit=dev`                                                                 | 0 vulnerabilidades              |

## Qué NO está hecho (y no debe presentarse como hecho)

- **No hay Supabase, Auth, base de datos, RLS, carrito, checkout, pedidos, inventario, finanzas ni panel admin.** Nada de eso existe todavía.
- **El contenido es provisional:**
  - Las 6 categorías (`placeholderCategories` en `src/config/site.ts`) son las _sugeridas_ del kit, no un catálogo. Desde la Fase 3 saldrán de la base de datos.
  - Las tarjetas de categoría enlazan a `/tienda`, que aún no filtra.
  - Textos comerciales de Inicio ("Entrega a tu medida", "Pagos sencillos"): reflejan decisiones ya tomadas, pero las funciones aún no existen. Revisar antes del lanzamiento.
  - La página "Nosotras" es un primer texto basado en el concepto del nombre; conviene que lo revise la dueña.
- **Sin logo:** la marca es solo texto (`Wordmark`) y `src/app/icon.svg` es un monograma provisional. Pendiente decisión 12.
- Sin Content-Security-Policy (se añade en la Fase 2, cuando se conozcan los dominios de Supabase y Google).
- Sin política de privacidad, términos ni política de cambios (decisiones 6 y 25; requieren revisión legal).
- Sin datos de contacto ni WhatsApp de la tienda: no se inventaron.

## Riesgos conocidos aceptados

- `npm audit` (incluyendo herramientas de desarrollo) reporta 1 advertencia alta: `picomatch` (ReDoS en patrones de globbing). Afecta solo a ESLint/Vitest/Prettier en desarrollo y CI, **no se incluye en producción**, y la última versión publicada (4.0.7) sigue marcada, por lo que no hay parche. El CI audita solo dependencias de producción. Reevaluar en cada actualización.
- Next 16 con Cache Components es el modelo por defecto del andamiaje (los datos son dinámicos salvo que se marque `use cache`). Se mantiene: es más seguro para datos con sesión, porque nada se cachea por accidente.

## No verificado

- El flujo de CI de GitHub Actions (`.github/workflows/ci.yml`) no se ha ejecutado: el repositorio aún no está en GitHub.
- No se ha desplegado en Vercel.

## Siguiente: Fase 2 — Base de datos, Auth y RLS

Requiere tu aprobación y, antes de empezar: proyecto Supabase nuevo de NYOR (desarrollo), cliente OAuth de Google propio, y los correos de los dos administradores. Ver sección 10 del diagnóstico.

## Fase 1.2 — Rediseño "dorado luxury" (2026-11-18)

- Logo NYOR vectorial dorado metálico (`src/components/brand/logo.tsx`) con corona de pétalos y destello en la O. **Provisional**: recreación propia, no el logo de la maqueta; se reemplaza cuando exista el definitivo (decisión 12).
- Paleta base intacta; se añaden derivados del dorado (`dorado-profundo`, `dorado-claro`) solo para degradados y texto dorado sobre chocolate.
- Fondo "seda", filetes dorados, tarjetas redondeadas con iconos lineales propios, frase en caligrafía (Allura), botón principal chocolate.
- Omitido a propósito: buscador, carrito y fotos de producto de la maqueta (aún no existen funciones ni fotografías reales).
- Verificado: format, lint, typecheck, tests unitarios, build y e2e (axe) en móvil y escritorio.

## Fase 1.3 — Tarjetas de categoría interactivas (2026-11-18)

- Las categorías son enlaces (`/tienda?categoria=<slug>`) con animación (elevación, brillo dorado, flecha, icono). Teclado y lector de pantalla: etiqueta "Ver <categoría>".
- **Pendiente honesto:** `/tienda` aún no filtra por categoría (Fase 3); por ahora muestra "Catálogo en preparación".
- Imágenes: ilustraciones de marca. Para fotos reales: ver `public/categorias/LEEME.txt` (campo `photo` en `src/config/site.ts`).

## Fase 1.4 — Fotos de categoría (Pexels)

- La portada usa `public/categorias/<slug>.jpg` si existe; si no, la ilustración. Lista de fotos Pexels elegidas y nombres de archivo en `public/categorias/LEEME.txt`.
- **Pendiente (usuario):** descargar las 6 fotos y subirlas (no pude descargarlas: mi entorno no accede a Pexels). Licencia Pexels: uso comercial permitido, sin atribución obligatoria; revisar que cada foto no muestre marcas ni personas reconocibles.

## Fase 2 (parcial) — Catálogo y panel de administración (2026-11-18)

**Alcance acordado con la dueña:** productos, categorías, ofertas y fotos. SIN clientes, pedidos ni carrito en esta entrega.

Implementado:

- Migración SQL `supabase/migrations/20261118000000_catalogo.sql` (categorías, productos, fotos, staff, RLS, bucket de fotos). Probada en un Postgres local con 23 pruebas de seguridad (`supabase/tests/correr_pruebas_sql.sh`): el público solo ve lo activo, nadie se asciende a admin desde la app, precios/ofertas/stock inválidos se rechazan.
- Panel `/admin`: login (correo y contraseña), resumen, productos (crear/editar/publicar/borrar, vista previa en vivo, ayuda de descuento %), fotos (arrastrar, compresión en el navegador, principal, quitar), categorías, ofertas (por producto, por categoría, con fechas en hora de Colombia).
- Tienda pública con datos reales: `/tienda` (filtro por categoría, búsqueda, orden, solo ofertas), `/producto/[slug]`, `/ofertas`, `/novedades`, portada con novedades y categorías reales. Caché de ~1 min invalidada al guardar desde el panel.
- Seguridad: sesión validada con `getUser()`; `requireStaff()` en cada página y acción; proxy como primera barrera; sin llaves secretas; subida de fotos con la sesión del admin (política de Storage solo para staff); validación Zod en servidor; rutas de imagen validadas.

Verificación: format, lint, typecheck, 38 pruebas unitarias, build, e2e (axe) sin Supabase, y pruebas de navegador del panel y la tienda contra un Supabase FALSO local (login, validaciones, crear producto, subir foto, ofertas, filtros; sin errores de consola; axe sin violaciones).

**Honestidad — NO verificado contra un Supabase real:** mi entorno no puede alcanzar Supabase. El código de acceso a datos sigue las APIs estándar y la migración se probó en Postgres, pero el primer arranque real puede mostrar ajustes menores. Seguir `docs/GUIA_SUPABASE.md` y revisar la lista de verificación.

Pendiente / conocido:

- MFA para admins, política de contraseñas, CSP.
- `/producto/<slug inexistente>` muestra la página amable pero con HTTP 200 (limitación del streaming con Cache Components); revisar antes de indexar el sitio.
- Sin carrito, checkout, pagos, pedidos ni clientes (fases siguientes). Inventario con reservas y costos FIFO: pendientes.
- Las fotos solo se pueden quitar/reordenar con "Hacer principal"; no hay arrastrar-para-ordenar.
