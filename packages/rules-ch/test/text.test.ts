// The words a result carries, in the four languages of the dashboard.
import { describe, expect, it } from 'vitest';
import { dayIn, decimals, inEach, percent, say, text } from '../src/index.js';

describe('text and say', () => {
  it('makes one record of the four languages', () => {
    expect(text('Tax', 'Impôt', 'Steuer', 'Imposta')).toEqual({
      en: 'Tax',
      fr: 'Impôt',
      de: 'Steuer',
      it: 'Imposta',
    });
  });

  it('says a text in the language asked for', () => {
    const full = text('Tax', 'Impôt', 'Steuer', 'Imposta');
    expect((['en', 'fr', 'de', 'it'] as const).map((l) => say(full, l))).toEqual([
      'Tax',
      'Impôt',
      'Steuer',
      'Imposta',
    ]);
  });

  it('writes decimals with a point in English and German, a comma in French and Italian', () => {
    expect((['en', 'fr', 'de', 'it'] as const).map((l) => decimals('47.5', l))).toEqual([
      '47.5',
      '47,5',
      '47.5',
      '47,5',
    ]);
    expect(percent(4750, 'de')).toBe('47.5\u00a0%');
    expect(percent(4750, 'it')).toBe('47,5\u00a0%');
  });
});

describe('inEach', () => {
  it('builds a text the same way in the four languages', () => {
    const parts = [
      text('rent', 'loyer', 'Miete', 'affitto'),
      text('value', 'valeur', 'Wert', 'valore'),
    ];
    expect(inEach((l) => parts.map((p) => say(p, l)).join(', '))).toEqual({
      en: 'rent, value',
      fr: 'loyer, valeur',
      de: 'Miete, Wert',
      it: 'affitto, valore',
    });
  });
});

describe('dayIn', () => {
  it('writes a day in words the way each language does', () => {
    const days = (iso: string) => (['en', 'fr', 'de', 'it'] as const).map((l) => dayIn(iso, l));
    expect(days('2026-03-01')).toEqual([
      '1 March 2026',
      '1er mars 2026',
      '1. März 2026',
      '1° marzo 2026',
    ]);
    expect(days('2026-12-31')).toEqual([
      '31 December 2026',
      '31 décembre 2026',
      '31. Dezember 2026',
      '31 dicembre 2026',
    ]);
  });
});
