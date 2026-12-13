"use client";

import { useMemo, useState } from "react";
import { ArrowUpRight, BrainCircuit, Plus } from "lucide-react";
import { PageHeader, Badge, Dialog, Field, Input, Select, Textarea, Skeleton, buttonClass, useToast } from "@/components/ui";
import { qk, useEntities, useInvalidate, useSystemIdeas, useSupabaseReady } from "@/lib/queries";
import { titleCase } from "@/lib/format";
import s from "@/components/ui/surfaces.module.css";
import styles from "./sistemas.module.css";

export default function SistemasPage() {
  const ideas = useSystemIdeas();
  const entities = useEntities();
  const { client } = useSupabaseReady();
  const invalidate = useInvalidate();
  const toast = useToast();
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState(false);

  const entityName = (id?: string | null) => (entities.data ?? []).find((entity) => entity.id === id)?.name ?? "Soverath";
  const visible = useMemo(() => [...(ideas.data ?? [])].sort((a, b) => (Number(b.impact) / Math.max(1, Number(b.effort))) - (Number(a.impact) / Math.max(1, Number(a.effort)))), [ideas.data]);

  async function create(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!client) return;
    const form = new FormData(event.currentTarget);
    setBusy(true);
    const { error } = await client.from("system_ideas").insert({
      title: String(form.get("title") ?? "").trim(),
      description: String(form.get("description") ?? "").trim(),
      idea_type: String(form.get("idea_type") ?? "system"),
      status: "inbox",
      entity_id: form.get("entity_id") || null,
      impact: Number(form.get("impact") ?? 3),
      effort: Number(form.get("effort") ?? 3),
    });
    setBusy(false);
    if (error) { toast(error.message, "error"); return; }
    invalidate([qk.systemIdeas]);
    toast("Idea registrada.", "success");
    setCreating(false);
  }

  async function convert(ideaId: string, title: string, description: string, entityId?: string | null) {
    if (!client || !window.confirm(`¿Convertir “${title}” en objetivo?`)) return;
    const { error: missionError } = await client.from("missions").insert({
      title,
      goal: description || "",
      success_metric: "",
      status: "planned",
      entity_id: entityId ?? null,
    });
    if (missionError) { toast(missionError.message, "error"); return; }
    await client.from("system_ideas").update({ status: "planned" }).eq("id", ideaId);
    invalidate([qk.systemIdeas, qk.missions]);
    toast("Convertida en objetivo.", "success");
  }

  async function archive(ideaId: string) {
    if (!client) return;
    await client.from("system_ideas").update({ status: "archived" }).eq("id", ideaId);
    invalidate([qk.systemIdeas]);
    toast("Idea archivada.", "success");
  }

  return (
    <div className="page">
      <PageHeader
        eyebrow="Laboratorio"
        title="Sistemas futuros"
        description="Ideas de sistemas priorizadas por impacto sobre esfuerzo."
        actions={<button type="button" className={buttonClass("dark")} onClick={() => setCreating(true)}><Plus size={16} /> Nueva idea</button>}
      />

      <Dialog open={creating} onOpenChange={setCreating} title="Nueva idea de sistema" description="Impacto y esfuerzo de 1 a 5; la prioridad se calcula sola.">
        <form onSubmit={create} style={{ display: "grid", gap: 13 }}>
          <Field label="Título"><Input name="title" required maxLength={200} autoFocus /></Field>
          <Field label="Descripción"><Textarea name="description" rows={4} placeholder="Qué resuelve y por qué importa" /></Field>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
            <Field label="Impacto"><Input name="impact" type="number" min={1} max={5} defaultValue={3} /></Field>
            <Field label="Esfuerzo"><Input name="effort" type="number" min={1} max={5} defaultValue={3} /></Field>
            <Field label="Tipo">
              <Select name="idea_type" defaultValue="system">
                <option value="system">Sistema</option>
                <option value="feature">Función</option>
                <option value="integration">Integración</option>
                <option value="research">Investigación</option>
              </Select>
            </Field>
          </div>
          <Field label="Entidad">
            <Select name="entity_id" defaultValue="">
              <option value="">Soverath</option>
              {(entities.data ?? []).map((entity) => <option key={entity.id} value={entity.id}>{entity.name}</option>)}
            </Select>
          </Field>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
            <button type="button" className={styles.secondary} onClick={() => setCreating(false)}>Cancelar</button>
            <button type="submit" className={styles.primary} disabled={busy}>{busy ? "Guardando…" : "Registrar idea"}</button>
          </div>
        </form>
      </Dialog>

      {ideas.isLoading ? (
        <div className={styles.grid}>{[0, 1, 2].map((index) => <Skeleton key={index} height={170} />)}</div>
      ) : visible.length ? (
        <div className={styles.grid}>
          {visible.map((idea) => {
            const score = (Number(idea.impact) / Math.max(1, Number(idea.effort))).toFixed(2);
            return (
              <article key={idea.id} className={styles.card}>
                <div className={styles.cardTop}>
                  <span className={s.eyebrow}>{titleCase(idea.idea_type)} · {entityName(idea.entity_id)}</span>
                  <Badge tone={idea.status === "planned" ? "dark" : idea.status === "archived" ? "neutral" : "outline"}>{titleCase(idea.status)}</Badge>
                </div>
                <strong className={styles.cardTitle}>{idea.title}</strong>
                <p className={styles.cardText}>{idea.description || "Sin descripción."}</p>
                <div className={styles.metrics}>
                  <span>Impacto <strong>{idea.impact}</strong></span>
                  <span>Esfuerzo <strong>{idea.effort}</strong></span>
                  <span className={styles.score}>Prioridad {score}</span>
                </div>
                <div className={styles.actions}>
                  <button type="button" className={styles.action} onClick={() => void convert(idea.id, idea.title, idea.description ?? "", idea.entity_id)} disabled={idea.status === "planned"}><ArrowUpRight size={14} /> Convertir en objetivo</button>
                  {idea.status !== "archived" ? <button type="button" className={styles.textAction} onClick={() => void archive(idea.id)}>Archivar</button> : null}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className={`${s.panel} ${s.empty}`}>
          <span className={s.iconTile}><BrainCircuit size={19} /></span>
          <span className={s.emptyTitle}>Sin ideas.</span>
          <span className={s.emptyText}>Registra sistemas futuros para priorizarlos por impacto y esfuerzo.</span>
        </div>
      )}
    </div>
  );
}
