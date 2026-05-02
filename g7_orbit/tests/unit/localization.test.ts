import { describe, expect, it } from 'vitest';
import { getLanguage, setLanguage, t } from '../../src/localization/i18n';
import { ru } from '../../src/localization/ru';

const forbidden = [
  'pipe',
  'puzzle',
  'route',
  'flow',
  'perfect',
  'great',
  'level',
  'score',
  'start',
  'play',
  'menu',
  'settings',
  'sound',
  'music',
  'debug',
  'test',
  'beta',
  'reward',
  'ads',
  'трубы',
  'трубопровод',
  'вода',
  'водопровод',
  'сантехник',
  'дорога',
  'машина',
  'территория',
  'захват',
  'арена',
];

describe('Russian localization', () => {
  it('contains no forbidden player-facing words', () => {
    const text = Object.values(ru).join(' ').toLowerCase();
    for (const word of forbidden) {
      expect(text.includes(word), word).toBe(false);
    }
  });

  it('keeps all visible strings non-empty', () => {
    for (const value of Object.values(ru)) {
      expect(value.trim().length).toBeGreaterThan(0);
    }
    expect(t('title')).toBe('Орбитальные кольца');
  });

  it('uses SDK language selection with Russian fallback', () => {
    setLanguage('ru');
    expect(getLanguage()).toBe('ru');
    setLanguage('tr');
    expect(getLanguage()).toBe('ru');
    expect(t('play')).toBe('Играть');
  });
});
