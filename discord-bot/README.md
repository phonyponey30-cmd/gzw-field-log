# Field Log Discord bot

Commands: /link /level /money /vendor /raid /goal /recent /undo
Entries are queued by the bot; the tracker pulls them in when opened or when you tap SYNC FROM DISCORD.
Sync is one way (Discord to tracker).

## Setup
1. https://discord.com/developers/applications -> New Application -> Bot -> Reset Token (keep it secret).
2. OAuth2 -> URL Generator: scopes `bot` and `applications.commands`; open the link and add it to your server.
3. Upload `index.html`, `sw.js` and the `discord-bot` folder to the gzw-field-log repo.
4. Railway -> New Project -> from that repo. Set Root Directory to `discord-bot`.
5. Variables: `DISCORD_TOKEN` = your token, `DATA_DIR` = `/data`. Add a Volume mounted at `/data` so entries survive redeploys.
6. Settings -> Networking -> Generate Domain. That https address is the "bot address".
7. In Discord run /link. In the tracker tap DISCORD SETUP and paste both.
