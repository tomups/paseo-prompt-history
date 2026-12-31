# Message index for Paseo

A [Paseo](https://paseo.sh) plugin that lists the messages you sent in a chat in the sidebar. Search them, press one, and the chat jumps to it.

![The sidebar lists sent messages and the chat shows the one that was picked](assets/screenshot.png)

## Install

```bash
paseo plugin add github:tomups/paseo-message-index
```

Then press **Message index** at the top of the sidebar. It needs Paseo 0.23.2 or later, in the web app or the Electron desktop app. See [OVERVIEW.md](OVERVIEW.md) for how it works and its limits.

## Develop

```bash
npm install
npm run typecheck
npm test
paseo plugin install "$PWD"
paseo plugin reload message-index
```

Paseo has no plugin API that scrolls a chat to a message, so [client/web.ts](client/web.ts) uses the props of Paseo's own chat components. It is the only file that does. After a Paseo update, check that jumping to an old message still works.

## License

[MIT](LICENSE)
