import assert from "node:assert/strict";
import { test } from "node:test";
import { findPrompts, type Timeline } from "./prompts.ts";

const prompts = [1, 5, 9].map((seq) => ({ seq, timestamp: "", preview: `message ${seq}` }));
const pages = [
  { epoch: "e", locations: [{ seq: 1, role: "user" }, { seq: 3, role: "assistant" }], nextCursor: 3 },
  { epoch: "e", locations: [{ seq: 9, role: "user" }], nextCursor: null },
] as const;
const cursors: unknown[] = [];
const timeline = {
  listPrompts: async () => ({ epoch: "e", prompts }),
  search: async (_query: string, options?: { cursor?: number }) => {
    cursors.push(options?.cursor);
    return pages[options?.cursor === undefined ? 0 : 1];
  },
} as unknown as Timeline;
const seqs = async (query: string, signal = new AbortController().signal) =>
  (await findPrompts(timeline, query, signal)).map(({ seq }) => seq);

test("lists every sent message, newest first", async () => {
  assert.deepEqual(await seqs(""), [9, 5, 1]);
});

test("searches every page and leaves out the agent's replies", async () => {
  assert.deepEqual(await seqs("x"), [9, 1]);
  assert.deepEqual(cursors, [undefined, 3]);
});

test("does not search for a query that was typed over", async () => {
  cursors.length = 0;
  const typing = new AbortController();
  const search = seqs("x", typing.signal);
  typing.abort();
  await assert.rejects(search);
  assert.deepEqual(cursors, []);
});
