const WebSocket = require('ws');

function attachHeartbeat(wss, { intervalMs = 30000 } = {}) {
  const timer = setInterval(() => {
    for (const client of wss.clients) {
      if (client.readyState !== WebSocket.OPEN) {
        continue;
      }

      if (client.isAlive === false) {
        client.terminate();
        continue;
      }

      client.isAlive = false;
      client.ping();
    }
  }, intervalMs);

  if (typeof timer.unref === 'function') {
    timer.unref();
  }

  wss.on('close', () => {
    clearInterval(timer);
  });

  return timer;
}

module.exports = {
  attachHeartbeat,
};
