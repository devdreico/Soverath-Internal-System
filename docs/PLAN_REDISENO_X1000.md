# SIS · Rediseño x1000 — Plan de implementación (v2, refinado)

> Repo: `devdreico/Soverath-Internal-System` · base `243c91b`
> Next.js 16 App Router · React 19 · TypeScript · Supabase · Vercel
> Decisiones cerradas: rediseño total, monocromo evolucionado, móvil con tabs + drawer + PWA, entrega a `main` con deploy verificado.
> Regla de oro: **cada bloque deja producción mejor que antes y se puede revertir**.

## 0. Diagnóstico (verificado en código)

### Galería
- `sis-app.tsx` declara `gallery` en `View`, la pinta en el menú y la describe, pero **no existe ningún bloque que monte `LibraryWorkspace area="gallery"`**. Solo se monta para Documentos y AI Concepts: la sección queda vacía.
- Aunque se montara, arrastra fallos propios: firma solo 30 miniaturas con 60 s de vigencia; busca por nombre en DB y por caption en cliente; los conteos suman todas las áreas; sin selección múltiple, sin progreso real y sin refresco de URLs.

### Móvil
- `body` 13 px, metadatos 7–9 px, inputs 10 px. En iOS, un input menor a 16 px provoca zoom automático al enfocar y descoloca el layout.
- Objetivos táctiles de 25–39 px.
- Dos navegaciones contradictorias: barra horizontal ≤ 680 px y drawer ≤ 768 px. El drawer hereda `flex-direction: row` y se convierte en una franja horizontal con etiquetas de 7 px.
- CSS sin sistema: `.status-pill` redefinido al final, variables `--border/--surface/--accent` inexistentes, tablas de 660 px, `100vh` sin safe-area.

### Arquitectura y datos
- `sis-app.tsx` concentra 1.017 líneas y todo el estado: sin URLs, sin back, recargar vuelve al Asistente AI; el Home fue eliminado.
- Cada carga y **cada mutación** releen 14 tablas completas; `entity_documents` trae el contenido íntegro de todos los documentos; sin caché ni actualización optimista.
- Dos errores de lectura que el rediseño debe corregir:
  - El total del mes suma ventas, compras, gastos y transferencias por igual (`sis-app.tsx:786-788`): no distingue ingreso, egreso ni transferencia.
  - `accountBalance` usa `?? Number(...)` y puede devolver `NaN` si falta la fila del saldo.

## 1. Qué significa «x1000»

| Dimensión | Hoy | Meta |
|---|---|---|
| Galería | No renderiza | Flujo completo: entidad → carpeta → subir → ver → mover → borrar |
| Texto mínimo | 7–9 px | 12 px; cuerpo 15 px móvil / 14 px desktop |
| Inputs iOS | 10 px (zoom) | 16 px, sin zoom |
| Objetivos táctiles | 25–39 px | ≥ 44 px |
| Overflow horizontal a 360 px | Tablas y nav | 0 |
| Consultas por vista | 14 tablas completas | ≤ 6, columnas explícitas |
| Escritura | Recarga global | Optimista, confirmación < 300 ms |
| Deep links | 0 vistas | 100 % con URL y back |
| Instalación | Ninguna | PWA instalable + shell offline |
| Accesibilidad | Parcial | WCAG 2.2 AA en flujos clave |
| Lighthouse móvil | Sin medir | Perf ≥ 90, A11y/BP ≥ 95 |

**Fuera de alcance en esta iteración** (para no diluir el rediseño): modo oscuro, TUS/reanudación, transcodificación de video, miniaturas en servidor, OCR, streaming del Asistente, datos offline, multiusuario, facturación DIAN y cambios de modelo de datos.

## 2. Dirección de diseño

- **Concepto**: editorial monocromo, arquitectónico. Menos tarjetas, más jerarquía por tipografía, líneas de 1 px y espacio en blanco.
- **Paleta**: `ink #0f0f0e`, `paper #fff`, `soft #f4f4f1`, `line #e3e3de`, `muted #66665f`, `danger #8a2f2f`, `success #2f5d3a`. El acento sigue siendo el negro.
- **Tipografía**: Montserrat 400/500/700/800; escala 40/32/24/20/17/15/13/12; cifras tabulares para dinero y fechas.
- **Firma visual**: títulos de página grandes y ajustados; micro-etiquetas en mayúsculas de 12 px con tracking; bordes finos; fotografía a sangre en la Galería; estados por contraste, no por color.
- **Movimiento**: 120/180/240 ms `ease-out`, solo para cambio de estado; respeta `prefers-reduced-motion`.
- **Voz**: español de Colombia, frases cortas, errores accionables, sin jerga interna.

## 3. Arquitectura objetivo

```
app/
  layout.tsx                 → fuente, viewport, manifest, theme-color, error boundaries
  globals.css                → tokens + reset + primitivas (sin reglas de vistas)
  page.tsx                   → redirect /hoy
  (auth)/login/page.tsx      → acceso + TOTP
  (sis)/layout.tsx           → guard AAL2 + shell
  (sis)/hoy · red · galeria · documentos · objetivos
  (sis)/metricas · movimientos · roadmap · sistemas
  (sis)/asistente · configuracion
  api/ai/chat/route.ts       → intacto
  manifest.ts · offline/page.tsx
components/
  shell/   app-shell · sidebar · bottom-tabs · drawer · command-palette · page-header
  ui/      button · field · badge · tabs · card · dialog · sheet · toast
           empty-state · skeleton · segmented · menu
  library/ gallery-grid · lightbox · upload-sheet · folder-bar
  network/ entity-card · entity-detail · relation-editor
  execution/ mission-card · task-board
lib/
  auth/provider.tsx · query/ · format/ · supabase.ts · types.ts · seed.ts
```

- **Rutas reales** con App Router; guard y shell en un único layout cliente. La protección de datos sigue en RLS + AAL2; la URL solo mejora UX.
- **Datos**: `@tanstack/react-query`, claves por tabla, `staleTime`, invalidación quirúrgica y mutaciones optimistas.
- **Estilos**: tokens + primitivas globales + CSS Modules por vista. Sin Tailwind. Radix solo para Dialog y Menu (foco y teclado).
- **Next 16**: leer `node_modules/next/dist/docs` antes de tocar rutas o metadata; envolver `useSearchParams` en `Suspense`; no usar `next/image` para URLs firmadas (evita caché del optimizador sobre archivos privados).
- **PWA**: `manifest.ts`, iconos 192/512/maskable y 180 Apple; service worker que cachea solo `/_next/static`, iconos y la página offline. Nunca `/api`, Supabase ni HTML autenticado. Registro solo en producción, con aviso de actualización.

## 4. Móvil

- Tabs inferiores: **Hoy · Red · Galería · Tareas · AI**; drawer con el resto; botón «+» de captura rápida (tarea, movimiento, idea, documento) sobre la barra, oculto en lightbox y editores.
- 44 px mínimos, `env(safe-area-inset-*)`, `100dvh`, header sticky, un solo contenedor de scroll.
- Formularios en bottom sheet; editores largos a pantalla completa; teclado numérico en importes y códigos.
- Inputs a 16 px en móvil; sin zoom ni saltos de layout.
- Galería 2 / 4 / 6 columnas según ancho; lightbox con swipe, flechas y zoom.
- Drawer con foco atrapado, ESC, swipe para cerrar y bloqueo de scroll.
- Composer del Asistente anclado sobre el teclado con `visualViewport`.

## 5. Galería (bloque crítico)

1. **Raíz**: entidades con conteo por área (no sumado), recientes y subida directa eligiendo entidad.
2. **Entidad**: breadcrumb, filtros por tipo/categoría/carpeta/fecha, orden y búsqueda única de servidor sobre `name` y `caption` (términos saneados para PostgREST).
3. **Grid**: skeletons, URLs firmadas por lote de 100 con 1 h de vigencia, refresco al recuperar foco y reintento por archivo.
4. **Miniaturas sin migración**: al subir una imagen se genera un preview WebP (máx. 1280 px) en la ruta determinista `<original>.preview.webp`; el grid firma original y preview juntos y cae al original si el preview no existe. HEIC/SVG usan el original; video usa icono con play. Sin cambios de esquema.
5. **Subida**: hoja con arrastrar/soltar y selección múltiple; progreso real por archivo con XHR `PUT` a la URL de subida firmada (el SDK no expone progreso; la URL firmada dura 2 h); cancelar; error por archivo; rollback de metadatos y de objetos.
6. **Lightbox**: swipe, flechas, zoom, caption/alt, descargar, editar metadatos y borrar.
7. **Lote**: modo selección, mover y borrar en bloque con confirmación explícita y reporte de fallos parciales.
8. **Carpetas**: crear, renombrar y borrar moviendo archivos al padre; ciclos ya bloqueados en DB.
9. **Correcciones**: conteos por área, búsqueda coherente, estados vacío/error con reintento.

## 6. Módulos

- **Hoy**: requiere atención (vencidas, bloqueadas, para hoy), misiones cerca de su fecha, pulso del mes (ingresos, egresos y neto, sin transferencias), archivos recientes, captura rápida y pregunta al Asistente. Continuidad: última entidad o documento abierto.
- **Red**: lista con filtros (tipo, estado, procedencia) y búsqueda; detalle en página con pestañas Resumen · Documentos · Galería · Relaciones · Métricas · Objetivos · Actividad; procedencia visible; borrado con confirmación.
- **Ejecución**: tablero Pendiente/En curso/Bloqueada/Hecha; crear en línea; fechas y vencimientos; progreso por misión; arrastre en desktop y toque en móvil; mutaciones optimistas con rollback.
- **Métricas**: sparkline SVG de los últimos 12 valores, meta, última fecha y registro en sheet.
- **Movimientos**: tabla solo desktop; tarjetas agrupadas por fecha en móvil; filtros por tipo y cuenta; saldos derivados con `Number.isFinite`; totales separados por tipo; transferencia validada.
- **Roadmap**: deduplicar nodos manuales y derivados, etiquetar el origen y permitir filtrar por tipo/entidad.
- **Asistente AI**: endpoint e invariantes intactos (Founder, AAL2, RLS, propuestas de un uso). UI con conversación persistida, propuestas con estado, reintento y errores claros; borrar la conversación al cerrar sesión.

## 7. Rendimiento y datos

- Consultas por vista con columnas explícitas; documentos sin `content` en listados.
- Galería paginada de 48; firmas por lote cacheadas 50 min.
- Invalidación por tabla; sin recargas globales; `queryClient.clear()` al cerrar sesión.
- Code splitting por ruta; Asistente en import dinámico.
- Presupuesto: JS por ruta ≤ 180 KB gz, LCP < 2,5 s en 4G, CLS < 0,1, INP < 200 ms.

## 8. Seguridad y privacidad

- Sin cambios en RLS, AAL2, Storage privado ni propuestas de escritura.
- La URL no autoriza nada: sin sesión, las rutas redirigen a `/login` y RLS sigue bloqueando.
- Al cerrar sesión: limpiar caché de React Query, conversación del Asistente y borradores locales de documentos.
- El service worker no cachea datos privados ni URLs firmadas; el optimizador de Next no toca archivos privados.
- Pruebas destructivas de Galería solo en una entidad/carpeta QA, nunca sobre archivos reales.

## 9. Calidad

- `npm run check` en cada bloque.
- Playwright en 360, 390, 768 y 1280: overflow horizontal, login/AAL2, tabs, drawer, galería (subida, preview, borrado en QA), entidad, tarea, métrica, transferencia, propuesta AI.
- Script `design-qa`: detecta texto calculado menor a 12 px y objetivos táctiles menores a 44 px en rutas clave.
- Axe en rutas clave; navegación solo teclado; foco restaurado al cerrar overlays; contraste AA.
- Matriz AAL0/AAL1/AAL2 y verificación de que Storage no es público.
- Capturas base por bloque; verificación de deploy con `curl`.

## 10. Secuencia

| Bloque | Entrega | Criterio de cierre | Sesiones |
|---|---|---|---|
| B0 | Baseline: tag `pre-rediseno`, `npm ci`, build, capturas, `supabase/verify.sql`, límites de Storage, commit desplegado | Build verde y estado de migraciones conocido | 0,5 |
| B1 | **Parche de producción**: montar Galería con su error real de migración, piso tipográfico móvil, inputs 16 px, targets 44, eliminar navegación duplicada, `100dvh`, `.status-pill` y variables | Galería visible en producción; sin zoom; drawer usable a 390 px | 0,5 |
| B2 | Fundaciones: tokens, primitivas, Auth/Query providers, error boundaries, rutas, shell, tabs/drawer, PWA, command palette base | Rutas con deep link; matriz de auth; sin regresión; shell instalable | 2 |
| B3 | Galería reconstruida (raíz, entidad, filtros, previews, subida, lightbox, lotes, carpetas) | Flujo completo a 390/1280; 100 activos fluidos; borrado limpia objetos | 1,5 |
| B4 | Hoy + búsqueda global + captura rápida | Desde Hoy se llega a todo en un toque; vencidas y bloqueadas correctas | 1 |
| B5 | Red: lista, detalle, relaciones, historial | Ficha completa en página; filtros y procedencia | 1 |
| B6 | Ejecución: misiones, proyectos, tareas | Tablero optimista; vencimientos; sin recargas globales | 1 |
| B7 | Métricas y Movimientos | Sparkline, registro, tarjetas móviles, totales por tipo | 1 |
| B8 | Asistente + cierre | Conversación persistida; QA, axe, deploy final y documentación | 1 |

Camino crítico: **B0 → B1 → B2 → B3**. B4–B7 pueden reordenarse según uso; B8 cierra.

**Entrega**: commits a `main` y deploy al cerrar cada bloque, como pediste. Red de seguridad: tag `pre-rediseno`, build obligatorio, verificación `curl` y rollback de Vercel al deployment anterior si algo falla.

## 11. Riesgos

| Riesgo | Mitigación |
|---|---|
| Regresión de auth/AAL2 al mover a rutas | Un único `AuthProvider`; matriz AAL0/1/2; no tocar RLS |
| Migración 0002 no aplicada en producción | B0 la verifica; B1 muestra el error exacto en vez de una pantalla vacía |
| Service worker con datos privados | Cachear solo estáticos; ignorar `/api` y Supabase; versión + actualización |
| `useSearchParams` rompe el build de Next 16 | `Suspense` en cada página que lo use; leer docs locales |
| Fotos grandes saturan la Galería | Previews WebP en ruta determinista, lazy load y fallback al original |
| Pruebas destructivas sobre datos reales | Entidad/carpeta QA y confirmación en lote |
| Scope creep | Lista explícita de fuera de alcance; cada bloque con criterio de cierre |

## 12. Definición de terminado (global)

- Galería completa y usable desde el teléfono, sin pantallas vacías ni errores silenciosos.
- Ningún texto funcional por debajo de 12 px; inputs sin zoom; todo objetivo táctil ≥ 44 px.
- Cero overflow horizontal a 360 px; back y deep links funcionan en todas las vistas.
- Escrituras optimistas con rollback y sin recargas globales.
- Auth/AAL2/RLS/Storage verificados; caché y borradores limpios al salir.
- PWA instalable; offline solo shell.
- Build verde, E2E de humo en 4 anchos y deploy verificado en `ss.presentto.online`.

## 13. Confirmaciones pendientes

1. ¿Migraciones `0001`–`0006` aplicadas en el Supabase de producción? (`supabase/verify.sql`).
2. ¿Vercel sigue enlazado a `devdreico/soverath-internal-system` y el dominio es `ss.presentto.online`?
3. ¿Credenciales de staging para E2E autenticado o validación manual con tu sesión?
