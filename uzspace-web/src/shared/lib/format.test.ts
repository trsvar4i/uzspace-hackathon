import { describe, expect, it } from 'vitest';
import { fmtDate, fmtDateShort, fmtDelta, fmtNdvi } from './format';

describe('format', () => {
  it('uses decimal comma', () => expect(fmtNdvi(0.52)).toBe('0,52'));
  it('signs deltas with a real minus', () => {
    expect(fmtDelta(0.08)).toBe('+0,08');
    expect(fmtDelta(-0.15)).toBe('−0,15');
  });
  it('returns an empty string for missing dates', () => expect(fmtDateShort('')).toBe(''));
  it('formats dates in Russian', () => expect(fmtDate('2025-06-10')).toContain('июня'));
  it('keeps long dates on one line', () => expect(fmtDate('2025-06-10')).not.toContain(' '));
});
