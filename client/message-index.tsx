import {
  type AgentRef,
  type PluginSidebarViewProps,
  usePaseo,
} from "@getpaseo/plugin/client";
import { FlatList, useToast } from "@getpaseo/plugin/client/ui";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { findPrompts } from "./prompts";
import { jumpToMessage } from "./web";

export function MessageIndex(view: PluginSidebarViewProps) {
  const { agent } = view.active;
  if (!agent) return <Note theme={view.theme}>Open a chat to see the messages you sent in it.</Note>;
  return <SentMessages key={agent.key} agent={agent} {...view} />;
}

function SentMessages({ agent, theme, dismiss }: PluginSidebarViewProps & { agent: AgentRef }) {
  const paseo = usePaseo();
  const toast = useToast();
  const [search, setSearch] = useState("");
  const [jumpingTo, setJumpingTo] = useState<number | null>(null);
  const query = search.trim();
  const timeline = useMemo(() => paseo.agents.ref(agent).timeline, [paseo, agent]);
  const { data, error, refetch } = useQuery({
    queryKey: ["sent-messages", agent.key, query],
    queryFn: ({ signal }) => findPrompts(timeline, query, signal),
    placeholderData: keepPreviousData,
  });

  useEffect(() => {
    const stop = timeline.subscribe(({ event }) => {
      if (event.type === "timeline" && event.item.type !== "user_message") return;
      if (["timeline", "replacement", "rewind", "subscription_restored"].includes(event.type)) {
        void refetch();
      }
    });
    return () => void stop();
  }, [timeline, refetch]);

  async function jump(seq: number) {
    dismiss();
    setJumpingTo(seq);
    if (!(await jumpToMessage(agent.id, seq).catch(() => false))) {
      toast.error("Could not jump to that message. Check for an update of the Message index plugin.");
    }
    setJumpingTo((current) => (current === seq ? null : current));
  }

  const { colors, fontSize } = theme;
  return (
    <View style={{ flex: 1, minHeight: 0 }}>
      <TextInput
        accessibilityLabel="Search your messages"
        inputMode="search"
        placeholder="Search your messages"
        placeholderTextColor={colors.foregroundMuted}
        value={search}
        onChangeText={setSearch}
        style={{
          margin: 8,
          paddingHorizontal: 8,
          paddingVertical: 6,
          borderWidth: 1,
          borderRadius: 6,
          borderColor: colors.border,
          color: colors.foreground,
          fontSize: fontSize?.sm ?? 12,
        }}
      />
      {error ? (
        <Note theme={theme}>{`Could not load your messages. ${error.message}`}</Note>
      ) : data?.length === 0 ? (
        <Note theme={theme}>{query ? "No messages found." : "You have not sent any messages yet."}</Note>
      ) : (
        <FlatList
          data={data}
          extraData={jumpingTo}
          keyExtractor={(prompt) => String(prompt.seq)}
          renderItem={({ item: prompt }) => (
            <Pressable
              accessibilityRole="button"
              onPress={() => void jump(prompt.seq)}
              style={(state) => ({
                gap: 2,
                paddingHorizontal: 12,
                paddingVertical: 6,
                // React Native's types leave out `hovered`, which only the web has.
                backgroundColor: (state as { hovered?: boolean }).hovered ? colors.surface2 : undefined,
              })}
            >
              <Text numberOfLines={2} style={{ color: colors.foreground, fontSize: fontSize?.sm ?? 12 }}>
                {prompt.preview}
              </Text>
              <Text style={{ color: colors.foregroundMuted, fontSize: 11 }}>
                {prompt.seq === jumpingTo
                  ? "Loading…"
                  : new Date(prompt.timestamp).toLocaleString(undefined, {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
              </Text>
            </Pressable>
          )}
        />
      )}
    </View>
  );
}

function Note({ theme, children }: Pick<PluginSidebarViewProps, "theme"> & { children: string }) {
  return (
    <Text style={{ padding: 12, color: theme.colors.foregroundMuted, fontSize: theme.fontSize?.sm ?? 12 }}>
      {children}
    </Text>
  );
}
