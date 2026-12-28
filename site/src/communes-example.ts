// What the communes page shows before its script has run, and to search engines: one employee on
// CHF 100’000, single and without children, income tax of the year in whole francs.
// site/test/calc.test.ts compares every figure with the engine's own; write them again with
// `node site/calc/example.mjs`.

/** A commune whose parts have rates of their own is "Uster, Teil 1 …" in the lists: its own name. */
export const townOf = (name: string) => name.split(',')[0]!;

export const PLACES = {
  salary: 100_000,
  /** The communes of the cantons that work, each once. */
  count: 1889,
  /** Where the page starts, and how many communes ask less and more than there. */
  you: {
    GE: { canton: 'GE', name: 'Genève', tax: 14937, less: 860, more: 1029 },
    ZH: { canton: 'ZH', name: 'Zürich', tax: 11409, less: 187, more: 1697 },
    TI: { canton: 'TI', name: 'Bellinzona', tax: 13942, less: 701, more: 1185 },
  },
  /** Every canton's lowest and highest commune, the lowest first. */
  rows: [
    { canton: 'ZG', low: { name: 'Baar', tax: 5516 }, high: { name: 'Neuheim', tax: 5874 } },
    { canton: 'ZH', low: { name: 'Zumikon', tax: 9208 }, high: { name: 'Bachs', tax: 11822 } },
    { canton: 'LU', low: { name: 'Meggen', tax: 9385 }, high: { name: 'Luthern', tax: 14325 } },
    {
      canton: 'AG',
      low: { name: 'Oberwil-Lieli', tax: 9417 },
      high: { name: 'Mellikon', tax: 13509 },
    },
    {
      canton: 'TG',
      low: { name: 'Warth-Weiningen', tax: 10529 },
      high: { name: 'Arbon', tax: 14094 },
    },
    { canton: 'SG', low: { name: 'Balgach', tax: 10531 }, high: { name: 'Lütisburg', tax: 15591 } },
    { canton: 'TI', low: { name: 'Porza', tax: 11575 }, high: { name: 'Verzasca', tax: 14390 } },
    { canton: 'FR', low: { name: 'Greng', tax: 11991 }, high: { name: 'Jaun', tax: 17514 } },
    {
      canton: 'SO',
      low: { name: 'Kammersrohr', tax: 12635 },
      high: { name: 'Bolken', tax: 17847 },
    },
    { canton: 'BS', low: { name: 'Bettingen', tax: 12639 }, high: { name: 'Basel', tax: 14216 } },
    { canton: 'VS', low: { name: 'Bister', tax: 13187 }, high: { name: 'Grächen', tax: 16722 } },
    { canton: 'GE', low: { name: 'Cologny', tax: 13386 }, high: { name: 'Chancy', tax: 15354 } },
    {
      canton: 'JU',
      low: { name: 'Les Breuleux', tax: 13721 },
      high: { name: 'Basse-Allaine', tax: 16789 },
    },
    {
      canton: 'BE',
      low: { name: 'Deisswil b. M.', tax: 13840 },
      high: { name: 'Schelten', tax: 17990 },
    },
    { canton: 'VD', low: { name: 'Eclépens', tax: 14112 }, high: { name: 'La Praz', tax: 16509 } },
    {
      canton: 'BL',
      low: { name: 'Pfeffingen', tax: 14404 },
      high: { name: 'Waldenburg', tax: 16789 },
    },
    {
      canton: 'NE',
      low: { name: 'Milvignes', tax: 17371 },
      high: { name: 'Les Verrières', tax: 18721 },
    },
  ],
} as const;
