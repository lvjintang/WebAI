import assert from 'node:assert/strict';
import WebSocket from 'ws';

const [port, token] = process.argv.slice(2);
const base = `http://127.0.0.1:${port}`;
for (const [key, status] of [[null, 401], ['incorrect', 401], [token, 200]]) {
  const response = await fetch(`${base}/api/auth`, { headers: key ? { Authorization: `Bearer ${key}` } : {} });
  assert.equal(response.status, status);
  assert.equal((await response.json()).ok, status === 200);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.equal(response.headers.get('set-cookie'), null);
}
const login = await fetch(`${base}/login`);
assert.equal(login.status, 200);
for (const key of [null, 'incorrect']) {
  const query = key ? `?token=${encodeURIComponent(key)}` : '';
  assert.equal((await fetch(`${base}/api/file${query}`)).status, 403);
  await new Promise((resolve, reject) => {
    const socket = new WebSocket(`ws://127.0.0.1:${port}/ws${query}`);
    socket.on('open', () => { socket.close(); reject(new Error('unauthenticated socket accepted')); });
    socket.on('unexpected-response', (_req, res) => { res.resume(); assert.equal(res.statusCode, 403); resolve(); });
    socket.on('error', (error) => { if (error.code === 'ECONNRESET') resolve(); else reject(error); });
  });
}
// Stored keys still authenticate the app socket after the login check.
await new Promise((resolve, reject) => {
  const socket = new WebSocket(`ws://127.0.0.1:${port}/ws?token=${encodeURIComponent(token)}`);
  socket.on('open', () => { socket.close(); resolve(); });
  socket.on('error', reject);
});
console.log('PASS login authentication: missing / wrong / valid key, no cookies, login route, app socket');
