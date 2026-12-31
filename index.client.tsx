import type { PluginClientContext } from "@getpaseo/plugin/client";
import { SidebarRow } from "@getpaseo/plugin/client/ui";
import { useSyncExternalStore } from "react";
import { Platform } from "react-native";
import { PromptHistory } from "./client/prompt-history";

export default function contribute(client: PluginClientContext) {
  // Paseo's iOS and Android chats have nothing that can scroll to a message.
  if (Platform.OS !== "web") return () => {};

  const { sidebarView } = client;
  function ToggleItem() {
    const active = useSyncExternalStore(
      (onChange) => {
        const stop = sidebarView.subscribe(onChange);
        return () => void stop();
      },
      () => sidebarView.isActive("prompts"),
    );
    return (
      <SidebarRow
        icon="TableOfContents"
        active={active}
        onPress={() => void sidebarView.toggle("prompts")}
      />
    );
  }

  const cleanups = [
    client.addSidebarView({
      id: "prompts",
      title: "Prompt history",
      description: "The prompts you sent in the open chat. Press one to jump to it.",
      Component: PromptHistory,
    }),
    client.addSidebarHeaderItem({ id: "toggle", title: "Prompt history", Component: ToggleItem }),
  ];
  return () => {
    for (const cleanup of cleanups) void cleanup();
  };
}
