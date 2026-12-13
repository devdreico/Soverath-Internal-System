"use client";

import { useMemo, useState } from "react";
import { CalendarClock, Layers3, Plus } from "lucide-react";
import { PageHeader, Badge, Dialog, Field, Input, Select, Textarea, Skeleton, buttonClass, useToast } from "@/components/ui";
import { qk, useEntities, useInvalidate, useMissions, useRoadmapNodes, useSupabaseReady } from "@/lib/queries";
import { formatDate, localDateKey, titleCase } from "@/lib/format";
import s from "@/components/ui/surfaces.module.css";
import styles from "./roadmap.module.css";

export default function RoadmapPage() {
  const nodes = useRoadmapNodes();
  const missions = useMissions();
  const entities = useEntities();
  const { client } = useSupabaseReady();
  const invalidate = useInvalidate();
  const toast = useToast();
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState("all");

  const entityName = (id?: string | null) => (entities.data ?? []).find((entity) => entity.id === id)?.name ?? "Soverath";

  const manual = useMemo(() => {
    const seen = new Set((nodes.data ?? []).map((node) => node.title.toLocaleLowerCase("es")));
    const derived = (missions.data ?? [])
      .filter((mission) => mission.status === "completed" && mission.target_date && !seen.has(mission.title.toLocaleLowerCase("es")))
      .map((mission) => ({ id: `derived-${mission.id}`, title: mission.title, description: mission.goal, occurred_on: mission.target_date, node_type: "milestone", status: "completed", entity_id: mission.entity_id, derived: true }));
    return [...(nodes.data ?? []).map((node) => ({ ...node, derived: false })), ...derived]
      .filter((item) => filter === "all" || item.node_type === filter)
      .sort((a, b) => (b.occurred_on ?? "").localeCompare(a.occurred_on ?? ""));
  }, [filter, missions.data, nodes.data]);

  async function create(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!client) return;
    const form = new FormData(event.currentTarget);
    setBusy(true);
    const { error } = await client.from("roadmap_nodes").insert({
      node_type: String(form.get("node_type") ?? "milestone"),
      title: String(form.get("title") ?? "").trim(),
      description: String(form.get("description") ?? "").trim(),
      status: String(form.get("status") ?? "planned"),
      occurred_on: form.get("occurred_on") || null,
      entity_id: form.get("entity_id") || null,
    });
    setBusy(false);
    if (error) { toast(error.message, "error"); return; }
    invalidate([qk.roadmap]);
    toast("Hito añadido.", "success");
    setCreating(false);
  }

  return (
    <div className="page">
      <PageHeader
        eyebrow="Trayectoria"
        title="Roadmap"
        description="Hitos y objetivos cumplidos en una línea de tiempo."
        actions={<button type="button" className={buttonClass("dark")} onClick={() => setCreating(true)}><Plus size={16} /> Nuevo hito</button>}
      />

      <Dialog open={creating} onOpenChange={setCreating} title="Nuevo hito" description="Marca un punto relevante en la trayectoria.">
        <form onSubmit={create} style={{ display: "grid", gap: 13 }}>
          <Field label="Título"><Input name="title" required maxLength={200} autoFocus /></Field>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <Field label="Tipo">
              <Select name="node_type" defaultValue="milestone">
                <option value="milestone">Hito</option>
                <option value="goal">Objetivo</option>
                <option value="launch">Lanzamiento</option>
                <option value="decision">Decisión</option>
              </Select>
            </Field>
            <Field label="Fecha"><Input name="occurred_on" type="date" defaultValue={localDateKey()} /></Field>
          </div>
          <Field label="Estado">
            <Select name="status" defaultValue="completed">
              <option value="planned">Planificado</option>
              <option value="active">En curso</option>
              <option value="completed">Completado</option>
            </Select>
          </Field>
          <Field label="Entidad">
            <Select name="entity_id" defaultValue="">
              <option value="">Soverath</option>
              {(entities.data ?? []).map((entity) => <option key={entity.id} value={entity.id}>{entity.name}</option>)}
            </Select>
          </Field>
          <Field label="Descripción"><Textarea name="description" rows={3} /></Field>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
            <button type="button" className={styles.secondary} onClick={() => setCreating(false)}>Cancelar</button>
            <button type="submit" className={styles.primary} disabled={busy}>{busy ? "Guardando…" : "Añadir hito"}</button>
          </div>
        </form>
      </Dialog>

      <div className={s.chipRow} style={{ marginBottom: 18 }}>
        {["all", "milestone", "goal", "launch", "decision"].map((item) => (
          <button key={item} type="button" className={`${s.chip} ${filter === item ? s.chipActive : ""}`} onClick={() => setFilter(item)}>
            {item === "all" ? "Todo" : titleCase(item)}
          </button>
        ))}
      </div>

      {nodes.isLoading ? (
        <div className={s.stack}>{[0, 1, 2].map((index) => <Skeleton key={index} height={80} />)}</div>
      ) : manual.length ? (
        <ol className={styles.timeline}>
          {manual.map((node) => (
            <li key={node.id} className={styles.entry}>
              <span className={styles.dot} aria-hidden />
              <div className={styles.entryBody}>
                <div className={styles.entryTop}>
                  <span className={s.eyebrow}>{titleCase(node.node_type)}</span>
                  <span className={s.tiny}><CalendarClock size={12} /> {formatDate(node.occurred_on)}</span>
                </div>
                <strong className={styles.entryTitle}>{node.title}</strong>
                {node.description ? <p className={styles.entryText}>{node.description}</p> : null}
                <div className={s.row} style={{ gap: 6 }}>
                  <Badge tone={node.status === "completed" ? "success" : node.status === "active" ? "dark" : "outline"}>{titleCase(node.status)}</Badge>
                  <span className={s.tiny}>{entityName(node.entity_id)}</span>
                  <span className={s.tiny}>· {node.derived ? "derivado de objetivos" : "manual"}</span>
                </div>
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <div className={`${s.panel} ${s.empty}`}>
          <span className={s.iconTile}><Layers3 size={19} /></span>
          <span className={s.emptyTitle}>Sin hitos.</span>
          <span className={s.emptyText}>Añade el primer hito o completa un objetivo para verlo aquí.</span>
        </div>
      )}
    </div>
  );
}
