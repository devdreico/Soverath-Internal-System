# Plan maestro de implementación X1000 — SIS y Soverath

Complementado por [el plan específico de logotipo, jerarquía y entidades](./PLAN_JERARQUIA_Y_ENTIDADES.md).

> Corte de integración: 20 de diciembre de 2026.
> Fuentes: `Soverath.zip`, `PLAN_MAESTRO.md`, `PLAN_IMPLEMENTACION.md`, `PLAN_FRONTEND_UX.md`, `PLAN_IA_TOTP.md`, `docs/PLAN_REDISENO_X1000.md`, `INVENTARIO_DOMINIOS_PUBLICOS.md` y el repositorio actual.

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

### Lo que ya existe

- Next.js 16, React 19, TypeScript y Supabase.
- Supabase con migraciones `0001` a `0006`, RLS y propuestas de acción IA.
- Acceso Founder con contraseña y TOTP.
- PWA y rutas principales.
- Asistente único con allowlist de tablas y confirmación manual.
- Catálogo de 40 entidades públicas más 5 internas, 4 sistemas transversales y 6 proyectos.
- Documentación operativa importante: PODC, PAASP, MEHD, AION, SIPI, SOP SEIDO y D-FAIC.
- Tres activos con potencial de tracción: Presentto Online, KSPR y la operación SEIDŌ.

### Lo que impide operar

1. No existe confirmación pública verificable de migraciones, datos, MFA o catálogo importado en producción.
2. Galería declarada en navegación no está montada.
3. Mobile arrastra texto de 7–10 px, objetivos menores de 44 px y navegación duplicada.
4. Algunas vistas cargan hasta 14 tablas completas y una mutación relee todas.
5. Totales financieros mezclan ingresos, egresos y transferencias.
6. `accountBalance` puede retornar `NaN`.
7. El estado civil, societario y documental de Soverath contiene contradicciones y faltantes.
8. Más de la mitad de las superficies públicas están desactualizadas, con alias caídos o en demos.
9. La IA carece de rate limit, auditoría específica, observabilidad, resiliencia y evaluación.
10. No existe una única vista de madurez y de inversión de atención para los 63 repos y proyectos.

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
- móvil: Hoy, Red, Galería, Tareas y Asistente;
- resto de módulos en drawer con foco y teclado correctos;
- texto mínimo funcional de 12 px y cuerpo de 15 px móvil / 14 px desktop;
- controles táctiles de al menos 44 px;
- inputs móviles de al menos 16 px;
- 0 overflow horizontal a 360 px;
- un solo contenedor de scroll y `100dvh`;
- formularios largos en pantalla completa o bottom sheet;
- capturas rápidas completables en menos de 10 segundos.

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
- el estado exacto de las migraciones `0001` a `0006` queda registrado;
- los fallos conocidos tienen ticket y repro.

## Fase 1 — Correctivo de seguridad y operación

Objetivo: cerrar riesgos que impiden usar SIS hoy.

Entregables:

- Galería montada o reemplazada por estado de instalación/error explícito;
- piso móvil correcto y navegación única;
- reparación de totales financieros y `accountBalance`;
- health completo sin secretos;
- recuperación MFA y auditoría;
- rate limiting y auditoría específica de IA;
- retry, backoff y circuit breaker controlados;
- logs estructurados con redacción;
- prueba de propuestas caducadas, duplicadas y concurrentes.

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

## 8. Plan de ejecución por olas

### Ola 1 — 10 días

- activar baseline y verificación Supabase;
- confirmar Founder, MFA y variables;
- reparar Galería, móvil y totales;
- completar health y recuperación;
- ejecutar importación idempotente con vista previa;
- verificar si el catálogo base existe o debe cargarse.

### Ola 2 — 20 días

- fundaciones UI, rutas y React Query;
- Hoy, búsqueda y portafolio N0–N5;
- Red y entidad;
- documentos;
- captura rápida;
- auditoría IA inicial.

### Ola 3 — 30 días

- reconstruir Galería;
- ejecutar tablero de tareas;
- completar el registro de Personas y sus asignaciones;
- implementar proyectos y tracking lineal en Roadmap;
- conectar objetivos existentes como pasos de proyecto;
- métricas y movimientos;
- reporte semanal.

### Ola 4 — 30 días

- herramientas avanzadas de IA;
- evaluación de calidad;
- formalización de Soverath;
- reconciliación de catálogo;
- piloto de Presentto, KSPR o SEIDŌ;
- backups y continuidad.

Este plan se adapta a sesiones reales: cada bloque debe cerrarse con código, pruebas y deploy verificable. No se acumula trabajo sin criterio de salida.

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
