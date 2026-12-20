# Plan maestro de implementación X1000 — SIS y Soverath

Complementado por [el plan específico de logotipo, jerarquía y entidades](./PLAN_JERARQUIA_Y_ENTIDADES.md).

> Corte de integración: 20 de diciembre de 2026.
> Fuentes: `Soverath.zip`, `PLAN_MAESTRO.md`, `PLAN_IMPLEMENTACION.md`, `PLAN_FRONTEND_UX.md`, `PLAN_IA_TOTP.md`, `docs/PLAN_REDISENO_X1000.md`, `INVENTARIO_DOMINIOS_PUBLICOS.md` y el repositorio actual.
> Fuente activa de implementación: este documento. Los planes previos de UX/rediseño son antecedentes; no ejecutar diagnósticos que contradigan el estado verificado de la sección 2.

## 1. Decisión estratégica

SIS no será otro catálogo de proyectos. Será el **sistema operativo privado del Founder**:

- concentra identidad, estructura, documentos, decisiones y ejecución;
- separa hechos verificados, afirmaciones documentales y observaciones públicas;
- convierte ideas en misiones con dueño, fecha, dependencias y criterio de terminado;
- registra a todas las personas relacionadas con Soverath y conserva su vínculo, rol, estado y responsabilidad;
- convierte objetivos del apartado Objetivos en pasos ordenados dentro de proyectos y pipelines del apartado Roadmap;
- registra ingresos y egresos sin confundirse con facturación DIAN;
- gobierna el acceso a toda la red con una sola identidad Founder y AAL2;
- ayuda a elegir qué construir, qué detener y qué formalizar.

La ambición es reducir la carga de coordinación de la red, no multiplicar pantallas. El sistema debe responder en menos de tres segundos a las preguntas: ¿qué exige atención hoy?, ¿qué está operando realmente?, ¿qué debo decidir?, ¿qué cifra me falta?, ¿qué puede ejecutar la IA sin inventar?

## 2. Diagnóstico consolidado

### Estado verificado en el código (20 de diciembre de 2026)

- La base sí tiene páginas/rutas implementadas para Hoy, Red, Galería, Documentos, Objetivos, Métricas, Movimientos, Roadmap, Personas, Asistente y Configuración; no se debe repetir el diagnóstico antiguo de una Galería ausente. No todas se validaron autenticadas contra Supabase.
- Hay ocho migraciones (`0001`–`0008`) en el repositorio. Su existencia no demuestra que estén aplicadas en Supabase ni que la producción esté conectada.
- El acceso comprueba identidad Founder y AAL2 en el cliente, y el endpoint de IA vuelve a comprobar identidad/AAL2; las migraciones protegen tablas con RLS. El estado real de Auth, RLS, Storage, variables y despliegue no se verificó con credenciales.
- `/api/health` comprueba configuración básica y disponibilidad del endpoint Auth de Supabase; no confirma consultas SQL, migraciones, RLS, Storage ni generación IA.
- `public/soverath-logo.png` es arte negro con transparencia. En la marca anterior se ubicaba sobre un fondo oscuro y perdía contraste; header y login ahora reutilizan un marco negro con placa blanca interior.
- `useTable` propaga errores, pero varias páginas no muestran `isError`; Hoy convertía lecturas fallidas en listas vacías y métricas de cero. La primera corrección de esta revisión incluye errores visibles, reintento y el valor `—` cuando no hay datos.
- Hoy contaba vencimientos, tareas del día y misiones bloqueadas, pero omitía tareas bloqueadas y podía duplicar una tarea al añadir ese caso. La corrección usa una lista única y prioriza vencidas, bloqueadas y tareas del día.
- Movimientos ya separa transferencias en su resumen de página y la creación las registra con efecto `none`; no atribuir a la versión actual el defecto anterior de sumar transferencias como ingreso/gasto.
- En el corte inicial, las lecturas generales incluían `select("*")` y límites fijos de 1.000 filas; Camino 2 ya reemplaza ese patrón en las consultas principales por columnas explícitas y rangos paginados. Siguen fuera de este corte algunas lecturas de IA y Configuración, que requieren revisión específica por sus allowlists y alcance de datos.
- CI ejecutaba TypeScript y build; no tenía pruebas unitarias. Esta revisión añade un test de regresión de priorización de Hoy al flujo de CI. Los smoke E2E existentes cubren login, rutas protegidas y PWA, no flujos autenticados contra Supabase.
- La migración `0006` crea `system_ideas` y `0007` la elimina. Antes de aplicar esa secuencia o restaurar datos, el Founder debe confirmar si el descarte fue intencional; no ejecutar ni reescribir migraciones ya aplicadas desde esta revisión.
- La recuperación MFA está representada en una migración, pero no se encontró un flujo de emisión/uso de códigos en la aplicación. La tabla por sí sola no equivale a recuperación operativa.

Esta pasada cubre el código, migraciones y documentación versionados; no valida datos de producción, políticas efectivamente aplicadas, accesibilidad con herramientas externas, rendimiento real, credenciales ni servicios de terceros.

### Lo que ya existe

- Next.js 16, React 19, TypeScript, React Query y Supabase.
- Ocho migraciones versionadas, políticas RLS/AAL2, Storage privado previsto y propuestas de escritura IA de un solo uso.
- Acceso Founder con contraseña y TOTP; la configuración real del proyecto Supabase sigue sin comprobar.
- PWA, shell adaptable y rutas de los módulos listados arriba.
- Asistente con allowlist de tablas/campos y confirmación explícita de cambios.
- Modelo para entidades, relaciones, documentos, objetivos, proyectos, tareas, métricas, movimientos, personas, roadmap y recursos.
- Inventario público fechado y catálogo organizacional documentado; su estado de importación en producción no está verificado.

### Lo que impide operar

1. No hay evidencia en el repositorio de validación autenticada de producción, migraciones aplicadas, importación de catálogo o respaldo probado.
2. Los errores de consulta y los estados de carga/vacío no son consistentes entre módulos; una vista puede presentar una lectura fallida como vacía.
3. Las consultas completas/sin paginar y los límites fijos pueden truncar datos conforme crezca la red.
4. El tablero de Hoy no cubría todos los bloqueos; corregido en esta revisión con prueba de regresión.
5. La migración 0007 elimina una tabla creada por 0006; requiere decisión del Founder antes de aplicarse o reconstruirse.
6. El modelo operativo financiero sigue siendo v0.1: falta conciliación, adjuntos por movimiento, varias líneas y política de correcciones trazables.
7. El flujo de recuperación MFA aún requiere diseño/implementación de extremo a extremo y ensayo controlado.
8. La IA carece, según los límites documentados, de rate limit distribuido, evaluación automatizada y búsqueda híbrida con citas completas.
9. Faltan pruebas automatizadas de autorización AAL0/AAL1/AAL2 y de lectura/escritura reales con Supabase.
10. La formalización y relaciones de las unidades requieren confirmación del Founder; observaciones públicas no resuelven propiedad ni operación.

### Hecho no negociable

Ninguna afirmación pública, catalogada o contenida en una plantilla será tratada como hecho operativo. Se distingue:

- **Verificado**: disponible en sistema, repositorio funcional o registro real.
- **Declarado**: afirmación de documento, fundador o web.
- **Observado**: captura pública fechada.
- **Demo**: contenido local o de plantilla.
- **Pendiente**: dato conflictivo o sin evidencia.

## 3. Modelo objetivo

### 3.1 Núcleo de datos

El modelo debe usar entidades y relaciones como base, con una procedencia obligatoria por dato sensible:

- entidad;
- relación;
- documento;
- misión;
- proyecto;
- tarea y dependencia;
- métrica y medición;
- movimiento financiero;
- cuenta y reconciliación;
- activo y repositorio;
- persona y relación laboral, societaria o colaborativa;
- decisión;
- revisión/auditoría;
- riesgo;
- fuente con fecha y confianza.

No se deben mezclar libros contables personales, proyectos demo y patrimonio corporativo sin una fuente y una entidad propietaria.

### 3.2 Registro de personas

El apartado **Personas** será una base privada de todos los asociados a Soverath: Founder, socios, colaboradores, empleados, contratistas, operadores, asesores, proveedores clave, aliados y participantes de proyectos.

Cada persona tendrá como mínimo:

- identidad y datos de contacto;
- estado: activo, inactivo, pendiente de confirmar o histórico;
- relación con Soverath y con cada entidad;
- rol principal y responsabilidades;
- tipo de vínculo: societario, laboral, contractual, colaborativo, asesoría o temporal;
- entidades y proyectos asignados;
- objetivos y responsables a su cargo;
- contratos o documentos asociados;
- participación, porcentaje o beneficio pactado solo cuando exista evidencia;
- fecha de inicio y finalización;
- procedencia, fecha de observación y nivel de confidencialidad;
- notas internas editables y decisiones relevantes.

La información personal no se convierte en una lista pública. Se separará por visibilidad:

- datos operativos mínimos visibles dentro de SIS;
- datos legales y financieros con acceso Founder;
- documentos sensibles guardados en Storage privado;
- perfiles históricos conservados sin asignaciones activas.

Antes de marcar una relación como activa se requiere al menos una fuente verificable o una confirmación explícita del Founder. Las listas del SIPI, contratos o presentaciones se muestran como **declaradas** mientras no exista soporte adicional.

### 3.3 Modelo financiero mínimo correcto

Toda operación financiera tendrá:

- entidad y proyecto;
- cuenta origen y cuenta destino;
- tipo `income`, `expense`, `transfer`, `capital`, `loan`, `refund` o `adjustment`;
- importe, moneda, fecha efectiva, estado y referencia;
- balance registrado, conciliado, comprometido y proyectado;
- adjuntos y procedencia;
- reversión o corrección como nueva operación, nunca mutación silenciosa.

Las transferencias entre cuentas internas no se cuentan como ingresos ni gastos. Los saldos de cuenta derivan de eventos y deben rechazar cualquier `NaN`, importe negativo inválido o moneda distinta de la configurada.

### 3.4 Modelo de madurez

Cada unidad, activo o proyecto tendrá una escala única:

| Nivel | Significado |
|---|---|
| N0 Identificado | Nombre o concepto, sin producto ni responsable confirmado |
| N1 Documentado | Propósito, documento o ficha existente |
| N2 Diseñado | Código, prototipo o proceso técnico |
| N3 Desplegado | Web o app accesible |
| N4 Operando | Usuarios, pedidos, pagos o uso real verificables |
| N5 Escalando | Indicadores, recurrencia, margen y operación estable |

El nivel se calcula desde evidencia y no desde intención. Toda mejora debe subir una prueba medible de nivel.

### 3.5 Modelo de portafolio

La prioridad de una unidad combina:

- tracción verificable;
- recurrencia potencial;
- margen unitario conocido;
- riesgo legal;
- riesgo técnico;
- dependencia de Founder;
- esfuerzo de operación;
- capacidad disponible;
- alineación con Holding;
- reversibilidad.

El resultado no elimina el juicio humano: produce una recomendación visible, no una decisión automática.

### 3.6 Roadmap como sistema de ejecución

Cada proyecto del Roadmap será un **pipeline visual, lineal e interactivo** compuesto por objetivos existentes del apartado Objetivos. Un objetivo puede utilizarse como un paso completo dentro de varios proyectos solo si conserva una única fuente de progreso.

El pipeline tendrá:

- nombre y descripción del proyecto;
- entidad, coordinadora o área responsable;
- persona responsable y colaboradores;
- estado general del proyecto;
- fecha de inicio, objetivo y cierre;
- objetivos ordenados como pasos lineales;
- dependencias entre objetivos;
- estado de cada paso;
- progreso real calculado por objetivos y tareas completadas;
- riesgos, bloqueos y decisiones pendientes;
- documentos, métricas y movimientos vinculados;
- historial de cambios y responsables.

Estados de proyecto:

1. `draft`: proyecto creado, aún sin plan aprobado;
2. `planned`: objetivos y responsables definidos;
3. `in_progress`: ejecución activa;
4. `blocked`: al menos una dependencia crítica impide avanzar;
5. `at_risk`: existe riesgo relevante que aún no detiene el proyecto;
6. `completed`: todos los objetivos obligatorios están cerrados;
7. `paused`: ejecución detenida por decisión;
8. `cancelled`: proyecto cerrado sin continuar.

Estados de paso:

- `todo`;
- `in_progress`;
- `blocked`;
- `completed`;
- `skipped` solo con justificación y aprobación del Founder.

La interacción principal será lineal:

- arrastrar objetivos para reordenarlos;
- añadir un objetivo existente desde una búsqueda;
- crear un objetivo nuevo y vincularlo al proyecto;
- confirmar antes de retirar un objetivo;
- marcar dependencias y bloqueo;
- abrir el detalle de objetivo sin salir del pipeline;
- asignar responsable y fecha directamente desde el paso;
- completar un paso solo si cumple sus criterios de terminado;
- permitir que una dependencia bloqueada detenga el avance automático.

Al completar un objetivo:

- se actualiza su estado global;
- se recalcula el progreso del proyecto;
- se registra quién completó qué y cuándo;
- se puede avanzar automáticamente al siguiente paso si no tiene dependencias pendientes;
- se crea una entrada de actividad y, si corresponde, una decisión o revisión.

El proyecto también tendrá una vista de:

- línea completa para desktop;
- tarjetas verticales para móvil;
- timeline por fecha;
- lista compacta para búsqueda;
- riesgos y bloqueos;
- carga de trabajo por persona;
- objetivos vencidos;
- historial de cambios.

## 4. Arquitectura de producto

### 4.1 Rutas principales

| Ruta | Propósito |
|---|---|
| `/hoy` | atención, vencidas, decisiones, cambios y captura rápida |
| `/red` | entidades, relaciones, procedencia y espacios por unidad |
| `/galeria` | activos, archivos y conocimiento visual |
| `/documentos` | documentos internos y versiones |
| `/objetivos` | misiones, resultados y criterios |
| `/personas` | asociados, responsabilidades, vínculos y asignaciones |
| `/metricas` | mediciones, metas y tendencias |
| `/movimientos` | tesorería y operación financiera |
| `/roadmap` | proyectos, pipelines interactivos y seguimiento lineal |
| `/asistente` | contexto, búsqueda, resumen y propuestas |
| `/configuracion` | seguridad, fuentes, importación y preferencias |

Cada vista tendrá URL, estado reversible, back, paginación y restauración de navegación.

### 4.2 Shell y experiencia

- monocromo editorial, con tipografía Montserrat y jerarquía visual fuerte;
- sistema común de superficies con bordes más visibles y esquinas amplias: `--radius-sm: 13px`, `--radius: 20px`, `--radius-lg: 28px`; mantener pastillas circulares y avatares como excepciones intencionales;
- líneas `--line: #d7d7d0` y `--line-strong: #b4b4ab`; tarjetas con sombra discreta y overlays con sombra más marcada;
- móvil: Hoy, Red, Galería, Tareas y Asistente;
- resto de módulos en drawer con foco y teclado correctos;
- texto mínimo funcional de 12 px y cuerpo de 15 px móvil / 14 px desktop;
- controles táctiles de al menos 44 px;
- inputs móviles de al menos 16 px;
- 0 overflow horizontal a 360 px;
- un solo contenedor de scroll y `100dvh`;
- formularios largos en pantalla completa o bottom sheet;
- capturas rápidas completables en menos de 10 segundos.

#### Aplicación del sistema visual y logo

Implementación de referencia (completada parcialmente en esta revisión):

1. `public/soverath-logo.png`: conservar el archivo original, sin invertirlo ni editar los píxeles. El arte negro transparente necesita una superficie blanca inmediata.
2. `components/ui/soverath-mark.tsx` y `components/ui/soverath-mark.module.css`: usar un único componente de marca, con marco exterior negro, placa interior blanca y tamaños `small`, `medium` y `large`.
3. `components/shell/app-shell.tsx` + `components/shell/app-shell.module.css`: montar la marca compartida en la cabecera de navegación desktop, el header móvil y la cabecera del drawer; eliminar el logo oscuro de bajo contraste.
4. `app/(auth)/login/page.tsx` + `app/(auth)/login/login.module.css`: sustituir el SVG provisional por el mismo componente; usar tarjeta de login con borde negro de 2 px, radio amplio y fondo claro.
5. `app/globals.css`, `components/ui/ui.module.css`, `components/ui/surfaces.module.css` y los módulos CSS de Red, Jerarquía, Objetivos, Métricas, Movimientos, Roadmap, Personas, Biblioteca y Asistente: tomar radios y grosores de los tokens, no fijar estilos nuevos por módulo. Una marca blanca futura debe ir sobre placa negra; nunca aplicar `filter: invert()` al PNG sin revisión visual.
6. Añadir comprobación visual en `tests/smoke.spec.ts`: marco calculado `rgb(15, 15, 14)`, placa `rgb(255, 255, 255)`, imagen `/soverath-logo.png` visible, sin overflow en 360/390/768/1280 px. Para el shell autenticado, revisar además desktop, móvil y drawer con sesión QA.

Terminado cuando el contraste negro/blanco pasa la prueba, la imagen no se deforma, los controles conservan mínimo táctil de 44 px y todas las superficies clave siguen legibles tras el aumento de radios. No redondear inputs/controles de forma que altere foco, área táctil ni scroll.

### 4.3 Datos y rendimiento

- React Query con claves por dominio y invalidación quirúrgica;
- columnas explícitas en cada consulta;
- listados sin contenido completo de documentos;
- paginación por defecto;
- máximo recomendado de seis consultas funcionales por vista;
- mutaciones optimistas solo donde exista reversión segura;
- firmas de storage cacheadas y renovadas;
- code splitting por ruta;
- query de sesión limpiada al cerrar sesión.

## 5. Seguridad y gobierno

Las siguientes reglas son invariantes:

1. Sin sesión no hay lectura ni escritura.
2. AAL1 no accede a datos privados.
3. AAL2 es obligatorio para aplicación y asistente.
4. RLS sigue validando toda operación.
5. Storage privado sigue privado.
6. No se entrega SQL arbitrario ni service role al navegador.
7. Toda propuesta IA caduca, se valida contra conflictos y requiere confirmación.
8. Los proveedores de IA reciben solo texto autorizado; no reciben secretos ni binarios sin aprobación.
9. Los registros no autorizados se abstienen o indican evidencia insuficiente.
10. La auditoría conserva actor, recurso, acción y resumen sin guardar secretos.

El plan incluye bloqueo de re-enrolamiento MFA sin AAL2 previo, códigos de recuperación de un solo uso, timeout de inactividad y una matriz AAL0/AAL1/AAL2 probada.

## 6. Estrategia de implementación

## Fase 0 — Baseline y prueba de realidad

Objetivo: conocer exactamente qué está vivo y qué falta antes de cambiar datos.

Entregables:

- tag y respaldo antes del rediseño;
- `npm ci`, typecheck y build verdes;
- aplicación de `supabase/verify.sql` sobre staging o producción;
- inventario de variables sin exponer valores;
- matriz de auth y AAL2;
- prueba de acceso, storage y migraciones;
- captura de rutas principales en cuatro anchos;
- inventario de errores, llamadas y consultas por vista;
- decisión explícita sobre Supabase real de producción.

Criterios de salida:

- no se continúa con datos reales si no existe una cuenta Founder verificable;
- el estado exacto de las migraciones `0001` a `0008` queda registrado y se aclara el efecto de `0006` seguido de `0007`;
- los fallos conocidos tienen ticket y repro.

## Fase 1 — Correctivo de seguridad y operación

Objetivo: cerrar riesgos que impiden usar SIS hoy.

Entregables:

- estados de carga, error y vacío consistentes en todas las vistas; Hoy ya muestra fallos y permite reintentar;
- piso móvil correcto y navegación única;
- verificar las invariantes financieras en UI, SQL y pruebas; transferencias no deben alterar ingresos/egresos y ningún agregado debe producir `NaN`;
- health completo sin secretos;
- recuperación MFA de extremo a extremo, no solo una tabla de hashes;
- rate limiting y auditoría específica de IA;
- retry, backoff y circuit breaker controlados;
- logs estructurados con redacción;
- prueba de propuestas caducadas, duplicadas y concurrentes.
- revisión del efecto de `0006`/`0007` antes de aplicar migraciones o reconstruir datos.

Criterios de salida:

- login y MFA verificados;
- una propuesta vencida no puede ejecutarse;
- una transferencia no altera el total mensual;
- ningún saldo puede ser `NaN`;
- `/api/health` revela estado sin revelar secretos.

## Fase 2 — Fundaciones de interface y datos

Entregables:

- rutas reales y layouts compartidos;
- Auth, error boundaries y Query providers;
- shell desktop/móvil y bottom sheets;
- primitives UI y CSS tokens;
- PWA con shell offline seguro;
- command palette;
- captura rápida;
- consulta paginada con columnas explícitas;
- invalidación y caché por dominio;
- vistas vacías, cargando y error consistentes.

Criterios de salida:

- todas las rutas tienen deep link y back;
- ≤6 consultas funcionales en vistas principales;
- 360 px sin overflow;
- controles táctiles ≥44 px;
- caché y conversación se limpian al salir.

## Fase 3 — Hoy y control de portafolio

Entregables:

- vista Hoy basada en atención real;
- vencidas, bloqueadas, riesgos y decisiones pendientes;
- pulso financiero válido;
- cambios recientes;
- última entidad/documento abierto;
- búsqueda global;
- semáforo N0–N5 por unidad;
- matriz de priorización;
- resumen por Holding, coordinadora o entidad.

Criterios de salida:

- el Founder puede decidir en una pantalla qué requiere atención;
- ningún dato demo aparece como real;
- toda entidad muestra procedencia y madurez.

## Fase 4 — Red, documentos y galería

Entregables:

- lista y detalle de entidad;
- procedencia visible;
- relaciones y jerarquías reconciliadas;
- documentos con búsqueda y versiones;
- galería completa con carpetas, filtros, lote y lightbox;
- previews WebP, firmado por lotes y caída al original;
- subida con progreso, cancelación y rollback;
- selección múltiple y borrado confirmable;
- conteos separados por área.

Criterios de salida:

- ningún estado vacío falso;
- subir, mover y borrar funciona a 390 y 1280 px;
- descargas y archivos firmados no quedan cacheados en el service worker;
- árboles y ciclos de carpetas cumplen reglas de integridad.

## Fase 5 — Ejecución y planeación

Entregables:

- misiones, proyectos y tareas;
- dependencias reales;
- responsables y criterios de terminado;
- tablero móvil y desktop;
- registro de personas y asignaciones;
- pipeline lineal de proyectos en Roadmap;
- objetivos reutilizables como pasos de uno o varios proyectos;
- estados, progreso, bloqueo y dependencias;
- vistas lineal, timeline y móvil;
- carga de trabajo por persona;
- riesgos, decisiones e historial por proyecto;
- revisiones diaria y semanal.

Criterios de salida:

- una tarea bloqueada no puede cerrarse;
- una misión tiene resultado medible y fecha;
- un objetivo solo puede añadirse al proyecto desde el catálogo aprobado;
- reordenar objetivos conserva dependencias válidas;
- completar un paso recalcula el progreso del proyecto;
- retirar un objetivo deja un registro en el historial;
- cada proyecto tiene responsable y fecha objetivo;
- ninguna persona queda asignada sin aparecer en el apartado Personas.

## Fase 6 — Operación financiera

Entregables:

- cuentas y movimientos;
- líneas múltiples;
- adjuntos;
- conciliación;
- transferencia validada;
- categorías y proyectos;
- saldos registrados, conciliados, comprometidos y proyectados;
- revisión mensual;
- exportaciones auditables.

Criterios de salida:

- transferencias no afectan ingresos ni gastos;
- doble verificación de origen/destino;
- ninguna operación financiera queda sin entidad o explicación;
- un movimiento puede corregirse sin perder historia.

## Fase 7 — IA útil y auditable

Entregables:

- búsqueda híbrida de entidades y documentos;
- resumen por Holding o coordinadora;
- citas con registro, fuente y fecha;
- métricas derivadas con separación observado/meta;
- herramientas de portafolio y atención;
- propuestas multi-campo con preview;
- evaluación de exactitud y abstención;
- pruebas AAL0/AAL1/AAL2;
- observabilidad de latencia, proveedores y cuota.

Criterios de salida:

- toda afirmación operativa tiene procedencia;
- no se inventan fuentes ni cifras;
- una tool call incorrecta falla la evaluación;
- una lectura o propuesta queda auditable.

## Fase 8 — Integración y formalización de Soverath

Objetivo: convertir conocimiento y proyectos dispersos en estructura gobernable.

Entregables:

- reconciliación de personas, socios, colaboradores y históricos;
- asignación de propietarios y responsables por entidad y proyecto;
- evidencia y revisión de vínculos laborales, societarios y contractuales;
- reconciliación del catálogo de 45 entidades con dueño y coordinación;
- normalización de nombres y aliases;
- resolución del conflicto Aion/Quonceptory;
- definición de KSPR, KSPR Community y KSPR Desktop;
- relación jurídica y técnica de KSPR con Aeperion;
- inventario de repos activos, personales y de terceros;
- separación entre productos Holding y proyectos de clientes;
- cierre de alias y dominio canónico por unidad;
- decisión sobre Society, AELOCK, Aeperion Chat y Presentto Comunidad;
- checklist de certificación S.A.S., NIT, Cámara, contratos y accionariado;
- políticas de datos personales para VIALTS y DACO.

No se atribuye propiedad ni jerarquía sin confirmación de Founder. Tampoco se lanza una promesa de rentabilidad o captación sin revisión legal.

## 7. Prioridad de portafolio

### Bandeja A — estabilizar primero

1. SIS.
2. Presentto Online.
3. KSPR.
4. Soverath Holding Web.
5. formalización legal y contabilidad.

Razón: son las piezas con mejor combinación de software vivo, documentación y capacidad de generar operación medible sin depender de la construcción física.

### Bandeja B — validar como producto

- Miri Ads, solo después de reemplazar auth demo y pagos demo.
- POSYTRON, solo después de migrar localStorage a persistencia real y pasarela verificable.
- VIALTS, solo con marco legal de salud y privacidad.
- Quonceptory Academy, solo con backend y modelo de cohorte real.
- KSPR Community/Desktop, según si son canal comercial, producto o soporte.
- Presentto Map, como feature o producto separado según uso real.

### Bandeja C — operación física con piloto

- SEIDŌ, por SOP y documentación, pero sin promesa financiera hasta tener cocina, ventas y estados.
- Miri Ads, con piloto local pequeño y evidencia real.
- Tujó Logistics/Wholesales, con rutas, operador, comisión y conciliación verificables.
- Tiendas, solo después de inventario y checkout real.

### No construir antes

- motor MEHD general;
- nodo K1 a escala;
- nuevos módulos de salud;
- captación de terceros;
- facturación DIAN;
- multiusuario;
- streaming IA;
- OCR masivo;
- modo offline de datos;
- rediseños visuales de 63 repos independientes.

## 8. Plan de ejecución por caminos

Cada camino produce cambios pequeños y verificables. No se ejecutan migraciones ni despliegues en producción desde una tarea local sin aprobación y validación Founder.

### Camino 0 — Verdad de producción (bloqueante, manual)

1. En Supabase, registrar si `0001`–`0008` fueron aplicadas y ejecutar `supabase/verify.sql`.
2. Confirmar en Auth el UUID Founder, MFA TOTP y AAL2; no copiar secretos al chat.
3. Revisar bucket privado `sis-private`, políticas RLS y variables mediante nombres/booleanos, nunca valores.
4. Antes de aplicar `0007`, confirmar si se acepta el borrado de `public.system_ideas` creado por `0006`; preservar/exportar datos si existen. No editar retroactivamente una migración aplicada.
5. Aceptación: evidencia de staging/producción y backup restaurable en staging; si falta un punto, no cargar datos operativos reales.

### Camino 1 — Identidad visual coherente (entrega local en esta revisión)

1. Tokens globales en `app/globals.css`; componentes en `components/ui/ui.module.css` y `components/ui/surfaces.module.css`.
2. Marca común en `components/ui/soverath-mark.tsx` y `.module.css`, usada desde `components/shell/app-shell.tsx` y `app/(auth)/login/page.tsx`.
3. Personalizar superficies de `components/shell/app-shell.module.css`, `app/(auth)/login/login.module.css` y módulos por vista con radios/bordes compartidos.
4. Verificar contraste del marco/plaque en `tests/smoke.spec.ts`; ejecutar `npm run check`, `npm run test:unit` y `npm run test:e2e`.
5. Aceptación: 4 anchos sin overflow, logo legible sin filtros, campos/controles ≥44 px de alto y contraste marcado pero no pesado.

### Camino 2 — Errores, datos y rendimiento (código)

1. **Entregado en esta revisión:** `lib/queries.ts` usa columnas explícitas en las lecturas principales y rangos ordenados por clave estable. `lib/pagination.ts` recupera páginas de 500 filas hasta completar el resultado; sobre 10.000 filas falla con un mensaje visible en vez de aceptar datos truncados. Las bibliotecas conservan su carga incremental por rangos.
2. **Entregado parcialmente:** `components/ui/index.tsx` ofrece aviso y reintento en Hoy, Red, Documentos, Galería, Métricas, Movimientos, Objetivos, Personas, Jerarquía, Roadmap y detalles. El aviso permanece ante errores de refetch con datos stale; los estados iniciales distinguen carga, error y vacío en las vistas ajustadas. Falta revisar las consultas auxiliares restantes y las superficies de IA/Configuración.
3. **Entregado parcialmente:** `lib/storage.ts` ahora propaga errores de eliminación y firma por lote; Galería identifica una vista previa sin URL, y las descargas notifican fallos. La subida conserva errores por archivo y hace visible también un fallo de limpieza. Falta probar permisos, URLs firmadas y borrados autenticados contra staging.
4. En `components/providers.tsx`, medir invalidaciones y limitar recargas completas; conservar limpieza de datos privados al cerrar sesión.
5. **Entregado:** tests de regresión en `lib/pagination.test.mjs` y `lib/dashboard.test.mjs`, ejecutados por CI; Playwright queda en `tests/*.spec.ts`.
6. Aceptación: ninguna lectura supera 10.000 filas sin error explícito; error no equivale a lista vacía/cero; toda escritura fallida se comunica; la vista crítica usa máximo seis consultas útiles. Aún falta medir el número real de consultas y optimizarlo por ruta.

### Camino 3 — Cockpit diario y ejecución (código + definición de Founder)

1. Extender `app/(sis)/hoy/page.tsx` y `lib/dashboard.ts` con proyectos en riesgo, decisiones pendientes y actividad reciente solo después de definir en SIS sus fuentes y estados; no inferirlos del texto público.
2. Mantener el arreglo de tareas vencidas/bloqueadas probado en `lib/dashboard.test.mjs`; crear pruebas para fechas locales, duplicados y ausencia de datos.
3. **Entregado parcialmente en este corte:** se alinean los estados de Objetivos/Tareas con las restricciones de `0001_sis_base.sql`; se pueden editar fichas y tareas, revisar progreso y vincular cada objetivo a proyectos del Roadmap. En `app/(sis)/roadmap/page.tsx`, el estado del paso se mantiene separado del estado global del objetivo.
4. Solo si la estructura actual no soporta relaciones/dependencias, crear una migración siguiente aditiva en `supabase/migrations/`, con claves foráneas, restricciones anti-ciclo, índice y políticas Founder/AAL2; probar rollback en staging antes de producción.
5. Aceptación: Hoy muestra responsable/fecha/bloqueo con origen navegable; tareas bloqueadas y completadas permanecen diferenciadas y los cierres son explícitos; el estado local de un paso no sustituye al estado global del objetivo.

### Camino 3A — Objetivos, tareas y Roadmap

#### Análisis

- La base admite objetivos `planned`, `active`, `blocked`, `completed` y `cancelled`; la interfaz ofrecía `paused`, que la restricción SQL rechaza. La columna de cancelados tampoco estaba visible.
- Las tareas admiten `todo`, `doing`, `blocked` y `done`, pero la ficha solo alternaba entre pendiente y completada. Aunque la creación recogía prioridad, fecha y notas, la ficha no permitía editar esos datos.
- El Roadmap ya permite añadir un objetivo a la vez como paso, pero solo desde la vista del proyecto. No mostraba el seguimiento de tareas asociado y, al completar un paso, también marcaba completado el objetivo global; esto confunde estado de un proyecto con estado del objetivo, especialmente si el objetivo participa en varios proyectos.
- El esquema actual ya soporta el flujo requerido (`roadmap_project_steps` tiene unicidad por proyecto/objetivo). No se requiere migración ni se copiará la fecha objetivo global a la fecha local del paso sin una decisión explícita.
- `missions.success_metric` es texto libre y no tiene relación con `metrics`/`metric_values`; el progreso implementado mide tareas, no afirma un resultado cuantitativo de negocio.

#### Implementado

1. `lib/objective-tracking.ts` centraliza estados válidos y calcula progreso sin mostrar un 0% engañoso cuando aún no hay tareas; `lib/objective-tracking.test.mjs` cubre tareas completadas, activas, bloqueadas y objetivo sin tareas.
2. `app/(sis)/objetivos/page.tsx` ofrece carriles para todos los estados de misión aceptados por SQL, edición de objetivo, selección explícita del estado de cada tarea, edición de nombre/notas/prioridad/fecha y avance con conteos de bloqueo.
3. Desde el detalle de objetivo se puede agregarlo individualmente a cualquier proyecto que aún no lo tenga. El vínculo informa sus proyectos actuales, evita duplicados en la interfaz y conserva la restricción única de base de datos como última defensa. La fecha del paso es opcional e independiente.
4. `app/(sis)/roadmap/page.tsx` muestra el avance de tareas de cada objetivo incluido y deja de cambiar automáticamente el estado global del objetivo cuando cambia el paso local. Los errores de sincronización del paso/proyecto se reportan explícitamente.
5. `lib/roadmap-order.ts` conserva las posiciones originales si falla una escritura de reordenamiento cuando la compensación también se completa; si falla, la interfaz informa el segundo error y vuelve a consultar. Los controles se desactivan durante la operación y ante datos de pasos con error o recarga.

#### Siguiente plan y aceptación

1. Validar en staging, con Founder/AAL2, crear/editar/cambiar estado de objetivo y tarea; verificar que `cancelled` se guarda y que no se intenta escribir `paused`.
2. Añadir un mismo objetivo a dos proyectos diferentes y confirmar que cada proyecto mantiene su estado/fecha de paso; intentar repetirlo en el mismo proyecto y verificar el rechazo controlado.
3. Confirmar con Founder si el cierre de un objetivo debe requerir todas sus tareas completadas, y cómo se gestionan reaperturas, cancelaciones y tareas bloqueadas. Hasta esa decisión, el sistema muestra el estado y progreso, pero no impone una cascada de cierre.
4. Definir con Founder si el indicador de éxito seguirá como texto o se vinculará a una métrica SIS con unidad, fuente y periodo; no presentar el porcentaje de tareas como logro del resultado del objetivo.
5. En una migración futura solo si Founder lo aprueba: dependencias de tareas, motivo de bloqueo estructurado, responsables, criterios de terminado e historial de cambios de estado; incluir políticas Founder/AAL2, índices, validación anti-ciclos y pruebas de restauración.
6. La compensación cliente evita dejar un fallo silencioso, pero no es una transacción: si se exige consistencia frente a escrituras simultáneas, diseñar una RPC transaccional con política Founder/AAL2 y probarla en staging antes de adoptarla.
7. Aceptación: todos los estados que ofrece la interfaz existen en SQL; el porcentaje usa únicamente tareas completadas y distingue tareas sin iniciar/sin datos; fallos no dejan éxito aparente; objetivo y paso mantienen estados independientes; un objetivo se vincula por separado a varios proyectos sin duplicarse dentro del mismo; el reordenamiento restaura el orden ante error o comunica que la restauración falló.

### Camino 4 — Libro operativo confiable (diseño Founder antes del código)

1. Definir con Founder cuentas, categorías, líneas, lote/ubicación, conciliación, y corrección/reversión. COP sigue siendo moneda inicial; no crear tarifas ni movimientos desde inventarios públicos.
2. Mantener los eventos y saldos derivados en `supabase/migrations/0001_sis_base.sql`; cualquier cambio real va en una migración aditiva posterior, no alterando datos/productos existentes sin plan de backfill.
3. Actualizar `app/(sis)/movimientos/page.tsx`, `lib/types.ts`, `lib/queries.ts` y las pruebas de suma/transferencia/reversión.
4. Aceptación: traslado no cuenta como ingreso/egreso, origen y destino cuadran, cifras no aceptan `NaN`, y todo ajuste deja rastro de auditoría.

### Camino 5 — MFA, IA y gobierno (código + validación staging)

1. MFA: completar emisión y consumo de códigos de recuperación en `app/(sis)/configuracion/page.tsx`, `lib/auth/provider.tsx` y funciones SQL restringidas; guardar solo hashes, limitar reintentos, consumo de un solo uso y exigir sesión/operación controlada.
2. Antes de ampliar tabla/RPC, revisar `supabase/migrations/0004_mfa_recovery_codes.sql`; añadir migración nueva si `0004` ya está aplicada.
3. IA: limitar solicitudes con almacenamiento compartido (no memoria del proceso Vercel) en `app/api/ai/chat/route.ts`; responder `429` con `Retry-After`, sin guardar prompts completos como métrica.
4. Incorporar evaluación con fixtures sintéticos, citas `registro/fuente/fecha`, abstención cuando falte evidencia y tests AAL0/AAL1/AAL2; mantener JWT del Founder/RLS, allowlists y propuestas de escritura de un solo uso.
5. Aceptación: código de recuperación se usa una sola vez, AAL1 no lee/escribe, IA no ejecuta sin confirmación y rate limit funciona entre instancias de servidor.

### Camino 6 — Liberación

1. Correr `npm run check`, `npm run test:unit`, `npm run test:e2e` y pruebas autenticadas en staging.
2. Ejecutar SQL de verificación, comprobar Storage privado, restore de backup y salud de dependencias.
3. Revisar cambios visuales en 360/390/768/1280 y accesibilidad por teclado/lector.
4. Con aprobación Founder: desplegar por el pipeline habitual, verificar `/api/health` y `https://ss.presentto.online`, y comprobar que el dominio SSO sigue protegido.
5. Aceptación: deploy listo, rollback conocido, sin errores de consola/red críticos y ninguna operación se anuncia como validada sin evidencia.

## 9. Métricas maestras

| Métrica | Meta inicial |
|---|---|
| vistas sin overflow a 360 px | 100% |
| objetivos táctiles menores de 44 px | 0 |
| consultas funcionales por vista crítica | ≤6 |
| captura de movimiento | <30 s |
| acceso sin MFA permitido | 0 |
| propuestas IA ejecutadas sin confirmación | 0 |
| propuestas vencidas ejecutables | 0 |
| datos demo mostrados como reales | 0 |
| totales financieros con NaN | 0 |
| unidades sin procedencia | 0 |
| build verde por bloque | 100% |
| Lighthouse móvil performance | ≥90 |
| Lighthouse accessibility/best practices | ≥95 |
| rutas críticas con E2E | 100% |

## 10. Pruebas obligatorias

- Playwright en 360, 390, 768 y 1280 px.
- Login, logout, AAL0/AAL1/AAL2 y recovery.
- RLS en lectura y escritura.
- Storage público/privado.
- propuesta IA caducada, repetida y en conflicto.
- subida, preview, refresh, mover y borrar archivo.
- ingreso, gasto y transferencia.
- misión con dependencia bloqueada.
- objetivo añadido, reordenado y completado dentro de un proyecto.
- proyecto bloqueado, reanudado y cerrado.
- carga de trabajo y asignación de Personas.
- importación idempotente sin sobrescritura.
- accesibilidad con Axe y navegación por teclado.
- health con variables ausentes.
- deploy y rollback de Vercel.

## 11. Reglas de gobierno

- cada commit a `main` debe dejar un bloque desplegable;
- no se hacen cambios destructivos sobre datos reales sin copia QA;
- no se interpreta un 200 de una web como operación;
- no se convierten precios, pedidos o métricas públicas en datos internos;
- no se usa facturación o rentabilidad sin entidad formal;
- no se incorpora un producto sin propietario, fuente y responsable;
- no se aumenta scope sin entregar el bloque actual;
- todo dato sensible tiene procedencia y una revisión posible;
- todo proyecto nace con responsable, objetivo y criterio de terminado;

## 12. Definición final de terminado

SIS está terminado como centro de mando cuando puede responder:

1. qué es real y qué es supuesto;
2. qué unidad necesita atención;
3. qué riesgo legal o técnico bloquea una operación;
4. qué se construirá después y por qué;
5. qué misión debe ejecutarse hoy;
6. qué tarea está bloqueada;
7. cuánto dinero está registrado, conciliado, comprometido y proyectado;
8. qué documentos respaldan una decisión;
9. qué hizo la IA;
10. qué puede recuperarse ante una pérdida de acceso.

El éxito no será desplegar muchas funciones. Será lograr que una sola persona pueda dirigir la red sin perder control, evidencia o velocidad.
