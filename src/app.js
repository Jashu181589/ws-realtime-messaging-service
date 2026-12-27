const { URL } = require('node:url');

function sendHttpJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
  });
  res.end(body);
}

function createHttpApp(getStats = () => ({ activeConnections: 0 })) {
  return function requestHandler(req, res) {
    const parsedUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);

    if (req.method === 'GET' && parsedUrl.pathname === '/health') {
      const stats = getStats();
      sendHttpJson(res, 200, {
        status: 'ok',
        service: 'ws-realtime-messaging-service',
        activeConnections: stats.activeConnections,
        timestamp: new Date().toISOString(),
      });
      return;
    }

    sendHttpJson(res, 404, {
      error: {
        status: 404,
        message: `Route ${req.method} ${parsedUrl.pathname} not found`,
      },
    });
  };
}

module.exports = {
  createHttpApp,
};
