// What the pillar 3a page shows before its script has run, and to search engines: a single person on
// CHF 100’000 in Geneva, in whole francs, least tax first. site/test/calc.test.ts compares every
// figure with the engine's own; write them again with `node site/calc/example.mjs`.
export const EXAMPLE = {
  canton: 'GE',
  salary: 100_000,
  room: 7258,
  rows: [
    { canton: 'ZG', tax: 5655, saving: 1054 },
    { canton: 'LU', tax: 11197, saving: 1481 },
    { canton: 'ZH', tax: 11409, saving: 1798 },
    { canton: 'AG', tax: 11904, saving: 1792 },
    { canton: 'TG', tax: 12642, saving: 1702 },
    { canton: 'TI', tax: 13110, saving: 1962 },
    { canton: 'VS', tax: 13737, saving: 2163 },
    { canton: 'BS', tax: 14216, saving: 1970 },
    { canton: 'SG', tax: 14676, saving: 2069 },
    { canton: 'GE', tax: 14937, saving: 2195 },
    { canton: 'JU', tax: 15474, saving: 2139 },
    { canton: 'SO', tax: 15691, saving: 2083 },
    { canton: 'FR', tax: 15889, saving: 2227 },
    { canton: 'BE', tax: 15899, saving: 2085 },
    { canton: 'BL', tax: 16171, saving: 2343 },
    { canton: 'VD', tax: 16217, saving: 2229 },
    { canton: 'NE', tax: 17540, saving: 2299 },
  ],
} as const;
