# ServerBrain AI 🤖

An open-source Discord community manager built with Node.js and discord.js. It supports Hindi/Hinglish, saved server FAQs, community suggestions, welcome messages, and a basic server snapshot. Optional Gemini AI can be enabled with an API key; the core FAQ and community features work without AI.

## Features

- `/ask` — answers from saved official FAQs first; optional AI handles other questions.
- `/faq-add` and `/faq-list` — create a simple knowledge base for your community.
- `/suggest` — lets members submit ideas; optionally posts them to a chosen channel.
- `/suggestion-channel` — configure where suggestions are posted.
- `/welcome-setup` — configure join messages with `{user}` and `{server}` placeholders.
- `/digest` — posts a current server snapshot.
- `/brain-status` and `/help` — inspect configuration and commands.
- JSON storage keeps configuration and suggestions across normal restarts if the host preserves files.

## Requirements

- Node.js 20.11 or newer
- A Discord application and bot token
- Optional: Gemini API key for AI responses

## 1. Create the Discord bot

1. Open https://discord.com/developers/applications and create an application.
2. Open **Bot** and create/reset the bot token. Keep it secret.
3. Under **Bot**, enable **Server Members Intent** if you want welcome messages to work.
4. Under **OAuth2 → URL Generator**, select `bot` and `applications.commands`.
5. Bot permissions: `View Channels`, `Send Messages`, `Embed Links`, `Read Message History`. Add `Manage Server` only for administrators who configure the bot; the bot itself does not need that permission for normal features.
6. Use the generated URL to invite the bot to your test server.

## 2. Configure locally

```bash
npm install
```

Copy `.env.example` to `.env` and fill in:
- `DISCORD_TOKEN`: bot token
- `CLIENT_ID`: application ID
- `GUILD_ID`: your test server ID (recommended while testing)
- `GEMINI_API_KEY`: optional; leave blank to disable AI

Never commit `.env` or post your token/API key in Discord or GitHub.

## 3. Register slash commands

```bash
npm run deploy
```

When `GUILD_ID` is set, commands are registered only to that server and normally appear quickly. If `GUILD_ID` is blank, commands are registered globally and may take longer to appear.

## 4. Run the bot

```bash
npm start
```

Test `/help`, then as a server admin run `/faq-add` to add official answers. Try `/ask` with the same question in English, Hindi, and Roman Hindi.

## 5. Deploy from GitHub on a compatible host

1. Push the project files to a public or private GitHub repository.
2. Create a Node.js Discord bot service on your host and connect the repository.
3. Build/install command: `npm install`
4. Start command: `npm start`
5. Add the environment variables from `.env.example` in the host's environment settings.
6. Run `npm run deploy` once after setting `DISCORD_TOKEN`, `CLIENT_ID`, and (recommended) `GUILD_ID`. You can do this locally before deploying or using a host console if provided.
7. Keep the service running and check logs for `ServerBrain AI is online`.

Free hosts can sleep, restart, impose usage limits, or remove local files. Keep a backup of `data/store.json` if your host does not provide persistent storage.

## Optional Gemini AI

Get an API key at https://aistudio.google.com/apikey and set `GEMINI_API_KEY`. Check current availability, quotas, and model names in Google AI Studio. AI is optional; the bot should still work in FAQ-only mode with the key blank.

Default model: `gemini-2.5-flash`. If it is unavailable for your account, set `GEMINI_MODEL` to a model currently available to you.

## Privacy and safety notes

- Tell your community what the bot stores.
- Suggestions store the submitting user's Discord ID, username, idea, and timestamp in `data/store.json`.
- `/ask` sends the question and configured FAQ context to Gemini only when AI is enabled.
- Do not add sensitive/private content to public FAQs.
- This starter does not read all messages or track message content in the background.
- `/digest` is a basic current snapshot, not a claim of complete historical analytics.

## Troubleshooting

- **Bot is offline:** check `DISCORD_TOKEN`, host logs, and whether the service is running.
- **Slash commands missing:** run `npm run deploy`; verify `CLIENT_ID` and `GUILD_ID`; check the bot was invited with `applications.commands`.
- **Welcome not working:** enable Server Members Intent in Developer Portal and restart; verify the bot can send messages in the chosen channel.
- **AI unavailable:** check API key, quota, model availability, and host outbound network access. FAQ features remain available without AI.
- **JSON not saving:** check that `data/` is writable and the host uses persistent storage.

## License

MIT — see `LICENSE`.
