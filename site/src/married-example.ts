// What the couples page shows before its script has run, and to search engines: two employees without
// children in Geneva, in whole francs, the cheapest wedding first. site/test/calc.test.ts compares
// every figure with the engine's own; print them again with `node site/calc/example.mjs`.
export const COUPLE = {
  canton: 'GE',
  salaries: [100_000, 80_000],
  apart: [16197, 11153],
  married: 28481,
  /** What being married adds with two salaries of CHF 100’000, and with one alone. */
  equal: 2182,
  one: -6428,
  rows: [
    { canton: 'BE', more: 908 },
    { canton: 'LU', more: 917 },
    { canton: 'ZG', more: 1099 },
    { canton: 'GE', more: 1131 },
    { canton: 'BL', more: 1195 },
    { canton: 'FR', more: 1250 },
    { canton: 'AG', more: 1370 },
    { canton: 'SG', more: 1405 },
    { canton: 'BS', more: 1504 },
    { canton: 'TI', more: 1695 },
    { canton: 'VD', more: 2048 },
    { canton: 'ZH', more: 2562 },
  ],
} as const;
