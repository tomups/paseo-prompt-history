import type { PluginClientContext } from "@getpaseo/plugin/client";
import { SidebarRow } from "@getpaseo/plugin/client/ui";
import { useSyncExternalStore } from "react";
import { Platform } from "react-native";
import { MessageIndex } from "./client/message-index";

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
      () => sidebarView.isActive("messages"),
    );
    return (
      <SidebarRow
        icon="TableOfContents"
        active={active}
        onPress={() => void sidebarView.toggle("messages")}
      />
    );
  }

  const cleanups = [
    client.addSidebarView({
      id: "messages",
      title: "Message index",
      description: "The messages you sent in the open chat. Press one to jump to it.",
      Component: MessageIndex,
    }),
    client.addSidebarHeaderItem({ id: "toggle", title: "Message index", Component: ToggleItem }),
  ];
  return () => {
    for (const cleanup of cleanups) void cleanup();
  };
}
