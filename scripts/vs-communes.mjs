#!/usr/bin/env node
// Turns what the Federal Tax Administration's calculator holds for Valais into
// packages/rules-vs/src/2026/communes.ts: for each commune its federal number (BFS), its name, its
// coefficient in percent and the indexation of its scale in percent (LF art. 178: every commune
// applies the communes' scale at its own indexation, then its own coefficient, from 1 to 1.5).
//
// The canton publishes both in one PDF (Coefficients_Indexations_Communes_2022-2027), which could
// not be fetched (docs/sources/vs/NOTES.md). The calculator gives the coefficient as it is. The
// indexation is not in its export, but in its figures: test/golden/estv/vs-2026.json records, for
// every commune, the communal tax before the coefficient at five incomes. This script looks for the
// whole percent, from 100 to 200, at which the law's scale gives exactly those five figures, and
// stops unless there is one and only one. No figure is guessed.
//
// How the calculator indexes the scale: as the law's own annex at 170 % does (642.1-A1, p. 204 of
// vs-2026-law-loi-fiscale: 5'000 becomes 9'700), the steps of 10 % compound, so 176 % is 1.1 seven
// times, then 1.06. The income is divided by that, the decimals dropped once at the end; the rate is
// on a straight line between two classes (art. 178 al. 2); the tax is in whole francs.
//
// Usage: node scripts/vs-communes.mjs [--check]
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import prettier from 'prettier';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const GOLDEN = path.join(ROOT, 'test/golden/estv/vs-2026.json');
const OUT = path.join(ROOT, 'packages/rules-vs/src/2026/communes.ts');

// The communes' scale before indexation, art. 178 al. 1 (vs-2026-law-loi-fiscale p. 102 and 103):
// [income in CHF, rate in ten thousandths of a percent].
const SCALE = [
  [5_000, 20_000],
  [10_000, 27_000],
  [15_000, 36_000],
  [20_000, 44_000],
  [30_000, 58_000],
  [40_000, 68_000],
  [50_000, 75_000],
  [60_000, 80_000],
  [70_000, 84_000],
  [80_000, 88_000],
  [90_000, 90_000],
  [100_000, 91_000],
  [110_000, 92_000],
  [120_000, 93_000],
  [130_000, 94_000],
  [140_000, 95_000],
  [150_000, 96_000],
  [160_000, 97_000],
  [170_000, 98_000],
  [180_000, 99_000],
  [190_000, 99_500],
  [200_000, 100_000],
];

/** The calculator's communal tax before the coefficient, in whole francs, at an indexation. */
function simpleTax(income, index) {
  const steps = Math.floor((index - 100) / 10);
  const rest = (index - 100) % 10;
  const base = Number(
    (BigInt(income) * 10n ** BigInt(steps) * 100n) / (11n ** BigInt(steps) * BigInt(100 + rest)),
  );
  // Rate as a fraction [n, d], in ten thousandths of a percent.
  let [n, d] = [SCALE.at(-1)[1], 1];
  if (base <= SCALE[0][0]) [n, d] = [SCALE[0][1], 1];
  else {
    for (let i = 1; i < SCALE.length; i += 1) {
      const [[a, ra], [b, rb]] = [SCALE[i - 1], SCALE[i]];
      if (base > a && base <= b) [n, d] = [ra * (b - a) + (rb - ra) * (base - a), b - a];
    }
  }
  return Math.round((income * n) / (d * 1_000_000));
}

const golden = JSON.parse(await readFile(GOLDEN, 'utf8'));
const coefficients = new Map(golden.rates.map((r) => [r.bfs, r]));
if (golden.communes.length !== coefficients.size) throw new Error('Two lists of communes differ.');

const rows = golden.communes.map((c) => {
  const { income, wealth, name } = coefficients.get(c.bfs);
  if (name !== c.name) throw new Error(`Two names for ${c.bfs}: ${name}, ${c.name}`);
  if (income.commune !== wealth.commune) throw new Error(`${name}: two coefficients`);
  if (!(income.commune >= 100 && income.commune <= 150)) {
    throw new Error(`${name}: a coefficient outside 1 to 1.5 (LF art. 178): ${income.commune}`);
  }
  if (c.personal !== 24) throw new Error(`${name}: a personal tax of ${c.personal}`);
  const found = [];
  for (let index = 100; index <= 200; index += 1) {
    if (c.incomes.every((x) => simpleTax(x.income, index) === x.simple)) found.push(index);
  }
  if (found.length !== 1) throw new Error(`${name}: indexations ${found.join(', ') || 'none'}`);
  // The church tax (impôt de culte) of the few communes that levy one, in percent of the communal
  // tax: the calculator has it for the Roman Catholic church only.
  const churches = [income, wealth].map((x) => [x.reformed, x.catholic, x.christCatholic]);
  if (`${churches[0]}` !== `${churches[1]}` || churches[0][0] || churches[0][2]) {
    throw new Error(`${name}: a church tax of another kind (${churches.join(' / ')})`);
  }
  return {
    bfs: c.bfs,
    name,
    coefficient: income.commune,
    index: found[0],
    catholic: Math.round(income.catholic * 100),
  };
});

const text = `// The 122 communes of Valais for 2026: the coefficient each applies to its tax on income and wealth,
// and the indexation of its scale, both in percent (LF art. 178 and 179), and the church tax of the
// communes that levy one, in hundredths of a percent of the communal tax (LREE art. 14).
//
// Generated by scripts/vs-communes.mjs from test/golden/estv/vs-2026.json, the figures of the
// Federal Tax Administration's calculator (retrieved on ${golden.retrievedOn}). Do not edit by hand.
import type { Cited } from '@taxpresso/rules-ch';
import type { VsCommune } from '../communes.js';

export const COMMUNES_2026: Cited<readonly VsCommune[]> = {
  value: [
${rows.map((r) => `    { bfs: ${r.bfs}, name: ${JSON.stringify(r.name)}, coefficient: ${r.coefficient}, index: ${r.index}${r.catholic ? `, catholic: ${r.catholic}` : ''} },`).join('\n')}
  ],
  source:
    'ch-na-simulateur-fiscal (Valais, 2026: coefficient, communal tax and church tax of each commune); vs-2026-law-loi-fiscale art. 178 (p. 102 to 104) and art. 179 (p. 104)',
};
`;
const formatted = await prettier.format(text, {
  ...(await prettier.resolveConfig(OUT)),
  parser: 'typescript',
});
if (process.argv.includes('--check')) {
  if ((await readFile(OUT, 'utf8')) !== formatted) {
    console.error('packages/rules-vs/src/2026/communes.ts is not what the figures give.');
    process.exit(1);
  }
  console.log(`${rows.length} communes, as generated.`);
} else {
  await writeFile(OUT, formatted);
  console.log(`${rows.length} communes written.`);
}
