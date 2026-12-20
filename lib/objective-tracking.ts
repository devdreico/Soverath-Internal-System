import type { Mission, Task } from "@/lib/types";

export const missionStatusOptions = [
  { value: "planned", label: "Pendiente" },
  { value: "active", label: "En curso" },
  { value: "blocked", label: "Bloqueada" },
  { value: "completed", label: "Completada" },
  { value: "cancelled", label: "Cancelada" },
] as const satisfies readonly { value: Mission["status"]; label: string }[];

export const taskStatusOptions = [
  { value: "todo", label: "Pendiente" },
  { value: "doing", label: "En curso" },
  { value: "blocked", label: "Bloqueada" },
  { value: "done", label: "Completada" },
] as const satisfies readonly { value: Task["status"]; label: string }[];

export const taskPriorityOptions = [
  { value: "low", label: "Baja" },
  { value: "normal", label: "Normal" },
  { value: "high", label: "Alta" },
  { value: "urgent", label: "Urgente" },
] as const satisfies readonly { value: Task["priority"]; label: string }[];

export function getObjectiveTaskProgress(tasks: readonly Pick<Task, "status">[]) {
  const completed = tasks.filter((task) => task.status === "done").length;
  const active = tasks.filter((task) => task.status === "doing").length;
  const blocked = tasks.filter((task) => task.status === "blocked").length;
  return {
    total: tasks.length,
    completed,
    active,
    blocked,
    percent: tasks.length ? Math.round((completed / tasks.length) * 100) : null,
  };
}
