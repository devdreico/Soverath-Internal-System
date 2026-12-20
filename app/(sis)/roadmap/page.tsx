"use client";

import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Check, Plus, Route, Settings2, Target } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { PageHeader, Badge, Dialog, Field, Input, Select, Textarea, Skeleton, buttonClass, useToast, QueryFailureNotice } from "@/components/ui";
import { qk, useEntities, useMissions, usePeople, useRoadmapProjects, useRoadmapProjectSteps, useTasks, useSupabaseReady, errorMessage } from "@/lib/queries";
import type { RoadmapProject, RoadmapProjectStep } from "@/lib/types";
import { formatDate, titleCase } from "@/lib/format";
import { getObjectiveTaskProgress } from "@/lib/objective-tracking";
import { persistRoadmapOrder } from "@/lib/roadmap-order";
import s from "@/components/ui/surfaces.module.css";
import styles from "./roadmap.module.css";

const projectStatuses = [
  ["draft", "Borrador"],
  ["planned", "Planificado"],
  ["in_progress", "En curso"],
  ["blocked", "Bloqueado"],
  ["at_risk", "En riesgo"],
  ["completed", "Completado"],
  ["paused", "En pausa"],
  ["cancelled", "Cancelado"],
] as const;

const stepStatuses = [
  ["todo", "Pendiente"],
  ["in_progress", "En curso"],
  ["blocked", "Bloqueado"],
  ["completed", "Completado"],
  ["skipped", "Omitido"],
] as const;

export default function RoadmapPage() {
  const projects = useRoadmapProjects();
  const steps = useRoadmapProjectSteps();
  const missions = useMissions();
  const tasks = useTasks();
  const entities = useEntities();
  const people = usePeople();
  const { client } = useSupabaseReady();
  const queryClient = useQueryClient();
  const toast = useToast();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [creatingProject, setCreatingProject] = useState(false);
  const [addingStep, setAddingStep] = useState(false);
  const [busy, setBusy] = useState(false);

  const selected = useMemo(
    () => (projects.data ?? []).find((project) => project.id === selectedId) ?? (projects.data ?? [])[0] ?? null,
    [projects.data, selectedId],
  );

  const projectSteps = useMemo(
    () => (steps.data ?? []).filter((step) => step.project_id === selected?.id).sort((a, b) => a.position - b.position),
    [selected?.id, steps.data],
  );
  const tasksByMission = useMemo(() => {
    const map = new Map<string, NonNullable<typeof tasks.data>>();
    for (const task of tasks.data ?? []) {
      if (!task.mission_id) continue;
      const current = map.get(task.mission_id) ?? [];
      current.push(task);
      map.set(task.mission_id, current);
    }
    return map;
  }, [tasks.data]);

  const entityName = (id?: string | null) => {
    if (!id) return "Soverath";
    if (entities.isError && entities.data === undefined) return "Entidad no disponible";
    return (entities.data ?? []).find((entity) => entity.id === id)?.name ?? "Entidad no disponible";
  };
  const personName = (id?: string | null) => {
    if (!id) return "Sin responsable";
    if (people.isError && people.data === undefined) return "Persona no disponible";
    return (people.data ?? []).find((person) => person.id === id)?.display_name ?? "Persona no disponible";
  };
  const missionById = (id: string) => (missions.data ?? []).find((mission) => mission.id === id);

  async function createProject(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!client) return;
    const form = new FormData(event.currentTarget);
    setBusy(true);
    const { data, error } = await client.from("roadmap_projects").insert({
      title: String(form.get("title") ?? "").trim(),
      summary: String(form.get("summary") ?? "").trim(),
      entity_id: form.get("entity_id") || null,
      owner_person_id: form.get("owner_person_id") || null,
      status: String(form.get("status") ?? "draft"),
      start_date: form.get("start_date") || null,
      target_date: form.get("target_date") || null,
      provenance: "founder_confirmed",
    }).select("id").single();
    setBusy(false);
    if (error) { toast(error.message, "error"); return; }
    setSelectedId(data.id);
    void queryClient.invalidateQueries({ queryKey: qk.roadmapProjects });
    toast("Proyecto creado.", "success");
    setCreatingProject(false);
  }

  async function updateProject(id: string, patch: Partial<RoadmapProject>) {
    if (!client) return;
    const { error } = await client.from("roadmap_projects").update(patch).eq("id", id);
    if (error) { toast(error.message, "error"); return; }
    void queryClient.invalidateQueries({ queryKey: qk.roadmapProjects });
  }

  async function addStep(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!client || !selected) return;
    const form = new FormData(event.currentTarget);
    setBusy(true);
    const missionId = String(form.get("mission_id") ?? "");
    if (!missionId) { setBusy(false); return; }
    const { error } = await client.from("roadmap_project_steps").insert({
      project_id: selected.id,
      mission_id: missionId,
      position: projectSteps.reduce((max, step) => Math.max(max, step.position), -1) + 1,
      status: "todo",
      responsible_person_id: form.get("responsible_person_id") || null,
      due_date: form.get("due_date") || null,
    });
    setBusy(false);
    if (error) { toast(error.message, "error"); return; }
    void queryClient.invalidateQueries({ queryKey: qk.roadmapProjectSteps });
    toast("Objetivo añadido al pipeline.", "success");
    setAddingStep(false);
  }

  async function updateStep(step: RoadmapProjectStep, patch: Partial<RoadmapProjectStep>) {
    if (!client) return;
    try {
      const { error } = await client.from("roadmap_project_steps").update(patch).eq("id", step.id);
      if (error) throw error;
    } catch (failure) {
      toast(errorMessage(failure), "error");
      return;
    }

    const followUpErrors: string[] = [];
    if (patch.status === "blocked" && selected) {
      try {
        const { error: projectError } = await client.from("roadmap_projects").update({ status: "blocked" }).eq("id", selected.id);
        if (projectError) followUpErrors.push(projectError.message);
      } catch (failure) {
        followUpErrors.push(errorMessage(failure));
      }
      void queryClient.invalidateQueries({ queryKey: qk.roadmapProjects });
    }
    if (patch.status === "completed" && selected) {
      const remaining = projectSteps.filter((item) => item.id !== step.id).filter((item) => item.status !== "completed" && item.status !== "skipped");
      if (!remaining.length) {
        try {
          const { error: projectError } = await client.from("roadmap_projects").update({ status: "completed", completed_at: new Date().toISOString() }).eq("id", selected.id);
          if (projectError) followUpErrors.push(projectError.message);
        } catch (failure) {
          followUpErrors.push(errorMessage(failure));
        }
        void queryClient.invalidateQueries({ queryKey: qk.roadmapProjects });
      }
    }
    void queryClient.invalidateQueries({ queryKey: qk.roadmapProjectSteps });
    if (followUpErrors.length) {
      toast(`El paso se actualizó, pero el proyecto no pudo sincronizarse: ${followUpErrors.join(" · ")}`, "error");
    } else {
      toast("Paso actualizado.", "success");
    }
  }

  async function moveStep(step: RoadmapProjectStep, direction: -1 | 1) {
    if (!selected || !client || busy || steps.isError || steps.isFetching) return;
    const index = projectSteps.findIndex((item) => item.id === step.id);
    const target = projectSteps[index + direction];
    if (!target) return;
    const reordered = [...projectSteps];
    reordered.splice(index, 1);
    reordered.splice(index + direction, 0, step);
    const nextOrder = reordered.map((item, position) => ({ id: item.id, position }));
    const originalOrder = projectSteps.map((item) => ({ id: item.id, position: item.position }));
    setBusy(true);
    try {
      const result = await persistRoadmapOrder(async (id, position) => {
        const { error } = await client.from("roadmap_project_steps").update({ position }).eq("id", id);
        if (error) throw error;
      }, nextOrder, originalOrder);
      if (result.ok) {
        toast("Orden actualizado.", "success");
      } else if (result.restored) {
        toast(`No se pudo reordenar; se restauró el orden anterior. ${errorMessage(result.error)}`, "error");
      } else {
        toast(`Falló el reordenamiento y no se pudo restaurar por completo: ${errorMessage(result.rollbackError)}`, "error");
      }
    } finally {
      setBusy(false);
      void queryClient.invalidateQueries({ queryKey: qk.roadmapProjectSteps });
    }
  }

  async function removeStep(step: RoadmapProjectStep) {
    if (!client || !window.confirm("¿Retirar este objetivo del proyecto? El objetivo seguirá existiendo en Objetivos.")) return;
    const { error } = await client.from("roadmap_project_steps").delete().eq("id", step.id);
    if (error) { toast(error.message, "error"); return; }
    void queryClient.invalidateQueries({ queryKey: qk.roadmapProjectSteps });
  }

  function progress() {
    if (!projectSteps.length) return 0;
    const done = projectSteps.filter((step) => step.status === "completed").length;
    return Math.round((done / projectSteps.length) * 100);
  }

  const availableMissions = (missions.data ?? []).filter((mission) => !projectSteps.some((step) => step.mission_id === mission.id));

  return (
    <div className="page">
      <PageHeader
        eyebrow="Acción"
        title="Roadmap"
        description="Proyectos como pipelines lineales de objetivos ejecutables."
        actions={<button type="button" className={buttonClass("dark")} onClick={() => setCreatingProject(true)}><Plus size={16} /> Nuevo proyecto</button>}
      />

      <QueryFailureNotice sources={[
        { label: "Proyectos", query: projects },
        { label: "Pasos del roadmap", query: steps },
        { label: "Objetivos", query: missions },
        { label: "Tareas", query: tasks },
        { label: "Entidades", query: entities },
        { label: "Personas", query: people },
      ]} />

      <Dialog open={creatingProject} onOpenChange={setCreatingProject} title="Nuevo proyecto" description="Define el proyecto antes de añadir objetivos como pasos.">
        <form onSubmit={createProject} style={{ display: "grid", gap: 13 }}>
          <Field label="Título"><Input name="title" required maxLength={200} autoFocus /></Field>
          <Field label="Resumen"><Textarea name="summary" rows={3} /></Field>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <Field label="Entidad">
              <Select name="entity_id" defaultValue="">
                <option value="">Soverath</option>
                {(entities.data ?? []).map((entity) => <option key={entity.id} value={entity.id}>{entity.name}</option>)}
              </Select>
            </Field>
            <Field label="Responsable">
              <Select name="owner_person_id" defaultValue="">
                <option value="">Sin responsable</option>
                {(people.data ?? []).map((person) => <option key={person.id} value={person.id}>{person.display_name}</option>)}
              </Select>
            </Field>
          </div>
          <Field label="Estado">
            <Select name="status" defaultValue="draft">
              {projectStatuses.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </Select>
          </Field>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <Field label="Inicio"><Input name="start_date" type="date" /></Field>
            <Field label="Fecha objetivo"><Input name="target_date" type="date" /></Field>
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
            <button type="button" className={styles.secondary} onClick={() => setCreatingProject(false)}>Cancelar</button>
            <button type="submit" className={styles.primary} disabled={busy}>{busy ? "Creando…" : "Crear proyecto"}</button>
          </div>
        </form>
      </Dialog>

      <Dialog open={addingStep} onOpenChange={setAddingStep} title="Añadir objetivo al proyecto" description="El objetivo conserva su estado y su ficha en Objetivos.">
        <form onSubmit={addStep} style={{ display: "grid", gap: 13 }}>
          {missions.isLoading || steps.isLoading ? <p className={s.tiny}>Cargando objetivos y pasos existentes…</p> : missions.isError && missions.data === undefined || steps.isError && steps.data === undefined ? (
            <p className={s.tiny}>No se pudieron cargar los objetivos o pasos. Reintenta antes de añadir otro.</p>
          ) : availableMissions.length ? (
            <Field label="Objetivo">
              <Select name="mission_id" required defaultValue="">
                <option value="">Seleccionar objetivo</option>
                {availableMissions.map((mission) => <option key={mission.id} value={mission.id}>{mission.title} · {titleCase(mission.status)}</option>)}
              </Select>
            </Field>
          ) : missions.data?.length ? <p className={s.tiny}>Todos los objetivos disponibles ya están añadidos a este proyecto.</p> : <p className={s.tiny}>No hay objetivos. Crea uno primero en Objetivos.</p>}
          <Field label="Responsable del paso">
            <Select name="responsible_person_id" defaultValue="">
              <option value="">Sin responsable</option>
              {(people.data ?? []).map((person) => <option key={person.id} value={person.id}>{person.display_name}</option>)}
            </Select>
          </Field>
          <Field label="Fecha límite"><Input name="due_date" type="date" /></Field>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
            <button type="button" className={styles.secondary} onClick={() => setAddingStep(false)}>Cancelar</button>
            <button type="submit" className={styles.primary} disabled={busy || !availableMissions.length || missions.isLoading || steps.isLoading || missions.isError && missions.data === undefined || steps.isError && steps.data === undefined}>{busy ? "Añadiendo…" : "Añadir paso"}</button>
          </div>
        </form>
      </Dialog>

      {projects.isLoading ? (
        <div className={styles.layout}><Skeleton height={520} /><Skeleton height={520} /></div>
      ) : projects.isError && projects.data === undefined ? null : projects.data?.length ? (
        <div className={styles.layout}>
          <aside className={styles.projectList}>
            {(projects.data ?? []).map((project) => (
              <button
                type="button"
                key={project.id}
                className={`${styles.projectCard} ${selected?.id === project.id ? styles.projectCardActive : ""}`}
                onClick={() => setSelectedId(project.id)}
              >
                <span className={styles.projectTop}>
                  <span className={s.eyebrow}>{entityName(project.entity_id)}</span>
                  <Badge tone={project.status === "completed" ? "success" : project.status === "blocked" ? "danger" : "outline"}>
                    {projectStatuses.find(([value]) => value === project.status)?.[1] ?? titleCase(project.status)}
                  </Badge>
                </span>
                <strong className={styles.projectTitle}>{project.title}</strong>
                <span className={styles.projectMeta}>{personName(project.owner_person_id)} · {formatDate(project.target_date)}</span>
              </button>
            ))}
          </aside>

          {selected ? (
            <section className={styles.projectDetail}>
              <header className={styles.detailHeader}>
                <div>
                  <span className={s.eyebrow}>{entityName(selected.entity_id)}</span>
                  <h2 className={styles.detailTitle}>{selected.title}</h2>
                  {selected.summary ? <p className={styles.summary}>{selected.summary}</p> : null}
                </div>
                <div className={styles.detailControls}>
                  <Select
                    value={selected.status}
                    onChange={(event) => void updateProject(selected.id, { status: event.target.value as RoadmapProject["status"] })}
                    aria-label="Estado del proyecto"
                  >
                    {projectStatuses.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                  </Select>
                  <button type="button" className={styles.secondary} onClick={() => setAddingStep(true)}><Plus size={15} /> Añadir paso</button>
                </div>
              </header>

              <div className={styles.progressRow}>
                <span className={s.tiny}>{steps.isLoading ? "Cargando progreso…" : steps.isError && steps.data === undefined ? "Progreso no disponible" : `${progress()}% completado`}</span>
                {steps.isLoading || steps.isError && steps.data === undefined ? null : <div className={s.bar}><span className={s.barFill} style={{ width: `${progress()}%` }} /></div>}
              </div>

              {steps.isLoading || steps.isError && steps.data === undefined ? null : projectSteps.length ? (
                <ol className={styles.pipeline}>
                  {projectSteps.map((step, index) => {
                    const mission = missionById(step.mission_id);
                    const missionTasks = tasksByMission.get(step.mission_id) ?? [];
                    const taskProgress = getObjectiveTaskProgress(missionTasks);
                    return (
                      <li key={step.id} className={styles.step}>
                        <div className={styles.stepRail}>
                          <span className={`${styles.stepNumber} ${step.status === "completed" ? styles.stepNumberDone : ""}`}>
                            {step.status === "completed" ? <Check size={14} /> : index + 1}
                          </span>
                          {index < projectSteps.length - 1 ? <span className={styles.stepLine} /> : null}
                        </div>
                        <article className={styles.stepCard}>
                          <div className={styles.stepTop}>
                            <div>
                              <span className={s.eyebrow}>Objetivo · paso {index + 1}</span>
                              <strong className={styles.stepTitle}>{mission?.title ?? (missions.isLoading ? "Cargando objetivo…" : missions.isError && missions.data === undefined ? "Objetivo no disponible" : "Objetivo eliminado")}</strong>
                              {mission ? <span className={s.tiny}>Estado global: {titleCase(mission.status)}</span> : null}
                            </div>
                            <div className={styles.stepActions}>
                              <button type="button" className={styles.iconButton} onClick={() => void moveStep(step, -1)} disabled={busy || steps.isError || steps.isFetching || index === 0} aria-label="Mover paso hacia arriba"><ArrowUp size={15} /></button>
                              <button type="button" className={styles.iconButton} onClick={() => void moveStep(step, 1)} disabled={busy || steps.isError || steps.isFetching || index === projectSteps.length - 1} aria-label="Mover paso hacia abajo"><ArrowDown size={15} /></button>
                              <button type="button" className={styles.iconButton} onClick={() => void removeStep(step)} aria-label="Retirar paso"><Settings2 size={15} /></button>
                            </div>
                          </div>
                          {mission?.goal ? <p className={styles.stepGoal}>{mission.goal}</p> : null}
                          <span className={s.tiny}>
                            {tasks.isLoading ? "Cargando tareas del objetivo…" : tasks.isError && tasks.data === undefined ? "Tareas no disponibles" : taskProgress.total ? `${taskProgress.completed}/${taskProgress.total} tareas completadas${taskProgress.blocked ? ` · ${taskProgress.blocked} bloqueadas` : ""}` : "Sin tareas vinculadas"}
                          </span>
                          <div className={styles.stepControls}>
                            <Select
                              value={step.status}
                              onChange={(event) => void updateStep(step, { status: event.target.value as RoadmapProjectStep["status"] })}
                              aria-label={`Estado de ${mission?.title ?? "objetivo"} en este proyecto`}
                            >
                              {stepStatuses.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                            </Select>
                            <Select
                              value={step.responsible_person_id ?? ""}
                              onChange={(event) => void updateStep(step, { responsible_person_id: event.target.value || null })}
                              aria-label="Responsable del paso"
                            >
                              <option value="">Sin responsable</option>
                              {(people.data ?? []).map((person) => <option key={person.id} value={person.id}>{person.display_name}</option>)}
                            </Select>
                          </div>
                          <div className={styles.stepMeta}>
                            <span className={s.tiny}>Responsable: {personName(step.responsible_person_id)}</span>
                            <span className={s.tiny}>Fecha: {formatDate(step.due_date)}</span>
                          </div>
                          {step.status === "blocked" ? (
                            <Input
                              defaultValue={step.blocked_reason}
                              placeholder="Motivo del bloqueo"
                              onBlur={(event) => void updateStep(step, { blocked_reason: event.target.value })}
                              aria-label="Motivo del bloqueo"
                            />
                          ) : null}
                        </article>
                      </li>
                    );
                  })}
                </ol>
              ) : (
                <div className={`${s.panel} ${s.empty}`}>
                  <span className={s.iconTile}><Route size={19} /></span>
                  <span className={s.emptyTitle}>Sin pasos todavía.</span>
                  <span className={s.emptyText}>Añade objetivos existentes para construir el pipeline de acción.</span>
                  <button type="button" className={styles.secondary} onClick={() => setAddingStep(true)}><Target size={15} /> Añadir primer objetivo</button>
                </div>
              )}
            </section>
          ) : null}
        </div>
      ) : (
        <div className={`${s.panel} ${s.empty}`}>
          <span className={s.iconTile}><Route size={19} /></span>
          <span className={s.emptyTitle}>Sin proyectos.</span>
          <span className={s.emptyText}>Crea el primer proyecto y conviértelo en un pipeline lineal.</span>
        </div>
      )}
    </div>
  );
}
