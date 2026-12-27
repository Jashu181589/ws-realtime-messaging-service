const { after, before, describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createMessagingServer } = require('../src/server');

describe('HTTP server and health endpoint', () => {
  let messaging;
  let baseUrl;

  before(async () => {
    messaging = createMessagingServer({ heartbeatIntervalMs: 10000 });
    const addr = await messaging.start(0);
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  after(async () => {
    await messaging.stop();
  });

  it('GET /health returns 200 with activeConnections count', async () => {
    const response = await fetch(`${baseUrl}/health`);
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.status, 'ok');
    assert.equal(body.service, 'ws-realtime-messaging-service');
    assert.equal(body.activeConnections, 0);
  });

  it('returns 404 for unknown HTTP routes', async () => {
    const response = await fetch(`${baseUrl}/unknown`);
    const body = await response.json();

    assert.equal(response.status, 404);
    assert.equal(body.error.status, 404);
  });

  it('returns 0 when broadcasting with no connected clients', () => {
    const sent = messaging.manager.broadcast({ type: 'notice', content: 'nobody here' });
    assert.equal(sent, 0);
  });
});
