// What the page for people taxed at source shows before its script has run, and to search engines:
// one employee without children in Geneva with a full pillar 3a, in whole francs, the least to
// deduct first. site/test/ask.test.ts compares every figure with the engine's own; write them again
// with `node site/calc/example.mjs`.
export const ASK_EXAMPLE = {
  canton: 'GE',
  salary: 90_000,
  /** A full pillar 3a: the 2026 limit with a pension fund. */
  deductions: 7258,
  /** What there must be to deduct before a return costs less than the tax withheld. */
  need: 4800,
  /** What a return changes with these deductions: less tax. */
  after: -661,
  rows: [
    { canton: 'LU', need: 0 },
    { canton: 'BS', need: 2400 },
    { canton: 'FR', need: 2700 },
    { canton: 'SO', need: 3200 },
    { canton: 'TG', need: 3700 },
    { canton: 'VS', need: 4500 },
    { canton: 'GE', need: 4800 },
    { canton: 'NE', need: 5300 },
    { canton: 'AG', need: 5400 },
    { canton: 'BE', need: 5500 },
    { canton: 'SG', need: 6800 },
    { canton: 'VD', need: 7800 },
    { canton: 'BL', need: 8300 },
    { canton: 'ZG', need: 8400 },
    { canton: 'ZH', need: 9700 },
  ],
} as const;
