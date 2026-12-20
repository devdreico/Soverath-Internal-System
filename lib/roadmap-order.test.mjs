import assert from "node:assert/strict";
import { test } from "node:test";
import { persistRoadmapOrder } from "../lib/roadmap-order.ts";

function createPositionWriter(initial, failCalls = []) {
  const positions = new Map(initial.map(({ id, position }) => [id, position]));
  const failingCalls = new Set(failCalls);
  let calls = 0;
  return {
    positions,
    update: async (id, position) => {
      calls += 1;
      if (failingCalls.has(calls)) throw new Error(`write ${calls} failed`);
      if ([...positions].some(([otherId, current]) => otherId !== id && current === position)) {
        throw new Error(`position ${position} is already occupied`);
      }
      positions.set(id, position);
    },
  };
}

test("failed roadmap reorder restores the original order", async () => {
  const original = [{ id: "a", position: 0 }, { id: "b", position: 1 }, { id: "c", position: 2 }];
  const next = [{ id: "b", position: 0 }, { id: "a", position: 1 }, { id: "c", position: 2 }];
  const writer = createPositionWriter(original, [5]);

  const result = await persistRoadmapOrder(writer.update, next, original);

  assert.deepEqual(result, { ok: false, error: new Error("write 5 failed"), restored: true });
  assert.deepEqual([...writer.positions].sort(), [["a", 0], ["b", 1], ["c", 2]]);
});

test("failed reorder and failed rollback report the partial failure", async () => {
  const original = [{ id: "a", position: 0 }, { id: "b", position: 1 }];
  const next = [{ id: "b", position: 0 }, { id: "a", position: 1 }];
  const writer = createPositionWriter(original, [4, 5]);

  const result = await persistRoadmapOrder(writer.update, next, original);

  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(result.restored, false);
    assert.match(String(result.error), /write 4 failed/);
    if (!result.restored) assert.match(String(result.rollbackError), /write 5 failed/);
  }
});
