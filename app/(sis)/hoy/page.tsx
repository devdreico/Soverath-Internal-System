"use client";

import Link from "next/link";
import { ArrowRight, CalendarClock, CircleAlert, FileText, Sparkles, Target, Wallet } from "lucide-react";
import { PageHeader, Badge, Skeleton, buttonClass } from "@/components/ui";
import { useDocuments, useEntities, useMissions, useOperations, useTasks } from "@/lib/queries";
import { formatCOP, formatDate, greeting, localDateKey, monthLabel, statusTone, titleCase } from "@/lib/format";
import { getTodayAttention } from "@/lib/dashboard";
import s from "@/components/ui/surfaces.module.css";

export default function HoyPage() {
  const missions = useMissions();
  const tasks = useTasks();
  const operations = useOperations();
  const documents = useDocuments();
  const entities = useEntities();

  const today = localDateKey();
  const monthKey = today.slice(0, 7);

  const openTasks = (tasks.data ?? []).filter((task) => task.status !== "done");
  const attention = getTodayAttention(tasks.data ?? [], missions.data ?? [], today);
  const monthOperations = (operations.data ?? []).filter((operation) => operation.occurred_on?.slice(0, 7) === monthKey);
  const income = monthOperations.filter((operation) => operation.account_effect === "increase").reduce((total, operation) => total + Number(operation.amount_cop ?? 0), 0);
  const expense = monthOperations.filter((operation) => operation.account_effect === "decrease").reduce((total, operation) => total + Number(operation.amount_cop ?? 0), 0);
  const nearMissions = (missions.data ?? [])
    .filter((mission) => mission.target_date && mission.status !== "completed" && mission.status !== "cancelled")
    .filter((mission) => {
      const days = (new Date(`${mission.target_date!.slice(0, 10)}T12:00:00`).getTime() - Date.now()) / 86_400_000;
      return days >= -1 && days <= 21;
    })
    .slice(0, 5);
  const recentDocs = (documents.data ?? []).slice(0, 4);
  const entityName = (id?: string | null) => entities.data?.find((entity) => entity.id === id)?.name ?? (entities.data ? "Sin entidad" : "Entidad no disponible");
  const loading = missions.isLoading || tasks.isLoading || operations.isLoading;
  const dataSources = [
    { label: "objetivos", query: missions },
    { label: "tareas", query: tasks },
    { label: "movimientos", query: operations },
    { label: "documentos", query: documents },
    { label: "entidades", query: entities },
  ];
  const failedSources = dataSources.filter(({ query }) => query.isError);
  const retrying = dataSources.some(({ query }) => query.isFetching);
  const retryFailedSources = () => Promise.all(failedSources.map(({ query }) => query.refetch()));

  return (
    <div className="page">
      <PageHeader
        eyebrow={monthLabel()}
        title={`${greeting()}, Andrei.`}
        description="Tu centro de mando: lo que exige atención, lo que avanza y lo que sigue."
        actions={<Link href="/asistente" className={buttonClass("dark")}><Sparkles size={16} /> Preguntar a SIS</Link>}
      />

      <div className={s.stack}>
        {loading ? (
          <div className={s.stats}>{[0, 1, 2, 3].map((index) => <div key={index} className={s.stat}><Skeleton height={10} width={70} /><Skeleton height={24} width={110} /></div>)}</div>
        ) : (
          <div className={s.stats}>
            <div className={s.stat}><span className={s.statLabel}>Requiere atención</span><span className={s.statValue}>{tasks.data !== undefined && missions.data !== undefined ? attention.totalCount : "—"}</span><span className={s.statHint}>{tasks.data !== undefined && missions.data !== undefined ? `${attention.overdueCount} vencidas · ${attention.blockedCount} bloqueadas` : "Datos no disponibles"}</span></div>
            <div className={s.stat}><span className={s.statLabel}>Tareas abiertas</span><span className={s.statValue}>{tasks.data !== undefined ? openTasks.length : "—"}</span><span className={s.statHint}>{tasks.data !== undefined ? `${attention.dueTodayCount} para hoy` : "Datos no disponibles"}</span></div>
            <div className={s.stat}><span className={s.statLabel}>Ingresos del mes</span><span className={`${s.statValue} ${s.positive}`}>{operations.data !== undefined ? formatCOP(income) : "—"}</span><span className={s.statHint}>{operations.data !== undefined ? `Neto ${formatCOP(income - expense)}` : "Datos no disponibles"}</span></div>
            <div className={s.stat}><span className={s.statLabel}>Egresos del mes</span><span className={`${s.statValue} ${s.negative}`}>{operations.data !== undefined ? formatCOP(expense) : "—"}</span><span className={s.statHint}>{operations.data !== undefined ? `${monthOperations.length} movimientos` : "Datos no disponibles"}</span></div>
          </div>
        )}

        {failedSources.length ? (
          <div className={s.panel} role="alert" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
            <p className={s.emptyText} style={{ textAlign: "left", margin: 0 }}>
              No se pudieron cargar {failedSources.map(({ label }) => label).join(", ")}. Los datos afectados no se muestran como si fueran cero.
            </p>
            <button type="button" className={buttonClass("outline")} onClick={() => void retryFailedSources()} disabled={retrying}>
              {retrying ? "Actualizando…" : "Reintentar"}
            </button>
          </div>
        ) : null}

        <div className={s.split}>
          <div className={s.stack}>
            <section className={s.section}>
              <div className={s.between}>
                <div><h2 className={s.sectionTitle}>Requiere atención</h2><p className={s.sectionSub}>Vencidas, para hoy y bloqueadas, sin duplicados.</p></div>
                <Link href="/objetivos" className={s.linkRow}>Ver tablero <ArrowRight size={15} /></Link>
              </div>
              <div className={`${s.panel} ${s.panelTight}`}>
                {attention.tasks.map(({ task, reason }) => (
                  <Link key={task.id} href="/objetivos" className={s.listRow}>
                    <span className={s.iconTile}>{reason === "blocked" ? <CircleAlert size={17} /> : <CalendarClock size={17} />}</span>
                    <span className={s.listRowMain}>
                      <span className={s.listRowTitle}>{task.title}</span>
                      <span className={s.listRowMeta}>{entityName(task.entity_id)} · {reason === "overdue" ? "Vencida" : reason === "blocked" ? "Tarea bloqueada" : "Hoy"} · {task.due_date ? formatDate(task.due_date) : "Sin fecha"}</span>
                    </span>
                    <Badge tone={reason === "today" ? "neutral" : "danger"}>{reason === "overdue" ? "Vencida" : reason === "blocked" ? "Bloqueada" : "Hoy"}</Badge>
                  </Link>
                ))}
                {attention.blockedMissions.map((mission) => (
                  <Link key={mission.id} href="/objetivos" className={s.listRow}>
                    <span className={s.iconTile}><CircleAlert size={17} /></span>
                    <span className={s.listRowMain}>
                      <span className={s.listRowTitle}>{mission.title}</span>
                      <span className={s.listRowMeta}>Objetivo bloqueado · {entityName(mission.entity_id)}</span>
                    </span>
                    <Badge tone="danger">Bloqueada</Badge>
                  </Link>
                ))}
                {tasks.data === undefined || missions.data === undefined ? (
                  <div className={s.empty}><span className={s.emptyTitle}>Atención no disponible.</span><span className={s.emptyText}>No se puede confirmar si hay tareas u objetivos pendientes.</span></div>
                ) : !attention.totalCount ? (
                  <div className={s.empty}><span className={s.emptyTitle}>Nada vencido.</span><span className={s.emptyText}>Sin tareas atrasadas ni objetivos bloqueados.</span></div>
                ) : null}
              </div>
            </section>

            <section className={s.section}>
              <div className={s.between}>
                <div><h2 className={s.sectionTitle}>Objetivos cerca</h2><p className={s.sectionSub}>Fechas en las próximas tres semanas.</p></div>
                <Link href="/objetivos" className={s.linkRow}>Todos <ArrowRight size={15} /></Link>
              </div>
              <div className={`${s.panel} ${s.panelTight}`}>
                {nearMissions.map((mission) => (
                  <div key={mission.id} className={s.listRow}>
                    <span className={s.iconTile}><Target size={17} /></span>
                    <span className={s.listRowMain}>
                      <span className={s.listRowTitle}>{mission.title}</span>
                      <span className={s.listRowMeta}>{entityName(mission.entity_id)} · {formatDate(mission.target_date)}</span>
                    </span>
                    <Badge tone={statusTone(mission.status)}>{titleCase(mission.status)}</Badge>
                  </div>
                ))}
                {!nearMissions.length ? <div className={s.empty}><span className={s.emptyTitle}>{missions.data === undefined ? "Objetivos no disponibles." : "Sin fechas próximas."}</span><span className={s.emptyText}>{missions.data === undefined ? "No se pudo consultar la agenda." : "Crea objetivos con fecha para verlos aquí."}</span></div> : null}
              </div>
            </section>
          </div>

          <div className={s.stack}>
            <section className={s.section}>
              <h2 className={s.sectionTitle}>Accesos</h2>
              <div className={`${s.panel} ${s.panelTight}`}>
                <Link href="/galeria" className={s.listRow}><span className={s.iconTile}><FileText size={17} /></span><span className={s.listRowMain}><span className={s.listRowTitle}>Galería</span><span className={s.listRowMeta}>Archivos visuales por entidad</span></span><ArrowRight size={15} /></Link>
                <Link href="/movimientos" className={s.listRow}><span className={s.iconTile}><Wallet size={17} /></span><span className={s.listRowMain}><span className={s.listRowTitle}>Movimientos</span><span className={s.listRowMeta}>Registrar ingreso o egreso</span></span><ArrowRight size={15} /></Link>
                <Link href="/documentos" className={s.listRow}><span className={s.iconTile}><FileText size={17} /></span><span className={s.listRowMain}><span className={s.listRowTitle}>Documentos</span><span className={s.listRowMeta}>Estrategia y contexto</span></span><ArrowRight size={15} /></Link>
              </div>
            </section>

            <section className={s.section}>
              <div className={s.between}><h2 className={s.sectionTitle}>Documentos recientes</h2><Link href="/documentos" className={s.linkRow}>Ver <ArrowRight size={14} /></Link></div>
              <div className={`${s.panel} ${s.panelTight}`}>
                {recentDocs.map((document) => (
                  <Link key={document.id} href={`/documentos/${document.id}`} className={s.listRow}>
                    <span className={s.listRowMain}><span className={s.listRowTitle}>{document.title}</span><span className={s.listRowMeta}>{titleCase(document.document_type)} · {entityName(document.entity_id)}</span></span>
                  </Link>
                ))}
                {!recentDocs.length && !documents.isLoading ? <div className={s.empty}><span className={s.emptyTitle}>{documents.data === undefined ? "Documentos no disponibles." : "Sin documentos."}</span><span className={s.emptyText}>{documents.data === undefined ? "No se pudo consultar la biblioteca." : "Crea el primero desde Documentos."}</span></div> : null}
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
