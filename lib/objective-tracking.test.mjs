import assert from "node:assert/strict";
import { test } from "node:test";
import { getObjectiveTaskProgress } from "../lib/objective-tracking.ts";

test("objective task progress distinguishes completed, active, and blocked work", () => {
  assert.deepEqual(
    getObjectiveTaskProgress([
      { status: "done" },
      { status: "doing" },
      { status: "blocked" },
      { status: "todo" },
    ]),
    { total: 4, completed: 1, active: 1, blocked: 1, percent: 25 },
  );
});

test("an objective without tasks has no misleading percentage", () => {
  assert.deepEqual(
    getObjectiveTaskProgress([]),
    { total: 0, completed: 0, active: 0, blocked: 0, percent: null },
  );
});
