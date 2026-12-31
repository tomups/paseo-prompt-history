import { Platform } from "react-native";

// Paseo has no plugin API that scrolls a chat to a message. This is the only file that depends on
// Paseo's internals: it finds the open chat on the page and calls the functions Paseo's own
// components receive as props. Swap out `jumpToMessage` once Paseo has an official way.
// Written against Paseo 0.23.2, packages/app/src/agent-stream/view.tsx.

// This plugin typechecks without the DOM library. Declare only what this module uses.
interface Element {
  getClientRects(): { length: number };
}
declare const document: { querySelectorAll(selector: string): Iterable<Element> };

interface Fiber {
  return: Fiber | null;
  child: Fiber | null;
  sibling: Fiber | null;
  alternate: Fiber | null;
  memoizedProps: object | null;
  stateNode: { current: Fiber };
}

interface ChatProps {
  agentId: string;
  items: { id: string; timelineCursor?: { seq: number } }[];
  viewportRef: { current: { scrollToMessage(id: string): void } | null };
  /** Mounts a loaded message that is above the rendered part of the chat. False if it already is. */
  revealLoadedMessage(id: string): boolean;
  hasOlderHistory: boolean;
  isLoadingOlderHistory: boolean;
  /** Loads the messages before the oldest one. False if that failed. */
  onNearHistoryStart(): Promise<boolean>;
}

/** The props of the components around `element`, up to the one that holds the whole chat. */
function propsAround(element: Element): object {
  const key = Object.keys(element).find((name) => name.startsWith("__reactFiber$"));
  if (!key) return {};
  const path: Fiber[] = [];
  let fiber: Fiber | null = (element as unknown as Record<string, Fiber>)[key]!;
  for (; fiber; fiber = fiber.return) path.push(fiber);

  // React keeps two versions of each fiber and `return` can lead to the outdated one, so walk back
  // down from the root, which knows the version that is on screen.
  let current: Fiber | null = path.pop()!.stateNode.current;
  const props: object[] = [];
  for (const step of path.reverse()) {
    let child: Fiber | null = current.child;
    while (child && child !== step && child !== step.alternate) child = child.sibling;
    if (!child) return {};
    current = child;
    if (child.memoizedProps && "revealLoadedMessage" in child.memoizedProps) props.length = 0;
    props.push(child.memoizedProps ?? {});
  }
  return Object.assign({}, ...props);
}

function findChat(agentId: string): ChatProps | undefined {
  for (const element of document.querySelectorAll('[data-testid="agent-chat-scroll"]')) {
    if (element.getClientRects().length === 0) continue; // In a tab that is not showing.
    const props = propsAround(element);
    if ("agentId" in props && props.agentId === agentId) return props as ChatProps;
  }
}

let latestJump = 0;

/**
 * Scrolls the open chat to a message, first loading everything after it. Paseo's Chat outline loads
 * only the part around the message, which leaves a hole that nothing on screen points out.
 * False if it could not.
 */
export async function jumpToMessage(agentId: string, seq: number): Promise<boolean> {
  if (Platform.OS !== "web") return false;
  const jump = ++latestJump;
  const deadline = Date.now() + 60_000;
  for (let started = false; Date.now() < deadline; started = true) {
    if (started) await new Promise((resolve) => setTimeout(resolve, 50));
    if (jump !== latestJump) return true; // The user picked another message meanwhile.
    const chat = findChat(agentId);
    if (!chat) return started; // The user left the chat meanwhile.

    const message = chat.items.find((item) => item.timelineCursor?.seq === seq);
    if (message) {
      if (chat.revealLoadedMessage(message.id)) continue;
      chat.viewportRef.current?.scrollToMessage(message.id);
      return true;
    }
    const isNewer = chat.items.every((item) => (item.timelineCursor?.seq ?? 0) < seq);
    if (isNewer || chat.isLoadingOlderHistory) continue; // Paseo is loading it.
    if (!chat.hasOlderHistory || !(await chat.onNearHistoryStart())) return false;
  }
  return false;
}
