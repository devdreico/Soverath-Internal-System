"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, ArrowUpRight, ExternalLink, Image as ImageIcon, Link2, Plus, Target, Trash2 } from "lucide-react";
import { PageHeader, Badge, Button, Dialog, Field, Input, Select, Skeleton, Textarea, useToast, IconButton, QueryFailureNotice } from "@/components/ui";
import {
  qk,
  useAuditEvents,
  useDocuments,
  useEntities,
  useEntity,
  useInvalidate,
  useMetricValues,
  useMetrics,
  useMissions,
  useRelationships,
  useResourceCounts,
  useSupabaseReady,
  useTasks,
} from "@/lib/queries";
import { formatDate, formatDateTime, formatNumber, statusTone, titleCase } from "@/lib/format";
import { EntityForm } from "@/components/network/entity-form";
import s from "@/components/ui/surfaces.module.css";
import styles from "./entity.module.css";

const tabs = ["Resumen", "Documentos", "Galería", "Relaciones", "Métricas", "Objetivos", "Actividad"] as const;
type Tab = typeof tabs[number];

export default function EntityDetailPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const entity = useEntity(params.slug);
  const entities = useEntities();
  const relationships = useRelationships();
  const documents = useDocuments();
  const missions = useMissions();
  const tasks = useTasks();
  const metrics = useMetrics();
  const metricValues = useMetricValues();
  const audit = useAuditEvents();
  const galleryCounts = useResourceCounts("gallery");
  const { client } = useSupabaseReady();
  const invalidate = useInvalidate();
  const toast = useToast();
  const [tab, setTab] = useState<Tab>("Resumen");
  const [editing, setEditing] = useState(false);
  const [relationOpen, setRelationOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const record = entity.data;
  const entityNames = useMemo(() => new Map((entities.data ?? []).map((item) => [item.id, item.name])), [entities.data]);
  const entitySlugs = useMemo(() => new Map((entities.data ?? []).map((item) => [item.id, item.slug])), [entities.data]);

  if (entity.isLoading) {
    return <div className="page"><div className={s.stack}><Skeleton height={20} width={160} /><Skeleton height={48} width={340} /><Skeleton height={200} /></div></div>;
  }
  if (entity.isError && entity.data === undefined) {
    return (
      <div className="page">
        <QueryFailureNotice sources={[{ label: "Entidad", query: entity }]} />
        <Link href="/red" className={s.linkRow} style={{ marginTop: 16 }}><ArrowLeft size={15} /> Volver a la red</Link>
      </div>
    );
  }
  if (!record) {
    return (
      <div className="page">
        <div className={`${s.panel} ${s.empty}`}>
          <span className={s.emptyTitle}>Entidad no encontrada.</span>
          <span className={s.emptyText}>Puede que el enlace haya cambiado o la entidad se eliminó.</span>
          <Link href="/red" className="link">Volver a la red</Link>
        </div>
      </div>
    );
  }

  const entityRelations = (relationships.data ?? []).filter((relation) => relation.source_entity_id === record.id || relation.target_entity_id === record.id);
  const entityDocuments = (documents.data ?? []).filter((document) => document.entity_id === record.id);
  const entityMissions = (missions.data ?? []).filter((mission) => mission.entity_id === record.id);
  const missionIds = new Set(entityMissions.map((mission) => mission.id));
  const entityTasks = (tasks.data ?? []).filter((task) => task.entity_id === record.id || (task.mission_id && missionIds.has(task.mission_id)));
  const entityMetrics = (metrics.data ?? []).filter((metric) => metric.entity_id === record.id);
  const entityAudit = (audit.data ?? []).filter((event) => event.record_id === record.id);
  const galleryCount = (galleryCounts.data ?? []).filter((count) => count.entity_id === record.id).reduce((total, count) => total + Number(count.asset_count), 0);

  async function removeEntity() {
    if (!client) return;
    if (!window.confirm(`¿Eliminar “${record!.name}”? Se eliminarán sus vínculos y documentos asociados según las reglas de la base de datos.`)) return;
    setBusy(true);
    const { error } = await client.from("entities").delete().eq("id", record!.id);
    setBusy(false);
    if (error) { toast(error.message, "error"); return; }
    invalidate([qk.entities]);
    toast("Entidad eliminada.", "success");
    router.push("/red");
  }

  async function addRelationship(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!client) return;
    const form = new FormData(event.currentTarget);
    const target = String(form.get("target") ?? "");
    if (!target) return;
    setBusy(true);
    const { error } = await client.from("entity_relationships").insert({
      source_entity_id: record!.id,
      target_entity_id: target,
      relationship_type: String(form.get("type") ?? "relacionada_con"),
      evidence: String(form.get("evidence") ?? "").trim(),
      provenance: "founder_confirmed",
    });
    setBusy(false);
    if (error) { toast(error.message, "error"); return; }
    invalidate([qk.relationships]);
    setRelationOpen(false);
    toast("Relación añadida.", "success");
  }

  return (
    <div className="page">
      <Link href="/red" className={s.linkRow} style={{ marginBottom: 14 }}><ArrowLeft size={15} /> Red</Link>
      <PageHeader
        eyebrow={titleCase(record.entity_type)}
        title={record.name}
        description={record.summary || "Sin resumen."}
        meta={<Badge tone={statusTone(record.status)}>{titleCase(record.status)}</Badge>}
        actions={
          <div className={s.row}>
            <Button variant="outline" onClick={() => setEditing(true)}>Editar</Button>
            <IconButton label="Eliminar entidad" danger onClick={() => void removeEntity()}><Trash2 size={17} /></IconButton>
          </div>
        }
      />

      <QueryFailureNotice sources={[
        { label: "Entidades", query: entities },
        { label: "Relaciones", query: relationships },
        { label: "Documentos", query: documents },
        { label: "Objetivos", query: missions },
        { label: "Tareas", query: tasks },
        { label: "Métricas", query: metrics },
        { label: "Valores de métricas", query: metricValues },
        { label: "Actividad", query: audit },
        { label: "Galería", query: galleryCounts },
      ]} />

      <EntityForm entity={record} open={editing} onOpenChange={setEditing} />

      <Dialog open={relationOpen} onOpenChange={setRelationOpen} title="Nueva relación" description={`Conecta ${record.name} con otra entidad de la red.`}>
        <form onSubmit={addRelationship} style={{ display: "grid", gap: 13 }}>
          <Field label="Entidad destino">
            <Select name="target" required defaultValue="">
              <option value="" disabled>Selecciona una entidad</option>
              {(entities.data ?? []).filter((item) => item.id !== record.id).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </Select>
          </Field>
          <Field label="Tipo de relación"><Input name="type" maxLength={80} placeholder="asociado_a, marco_de, desarrollado_por…" /></Field>
          <Field label="Evidencia"><Textarea name="evidence" rows={3} placeholder="Por qué existe esta relación" /></Field>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
            <Button type="button" variant="outline" onClick={() => setRelationOpen(false)}>Cancelar</Button>
            <Button type="submit" loading={busy}>Añadir relación</Button>
          </div>
        </form>
      </Dialog>

      <div className={styles.tabs} role="tablist" aria-label="Secciones de la entidad">
        {tabs.map((item) => (
          <button key={item} role="tab" aria-selected={tab === item} className={`${styles.tab} ${tab === item ? styles.tabActive : ""}`} onClick={() => setTab(item)}>{item}</button>
        ))}
      </div>

      {tab === "Resumen" && (
        <div className={s.split}>
          <div className={s.stack}>
            <section className={s.panel}>
              <h2 className={s.sectionTitle}>Descripción</h2>
              <p style={{ marginTop: 8, fontSize: 14, lineHeight: 1.7, color: "var(--ink-2)", whiteSpace: "pre-wrap" }}>{record.description || "Sin descripción todavía."}</p>
            </section>
            <section className={`${s.panel} ${s.panelTight}`}>
              <div className={s.panelHead}><h2 className={s.sectionTitle}>Documentos</h2><Link href="/documentos" className={s.linkRow}>Gestionar <ArrowUpRight size={14} /></Link></div>
              {entityDocuments.slice(0, 5).map((document) => (
                <Link key={document.id} href={`/documentos/${document.id}`} className={s.listRow}>
                  <span className={s.listRowMain}><span className={s.listRowTitle}>{document.title}</span><span className={s.listRowMeta}>{titleCase(document.document_type)} · {formatDate(document.updated_at)}</span></span>
                </Link>
              ))}
              {documents.isLoading ? <div className={s.empty}><span className={s.emptyText}>Cargando documentos…</span></div> : documents.isError && documents.data === undefined ? <div className={s.empty}><span className={s.emptyText}>Documentos no disponibles.</span></div> : !entityDocuments.length ? <div className={s.empty}><span className={s.emptyText}>Sin documentos vinculados.</span></div> : null}
            </section>
          </div>
          <div className={s.stack}>
            <section className={s.panel}>
              <h2 className={s.sectionTitle}>Ficha</h2>
              <dl className={styles.metaList}>
                <div><dt>Tipo</dt><dd>{titleCase(record.entity_type)}</dd></div>
                <div><dt>Estado</dt><dd>{titleCase(record.status)}</dd></div>
                <div><dt>Procedencia</dt><dd>{titleCase(record.provenance)}</dd></div>
                <div><dt>Documentos</dt><dd>{documents.isLoading ? "Cargando…" : documents.isError && documents.data === undefined ? "No disponibles" : entityDocuments.length}</dd></div>
                <div><dt>Galería</dt><dd>{galleryCounts.isLoading ? "Cargando…" : galleryCounts.isError && galleryCounts.data === undefined ? "No disponible" : `${galleryCount} archivos`}</dd></div>
                <div><dt>Actualizado</dt><dd>{formatDate(record.updated_at)}</dd></div>
              </dl>
              {record.source_url ? <a href={record.source_url} target="_blank" rel="noreferrer" className={s.linkRow} style={{ marginTop: 10 }}><ExternalLink size={14} /> Fuente</a> : null}
            </section>
          </div>
        </div>
      )}

      {tab === "Documentos" && (
        <div className={`${s.panel} ${s.panelTight}`}>
          {entityDocuments.map((document) => (
            <Link key={document.id} href={`/documentos/${document.id}`} className={s.listRow}>
              <span className={s.listRowMain}><span className={s.listRowTitle}>{document.title}</span><span className={s.listRowMeta}>{titleCase(document.document_type)} · {titleCase(document.provenance)} · {formatDate(document.updated_at)}</span></span>
            </Link>
          ))}
          {documents.isLoading ? <div className={s.empty}><span className={s.emptyText}>Cargando documentos…</span></div> : !(documents.isError && documents.data === undefined) && !entityDocuments.length ? <div className={s.empty}><span className={s.emptyTitle}>Sin documentos.</span><span className={s.emptyText}>Crea uno desde Documentos y asígnalo a {record.name}.</span><Link href="/documentos" className={s.linkRow}>Ir a Documentos</Link></div> : null}
        </div>
      )}

      {tab === "Galería" && (
        <div className={`${s.panel} ${s.empty}`}>
          <span className={s.iconTile}><ImageIcon size={19} /></span>
          <span className={s.emptyTitle}>{galleryCounts.isLoading ? "Cargando archivos visuales…" : galleryCounts.isError && galleryCounts.data === undefined ? "Archivos visuales no disponibles" : `${galleryCount} archivos visuales`}</span>
          <span className={s.emptyText}>Imágenes, video y recursos de {record.name} organizados por carpetas.</span>
          <Link href={`/galeria/${record.slug}`} className={s.linkRow}>Abrir galería <ArrowUpRight size={14} /></Link>
        </div>
      )}

      {tab === "Relaciones" && (
        <div className={s.stack}>
          <div className={s.between}><h2 className={s.sectionTitle}>{relationships.isLoading ? "Cargando relaciones…" : relationships.isError && relationships.data === undefined ? "Relaciones no disponibles" : `${entityRelations.length} relaciones`}</h2><Button variant="outline" onClick={() => setRelationOpen(true)}><Plus size={15} /> Añadir</Button></div>
          <div className={`${s.panel} ${s.panelTight}`}>
            {entityRelations.map((relation) => {
              const outgoing = relation.source_entity_id === record.id;
              const otherId = outgoing ? relation.target_entity_id : relation.source_entity_id;
              return (
                <Link key={relation.id} href={`/red/${entitySlugs.get(otherId) ?? ""}`} className={s.listRow}>
                  <span className={s.iconTile}><Link2 size={17} /></span>
                  <span className={s.listRowMain}><span className={s.listRowTitle}>{entityNames.get(otherId) ?? "Entidad"}</span><span className={s.listRowMeta}>{outgoing ? "→" : "←"} {titleCase(relation.relationship_type)} · {relation.evidence || "Sin evidencia"}</span></span>
                </Link>
              );
            })}
            {relationships.isLoading ? <div className={s.empty}><span className={s.emptyText}>Cargando relaciones…</span></div> : !(relationships.isError && relationships.data === undefined) && !entityRelations.length ? <div className={s.empty}><span className={s.emptyTitle}>Sin relaciones.</span><span className={s.emptyText}>Conecta esta entidad con el resto de la red.</span></div> : null}
          </div>
        </div>
      )}

      {tab === "Métricas" && (
        <div className={s.stack}>
          {entityMetrics.map((metric) => {
            const values = (metricValues.data ?? []).filter((value) => value.metric_id === metric.id).slice(0, 12);
            const latest = values[0];
            return (
              <div key={metric.id} className={s.panel}>
                <div className={s.between}><div><h3 className={s.sectionTitle}>{metric.name}</h3><p className={s.sectionSub}>{metric.description || "Sin descripción"}</p></div><strong className={s.statValue}>{latest ? formatNumber(latest.value) : "—"} <span className={s.tiny}>{metric.unit}</span></strong></div>
                <p className={s.tiny} style={{ marginTop: 6 }}>{metricValues.isLoading ? "Cargando registros…" : metricValues.isError && metricValues.data === undefined ? "Registros no disponibles" : `${values.length} registros · meta ${metric.target_value ?? "—"} · ${latest ? formatDate(latest.recorded_on) : "Sin datos"}`}</p>
              </div>
            );
          })}
          {metrics.isLoading ? <div className={`${s.panel} ${s.empty}`}><span className={s.emptyText}>Cargando métricas…</span></div> : !(metrics.isError && metrics.data === undefined) && !entityMetrics.length ? <div className={`${s.panel} ${s.empty}`}><span className={s.emptyTitle}>Sin métricas.</span><span className={s.emptyText}>Crea indicadores desde Métricas y asígnalos a esta entidad.</span><Link href="/metricas" className={s.linkRow}>Ir a Métricas</Link></div> : null}
        </div>
      )}

      {tab === "Objetivos" && (
        <div className={s.stack}>
          {entityMissions.map((mission) => {
            const missionTasks = entityTasks.filter((task) => task.mission_id === mission.id);
            const done = missionTasks.filter((task) => task.status === "done").length;
            return (
              <div key={mission.id} className={s.panel}>
                <div className={s.between}>
                  <div><h3 className={s.sectionTitle}>{mission.title}</h3><p className={s.sectionSub}>{mission.goal || "Sin objetivo declarado"}</p></div>
                  <Badge tone={statusTone(mission.status)}>{titleCase(mission.status)}</Badge>
                </div>
                <p className={s.tiny} style={{ marginTop: 8 }}><Target size={12} /> {tasks.isLoading ? "Cargando tareas…" : tasks.isError && tasks.data === undefined ? "Tareas no disponibles" : `${done}/${missionTasks.length} tareas`} · {formatDate(mission.target_date)}</p>
              </div>
            );
          })}
          {missions.isLoading ? <div className={`${s.panel} ${s.empty}`}><span className={s.emptyText}>Cargando objetivos…</span></div> : !(missions.isError && missions.data === undefined) && !entityMissions.length ? <div className={`${s.panel} ${s.empty}`}><span className={s.emptyTitle}>Sin objetivos.</span><span className={s.emptyText}>Los objetivos vinculados a esta entidad aparecerán aquí.</span><Link href="/objetivos" className={s.linkRow}>Ir a Objetivos</Link></div> : null}
        </div>
      )}

      {tab === "Actividad" && (
        <div className={`${s.panel} ${s.panelTight}`}>
          {entityAudit.map((event) => (
            <div key={event.id} className={s.listRow}>
              <span className={s.listRowMain}><span className={s.listRowTitle}>{event.label}</span><span className={s.listRowMeta}>{event.action} · {titleCase(event.record_table)} · {formatDateTime(event.created_at)}</span></span>
            </div>
          ))}
          {audit.isLoading ? <div className={s.empty}><span className={s.emptyText}>Cargando actividad…</span></div> : !(audit.isError && audit.data === undefined) && !entityAudit.length ? <div className={s.empty}><span className={s.emptyText}>Sin actividad registrada reciente.</span></div> : null}
        </div>
      )}
    </div>
  );
}
