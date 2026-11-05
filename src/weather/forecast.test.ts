import { describe, expect, it } from 'vitest';
import { displayTemp, precipitationText, splitForecast } from './forecast';
import type { ForecastEntry } from './forecast';

const now = new Date(2026, 9, 18, 10);
const entry = (d: number, h = 12) => ({ datetime: new Date(2026, 9, d, h).toISOString(), temperature: d });

describe('splitForecast', () => {
  it('separates today from the following days', () => {
    const { today, upcoming } = splitForecast([entry(18), entry(19), entry(20), entry(21)], now, 2);
    expect(today?.temperature).toBe(18);
    expect(upcoming.map((f) => f.temperature)).toEqual([19, 20]);
  });

  it('handles providers whose forecast starts tomorrow', () => {
    const { today, upcoming } = splitForecast([entry(19), entry(20)], now, 5);
    expect(today).toBeUndefined();
    expect(upcoming.map((f) => f.temperature)).toEqual([19, 20]);
  });

  it('matches by local day even when timestamps sit at UTC midnight', () => {
    // 2026-10-19T00:00Z is still Oct 18 in Los Angeles.
    const { today } = splitForecast([{ datetime: '2026-10-19T00:00:00Z', temperature: 1 }], now, 5);
    expect(today?.temperature).toBe(1);
  });

  it('drops days already past (a stale forecast after midnight)', () => {
    const { upcoming } = splitForecast([entry(17), entry(18), entry(19)], now, 5);
    expect(upcoming.map((f) => f.temperature)).toEqual([19]);
  });
});

describe('displayTemp', () => {
  it('converts and rounds', () => {
    expect(displayTemp(72, '°F', '°F')).toBe('72°');
    expect(displayTemp(72, '°F', '°C')).toBe('22°');
    expect(displayTemp(22.2, '°C', '°F')).toBe('72°');
  });

  it('shows a dash for missing values', () => {
    expect(displayTemp(undefined, '°F', '°F')).toBe('–');
  });
});

describe('precipitationText', () => {
  const at = (extra: Partial<ForecastEntry>): ForecastEntry => ({ datetime: '2026-11-05T18:00:00Z', ...extra });

  it('shows the chance when the provider gives one, even alongside an amount', () => {
    expect(precipitationText(at({ precipitation_probability: 40, precipitation: 3 }), 'mm')).toBe('40%');
    expect(precipitationText(at({ precipitation_probability: 0 }), 'mm')).toBe('0%');
  });

  it('falls back to the amount in the entity unit (Met.no gives no chance)', () => {
    expect(precipitationText(at({ precipitation: 0.234 }), 'in')).toBe('0.23 in');
    expect(precipitationText(at({ precipitation: 4.04 }), 'mm')).toBe('4 mm');
  });

  it('stays empty on dry days and when nothing is known', () => {
    expect(precipitationText(at({ precipitation: 0 }), 'in')).toBe('');
    expect(precipitationText(at({ precipitation: 0.004 }), 'in')).toBe('');
    expect(precipitationText(at({}), 'in')).toBe('');
    expect(precipitationText(undefined, 'in')).toBe('');
  });
});
