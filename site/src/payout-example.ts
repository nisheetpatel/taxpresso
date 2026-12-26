// What the payout page shows before its script has run, and to search engines: CHF 500'000 taken out
// of a pension fund in Geneva by a single person, in whole francs. site/test/calc.test.ts compares
// every figure with the engine's own; write them again with `node site/calc/example.mjs`.
import { PLACES } from './communes-example.ts';

export const PAYOUT = {
  canton: 'GE',
  amount: 500_000,
  count: PLACES.count,
  /** The tax when it is paid out over one, two, three, four and five years. */
  years: [37051, 31102, 26454, 23112, 20625],
  /** The glass chosen when the page opens. */
  chosen: 3,
  /** Of every commune, all in one year: the least tax, and the most. */
  low: { canton: 'LU', name: 'Meggen', tax: 26105 },
  high: { canton: 'JU', name: 'Basse-Allaine', tax: 51752 },
  /** Every main town, the least tax first. */
  rows: [
    { canton: 'ZG', tax: 28253 },
    { canton: 'LU', tax: 29757 },
    { canton: 'BL', tax: 33601 },
    { canton: 'TI', tax: 33808 },
    { canton: 'ZH', tax: 35068 },
    { canton: 'GE', tax: 37051 },
    { canton: 'SG', tax: 37231 },
    { canton: 'SO', tax: 38851 },
    { canton: 'AG', tax: 39898 },
    { canton: 'TG', tax: 40621 },
    { canton: 'BE', tax: 41259 },
    { canton: 'VD', tax: 41946 },
    { canton: 'NE', tax: 42276 },
    { canton: 'VS', tax: 43916 },
    { canton: 'FR', tax: 46501 },
    { canton: 'BS', tax: 47251 },
    { canton: 'JU', tax: 48182 },
  ],
} as const;
