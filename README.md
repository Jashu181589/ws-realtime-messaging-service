# Real-Time WebSocket Messaging Service

A lightweight Node.js (CommonJS) HTTP + WebSocket messaging service built with the `ws` library.

## Features

- `GET /health` HTTP health endpoint with active connection count
- WebSocket server attached to the Node.js HTTP server
- JSON message parsing and validation
- Broadcasting to all open connected clients
- Ping/pong heartbeat management and dead-connection cleanup

## Usage

```bash
npm install
npm start
```

## Testing

```bash
npm test
```

Uses the built-in Node.js test runner (`node --test`) with local WebSocket clients.
