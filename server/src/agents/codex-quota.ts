import type { CodexQuota, CodexQuotaWindow } from '../protocol.js';

/** Notifications can omit a window: retain it, but an explicit null clears it. */
export function mergeCodexQuota(previous: CodexQuota, raw: any): CodexQuota {
  const next = { ...previous };
  for (const key of ['primary', 'secondary'] as const) {
    if (raw?.[key] === null) { delete next[key]; continue; }
    const w = raw?.[key];
    if (typeof w?.usedPercent !== 'number' || !Number.isFinite(w.usedPercent)) continue;
    const win: CodexQuotaWindow = { usedPercent: Math.max(0, Math.min(100, w.usedPercent)) };
    if (typeof w.windowDurationMins === 'number' && w.windowDurationMins > 0) win.windowDurationMins = w.windowDurationMins;
    if (typeof w.resetsAt === 'number' && Number.isFinite(w.resetsAt)) win.resetsAt = w.resetsAt;
    next[key] = win;
  }
  if (typeof raw?.planType === 'string') next.plan = raw.planType;
  return next;
}
