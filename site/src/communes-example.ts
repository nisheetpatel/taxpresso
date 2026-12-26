// What the communes page shows before its script has run, and to search engines: one employee on
// CHF 100’000, single and without children, income tax of the year in whole francs.
// site/test/calc.test.ts compares every figure with the engine's own; print them again with
// `node site/calc/example.mjs`.

/** A commune whose parts have rates of their own is "Uster, Teil 1 …" in the lists: its own name. */
export const townOf = (name: string) => name.split(',')[0]!;

export const PLACES = {
  salary: 100_000,
  /** The communes of the twelve cantons, each once. */
  count: 1508,
  /** Where the page starts, and how many communes ask less and more than there. */
  you: {
    GE: { canton: 'GE', name: 'Genève', tax: 16197, less: 898, more: 610 },
    ZH: { canton: 'ZH', name: 'Zürich', tax: 12087, less: 210, more: 1293 },
    TI: { canton: 'TI', name: 'Bellinzona', tax: 15091, less: 635, more: 870 },
  },
  /** Every canton's lowest and highest commune, the lowest first. */
  rows: [
    { canton: 'ZG', low: { name: 'Baar', tax: 6002 }, high: { name: 'Neuheim', tax: 6393 } },
    {
      canton: 'AG',
      low: { name: 'Oberwil-Lieli', tax: 9536 },
      high: { name: 'Mellikon', tax: 13628 },
    },
    { canton: 'ZH', low: { name: 'Zumikon', tax: 9760 }, high: { name: 'Bachs', tax: 12523 } },
    { canton: 'LU', low: { name: 'Meggen', tax: 9809 }, high: { name: 'Luthern', tax: 14945 } },
    { canton: 'SG', low: { name: 'Balgach', tax: 11169 }, high: { name: 'Lütisburg', tax: 16523 } },
    { canton: 'FR', low: { name: 'Greng', tax: 11991 }, high: { name: 'Jaun', tax: 17514 } },
    { canton: 'TI', low: { name: 'Porza', tax: 12526 }, high: { name: 'Verzasca', tax: 15576 } },
    { canton: 'BS', low: { name: 'Bettingen', tax: 12758 }, high: { name: 'Basel', tax: 14335 } },
    {
      canton: 'BE',
      low: { name: 'Deisswil b. M.', tax: 13959 },
      high: { name: 'Schelten', tax: 18109 },
    },
    { canton: 'GE', low: { name: 'Cologny', tax: 14514 }, high: { name: 'Chancy', tax: 16650 } },
    {
      canton: 'BL',
      low: { name: 'Pfeffingen', tax: 14523 },
      high: { name: 'Waldenburg', tax: 16908 },
    },
    { canton: 'VD', low: { name: 'Eclépens', tax: 15188 }, high: { name: 'La Praz', tax: 17767 } },
  ],
} as const;
