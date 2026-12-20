import assert from "node:assert/strict";
import { test } from "node:test";
import { collectPages } from "../lib/pagination.ts";

test("collectPages returns rows from every page in stable order", async () => {
  const pages = [["a", "b"], ["c", "d"], ["e"]];
  const offsets = [];
  const result = await collectPages(async (offset) => {
    offsets.push(offset);
    return pages[offset / 2] ?? [];
  }, 2, 10);

  assert.deepEqual(result, ["a", "b", "c", "d", "e"]);
  assert.deepEqual(offsets, [0, 2, 4]);
});

test("collectPages fails explicitly instead of returning a truncated result", async () => {
  await assert.rejects(
    collectPages(async (offset) => offset < 4 ? [offset, offset + 1] : [offset], 2, 4),
    /supera 4 registros/,
  );
});
