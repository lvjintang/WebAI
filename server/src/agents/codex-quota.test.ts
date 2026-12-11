import { describe, expect, it } from 'vitest';
import { mergeCodexQuota } from './codex-quota.js';

describe('Codex quota snapshots', () => {
  it('keeps both windows and merges sparse updates without losing weekly limits', () => {
    const first = mergeCodexQuota({}, { planType: 'plus', primary: { usedPercent: 25, windowDurationMins: 300, resetsAt: 2000 }, secondary: { usedPercent: 90, windowDurationMins: 10080, resetsAt: 9000 } });
    const next = mergeCodexQuota(first, { primary: { usedPercent: 30, windowDurationMins: 300, resetsAt: 2100 } });
    expect(next).toEqual({ plan: 'plus', primary: { usedPercent: 30, windowDurationMins: 300, resetsAt: 2100 }, secondary: first.secondary });
    expect(first.primary?.usedPercent).toBe(25);
    expect(mergeCodexQuota(next, { secondary: null }).secondary).toBeUndefined();
  });
  it('does not turn missing or invalid utilization into a full remaining quota', () => {
    expect(mergeCodexQuota({}, { primary: {}, secondary: { usedPercent: NaN } })).toEqual({});
    expect(mergeCodexQuota({}, { primary: { usedPercent: 125 } }).primary?.usedPercent).toBe(100);
  });
});
