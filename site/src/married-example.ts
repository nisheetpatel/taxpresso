// What the couples page shows before its script has run, and to search engines: two employees without
// children in Geneva, in whole francs, the cheapest wedding first. site/test/calc.test.ts compares
// every figure with the engine's own; write them again with `node site/calc/example.mjs`.
export const COUPLE = {
  canton: 'GE',
  salaries: [100_000, 80_000],
  apart: [14937, 10039],
  married: 26063,
  /** What being married adds with two salaries of CHF 100’000, and with one alone. */
  equal: 1964,
  one: -7259,
  rows: [
    { canton: 'VS', more: 206 },
    { canton: 'LU', more: 717 },
    { canton: 'BE', more: 784 },
    { canton: 'JU', more: 912 },
    { canton: 'ZG', more: 955 },
    { canton: 'BL', more: 1072 },
    { canton: 'GE', more: 1087 },
    { canton: 'AG', more: 1246 },
    { canton: 'FR', more: 1250 },
    { canton: 'SG', more: 1282 },
    { canton: 'BS', more: 1381 },
    { canton: 'TG', more: 1418 },
    { canton: 'TI', more: 1481 },
    { canton: 'NE', more: 1498 },
    { canton: 'SO', more: 1647 },
    { canton: 'VD', more: 1678 },
    { canton: 'ZH', more: 2377 },
  ],
} as const;
