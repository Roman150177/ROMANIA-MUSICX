# ROMANIA MUSIC — Neon Gaming

A custom Discord music bot starter using Discord.js + Lavalink v4.

## Included

- `/play` — YouTube link or search; Spotify track link metadata lookup then YouTube Music search
- `/skip`, `/pause`, `/resume`, `/stop`
- `/queue`, `/nowplaying`, `/volume`
- Neon purple player embed and interactive buttons
- Lavalink audio server configuration
- Health endpoint for cloud monitoring

## Important source / rights note

Spotify is used only for track metadata. This project does not download or stream Spotify audio. A Spotify track link is resolved to its title and artist, then searched through the configured Lavalink source. Only play music you are authorized to use and follow Discord, YouTube, Spotify, and hosting-provider terms. YouTube source plugins may change or stop working when upstream services change.

## 1. Create the Discord application

1. Open https://discord.com/developers/applications
2. Create an application named `ROMANIA MUSIC`.
3. Open **Bot** and create/reset the bot token.
4. Keep the token private. Never paste it into chat or commit it to GitHub.
5. Open **OAuth2 > URL Generator**.
6. Select scopes: `bot` and `applications.commands`.
7. Select permissions: `View Channels`, `Send Messages`, `Embed Links`, `Connect`, `Speak`, `Use Voice Activity`.
8. Open the generated invite URL and add the bot to your test server.

The bot requires the `Guilds` and `GuildVoiceStates` gateway intents. No privileged message-content intent is needed.

## 2. Configure the project

1. Copy `.env.example` to `.env`.
2. Fill in `DISCORD_TOKEN`, `CLIENT_ID`, and your test server's `GUILD_ID`.
3. Set Lavalink host/port/password after you deploy Lavalink.
4. Optional Spotify metadata:
   - Create an app in https://developer.spotify.com/dashboard
   - Add its Client ID and Client Secret to `.env`.
   - These credentials are only used to look up track metadata.

## 3. Run locally for first test

Requires Node.js 22 or newer and Docker.

```bash
npm install
```

Set a strong password in `.env`, then export it for Docker Compose:

Linux/macOS:
```bash
export LAVALINK_PASSWORD="your-long-random-password"
docker compose up -d
```

Windows PowerShell:
```powershell
$env:LAVALINK_PASSWORD="your-long-random-password"
docker compose up -d
```

For local bot-to-Lavalink connection, set:
```env
LAVALINK_HOST=127.0.0.1
LAVALINK_PORT=2333
LAVALINK_SECURE=false
```

Then register commands and start the bot:
```bash
npm run deploy:commands
npm start
```

## 4. Cloud 24/7 deployment

The bot process and Lavalink audio server are separate services. Both need an always-on plan for dependable 24/7 playback. Free tiers may sleep, restart, or have usage limits; do not assume a free plan is always-on.

Recommended cloud layout:
- **Bot service:** Node.js worker/service running `npm start`
- **Audio service:** Docker service running the Lavalink v4 image and `lavalink/application.yml`
- Put both services in the same private network if your provider supports it.
- Set the bot's `LAVALINK_HOST` to the private hostname of the Lavalink service.
- Set the same `LAVALINK_PASSWORD` in both services.
- Add all variables from `.env.example` to the bot service's secret/environment settings.
- Set `LAVALINK_SECURE=false` for private plain TCP connections, or `true` only when the provider gives you TLS/WSS for the Lavalink endpoint.
- Do not expose Lavalink port 2333 publicly. Keep it private and password-protected.
- Use an always-on worker/compute plan. A small paid instance is usually needed for continuous operation.

Render note: create the bot as a Background Worker (Build: `npm install`, Start: `npm start`) and Lavalink as a Docker Private Service. Render's free web services are not a 24/7 music-bot solution. The health web server is included for providers that require an HTTP health endpoint; a worker can still run the bot without public traffic.

## 5. Test in Discord

1. Join a voice channel.
2. Run `/play song: [song title]`.
3. Try `/pause`, `/resume`, `/skip`, `/queue`, `/nowplaying`, `/volume`.
4. Try a Spotify track URL after setting Spotify credentials.
5. Test YouTube playback only where the source plugin and applicable platform terms allow it.

## 6. Troubleshooting

- **Slash commands missing:** run `npm run deploy:commands` again; verify `CLIENT_ID`, `GUILD_ID`, and invite scopes.
- **Bot online but music not playing:** check Lavalink logs, host, port, password, and YouTube plugin startup.
- **Cannot join voice:** check `Connect` and `Speak` permissions and ensure the bot is not already playing in another voice channel.
- **Spotify link error:** verify Spotify Client ID/Secret and use a single track URL.
- **Cloud restarts:** confirm both services use always-on plans and check provider usage/limits.

## Security

- Never share your bot token, Spotify secret, or Lavalink password.
- If a token is exposed, reset it immediately in the relevant developer dashboard.
- Keep `.env` out of Git (`.gitignore` is included).
- Do not open Lavalink's port to the public internet.
