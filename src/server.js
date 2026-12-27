const http = require('node:http');
const WebSocket = require('ws');
const { createHttpApp } = require('./app');
const { createConnectionManager } = require('./websocket/connectionHandler');

function createMessagingServer(options = {}) {
  let manager;
  const httpApp = createHttpApp(() => ({
    activeConnections: manager ? manager.getActiveConnections() : 0,
  }));

  const server = http.createServer(httpApp);
  const wss = new WebSocket.Server({ server });
  manager = createConnectionManager(wss, options);

  function start(port = Number(process.env.PORT) || 3000) {
    return new Promise((resolve) => {
      server.listen(port, '127.0.0.1', () => {
        resolve(server.address());
      });
    });
  }

  function stop() {
    manager.stopHeartbeat();
    return new Promise((resolve) => {
      for (const client of wss.clients) {
        client.terminate();
      }
      wss.close(() => {
        server.close(() => resolve());
      });
    });
  }

  return {
    server,
    wss,
    manager,
    start,
    stop,
  };
}

if (require.main === module) {
  const instance = createMessagingServer();
  instance.start().then((address) => {
    console.log(`ws-realtime-messaging-service listening on port ${address.port}`);
  });
}

module.exports = {
  createMessagingServer,
};
