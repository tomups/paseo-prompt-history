import type { usePaseo } from "@getpaseo/plugin/client";

type AgentHandle = ReturnType<ReturnType<typeof usePaseo>["agents"]["ref"]>;
export type Timeline = Pick<AgentHandle["timeline"], "listPrompts" | "search">;

/** The messages the user sent in this chat, newest first. With a query, those whose text has it. */
export async function findPrompts(timeline: Timeline, query: string, signal: AbortSignal) {
  if (query) {
    // Each search reads the whole chat on the host, so wait for a pause in typing.
    await new Promise((resolve) => setTimeout(resolve, 150));
    if (signal.aborted) throw new Error("A newer search replaced this one");
  }
  const { prompts } = await timeline.listPrompts();
  if (!query) return prompts.toReversed();

  // `preview` is cut at 120 characters, so the host searches the full text.
  const found = new Set<number>();
  let cursor: number | undefined;
  do {
    const page = await timeline.search(query, { cursor });
    if (signal.aborted) throw new Error("A newer search replaced this one");
    for (const { seq, role } of page.locations) if (role === "user") found.add(seq);
    cursor = page.nextCursor ?? undefined;
  } while (cursor !== undefined);
  return prompts.filter(({ seq }) => found.has(seq)).toReversed();
}
