// What the pillar 3a page shows before its script has run, and to search engines: a single person on
// CHF 100’000 in Geneva, in whole francs, least tax first. site/test/calc.test.ts compares every
// figure with the engine's own; print them again with `node site/calc/example.mjs`.
export const EXAMPLE = {
  canton: 'GE',
  salary: 100_000,
  room: 7258,
  rows: [
    { canton: 'ZG', tax: 6154, saving: 1057 },
    { canton: 'LU', tax: 11692, saving: 1493 },
    { canton: 'AG', tax: 12022, saving: 1804 },
    { canton: 'ZH', tax: 12087, saving: 1836 },
    { canton: 'TI', tax: 14190, saving: 1973 },
    { canton: 'BS', tax: 14335, saving: 1982 },
    { canton: 'SG', tax: 15555, saving: 2081 },
    { canton: 'FR', tax: 15889, saving: 2227 },
    { canton: 'BE', tax: 16018, saving: 2097 },
    { canton: 'GE', tax: 16197, saving: 2266 },
    { canton: 'BL', tax: 16290, saving: 2355 },
    { canton: 'VD', tax: 17453, saving: 2237 },
  ],
} as const;
