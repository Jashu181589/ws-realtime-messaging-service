const { attachHeartbeat } = require('./heartbeat');
const { sendJson, broadcastMessage, handleIncomingMessage } = require('./messageHandler');

function createConnectionManager(wss, options = {}) {
  const clients = new Set();
  const heartbeatTimer = attachHeartbeat(wss, {
    intervalMs: options.heartbeatIntervalMs || 30000,
  });

  wss.on('connection', (ws) => {
    ws.isAlive = true;
    clients.add(ws);

    sendJson(ws, {
      type: 'welcome',
      activeConnections: clients.size,
      timestamp: new Date().toISOString(),
    });

    ws.on('pong', () => {
      ws.isAlive = true;
    });

    ws.on('message', (data) => {
      handleIncomingMessage(ws, data, clients);
    });

    ws.on('close', () => {
      clients.delete(ws);
    });

    ws.on('error', () => {
      clients.delete(ws);
    });
  });

  return {
    getActiveConnections() {
      return clients.size;
    },
    broadcast(payload) {
      return broadcastMessage(clients, payload);
    },
    stopHeartbeat() {
      clearInterval(heartbeatTimer);
    },
  };
}

module.exports = {
  createConnectionManager,
};
