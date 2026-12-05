import { afterEach, describe, expect, it } from 'vitest';
import { useLocale } from '@/shared/i18n';
import { fmtDate, fmtDateShort, fmtDelta, fmtNdvi, fmtNum } from './format';

afterEach(() => useLocale.setState({ locale: 'en' }));

describe('format (en)', () => {
  it('uses a decimal point', () => expect(fmtNdvi(0.52)).toBe('0.52'));
  it('signs deltas with a real minus', () => {
    expect(fmtDelta(0.08)).toBe('+0.08');
    expect(fmtDelta(-0.15)).toBe('−0.15');
  });
  it('handles zero and edge values', () => {
    expect(fmtDelta(0)).toBe('0.00');
    expect(fmtNum(-0.004, 2)).toMatch(/^[−-]?0\.00$/);
    expect(fmtNum(1234.5, 1)).toBe('1,234.5');
  });
  it('returns an empty string for missing dates', () => expect(fmtDateShort('')).toBe(''));
  it('formats dates in English', () => expect(fmtDate('2025-06-10')).toContain('June'));
  it('keeps long dates on one line', () => expect(fmtDate('2025-06-10')).not.toContain(' '));
});

describe('format (ru)', () => {
  it('uses a decimal comma', () => { useLocale.setState({ locale: 'ru' }); expect(fmtNdvi(0.52)).toBe('0,52'); });
  it('signs deltas with a real minus', () => {
    useLocale.setState({ locale: 'ru' });
    expect(fmtDelta(0.08)).toBe('+0,08');
    expect(fmtDelta(-0.15)).toBe('−0,15');
  });
  it('formats dates in Russian', () => { useLocale.setState({ locale: 'ru' }); expect(fmtDate('2025-06-10')).toContain('июня'); });
});
