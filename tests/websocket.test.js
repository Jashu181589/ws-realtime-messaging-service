const { after, before, describe, it } = require('node:test');
const assert = require('node:assert/strict');
const WebSocket = require('ws');
const { createMessagingServer } = require('../src/server');

function connectClient(url) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url);
    const messages = [];
    const waiters = [];

    ws.on('message', (data) => {
      const text = typeof data === 'string' ? data : data.toString('utf8');
      const parsed = JSON.parse(text);
      if (waiters.length > 0) {
        const next = waiters.shift();
        next(parsed);
      } else {
        messages.push(parsed);
      }
    });

    ws.nextMessage = () => {
      if (messages.length > 0) {
        return Promise.resolve(messages.shift());
      }
      return new Promise((res) => waiters.push(res));
    };

    ws.once('open', () => resolve(ws));
    ws.once('error', reject);
  });
}

function closeClient(ws) {
  if (ws.readyState === WebSocket.CLOSED) {
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    ws.once('close', resolve);
    ws.close();
  });
}

describe('WebSocket messaging service', () => {
  let messaging;
  let wsUrl;

  before(async () => {
    messaging = createMessagingServer({ heartbeatIntervalMs: 80 });
    const addr = await messaging.start(0);
    wsUrl = `ws://127.0.0.1:${addr.port}`;
  });

  after(async () => {
    await messaging.stop();
  });

  it('accepts WebSocket connection and sends welcome message', async () => {
    const client = await connectClient(wsUrl);
    const welcome = await client.nextMessage();

    assert.equal(welcome.type, 'welcome');
    assert.equal(welcome.activeConnections, 1);

    await closeClient(client);
  });

  it('broadcasts valid JSON messages to multiple connected clients', async () => {
    const clientA = await connectClient(wsUrl);
    await clientA.nextMessage(); // welcome

    const clientB = await connectClient(wsUrl);
    await clientB.nextMessage(); // welcome

    assert.equal(messaging.manager.getActiveConnections(), 2);

    clientA.send(
      JSON.stringify({
        type: 'chat',
        sender: 'alice',
        content: 'hello everyone',
      })
    );

    const msgA = await clientA.nextMessage();
    const msgB = await clientB.nextMessage();

    assert.equal(msgA.type, 'broadcast');
    assert.equal(msgA.message.sender, 'alice');
    assert.equal(msgA.message.content, 'hello everyone');
    assert.equal(msgB.type, 'broadcast');
    assert.equal(msgB.message.content, 'hello everyone');

    await closeClient(clientA);
    await closeClient(clientB);
  });

  it('returns an error for invalid JSON messages without crashing', async () => {
    const client = await connectClient(wsUrl);
    await client.nextMessage(); // welcome

    client.send('{bad-json');
    const errMsg = await client.nextMessage();

    assert.equal(errMsg.type, 'error');
    assert.equal(errMsg.code, 'INVALID_JSON');

    await closeClient(client);
  });

  it('returns an error for invalid message structures', async () => {
    const client = await connectClient(wsUrl);
    await client.nextMessage(); // welcome

    client.send(JSON.stringify({ type: 'chat', sender: '', content: 'hi' }));
    const errMsg = await client.nextMessage();

    assert.equal(errMsg.type, 'error');
    assert.equal(errMsg.code, 'INVALID_SENDER');

    await closeClient(client);
  });

  it('cleans up active connections on client disconnect', async () => {
    const client = await connectClient(wsUrl);
    await client.nextMessage(); // welcome
    assert.equal(messaging.manager.getActiveConnections(), 1);

    await closeClient(client);
    // Allow server-side close handler to run
    await new Promise((resolve) => setTimeout(resolve, 20));
    assert.equal(messaging.manager.getActiveConnections(), 0);
  });

  it('responds to ping/pong heartbeat and keeps active client alive', async () => {
    const client = await connectClient(wsUrl);
    await client.nextMessage(); // welcome

    let pingReceived = false;
    client.on('ping', () => {
      pingReceived = true;
    });

    await new Promise((resolve) => setTimeout(resolve, 180));
    assert.equal(pingReceived, true);
    assert.equal(client.readyState, WebSocket.OPEN);

    await closeClient(client);
  });
});
