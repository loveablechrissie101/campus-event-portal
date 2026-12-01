const test = require('node:test');
const assert = require('node:assert');
const app = require('./server');

test('GET /health returns ok', async () => {
  const server = app.listen(0);
  const res = await fetch('http://127.0.0.1:' + server.address().port + '/health');
  const body = await res.json();
  server.close();
  server.closeAllConnections();
  assert.strictEqual(body.status, 'ok');
});
