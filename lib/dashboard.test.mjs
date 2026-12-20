import assert from "node:assert/strict";
import { test } from "node:test";
import { getTodayAttention } from "../lib/dashboard.ts";

const task = (id, status, due_date = null) => ({ id, status, due_date });
const mission = (id, status) => ({ id, status });

test("today attention includes blocked tasks and missions without counting tasks twice", () => {
  const result = getTodayAttention(
    [
      task("overdue", "todo", "2026-12-19"),
      task("blocked-today", "blocked", "2026-12-20"),
      task("blocked-no-date", "blocked"),
      task("today", "doing", "2026-12-20"),
      task("done-overdue", "done", "2026-12-01"),
      task("future", "todo", "2026-12-21"),
    ],
    [mission("blocked-mission", "blocked"), mission("active-mission", "active")],
    "2026-12-20",
  );

  assert.deepEqual(result.tasks.map(({ task: item, reason }) => [item.id, reason]), [
    ["overdue", "overdue"],
    ["blocked-today", "blocked"],
    ["blocked-no-date", "blocked"],
    ["today", "today"],
  ]);
  assert.equal(result.overdueCount, 1);
  assert.equal(result.dueTodayCount, 2);
  assert.equal(result.blockedCount, 3);
  assert.equal(result.totalCount, 5);
  assert.deepEqual(result.blockedMissions.map(({ id }) => id), ["blocked-mission"]);
});
