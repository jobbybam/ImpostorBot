/**
 * Test harness that pretends to be the capture app.
 * Connects to the bot's WebSocket server and lets you type commands
 * to simulate Among Us game events, so you can test voice behavior
 * without actually playing a game.
 *
 * Usage: npm run simulate
 *
 * Commands:
 *   phase lobby      - reset: everyone back in Living, unmuted
 *   phase tasks      - mute all living players
 *   phase meeting    - unmute all living players
 *   phase ended      - end game: move ghosts back, unmute, reset deaths
 *   death <color>    - mark a color as dead (moves them to Ghost channel)
 *   quit             - disconnect
 */
require('dotenv').config();
const readline = require('readline');
const WebSocket = require('ws');

const port = process.env.WS_PORT || 8765;
const token = process.env.WS_TOKEN || '';
const url = `ws://localhost:${port}?token=${encodeURIComponent(token)}`;

const ws = new WebSocket(url);

ws.on('open', () => {
  console.log(`Connected to bot WebSocket server at ${url}`);
  console.log('Type a command (phase <lobby|tasks|meeting|ended>, death <color>, quit):');
  prompt();
});

ws.on('message', (data) => {
  console.log('[bot]', data.toString());
});

ws.on('close', (code, reason) => {
  console.log(`Disconnected (${code}) ${reason}`);
  process.exit(0);
});

ws.on('error', (err) => {
  console.error('WebSocket error:', err.message);
  process.exit(1);
});

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

function prompt() {
  rl.question('> ', (line) => {
    const [cmd, arg] = line.trim().split(/\s+/);

    if (cmd === 'phase' && arg) {
      ws.send(JSON.stringify({ type: 'phase', phase: arg }));
    } else if (cmd === 'death' && arg) {
      ws.send(JSON.stringify({ type: 'death', color: arg }));
    } else if (cmd === 'quit') {
      ws.close();
      rl.close();
      return;
    } else {
      console.log('Unrecognized command. Try: phase tasks | phase meeting | death red | quit');
    }

    prompt();
  });
}
