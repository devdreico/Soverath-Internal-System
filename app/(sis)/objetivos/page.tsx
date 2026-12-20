"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { CalendarClock, ListPlus, Pencil, Plus, Target, X } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { PageHeader, Badge, Dialog, Field, Input, Select, Textarea, Skeleton, buttonClass, useToast, QueryFailureNotice } from "@/components/ui";
import { qk, useEntities, useMissions, useTasks, useRoadmapProjects, useRoadmapProjectSteps, useSupabaseReady, errorMessage } from "@/lib/queries";
import { formatDate, isOverdue, statusTone, titleCase, localDateKey } from "@/lib/format";
import type { Mission, Task } from "@/lib/types";
import { getObjectiveTaskProgress, missionStatusOptions, taskPriorityOptions, taskStatusOptions } from "@/lib/objective-tracking";
import s from "@/components/ui/surfaces.module.css";
import styles from "./objetivos.module.css";

const columns = missionStatusOptions;

export default function ObjetivosPage() {
  const missions = useMissions();
  const tasks = useTasks();
  const entities = useEntities();
  const roadmapProjects = useRoadmapProjects();
  const roadmapSteps = useRoadmapProjectSteps();
  const { client } = useSupabaseReady();
  const queryClient = useQueryClient();
  const toast = useToast();
  const [creating, setCreating] = useState(false);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [editingMission, setEditingMission] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [addingToRoadmap, setAddingToRoadmap] = useState(false);
  const [taskTitle, setTaskTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState<string | null>(null);
  const detail = missions.data?.find((mission) => mission.id === detailId) ?? null;

  const entityName = (id?: string | null) => {
    if (!id) return "Sin entidad";
    if (entities.isError && entities.data === undefined) return "Entidad no disponible";
    return (entities.data ?? []).find((entity) => entity.id === id)?.name ?? "Entidad no disponible";
  };
  const byMission = useMemo(() => {
    const map = new Map<string, Task[]>();
    for (const task of tasks.data ?? []) {
      if (!task.mission_id) continue;
      const list = map.get(task.mission_id) ?? [];
      list.push(task);
      map.set(task.mission_id, list);
    }
    return map;
  }, [tasks.data]);
  const detailTasks = useMemo(
    () => (tasks.data ?? []).filter((task) => task.mission_id === detailId),
    [detailId, tasks.data],
  );
  const detailProgress = getObjectiveTaskProgress(detailTasks);
  const linkedSteps = useMemo(
    () => (roadmapSteps.data ?? []).filter((step) => step.mission_id === detailId),
    [detailId, roadmapSteps.data],
  );
  const availableProjects = useMemo(
    () => (roadmapProjects.data ?? []).filter((project) => !linkedSteps.some((step) => step.project_id === project.id)),
    [linkedSteps, roadmapProjects.data],
  );

  const missionMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: Mission["status"] }) => {
      const { error } = await client!.from("missions").update({ status }).eq("id", id);
      if (error) throw error;
    },
    onMutate: async ({ id, status }) => {
      await queryClient.cancelQueries({ queryKey: qk.missions });
      const previous = queryClient.getQueryData<Mission[]>(qk.missions);
      queryClient.setQueryData<Mission[]>(qk.missions, (current) => (current ?? []).map((mission) => (mission.id === id ? { ...mission, status } : mission)));
      return { previous };
    },
    onError: (failure, _vars, context) => {
      if (context?.previous) queryClient.setQueryData(qk.missions, context.previous);
      toast(errorMessage(failure), "error");
    },
    onSettled: () => { void queryClient.invalidateQueries({ queryKey: qk.missions }); },
  });

  const taskMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: Task["status"] }) => {
      const { error } = await client!.from("tasks").update({ status }).eq("id", id);
      if (error) throw error;
    },
    onMutate: async ({ id, status }) => {
      await queryClient.cancelQueries({ queryKey: qk.tasks });
      const previous = queryClient.getQueryData<Task[]>(qk.tasks);
      queryClient.setQueryData<Task[]>(qk.tasks, (current) => (current ?? []).map((task) => (task.id === id ? { ...task, status } : task)));
      return { previous };
    },
    onError: (failure, _vars, context) => {
      if (context?.previous) queryClient.setQueryData(qk.tasks, context.previous);
      toast(errorMessage(failure), "error");
    },
    onSettled: () => { void queryClient.invalidateQueries({ queryKey: qk.tasks }); },
  });

  async function createMission(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!client) return;
    const form = new FormData(event.currentTarget);
    setBusy(true);
    try {
      const { error } = await client.from("missions").insert({
        title: String(form.get("title") ?? "").trim(),
        goal: String(form.get("goal") ?? "").trim(),
        success_metric: String(form.get("success_metric") ?? "").trim(),
        status: "planned",
        entity_id: form.get("entity_id") || null,
        target_date: form.get("target_date") || null,
      });
      if (error) throw error;
      void queryClient.invalidateQueries({ queryKey: qk.missions });
      toast("Objetivo creado.", "success");
      setCreating(false);
    } catch (failure) {
      toast(errorMessage(failure), "error");
    } finally {
      setBusy(false);
    }
  }

  async function updateMission(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!client || !detail) return;
    const form = new FormData(event.currentTarget);
    setBusy(true);
    try {
      const { error } = await client.from("missions").update({
        title: String(form.get("title") ?? "").trim(),
        goal: String(form.get("goal") ?? "").trim(),
        success_metric: String(form.get("success_metric") ?? "").trim(),
        entity_id: form.get("entity_id") || null,
        target_date: form.get("target_date") || null,
      }).eq("id", detail.id);
      if (error) throw error;
      void queryClient.invalidateQueries({ queryKey: qk.missions });
      toast("Objetivo actualizado.", "success");
      setEditingMission(false);
    } catch (failure) {
      toast(errorMessage(failure), "error");
    } finally {
      setBusy(false);
    }
  }

  async function addTask(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!client || !detail || !taskTitle.trim()) return;
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    setBusy(true);
    try {
      const { error } = await client.from("tasks").insert({
        mission_id: detail.id,
        entity_id: detail.entity_id,
        title: taskTitle.trim(),
        notes: String(form.get("notes") ?? "").trim(),
        priority: String(form.get("priority") ?? "normal"),
        due_date: form.get("due_date") || null,
        status: "todo",
      });
      if (error) throw error;
      void queryClient.invalidateQueries({ queryKey: qk.tasks });
      setTaskTitle("");
      formElement.reset();
    } catch (failure) {
      toast(errorMessage(failure), "error");
    } finally {
      setBusy(false);
    }
  }

  async function updateTask(event: React.FormEvent<HTMLFormElement>, task: Task) {
    event.preventDefault();
    if (!client) return;
    const form = new FormData(event.currentTarget);
    setBusy(true);
    try {
      const { error } = await client.from("tasks").update({
        title: String(form.get("title") ?? "").trim(),
        notes: String(form.get("notes") ?? "").trim(),
        priority: String(form.get("priority") ?? "normal"),
        due_date: form.get("due_date") || null,
      }).eq("id", task.id);
      if (error) throw error;
      void queryClient.invalidateQueries({ queryKey: qk.tasks });
      setEditingTaskId(null);
      toast("Tarea actualizada.", "success");
    } catch (failure) {
      toast(errorMessage(failure), "error");
    } finally {
      setBusy(false);
    }
  }

  async function addMissionToProject(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!client || !detail) return;
    const form = new FormData(event.currentTarget);
    const projectId = String(form.get("project_id") ?? "");
    if (!projectId || !availableProjects.some((project) => project.id === projectId)) return;
    const position = (roadmapSteps.data ?? [])
      .filter((step) => step.project_id === projectId)
      .reduce((max, step) => Math.max(max, step.position), -1) + 1;
    setBusy(true);
    try {
      const { error } = await client.from("roadmap_project_steps").insert({
        project_id: projectId,
        mission_id: detail.id,
        position,
        due_date: form.get("due_date") || null,
      });
      if (error) throw error;
      void queryClient.invalidateQueries({ queryKey: qk.roadmapProjectSteps });
      setAddingToRoadmap(false);
      toast("Objetivo añadido al proyecto.", "success");
    } catch (failure) {
      toast(errorMessage(failure), "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page">
      <PageHeader
        eyebrow="Ejecución"
        title="Objetivos"
        description="Qué se persigue, en qué estado está y qué sigue. Arrastra las tarjetas en escritorio."
        actions={<button type="button" className={buttonClass("dark")} onClick={() => setCreating(true)}><Plus size={16} /> Nuevo objetivo</button>}
      />

      <QueryFailureNotice sources={[
        { label: "Objetivos", query: missions },
        { label: "Tareas", query: tasks },
        { label: "Entidades", query: entities },
        { label: "Proyectos del Roadmap", query: roadmapProjects },
        { label: "Pasos del Roadmap", query: roadmapSteps },
      ]} />

      <Dialog open={creating} onOpenChange={setCreating} title="Nuevo objetivo" description="Define el resultado y cómo sabrás que se cumplió.">
        <form onSubmit={createMission} style={{ display: "grid", gap: 13 }}>
          <Field label="Título"><Input name="title" required maxLength={200} autoFocus placeholder="Ej. Lanzar la marca al mercado" /></Field>
          <Field label="Objetivo"><Textarea name="goal" rows={3} placeholder="Qué quieres lograr y por qué" /></Field>
          <Field label="Métrica de éxito"><Input name="success_metric" maxLength={240} placeholder="Ej. 20 clientes activos" /></Field>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <Field label="Entidad">
              <Select name="entity_id" defaultValue="">
                <option value="">Sin entidad</option>
                {(entities.data ?? []).map((entity) => <option key={entity.id} value={entity.id}>{entity.name}</option>)}
              </Select>
            </Field>
            <Field label="Fecha objetivo"><Input name="target_date" type="date" /></Field>
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
            <button type="button" className={styles.secondary} onClick={() => setCreating(false)}>Cancelar</button>
            <button type="submit" className={styles.primary} disabled={busy}>{busy ? "Creando…" : "Crear objetivo"}</button>
          </div>
        </form>
      </Dialog>

      <Dialog open={detailId !== null} onOpenChange={(open) => { if (!open) { setDetailId(null); setTaskTitle(""); setEditingMission(false); setEditingTaskId(null); setAddingToRoadmap(false); } }} title={detail?.title ?? "Objetivo"} description={detail?.goal || "Sin objetivo declarado"} wide>
        {detail ? (
          <div style={{ display: "grid", gap: 18 }}>
            <div className={s.row}>
              <Badge tone={statusTone(detail.status)}>{titleCase(detail.status)}</Badge>
              <span className={s.tiny}>{entityName(detail.entity_id)}</span>
              <span className={s.tiny}><CalendarClock size={12} /> {formatDate(detail.target_date)}</span>
              <Select
                value={detail.status}
                onChange={(event) => missionMutation.mutate({ id: detail.id, status: event.target.value as Mission["status"] })}
                style={{ maxWidth: 170, minHeight: 40, marginLeft: "auto" }}
                aria-label="Estado del objetivo"
                disabled={missionMutation.isPending}
              >
                {missionStatusOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </Select>
            </div>
            <div className={s.row}>
              <button type="button" className={styles.secondary} onClick={() => { setEditingMission((current) => !current); setAddingToRoadmap(false); }}>
                <Pencil size={14} /> {editingMission ? "Cerrar edición" : "Editar objetivo"}
              </button>
              <button type="button" className={styles.secondary} onClick={() => { setAddingToRoadmap((current) => !current); setEditingMission(false); }}>
                <ListPlus size={15} /> Añadir a proyecto
              </button>
            </div>

            {editingMission ? (
              <form onSubmit={updateMission} className={styles.editForm}>
                <Field label="Título"><Input name="title" required maxLength={200} defaultValue={detail.title} /></Field>
                <Field label="Resultado esperado"><Textarea name="goal" rows={3} defaultValue={detail.goal} /></Field>
                <Field label="Indicador de éxito"><Input name="success_metric" maxLength={240} defaultValue={detail.success_metric} /></Field>
                <div className={styles.formGrid}>
                  <Field label="Entidad">
                    <Select name="entity_id" defaultValue={detail.entity_id ?? ""}>
                      <option value="">Sin entidad</option>
                      {(entities.data ?? []).map((entity) => <option key={entity.id} value={entity.id}>{entity.name}</option>)}
                    </Select>
                  </Field>
                  <Field label="Fecha objetivo"><Input name="target_date" type="date" defaultValue={detail.target_date ?? ""} /></Field>
                </div>
                <div className={s.row}>
                  <button type="button" className={styles.secondary} onClick={() => setEditingMission(false)}>Cancelar</button>
                  <button type="submit" className={styles.primary} disabled={busy}>{busy ? "Guardando…" : "Guardar objetivo"}</button>
                </div>
              </form>
            ) : detail.success_metric ? <p className={s.tiny}>Indicador de éxito: <strong>{detail.success_metric}</strong></p> : null}

            {addingToRoadmap ? (
              <form onSubmit={addMissionToProject} className={styles.roadmapForm}>
                <div>
                  <strong className={s.sectionTitle}>Añadir este objetivo a un proyecto</strong>
                  <p className={s.tiny}>Cada selección lo incorpora como un paso independiente. Su fecha para el proyecto se define aquí y no cambia la fecha del objetivo.</p>
                </div>
                {roadmapProjects.isLoading || roadmapSteps.isLoading ? <p className={s.tiny}>Cargando proyectos…</p> : roadmapProjects.isError && roadmapProjects.data === undefined || roadmapSteps.isError && roadmapSteps.data === undefined ? (
                  <p className={s.tiny}>No se pudieron cargar los proyectos o sus pasos. Reintenta la consulta antes de asignar.</p>
                ) : availableProjects.length ? (
                  <>
                    <Field label="Proyecto">
                      <Select name="project_id" defaultValue={availableProjects[0].id} required>
                        {availableProjects.map((project) => <option key={project.id} value={project.id}>{project.title}</option>)}
                      </Select>
                    </Field>
                    <Field label="Fecha del paso (opcional)"><Input name="due_date" type="date" /></Field>
                    <div className={s.row}>
                      <button type="button" className={styles.secondary} onClick={() => setAddingToRoadmap(false)}>Cancelar</button>
                      <button type="submit" className={styles.primary} disabled={busy}>{busy ? "Añadiendo…" : "Añadir objetivo"}</button>
                    </div>
                  </>
                ) : roadmapProjects.data?.length ? (
                  <p className={s.tiny}>Este objetivo ya está en todos los proyectos disponibles.</p>
                ) : (
                  <p className={s.tiny}>Aún no hay proyectos. <Link href="/roadmap" className={s.linkRow}>Crear proyecto en Roadmap</Link></p>
                )}
              </form>
            ) : null}

            <div className={s.section}>
              <div className={s.between}>
                <h3 className={s.sectionTitle}>Tareas</h3>
                {!tasks.isLoading && !(tasks.isError && tasks.data === undefined) ? (
                  <span className={s.tiny}>{detailTasks.length ? `${detailProgress.completed}/${detailProgress.total} completadas` : "Sin tareas"}</span>
                ) : null}
              </div>
              {tasks.isLoading ? <p className={s.tiny}>Cargando seguimiento…</p> : tasks.isError && tasks.data === undefined ? <p className={s.tiny}>Seguimiento de tareas no disponible.</p> : detailTasks.length ? (
                <div className={styles.progressSummary}>
                  <span className={s.tiny}>
                    {detailProgress.percent}% completado
                    {detailProgress.active ? ` · ${detailProgress.active} en curso` : ""}
                    {detailProgress.blocked ? ` · ${detailProgress.blocked} bloqueadas` : ""}
                  </span>
                  <div className={s.bar}><span className={s.barFill} style={{ width: `${detailProgress.percent}%` }} /></div>
                </div>
              ) : <p className={s.tiny}>Agrega tareas para empezar el seguimiento de este objetivo.</p>}
              <div style={{ display: "grid", gap: 6 }}>
                {detailTasks.map((task) => (
                  <div key={task.id} className={styles.taskRow}>
                    <div className={styles.taskMain}>
                      <span className={`${styles.taskTitle} ${task.status === "done" ? styles.taskDone : ""}`}>{task.title}</span>
                      {task.notes ? <span className={s.tiny}>{task.notes}</span> : null}
                      <span className={s.tiny}>{titleCase(task.priority)} · {task.due_date ? formatDate(task.due_date) : "Sin fecha"}{isOverdue(task.due_date) && task.status !== "done" ? " · vencida" : ""}</span>
                    </div>
                    <Select
                      className={styles.taskStatus}
                      value={task.status}
                      onChange={(event) => taskMutation.mutate({ id: task.id, status: event.target.value as Task["status"] })}
                      aria-label={`Estado de ${task.title}`}
                      disabled={taskMutation.isPending}
                    >
                      {taskStatusOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                    </Select>
                    <button type="button" className={styles.iconButton} onClick={() => setEditingTaskId((current) => current === task.id ? null : task.id)} aria-label={`${editingTaskId === task.id ? "Cerrar edición de" : "Editar"} ${task.title}`}>
                      {editingTaskId === task.id ? <X size={15} /> : <Pencil size={15} />}
                    </button>
                    {editingTaskId === task.id ? (
                      <form key={task.id} onSubmit={(event) => void updateTask(event, task)} className={styles.taskEditForm}>
                        <Field label="Tarea"><Input name="title" required maxLength={240} defaultValue={task.title} /></Field>
                        <Field label="Notas"><Textarea name="notes" rows={2} defaultValue={task.notes} /></Field>
                        <div className={styles.formGrid}>
                          <Field label="Prioridad">
                            <Select name="priority" defaultValue={task.priority}>
                              {taskPriorityOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                            </Select>
                          </Field>
                          <Field label="Fecha límite"><Input name="due_date" type="date" defaultValue={task.due_date ?? ""} /></Field>
                        </div>
                        <button type="submit" className={styles.primary} disabled={busy}>{busy ? "Guardando…" : "Guardar tarea"}</button>
                      </form>
                    ) : null}
                  </div>
                ))}
              </div>
            </div>

            <form onSubmit={addTask} className={styles.addTaskForm}>
              <div style={{ display: "flex", gap: 8 }}>
                <Input name="task_title" value={taskTitle} onChange={(event) => setTaskTitle(event.target.value)} placeholder="Nueva tarea" aria-label="Nueva tarea" maxLength={240} />
                <button type="submit" className={styles.primary} disabled={busy || !taskTitle.trim()}><Plus size={15} /> Añadir</button>
              </div>
              <div className={styles.formGrid}>
                <Field label="Prioridad">
                  <Select name="priority" defaultValue="normal">
                    {taskPriorityOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                  </Select>
                </Field>
                <Field label="Fecha"><Input name="due_date" type="date" min={localDateKey()} /></Field>
              </div>
              <Field label="Notas"><Textarea name="notes" rows={2} placeholder="Criterio, bloqueo o contexto para completar la tarea" /></Field>
            </form>

            <section className={s.section}>
              <div className={s.between}>
                <h3 className={s.sectionTitle}>Proyectos del Roadmap</h3>
                <Link href="/roadmap" className={s.linkRow}>Abrir Roadmap</Link>
              </div>
              {roadmapSteps.isLoading || roadmapProjects.isLoading ? <p className={s.tiny}>Cargando proyectos vinculados…</p> : roadmapSteps.isError && roadmapSteps.data === undefined || roadmapProjects.isError && roadmapProjects.data === undefined ? <p className={s.tiny}>Proyectos vinculados no disponibles.</p> : linkedSteps.length ? (
                linkedSteps.map((step) => {
                  const project = roadmapProjects.data?.find((item) => item.id === step.project_id);
                  return <div key={step.id} className={styles.projectLink}><span>{project?.title ?? "Proyecto no disponible"}</span><Badge tone={statusTone(step.status)}>{titleCase(step.status)}</Badge></div>;
                })
              ) : <p className={s.tiny}>Este objetivo aún no está incluido en un proyecto.</p>}
            </section>
          </div>
        ) : null}
      </Dialog>

      {missions.isLoading ? (
        <div className={styles.board}>{columns.map((column) => <Skeleton key={column.value} height={260} />)}</div>
      ) : missions.isError && missions.data === undefined ? null : (
        <div className={styles.board}>
          {columns.map((column) => {
            const items = (missions.data ?? []).filter((mission) => mission.status === column.value);
            return (
              <section
                key={column.value}
                className={styles.column}
                onDragOver={(event) => event.preventDefault()}
                onDrop={() => { if (dragging) { missionMutation.mutate({ id: dragging, status: column.value }); setDragging(null); } }}
              >
                <header className={styles.columnHead}>
                  <span>{column.label}</span>
                  <span className={styles.count}>{items.length}</span>
                </header>
                <div className={styles.columnBody}>
                  {items.map((mission) => {
                    const missionTasks = byMission.get(mission.id) ?? [];
                    const progress = getObjectiveTaskProgress(missionTasks);
                    return (
                      <article
                        key={mission.id}
                        className={styles.card}
                        role="button"
                        tabIndex={0}
                        aria-label={`Abrir objetivo ${mission.title}`}
                        draggable
                        onDragStart={() => setDragging(mission.id)}
                        onDragEnd={() => setDragging(null)}
                        onClick={() => setDetailId(mission.id)}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            setDetailId(mission.id);
                          }
                        }}
                      >
                        <div className={styles.cardTop}>
                          <span className={s.eyebrow}>{entityName(mission.entity_id)}</span>
                          {mission.target_date && isOverdue(mission.target_date) && mission.status !== "completed" && mission.status !== "cancelled" ? <Badge tone="danger">Vencida</Badge> : null}
                        </div>
                        <strong className={styles.cardTitle}>{mission.title}</strong>
                        {mission.goal ? <p className={styles.cardGoal}>{mission.goal}</p> : null}
                        <div className={styles.cardFoot}>
                          <span className={s.tiny}>
                            {tasks.isLoading ? "Cargando tareas…" : tasks.isError && tasks.data === undefined ? "Tareas no disponibles" : progress.total ? `${progress.completed}/${progress.total} completadas${progress.blocked ? ` · ${progress.blocked} bloqueadas` : ""}` : "Sin tareas"}
                          </span>
                          <span className={s.tiny}>{formatDate(mission.target_date)}</span>
                        </div>
                        {progress.percent !== null && !tasks.isLoading && !(tasks.isError && tasks.data === undefined) ? <div className={s.bar}><span className={s.barFill} style={{ width: `${progress.percent}%` }} /></div> : null}
                      </article>
                    );
                  })}
                  {!items.length ? <p className={styles.columnEmpty}>Sin objetivos.</p> : null}
                </div>
              </section>
            );
          })}
        </div>
      )}

      <div style={{ marginTop: 16 }} className={s.row}>
        <Target size={16} color="var(--muted)" />
        <span className={s.tiny}>En móvil, abre una tarjeta para añadir tareas y cambiar el estado desde su ficha.</span>
      </div>
    </div>
  );
}
