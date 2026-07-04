const { WebSocketServer } = require('ws');
const { applyPhase, handleDeath } = require('./voiceManager');

const VALID_PHASES = ['lobby', 'tasks', 'meeting', 'ended'];

function startWebSocketServer(client) {
  const port = parseInt(process.env.WS_PORT || '8765', 10);
  const expectedToken = process.env.WS_TOKEN;
  const wss = new WebSocketServer({ port });

  wss.on('connection', (ws, req) => {
    const url = new URL(req.url, `http://localhost:${port}`);
    const suppliedToken = url.searchParams.get('token');

    if (expectedToken && suppliedToken !== expectedToken) {
      ws.close(4001, 'Invalid or missing token');
      return;
    }

    console.log('[websocket] Capture client connected.');
    ws.send(JSON.stringify({ type: 'hello', message: 'Connected to Among Us voice bot.' }));

    ws.on('message', async (raw) => {
      let msg;
      try {
        msg = JSON.parse(raw.toString());
      } catch {
        console.warn('[websocket] Ignoring non-JSON message.');
        return;
      }

      try {
        switch (msg.type) {
          case 'phase':
            if (VALID_PHASES.includes(msg.phase)) {
              console.log(`[websocket] Phase changed -> ${msg.phase}`);
              await applyPhase(client, msg.phase);
            } else {
              console.warn(`[websocket] Unknown phase "${msg.phase}"`);
            }
            break;

          case 'death':
            if (msg.color) {
              console.log(`[websocket] Death event -> ${msg.color}`);
              await handleDeath(client, msg.color);
            }
            break;

          default:
            console.warn(`[websocket] Unknown message type "${msg.type}"`);
        }
      } catch (err) {
        console.error('[websocket] Error handling message:', err);
      }
    });

    ws.on('close', () => console.log('[websocket] Capture client disconnected.'));
    ws.on('error', (err) => console.error('[websocket] Socket error:', err.message));
  });

  console.log(`[websocket] Listening for capture-app connections on ws://localhost:${port}`);
  return wss;
}

module.exports = { startWebSocketServer };
