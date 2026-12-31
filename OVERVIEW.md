Message index adds a list of the messages you sent in the open chat to the sidebar. Press a message and the chat scrolls to it, so you can see what the agent replied at that point.

## How to use it

Press Message index at the top of the sidebar to swap the workspace list for your messages, newest first. Press it again to get the workspace list back.

The search box looks through the full text of your messages, not only the part shown in the list. It does not search the agent's replies.

When you pick an old message, the plugin first loads everything after it, so you can keep reading down without missing anything. This can take several seconds in a chat with thousands of messages and tool calls.

## Limits

- It works in the web app and the Electron desktop app. On iOS and Android it does nothing, because their chats cannot scroll to a message.
- Paseo has no official way for a plugin to scroll a chat, so the jump relies on how Paseo's chat works inside. A Paseo update can break it. If that happens, the plugin tells you, and the list and search keep working.
- The list has every message sent to the agent, including those from other people on a shared host.

## Data

The plugin reads the messages of the open chat through Paseo. It stores nothing and sends nothing anywhere else.
