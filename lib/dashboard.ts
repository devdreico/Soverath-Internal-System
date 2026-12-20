import type { Mission, Task } from "@/lib/types";

export type AttentionReason = "overdue" | "blocked" | "today";

export type TaskAttention = {
  task: Task;
  reason: AttentionReason;
};

export function getTodayAttention(tasks: readonly Task[], missions: readonly Mission[], today: string) {
  const taskAttention: TaskAttention[] = [];
  let overdueCount = 0;
  let dueTodayCount = 0;
  let blockedTaskCount = 0;

  for (const task of tasks) {
    if (task.status === "done") continue;

    const dueDate = task.due_date?.slice(0, 10);
    const overdue = Boolean(dueDate && dueDate < today);
    const dueToday = dueDate === today;
    const blocked = task.status === "blocked";

    if (overdue) overdueCount += 1;
    if (dueToday) dueTodayCount += 1;
    if (blocked) blockedTaskCount += 1;

    if (overdue || blocked || dueToday) {
      taskAttention.push({
        task,
        reason: overdue ? "overdue" : blocked ? "blocked" : "today",
      });
    }
  }

  const priority: Record<AttentionReason, number> = { overdue: 0, blocked: 1, today: 2 };
  taskAttention.sort((a, b) => {
    const byPriority = priority[a.reason] - priority[b.reason];
    if (byPriority !== 0) return byPriority;
    return (a.task.due_date ?? "9999-12-31").localeCompare(b.task.due_date ?? "9999-12-31");
  });

  const blockedMissions = missions.filter((mission) => mission.status === "blocked");

  return {
    tasks: taskAttention,
    blockedMissions,
    overdueCount,
    dueTodayCount,
    blockedCount: blockedTaskCount + blockedMissions.length,
    totalCount: taskAttention.length + blockedMissions.length,
  };
}
