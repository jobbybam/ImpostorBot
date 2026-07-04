c# Among Us Voice Bot

A Discord bot that automatically separates **living players** and **ghosts**
into different voice channels during Among Us games, and mutes/unmutes
living players during tasks vs. meetings — all driven by real game events.

It does **not** reveal who the impostors are (the game itself hides that
from other players' clients, so no external tool can reliably detect it
either). It works on **crewmate vs. ghost** status, which is real, locally
visible game state.

---

## How it works

```
Among Us  --(memory read)-->  Capture app (BetterCrewLink)  --(WebSocket)-->  This bot  --(Discord API)-->  Voice channels
```

1. **The bot** (this project) runs continuously, holds a mapping of
   Among Us color → Discord member, and listens on a local WebSocket
   port for game events.
2. **A capture app** running on one player's PC reads the Among Us
   process's memory to detect phase changes (lobby/tasks/meeting/ended)
   and deaths, and sends those events to the bot.
3. **The bot** reacts: mutes players during tasks, unmutes them during
   meetings, and moves anyone who dies into the Ghost channel.

You can test the entire bot (commands, muting, moving) using the included
**simulator** before wiring up a real capture source — see Step 8.

---

## Prerequisites

- [Node.js 22.12 or newer](https://nodejs.org) (required by the current discord.js version)
- A Discord account and a server (guild) where you have "Manage Server" permissions
- A Windows PC to run the capture app later, if you want live automatic detection (see Step 9). Not needed for local testing with the simulator.

---

## Step 1 — Create the Discord application & bot

1. Go to the [Discord Developer Portal](https://discord.com/developers/applications) and click **New Application**. Name it whatever you like.
2. In the left sidebar, go to **Bot**. Click **Reset Token** (or **Add Bot** if this is new) and copy the token somewhere safe — you'll need it for `.env`. **Never share this token or commit it to a public repo.**
3. On the same **Bot** page, under **Privileged Gateway Intents**, enable **Server Members Intent**. (Voice state access is not a privileged intent, so nothing else needs toggling here.)
4. In the left sidebar, go to **OAuth2 → URL Generator**.
   - Under **Scopes**, check `bot` and `applications.commands`.
   - Under **Bot Permissions**, check: `View Channels`, `Connect`, `Move Members`, `Mute Members`, `Send Messages`, `Use Slash Commands`.
   - Copy the generated URL, open it in your browser, and invite the bot to your server.
5. Grab two more IDs you'll need:
   - **Application (Client) ID**: on the **General Information** page of your application.
   - **Server (Guild) ID**: in Discord, enable Developer Mode (User Settings → Advanced), then right-click your server icon → **Copy Server ID**.

---

## Step 2 — Install the project

Unzip the project folder, then in a terminal:

```bash
cd among-us-voice-bot
npm install
```

Copy the environment template and fill it in:

```bash
cp .env.example .env
```

Edit `.env`:

```
DISCORD_TOKEN=your-bot-token-from-step-1
CLIENT_ID=your-application-client-id
GUILD_ID=your-server-id
WS_PORT=8765
WS_TOKEN=a-long-random-string
```

Generate a random `WS_TOKEN` with:

```bash
node -e "console.log(require('crypto').randomBytes(24).toString('hex'))"
```

---

## Step 3 — Register the slash commands

```bash
npm run deploy-commands
```

You should see `Slash commands registered successfully.` This registers
commands to your one server instantly (guild commands appear right away,
unlike global commands which can take up to an hour).

---

## Step 4 — Create voice channels and run the bot

In your Discord server, create two voice channels, e.g. **Living** and
**Ghosts**. Then start the bot:

```bash
npm start
```

You should see `Logged in as <YourBot#1234>` and
`Listening for capture-app connections on ws://localhost:8765`.

In Discord, run:

```
/setup living:#Living ghost:#Ghosts
```

---

## Step 5 — Assign colors to members

For each player, assign their Among Us color to their Discord account:

```
/setcolor color:red user:@Alice
/setcolor color:blue user:@Bob
/setcolor color:green user:@Charlie
```

Useful companion commands:
- `/listcolors` — see current assignments
- `/removecolor color:red` — remove one
- `/clearcolors` — wipe all assignments
- `/status` — see current phase and who's dead

---

## Step 6 — Try it out

```
/startgame
```

This moves everyone with an assigned color into the Living channel and
unmutes them.

---

## Step 7 — End of game

```
/endgame
```

This moves any ghosts back to Living, unmutes everyone, and resets deaths
so you're ready for the next round.

---

## Step 8 — Test the full flow without playing a real game

With the bot running, open a **second terminal** and run:

```bash
npm run simulate
```

This connects to the bot as if it were the capture app. Try:

```
> phase tasks
> death red
> phase meeting
> phase ended
```

Watch your Discord voice channels react in real time: living players get
server-muted during `tasks`, unmuted during `meeting`, and whoever "dies"
gets moved straight into the Ghosts channel.

---

## Step 9 — Connect a real capture source

To drive this from an actual Among Us game (rather than the simulator),
someone in the lobby needs to run a memory-reading capture app, since
Discord bots have no direct visibility into the game. The standard
open-source tool for this is
**[BetterCrewLink](https://github.com/OhMyGuus/BetterCrewLink)** (GPLv3,
actively maintained fork of the original CrewLink) — it already reads
Among Us's process memory for player positions, colors, and alive/dead
status; the original CrewLink is discontinued, so use the BetterCrewLink fork.

There's no plug-and-play integration, since BetterCrewLink's internal
purpose is proximity voice chat, not sending webhooks to a Discord bot.
To wire it up, you have two realistic paths:

- **Fork BetterCrewLink and add a small event emitter.** It's Electron +
  TypeScript; the game-state reader (player positions, colors, "isDead"
  flags, and game phase) lives in its `AmongUsState` client-side logic.
  You'd add a few lines that `JSON.stringify` the relevant fields and
  send them over a WebSocket to `ws://<your-bot-host>:8765?token=<WS_TOKEN>`
  using the same message shapes this bot expects:
  ```json
  { "type": "phase", "phase": "tasks" }
  { "type": "phase", "phase": "meeting" }
  { "type": "phase", "phase": "ended" }
  { "type": "death", "color": "red" }
  ```
  Since game code and offsets shift with Among Us patches, check
  BetterCrewLink's current source and Discord/wiki for the exact
  state-reading approach in use before touching this.

- **Write your own lightweight memory reader.** More work, but keeps you
  independent of BetterCrewLink's release cycle. This is a substantial
  reverse-engineering project on its own (memory offsets change with
  every Among Us patch) — realistically only worth it if you plan to
  maintain this long-term.

Either way, the bot itself doesn't change — it just needs someone to open
a WebSocket connection and send it those four message types.

**In the meantime**, nothing stops you from triggering phases and deaths
manually with slash commands you write yourself, or by having someone
call out over voice while another person types simulator-style commands —
useful for casual games where full automation isn't worth the setup.

---

## Step 10 — Hosting the bot 24/7

Right now, running `npm start` only keeps the bot online while your
terminal is open. For always-on hosting, pick one:

### Option A: Your own always-on PC

Good if the same PC also runs the capture app.

```bash
npm install -g pm2
pm2 start src/index.js --name among-us-bot
pm2 save
pm2 startup     # follow the printed instructions to survive reboots
```

Useful commands: `pm2 logs among-us-bot`, `pm2 restart among-us-bot`,
`pm2 stop among-us-bot`.

### Option B: A small VPS (recommended for real 24/7 uptime)

A $4–6/month VPS (e.g. DigitalOcean, Hetzner, Vultr) with 512MB–1GB RAM
is plenty. General steps on a fresh Ubuntu 24.04 server:

```bash
# 1. Install Node.js 22
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo bash -
sudo apt-get install -y nodejs

# 2. Upload your project (from your local machine)
scp -r among-us-voice-bot user@your-server-ip:/home/user/

# 3. On the server
cd among-us-voice-bot
npm install
cp .env.example .env   # edit with your real values
npm run deploy-commands

# 4. Run it under a process manager
npm install -g pm2
pm2 start src/index.js --name among-us-bot
pm2 save
pm2 startup
```

If you'd rather use `systemd` instead of pm2:

```bash
sudo tee /etc/systemd/system/among-us-bot.service << 'EOF'
[Unit]
Description=Among Us Voice Bot
After=network.target

[Service]
Type=simple
User=your-username
WorkingDirectory=/home/user/among-us-voice-bot
ExecStart=/usr/bin/node src/index.js
Restart=always
RestartSec=10
EnvironmentFile=/home/user/among-us-voice-bot/.env

[Install]
WantedBy=multi-user.target
EOF

sudo systemctl enable among-us-bot
sudo systemctl start among-us-bot
sudo systemctl status among-us-bot
```

**Important for the WebSocket connection:** if the bot lives on a VPS
and the capture app runs on someone's home PC, the capture app connects
*outbound* to your VPS's public IP on `WS_PORT` (e.g.
`ws://your-vps-ip:8765?token=...`) — no incoming port-forwarding is
needed on the player's end. On the VPS side, open that port in the
firewall (e.g. `sudo ufw allow 8765/tcp`) and keep `WS_TOKEN` secret,
since anyone who can reach that port and knows the token can trigger
mute/move events.

### Option C: Free tiers

Some providers (e.g. Oracle Cloud's "Always Free" ARM tier) offer
genuinely free always-on VPS instances if you don't mind a more involved
signup process. Free *PaaS* tiers (Railway, Render, etc.) often sleep
after inactivity, which will drop the bot's Discord connection — fine for
testing, not reliable for game night.

---

## Command reference

| Command | Permission needed | Description |
|---|---|---|
| `/setup living:<channel> ghost:<channel>` | Manage Channels | Configure the two voice channels |
| `/setcolor color:<color> user:<member>` | Move Members | Assign a color to a member |
| `/removecolor color:<color>` | Move Members | Remove one assignment |
| `/clearcolors` | Move Members | Remove all assignments |
| `/listcolors` | — | Show current assignments |
| `/startgame` | Move Members | Move everyone to Living, unmute, reset |
| `/endgame` | Move Members | Move ghosts back, unmute, reset |
| `/status` | — | Show current phase and dead colors |

---

## Troubleshooting

- **"Missing Permissions" errors on move/mute** — make sure the bot's role
  is positioned above the members it's trying to move/mute in
  **Server Settings → Roles**, and that it was invited with the
  `Move Members` and `Mute Members` permissions (Step 1.4).
- **Slash commands don't show up** — re-run `npm run deploy-commands`;
  guild commands should appear within seconds, but Discord client caching
  occasionally needs a restart of your Discord app.
- **Nothing happens when the simulator sends events** — check the bot's
  console output; it logs every WebSocket message and any errors moving
  or muting a specific user.
- **A player doesn't get muted/moved** — they need to already be
  connected to a voice channel; the bot can't pull someone into voice
  who isn't in one, and `/listcolors` won't help if their color was never
  assigned.
