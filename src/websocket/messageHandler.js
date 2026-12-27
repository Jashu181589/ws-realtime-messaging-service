const WebSocket = require('ws');
const { parseAndValidateMessage } = require('../utils/messageValidator');

function sendJson(ws, payload) {
  if (!ws || ws.readyState !== WebSocket.OPEN) {
    return false;
  }
  ws.send(JSON.stringify(payload));
  return true;
}

function broadcastMessage(clients, payload, excludeClient = null) {
  if (!clients || clients.size === 0) {
    return 0;
  }

  const serialized = JSON.stringify(payload);
  let delivered = 0;

  for (const client of clients) {
    if (client === excludeClient) {
      continue;
    }
    if (client.readyState === WebSocket.OPEN) {
      client.send(serialized);
      delivered += 1;
    }
  }

  return delivered;
}

function handleIncomingMessage(ws, rawData, clients) {
  const result = parseAndValidateMessage(rawData);
  if (!result.valid) {
    sendJson(ws, {
      type: 'error',
      code: result.code,
      error: result.error,
    });
    return { delivered: 0, valid: false };
  }

  const envelope = {
    type: 'broadcast',
    message: {
      ...result.message,
      timestamp: new Date().toISOString(),
    },
  };

  const delivered = broadcastMessage(clients, envelope);
  return { delivered, valid: true, envelope };
}

module.exports = {
  sendJson,
  broadcastMessage,
  handleIncomingMessage,
};
