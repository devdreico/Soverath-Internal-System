# Plan — Logotipo, Jerarquía y Red de Entidades

> Corte: 20 de diciembre de 2026.
> Base: `PLAN_MAESTRO.md`, `INVENTARIO_DOMINIOS_PUBLICOS.md`, estructura confirmada por Founder y el repositorio actual.

## 1. Objetivo

Convertir la vista plana de Entidades en un sistema visual que permita:

- reemplazar el triángulo temporal del header por el logotipo real de Soverath;
- identificar rápidamente qué pertenece a la estructura interna y qué corresponde a empresas, marcas o proyectos externos;
- navegar una pirámide empresarial jerárquica;
- abrir cada nodo y ver su ficha, relaciones, evidencia y estado;
- asignar imagen de perfil y nombre a cada nodo;
- distinguir relaciones confirmadas de relaciones públicas, inferidas o pendientes;
- detectar vacíos organizacionales, relaciones duplicadas y entidades sin responsable.

La jerarquía será una herramienta de dirección. No será una afirmación legal automática: las relaciones solo se muestran como confirmadas cuando exista `founder_confirmed` o evidencia documental suficiente.

## 2. Logotipo en el header

El repositorio ya contiene el recurso real:

- `/public/soverath-logo.png`;
- `/assets/soverath-logo.png`.

Implementación:

- crear una sola función `Brand` compartida por el sidebar y el drawer;
- usar `<img src="/soverath-logo.png">` o una versión optimizada apropiada;
- evitar el reemplazo SVG actual;
- conservar texto `SOVERATH` e `INTERNAL SYSTEM` en desktop;
- usar una marca compacta en móvil;
- mostrar el nombre completo como texto alternativo;
- usar `object-fit: contain`;
- ajustar tamaños sin recortar el símbolo:
  - sidebar: 34 × 34 px;
  - móvil: 26 × 26 px;
- añadir un estado de carga y fallback silencioso al monograma existente solo si la imagen falla;
- no mezclar el logo con iconos de navegación ni con imágenes de perfil de entidades.

## 3. Nueva sección Jerarquía

Crear la ruta `/jerarquia` y añadirla al grupo Sistema:

- Orden sugerido: Red, Jerarquía, Personas, Roadmap, Asistente AI, Configuración.
- Título: `Jerarquía`;
- subtítulo: `Mapa operativo de Soverath, sus coordinadoras y sus entidades externas`;
- tabs:
  - `Pirámide`;
  - `Internas`;
  - `Externas`;
  - `Sin clasificar`.

La vista de `/red` pasa a ser un catálogo operativo:

- conserva búsqueda y filtros;
- elimina la sensación de cuadrícula caótica como vista principal;
- ofrece `Abrir jerarquía` como acción principal;
- conserva el filtro por tipo;
- añade propietario, alcance y procedencia a cada tarjeta;
- permite cambiar entre tarjetas y tabla compacta.

## 4. Clasificación de entidades

### 4.1 Empresas internas

Las seis coordenadas confirmadas por Founder son:

1. Soverath Holding;
2. Soverath Capital;
3. Soverath Society;
4. Soverath Wholesales;
5. Soverath Loom;
6. Soverath Logistic.

Estas no se consideran marcas externas ni clientes de Holding. Son áreas coordinadoras internas.

### 4.2 Empresas externas

Incluyen casi todas las demás entidades hasta confirmar propiedad, participación o contrato:

- empresas;
- marcas;
- servicios;
- canales;
- proyectos;
- conceptos;
- tiendas;
- aliados;
- clientes;
- desarrolladores.

“Externa” significa que no forma parte de las seis coordinadoras internas confirmadas. No significa necesariamente que no esté controlada por Soverath ni que carezca de relación con el holding.

### 4.3 Estados de clasificación

Cada entidad tendrá:

- `scope: internal | external | client | partner | concept | unknown`;
- `ownership_status: founder_confirmed | partially_confirmed | needs_confirmation | external`;
- `operational_status: active | launching | exploration | conceptual | needs_review | inactive`;
- `visibility: private | public | restricted`;
- `evidence_status: founder_confirmed | public_observation | inferred | demo_placeholder | needs_confirmation`.

Las vistas externas no asumirán propiedad. Se mostrará primero el vínculo conocido y después la confianza de esa relación.

## 5. Modelo piramidal inicial

### Nivel 0

- Soverath Holding.

### Nivel 1 — Coordinación interna

- Soverath Capital;
- Soverath Society;
- Soverath Wholesales;
- Soverath Loom;
- Soverath Logistic.

### Nivel 2 — Derivaciones confirmadas o propuestas

Confirmado por Founder:

- Soverath Wholesales → Tujo Wholesales;
- Soverath Logistic → Tujo Logistics.

Derivaciones por revisar:

- Tujo Logistics → Tujo Wholesales;
- Tujo Logistics → Tujo Go;
- Soverath Loom → entidad no definida;
- Soverath Society → entidad no definida;
- Soverath Capital → proyectos o estructuras no definidas.

La pirámide inicial debe incluir solo relaciones confirmadas con líneas fuertes. Las relaciones propuestas deben aparecer como líneas punteadas o controles “Por confirmar”.

No se añadirán automáticamente todas las marcas bajo una coordinadora. El usuario tendrá que confirmar cada vínculo.

## 6. Modelo de datos

Agregar una migración `0008_entity_hierarchy.sql`.

Campos nuevos en `public.entities`:

- `scope`;
- `ownership_status`;
- `profile_image_path`;
- `profile_image_alt`;
- `hierarchy_order`;
- `hierarchy_visible`;
- `short_name`;
- `color_token`;
- `is_archived`.

La relación existente `entity_relationships` debe ampliarse conceptualmente con tipos controlados:

- `coordinates`;
- `belongs_to`;
- `operates`;
- `operated_by`;
- `developed_by`;
- `owned_by`;
- `partner_of`;
- `client_of`;
- `derived_from`;
- `channel_of`;
- `related_to`;
- `pending_confirmation`.

Campos adicionales por evaluar:

- `relationship_direction`;
- `confirmed_at`;
- `confirmed_by`;
- `evidence_status`;
- `hierarchy_parent_id`.

`parent_id` continuará siendo la relación principal de jerarquía. `entity_relationships` conservará vínculos secundarios y multi-relación.

No se eliminará ni sobrescribirá una relación confirmada al importar el catálogo. Toda modificación conservará:

- versión anterior;
- actor;
- fecha;
- evidencia;
- procedencia.

### Conteos derivados

La jerarquía calculará:

- descendientes directos;
- descendientes totales;
- entidades externas visibles;
- entidades pendientes;
- relaciones sin evidencia;
- nodos huérfanos;
- nodos archivados;
- profundidad máxima;
- ciclos inválidos.

Un nodo no podrá asignarse como hijo de sí mismo ni formar un ciclo.

## 7. Imágenes de perfil

Cada nodo tendrá una imagen opcional.

Fuentes permitidas:

1. recurso existente en Galería;
2. carga directa desde Jerarquía;
3. URL pública solo cuando la procedencia lo permita.

La interfaz permitirá:

- elegir archivo;
- recortar 1:1;
- revisar previsualización;
- asignar texto alternativo;
- mantener el recurso en Galería;
- reemplazar sin borrar la imagen anterior;
- utilizar el nombre del nodo como fallback;
- mostrar una inicial cuando no exista archivo.

La versión grande será 72 × 72 px. Las versiones compactas serán 44 × 44 px.

Las imágenes privadas se servirán mediante URLs firmadas y se regenerarán al recuperar foco o actualizar la vista. No se cachearán en el service worker.

## 8. Interacción del plano piramidal

Usar un lienzo 2D con nodos y conexiones:

- diseño piramidal por niveles;
- Holding centrado arriba;
- coordinadoras internas en la siguiente capa;
- derivados y entidades externas en niveles inferiores;
- ancho dinámico según el número de nodos;
- pan y zoom;
- ajuste automático al entrar;
- búsqueda que resalta coincidencias;
- filtros por alcance y estado;
- click para abrir la ficha;
- hover para mostrar resumen y procedencia;
- arrastrar para cambiar posición visual;
- arrastrar un nodo sobre otro para proponer relación padre-hijo;
- edición de relación con confirmación;
- minimapa opcional;
- orientación horizontal en escritorio;
- scroll, zoom mínimo y agrupación vertical en móvil.

Se debe evitar una dependencia pesada si el lienzo puede resolverse con un layout DOM/SVG estable. Si se usa un motor externo, preferir una librería integrada con React, accesibilidad y exportación SVG.

Cada movimiento visual debe separar:

- posición visual;
- jerarquía real.

Mover un nodo en pantalla no cambiará su relación empresarial hasta confirmar una acción explícita.

## 9. Conexiones

Cada línea tendrá significado visual:

- línea sólida: relación confirmada;
- línea punteada: inferida o por confirmar;
- línea gruesa: coordinación interna;
- línea azul o neutra: relación pública;
- línea roja: contradicción o conflicto pendiente.

Al seleccionar una línea se mostrará:

- entidad origen;
- entidad destino;
- tipo de relación;
- procedencia;
- evidencia;
- fuente;
- fecha;
- opción para confirmar, corregir o retirar.

## 10. Optimización de Entidades

Reemplazar la cuadrícula indiscriminada por una navegación optimizada:

### Vista principal

- resumen de totales;
- Internas;
- Externas;
- Sin clasificar;
- Inactivas;
- Por confirmar;
- Huérfanas;
- recientes;
- tabla compacta opcional.

### Tarjeta de entidad

- nombre;
- imagen;
- alcance;
- estado operativo;
- procedencia;
- coordinadora principal;
- cantidad de documentos;
- cantidad de relaciones;
- última actualización.

### Espacio de entidad

Conservar sus tabs actuales y añadir:

- Jerarquía;
- Clasificación;
- Responsable;
- Evidencia;
- Mejoras pendientes;
- Riesgos.

## 11. Módulo de mejora continua

Para encontrar espacios de mejora por sección:

- detectar una entidad sin imagen;
- detectar una entidad sin resumen;
- detectar una entidad sin relaciones;
- detectar una entidad sin responsable;
- detectar una entidad sin documentos;
- detectar vínculos con evidencia vacía;
- detectar nombres duplicados o alias;
- detectar dominios sin confirmar;
- detectar diferencias entre estado interno y estado público;
- detectar proyectos demo tratados como operación;
- detectar entidades internas sin coordinación.

Cada hallazgo tendrá:

- severidad;
- entidad afectada;
- criterio;
- acción sugerida;
- responsable;
- estado;
- decisión del Founder.

No se corregirá un dato societario sin revisión ni confirmación.

## 12. Búsqueda y filtros

Filtros globales:

- alcance;
- tipo;
- estado;
- propietario;
- coordinadora;
- procedencia;
- profundidad;
- entidad con evidencia;
- entidad sin imagen;
- entidad huérfana;
- entidad archivada.

La búsqueda deberá encontrar:

- nombre;
- nombre corto;
- alias;
- slug;
- descripción;
- responsable;
- coordinadora.

## 13. Seguridad y privacidad

- `/jerarquia` mantendrá el mismo guard Founder + AAL2;
- RLS seguirá controlando entidades y relaciones;
- las imágenes privadas usarán el bucket existente;
- no se mostrarán datos confidenciales de personas en la jerarquía;
- las relaciones económicas o societarias estarán restringidas a evidencia válida;
- la IA solo podrá sugerir relaciones, nunca confirmarlas;
- toda confirmación necesita acción humana.

## 14. Migración y carga

Fase de datos:

1. añadir campos y backfill conservador;
2. marcar Holding como raíz interna;
3. crear Capital, Society, Wholesales, Loom y Logistic como internas;
4. crear o reconciliar Tujo Wholesales, Tujo Logistics y Tujo Go;
5. importar relaciones confirmadas;
6. dejar las demás relaciones como `needs_confirmation`;
7. asignar imágenes solo desde activos disponibles;
8. ejecutar dry-run;
9. revisar conteos y ciclos;
10. aplicar importación sin sobrescribir ediciones.

Ninguna importación masiva moverá entidades externas a internas sin confirmación explícita.

## 15. Secuencia de implementación

### Fase J0 — Baseline

- verificar las 0001–0007 en Supabase;
- verificar el logo real y sus dimensiones;
- exportar una lista de entidades y relaciones;
- identificar nodos huérfanos;
- identificar contradicciones conocidas;
- crear una lista de decisiones pendientes.

Cierre:

- existe una base de datos de clasificación auditable;
- no hay cambios destructivos en entidades.

### Fase J1 — Datos

- crear migración `0008`;
- ampliar la ficha de entidad;
- añadir alcance, estado de propiedad y imagen;
- crear tipos de relación controlados;
- aplicar reglas de ciclo y parent_id;
- actualizar `verify.sql`;
- preparar backfill y rollback.

Cierre:

- las seis coordinadoras están clasificadas;
- las relaciones confirmadas están separadas de pendientes;
- el esquema permite evidencia y propietario.

### Fase J2 — Logo y navegación

- reemplazar el triángulo del sidebar;
- compartir el componente Brand;
- reemplazar el triángulo móvil;
- añadir `Jerarquía` a navegación;
- mantener el enlace `/red` como catálogo.

Cierre:

- no quedan marcas SVG temporales en el header;
- logo visible sin deformación;
- `/jerarquia` aparece en desktop y drawer.

### Fase J3 — Catálogo optimizado

- dividir `/red` por alcance;
- añadir métricas de calidad;
- reducir tarjetas ambiguas;
- incluir responsable y coordinadora;
- añadir modo tabla;
- conservar búsqueda y edición.

Cierre:

- una entidad se encuentra por nombre, alcance o responsable;
- ninguna entidad queda sin clasificación visible.

### Fase J4 — Lienzo piramidal

- construir nodos de perfil;
- mostrar líneas verificadas y propuestas;
- implementar layout piramidal;
- implementar pan y zoom;
- implementar búsqueda y filtros;
- abrir ficha al seleccionar nodo;
- confirmar relaciones antes de guardar;
- permitir posición visual sin alterar jerarquía.

Cierre:

- Holding aparece en la cima;
- coordinadoras aparecen en el segundo nivel;
- derivados aparecen abajo;
- líneas se muestran según confianza;
- móviles permiten navegar sin overflow.

### Fase J5 — Imágenes y gestión

- carga de perfil;
- recorte;
- texto alternativo;
- URLs firmadas;
- fallback por inicial;
- reemplazo y revisión.

Cierre:

- cada nodo puede tener imagen sin romper layout;
- imágenes privadas no quedan cacheadas;
- la imagen no se convierte en vínculo legal.

### Fase J6 — Calidad y mejoras

- dashboard de hallazgos;
- acciones sugeridas;
- ciclos;
- huérfanos;
- duplicados;
- relaciones vacías;
- entidades sin imagen;
- entidades sin responsable;
- prioridades por severidad.

Cierre:

- el sistema puede señalar vacíos sin inventar soluciones;
- el Founder puede cerrar o diferir cada hallazgo.

## 16. Pruebas

- build y typecheck;
- RLS AAL0/AAL1/AAL2;
- migración idempotente;
- rollback;
- backfill sin perder relaciones;
- detección de ciclos;
- prevención de self-parent;
- reordenamiento visual sin cambio de jerarquía;
- arrastrar nodos con confirmación;
- búsqueda por nombre y alias;
- filtro interno/externo;
- carga y reemplazo de imagen;
- URL firmada después de expirar;
- móvil a 360 px;
- pan y zoom con teclado;
- navegación desde nodo a entidad;
- exportación o impresión del plano;
- capturas Playwright;
- accesibilidad Axe.

## 17. Métricas de éxito

- 100% de las seis coordinadoras internas clasificadas;
- 0 relaciones circulares;
- 0 relaciones externas asumidas como propiedad sin evidencia;
- 100% de líneas con procedencia;
- 100% de imágenes con alternativa o inicial;
- 0 entidades huérfanas críticas sin explicación;
- ≤6 consultas funcionales al cargar Jerarquía;
- ≤200 ms para filtrar nodos locales;
- Lighthouse accesibilidad ≥95;
- 0 overflow horizontal a 360 px;
- navegación entre nodo y ficha en un solo click.

## 18. Riesgos

| Riesgo | Mitigación |
|---|---|
| Se confunde la jerarquía visual con propiedad legal | Mostrar procedencia, alcance y estados de confirmación |
| El plano se llena y pierde legibilidad | Agrupar por coordinadora y permitir expansión por rama |
| Las relaciones sugeridas se convierten en hechos | Líneas punteadas y confirmación humana obligatoria |
| Una imagen privada se expone | Storage privado y URLs firmadas |
| El backfill asigna entidades externas a Holding | Importación conservadora y dry-run |
| Los nodos visuales se desordenan | Separar posición visual de relaciones reales |
| Mover nodos es difícil en móvil | Controles de añadir y asignar padre visibles en ficha |
| Se mezcla cliente, aliado y propiedad | Modelo `scope` y `ownership_status` separados |
| Un ciclo rompe el plano | Constraints y validación antes de actualizar padre |

## 19. Estructura sugerida de entregables

1. `docs/PLAN_JERARQUIA_Y_ENTIDADES.md`;
2. migración `0008_entity_hierarchy.sql`;
3. tipos y consultas de entidades;
4. componente de marca y reemplazo del header;
5. ruta `/jerarquia`;
6. optimización de `/red`;
7. carga de imágenes;
8. lienzo y filtros;
9. detección de mejoras;
10. pruebas y despliegue.

## 20. Definición de terminado

Jerarquía estará terminado cuando:

- el header use el logotipo real;
- Holding sea la raíz visible;
- las seis coordinadoras internas estén claramente separadas;
- las derivaciones de Wholesales y Logistic sean visibles;
- las entidades externas estén clasificadas sin asumir propiedad;
- cada nodo pueda tener imagen, nombre y estado;
- el plano permita pan, zoom, búsqueda y navegación;
- las relaciones tengan evidencia y procedencia;
- la vista `/red` deje de mostrar todas las entidades como una cuadrícula plana;
- el sistema identifique vacíos y oportunidades sin modificar datos por sí solo;
- toda confirmación importante quede registrada y sea reversible.
