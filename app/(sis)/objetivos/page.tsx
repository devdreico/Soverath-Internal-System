"use client";

import { useMemo, useState } from "react";
import { CalendarClock, Check, Plus, Target } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { PageHeader, Badge, Dialog, Field, Input, Select, Textarea, Skeleton, buttonClass, useToast, QueryFailureNotice } from "@/components/ui";
import { qk, useEntities, useMissions, useTasks, useSupabaseReady, errorMessage } from "@/lib/queries";
import { formatDate, isOverdue, statusTone, titleCase, localDateKey } from "@/lib/format";
import type { Mission, Task } from "@/lib/types";
import s from "@/components/ui/surfaces.module.css";
import styles from "./objetivos.module.css";

const columns = [
  { status: "planned", label: "Pendiente" },
  { status: "active", label: "En curso" },
  { status: "blocked", label: "Bloqueada" },
  { status: "completed", label: "Hecha" },
] as const;

type MissionForm = { title: string; goal: string; success_metric: string; entity_id: string; target_date: string };

export default function ObjetivosPage() {
  const missions = useMissions();
  const tasks = useTasks();
  const entities = useEntities();
  const { client } = useSupabaseReady();
  const queryClient = useQueryClient();
  const toast = useToast();
  const [creating, setCreating] = useState(false);
  const [detail, setDetail] = useState<Mission | null>(null);
  const [taskTitle, setTaskTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState<string | null>(null);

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

  const missionMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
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
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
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
    const { error } = await client.from("missions").insert({
      title: String(form.get("title") ?? "").trim(),
      goal: String(form.get("goal") ?? "").trim(),
      success_metric: String(form.get("success_metric") ?? "").trim(),
      status: "planned",
      entity_id: form.get("entity_id") || null,
      target_date: form.get("target_date") || null,
    });
    setBusy(false);
    if (error) { toast(error.message, "error"); return; }
    void queryClient.invalidateQueries({ queryKey: qk.missions });
    toast("Objetivo creado.", "success");
    setCreating(false);
  }

  async function addTask(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!client || !detail || !taskTitle.trim()) return;
    const form = new FormData(event.currentTarget);
    setBusy(true);
    const { error } = await client.from("tasks").insert({
      mission_id: detail.id,
      entity_id: detail.entity_id,
      title: taskTitle.trim(),
      notes: String(form.get("notes") ?? "").trim(),
      priority: String(form.get("priority") ?? "normal"),
      due_date: form.get("due_date") || null,
      status: "todo",
    });
    setBusy(false);
    if (error) { toast(error.message, "error"); return; }
    void queryClient.invalidateQueries({ queryKey: qk.tasks });
    setTaskTitle("");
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

      <Dialog open={detail !== null} onOpenChange={(open) => { if (!open) { setDetail(null); setTaskTitle(""); } }} title={detail?.title ?? "Objetivo"} description={detail?.goal || "Sin objetivo declarado"} wide>
        {detail ? (
          <div style={{ display: "grid", gap: 18 }}>
            <div className={s.row}>
              <Badge tone={statusTone(detail.status)}>{titleCase(detail.status)}</Badge>
              <span className={s.tiny}>{entityName(detail.entity_id)}</span>
              <span className={s.tiny}><CalendarClock size={12} /> {formatDate(detail.target_date)}</span>
              <Select
                value={detail.status}
                onChange={(event) => { missionMutation.mutate({ id: detail.id, status: event.target.value }); setDetail({ ...detail, status: event.target.value }); }}
                style={{ maxWidth: 170, minHeight: 40, marginLeft: "auto" }}
                aria-label="Estado del objetivo"
              >
                <option value="planned">Pendiente</option>
                <option value="active">En curso</option>
                <option value="blocked">Bloqueada</option>
                <option value="completed">Hecha</option>
                <option value="paused">En pausa</option>
              </Select>
            </div>
            {detail.success_metric ? <p className={s.tiny}>Métrica de éxito: <strong>{detail.success_metric}</strong></p> : null}

            <div className={s.section}>
              <h3 className={s.sectionTitle}>Tareas</h3>
              <div style={{ display: "grid", gap: 6 }}>
                {(byMission.get(detail.id) ?? []).map((task) => (
                  <div key={task.id} className={styles.taskRow}>
                    <button
                      type="button"
                      className={`${styles.checkbox} ${task.status === "done" ? styles.checkboxDone : ""}`}
                      onClick={() => taskMutation.mutate({ id: task.id, status: task.status === "done" ? "todo" : "done" })}
                      aria-label={task.status === "done" ? `Marcar ${task.title} como pendiente` : `Completar ${task.title}`}
                    >
                      {task.status === "done" ? <Check size={13} /> : null}
                    </button>
                    <div className={styles.taskMain}>
                      <span className={`${styles.taskTitle} ${task.status === "done" ? styles.taskDone : ""}`}>{task.title}</span>
                      <span className={s.tiny}>{titleCase(task.priority)} · {task.due_date ? formatDate(task.due_date) : "Sin fecha"}{isOverdue(task.due_date) && task.status !== "done" ? " · vencida" : ""}</span>
                    </div>
                  </div>
                ))}
                {tasks.isLoading ? <p className={s.tiny}>Cargando tareas…</p> : tasks.isError && tasks.data === undefined ? <p className={s.tiny}>Tareas no disponibles.</p> : !(byMission.get(detail.id) ?? []).length ? <p className={s.tiny}>Sin tareas todavía.</p> : null}
              </div>
            </div>

            <form onSubmit={addTask} style={{ display: "grid", gap: 10, borderTop: "1px solid var(--line)", paddingTop: 16 }}>
              <div style={{ display: "flex", gap: 8 }}>
                <Input value={taskTitle} onChange={(event) => setTaskTitle(event.target.value)} placeholder="Nueva tarea" aria-label="Nueva tarea" />
                <button type="submit" className={styles.primary} disabled={busy || !taskTitle.trim()}><Plus size={15} /> Añadir</button>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <Field label="Prioridad">
                  <Select name="priority" defaultValue="normal">
                    <option value="low">Baja</option>
                    <option value="normal">Normal</option>
                    <option value="high">Alta</option>
                    <option value="urgent">Urgente</option>
                  </Select>
                </Field>
                <Field label="Fecha"><Input name="due_date" type="date" min={localDateKey()} /></Field>
              </div>
              <Input name="notes" placeholder="Notas opcionales" aria-label="Notas de la tarea" />
            </form>
          </div>
        ) : null}
      </Dialog>

      {missions.isLoading ? (
        <div className={styles.board}>{columns.map((column) => <Skeleton key={column.status} height={260} />)}</div>
      ) : missions.isError && missions.data === undefined ? null : (
        <div className={styles.board}>
          {columns.map((column) => {
            const items = (missions.data ?? []).filter((mission) => (mission.status === column.status || (column.status === "planned" && mission.status === "paused")));
            return (
              <section
                key={column.status}
                className={styles.column}
                onDragOver={(event) => event.preventDefault()}
                onDrop={() => { if (dragging) { missionMutation.mutate({ id: dragging, status: column.status }); setDragging(null); } }}
              >
                <header className={styles.columnHead}>
                  <span>{column.label}</span>
                  <span className={styles.count}>{items.length}</span>
                </header>
                <div className={styles.columnBody}>
                  {items.map((mission) => {
                    const missionTasks = byMission.get(mission.id) ?? [];
                    const done = missionTasks.filter((task) => task.status === "done").length;
                    const progress = missionTasks.length ? Math.round((done / missionTasks.length) * 100) : 0;
                    return (
                      <article
                        key={mission.id}
                        className={styles.card}
                        draggable
                        onDragStart={() => setDragging(mission.id)}
                        onDragEnd={() => setDragging(null)}
                        onClick={() => setDetail(mission)}
                      >
                        <div className={styles.cardTop}>
                          <span className={s.eyebrow}>{entityName(mission.entity_id)}</span>
                          {mission.target_date && isOverdue(mission.target_date) && mission.status !== "completed" ? <Badge tone="danger">Vencida</Badge> : null}
                        </div>
                        <strong className={styles.cardTitle}>{mission.title}</strong>
                        {mission.goal ? <p className={styles.cardGoal}>{mission.goal}</p> : null}
                        <div className={styles.cardFoot}>
                          <span className={s.tiny}>{tasks.isLoading ? "Cargando tareas…" : tasks.isError && tasks.data === undefined ? "Tareas no disponibles" : `${done}/${missionTasks.length} tareas`}</span>
                          <span className={s.tiny}>{formatDate(mission.target_date)}</span>
                        </div>
                        {tasks.isLoading || tasks.isError && tasks.data === undefined ? null : <div className={s.bar}><span className={s.barFill} style={{ width: `${progress}%` }} /></div>}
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
