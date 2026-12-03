# Field Log Discord bot

Discord and the tracker share one copy of your progress, held by this server.
Commands: /stats /level /money /vendor /raid /goal /recent /undo

## Railway settings
- Root Directory `discord-bot`, volume mounted at `/data`
- Variables: `DISCORD_TOKEN`, `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET`, `DATA_DIR=/data`
- Optional: `PUBLIC_URL`, `TRACKER_URL` if your addresses differ from the defaults

## Discord Developer Portal
OAuth2 -> Redirects -> add `https://gzw-field-log-tracker-app.up.railway.app/callback`

Then open the tracker and tap SIGN IN WITH DISCORD. Do this first on the device holding your progress.
