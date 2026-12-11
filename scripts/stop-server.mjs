// Linux launcher: stop only Node processes running this checkout's server entry.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export async function stopProjectServers({
  root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'),
  procRoot = '/proc', platform = process.platform, kill = (pid, signal) => process.kill(pid, signal),
  graceMs = 10_000, forceMs = 5_000,
} = {}) {
  const entries = new Set(['server/src/index.ts', 'server/dist/index.js'].map(p => path.join(root, p)));
  const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

  async function inspect(pid) {
    try {
      const base = path.join(procRoot, String(pid));
      const [cwd, command, stat] = await Promise.all([
        fs.readlink(`${base}/cwd`), fs.readFile(`${base}/cmdline`, 'utf8'), fs.readFile(`${base}/stat`, 'utf8'),
      ]);
      const args = command.split('\0').filter(Boolean);
      // stat's command name may contain spaces or parentheses.
      const fields = stat.slice(stat.lastIndexOf(')') + 2).split(' ');
      if (fields[0] === 'Z') return null;
      if (!/^node(?:js)?$/.test(path.basename(args[0] ?? ''))) return null;
      if (!args.slice(1).some(arg => entries.has(path.resolve(cwd, arg)))) return null;
      return { pid, started: fields[19] };
    } catch (error) {
      if (['ENOENT', 'ESRCH', 'EACCES', 'EPERM'].includes(error.code)) return null;
      throw error;
    }
  }

  async function stillRunning(target) {
    return (await inspect(target.pid))?.started === target.started;
  }

  async function signal(target, name) {
    if (!await stillRunning(target)) return;
    try { kill(target.pid, name); }
    catch (error) { if (error.code !== 'ESRCH') throw error; }
  }

  async function waitForExit(targets, timeout) {
    const deadline = Date.now() + timeout;
    let alive = targets;
    do {
      const states = await Promise.all(alive.map(stillRunning));
      alive = alive.filter((_, index) => states[index]);
      if (!alive.length) return alive;
      await delay(200);
    } while (Date.now() < deadline);
    return alive;
  }

  if (platform !== 'linux') throw new Error('start.sh 的进程清理仅支持 Linux');
  const pids = (await fs.readdir(procRoot)).filter(name => /^\d+$/.test(name)).map(Number);
  const targets = (await Promise.all(pids.map(inspect))).filter(Boolean);
  if (!targets.length) return;
  console.log(`正在停止旧服务（PID: ${targets.map(p => p.pid).join(', ')}）`);
  for (const target of targets) await signal(target, 'SIGTERM');
  const remaining = await waitForExit(targets, graceMs);
  if (remaining.length) {
    console.log('旧服务未及时退出，正在强制结束');
    for (const target of remaining) await signal(target, 'SIGKILL');
    if ((await waitForExit(remaining, forceMs)).length) throw new Error('旧服务仍未退出，已取消启动');
  }
  console.log('旧服务已结束');
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  stopProjectServers().catch(error => { console.error(error.message); process.exitCode = 1; });
}
