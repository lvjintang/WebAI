import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { stopProjectServers } from './stop-server.mjs';

function fixture(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'webai-stop-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const root = path.join(dir, 'project');
  const procRoot = path.join(dir, 'proc');
  fs.mkdirSync(root); fs.mkdirSync(procRoot);
  function add(pid, entry, started = '100') {
    const base = path.join(procRoot, String(pid));
    fs.mkdirSync(base, { recursive: true });
    fs.symlinkSync(root, path.join(base, 'cwd'), 'junction');
    fs.writeFileSync(path.join(base, 'cmdline'), ['node', entry, ''].join('\0'));
    fs.writeFileSync(path.join(base, 'stat'), `${pid} (node) S ${Array(18).fill('0').join(' ')} ${started} 0`);
  }
  return { root, procRoot, platform: 'linux', add, remove: pid => fs.rmSync(path.join(procRoot, String(pid)), { recursive: true, force: true }) };
}

test('stops this checkout server, leaves other projects and unrelated Node processes alone', async t => {
  const f = fixture(t);
  f.add(1001, 'server/src/index.ts');
  f.add(1002, '../another/server/src/index.ts');
  f.add(1003, 'scripts/worker.js');
  const signals = [];
  await stopProjectServers({ ...f, kill(pid, signal) { signals.push([pid, signal]); f.remove(pid); } });
  assert.deepEqual(signals, [[1001, 'SIGTERM']]);
});

test('escalates an unresponsive server to SIGKILL', async t => {
  const f = fixture(t);
  f.add(1001, 'server/dist/index.js');
  const signals = [];
  await stopProjectServers({ ...f, graceMs: 0, kill(pid, signal) {
    signals.push([pid, signal]);
    if (signal === 'SIGKILL') f.remove(pid);
  } });
  assert.deepEqual(signals, [[1001, 'SIGTERM'], [1001, 'SIGKILL']]);
});

test('does not signal a reused PID after graceful shutdown', async t => {
  const f = fixture(t);
  f.add(1001, 'server/src/index.ts');
  const signals = [];
  await stopProjectServers({ ...f, kill(pid, signal) {
    signals.push([pid, signal]);
    f.remove(pid); f.add(pid, 'server/src/index.ts', '200');
  } });
  assert.deepEqual(signals, [[1001, 'SIGTERM']]);
});
