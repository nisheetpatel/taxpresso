#!/usr/bin/env node
// Dev tool, needs network: for the cantons other than Geneva, records what the Federal Tax
// Administration's own calculator (swisstaxcalculator.estv.admin.ch, "capital benefits from
// pension provision") computes on a lump sum, into test/golden/estv/capital-<canton>-<year>.json:
// made-up round amounts, a person alone, a married couple and a parent alone, with and without a
// church, in three communes of each canton. In Ticino and Valais the age and the sex of the person
// count too.
//
// Each canton's engine is then compared with its file offline (packages/rules-<canton>/test).
// SPEC.md section 13, item 2: a dev-time cross-check, never called at runtime; the extension itself
// makes no network call.
//
//   node scripts/estv-capital-golden.mjs                    every canton, 2026
//   node scripts/estv-capital-golden.mjs --canton zh,be     only these
//   node scripts/estv-capital-golden.mjs --year 2026        one year
//
// Only made-up round figures are sent: no person, no document. One request at a time, with a pause.
//
// Node 22+, no dependencies.

import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const opt = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const taxYear = Number(opt('--year') ?? 2026);

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(repoRoot, 'test', 'golden', 'estv');
const BASE =
  'https://swisstaxcalculator.estv.admin.ch/delegate/ost-integration/v1/lg-proxy/operation/c3b67379_ESTV';
const PAUSE_MS = 120;

/** The calculator's number of each canton, and three of its communes by BFS number. */
const CANTONS = {
  zh: { id: 26, communes: [261, 230, 154] },
  be: { id: 4, communes: [351, 371, 356] },
  vd: { id: 23, communes: [5586, 5724, 5890] },
  bs: { id: 6, communes: [2701, 2703, 2702] },
  bl: { id: 5, communes: [2829, 2762, 2765] },
  fr: { id: 7, communes: [2196, 2125, 2228] },
  ti: { id: 21, communes: [5002, 5192, 5113] },
  lu: { id: 12, communes: [1061, 1024, 1063] },
  ag: { id: 1, communes: [4001, 4021, 4045] },
  sg: { id: 16, communes: [3203, 3340, 3427] },
  zg: { id: 25, communes: [1711, 1701, 1709] },
  ju: { id: 11, communes: [6711, 6800, 6757] },
  ne: { id: 13, communes: [6458, 6421, 6416] },
  vs: { id: 24, communes: [6266, 6002, 6136] },
  so: { id: 18, communes: [2601, 2581, 2545] },
  tg: { id: 20, communes: [4566, 4401, 4671] },
};
const cantons = (opt('--canton')?.split(',') ?? Object.keys(CANTONS)).map((c) =>
  c.trim().toLowerCase(),
);
for (const c of cantons) if (!CANTONS[c]) throw new Error(`Unknown canton: ${c}`);

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function post(operation, body) {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(`${BASE}/${operation}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(40_000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      if (!Array.isArray(json?.response)) throw new Error('no list in the response');
      await sleep(PAUSE_MS);
      return json.response;
    } catch (err) {
      if (attempt >= 4) throw new Error(`${operation}: ${err.message ?? err}`, { cause: err });
      await sleep(1000 * attempt);
    }
  }
}

/**
 * Households as the calculator takes them. Relationship 1 is a person alone, 2 a married couple.
 * Confession: 1 reformed, 2 Roman Catholic, 3 Christian Catholic, 5 other or none (no church tax).
 */
const household = (Relationship, Confession1, Confession2, NumberOfChildren) => ({
  Relationship,
  Confession1,
  Confession2,
  NumberOfChildren,
});
const HOUSEHOLDS = {
  single: household(1, 5, 0, 0),
  married: household(2, 5, 5, 0),
  single1: household(1, 5, 0, 1),
  married2: household(2, 5, 5, 2),
  singleReformed: household(1, 1, 0, 0),
  singleCatholic: household(1, 2, 0, 0),
  singleChristCatholic: household(1, 3, 0, 0),
  marriedReformed: household(2, 1, 1, 0),
  marriedMixed: household(2, 1, 2, 0),
  marriedOneReformed: household(2, 1, 5, 0),
};

const AMOUNTS = [
  3_000, 5_300, 10_000, 25_000, 40_000, 50_000, 61_700, 75_000, 100_000, 123_456, 150_000, 200_000,
  250_000, 300_000, 400_000, 500_000, 650_000, 800_000, 1_000_000, 1_500_000, 2_000_000, 3_000_000,
  5_000_000,
];

function grid(code) {
  const cases = [];
  const add = (h, amount, age = 65, gender = 1) =>
    cases.push({ household: h, amount, age, gender });
  for (const h of ['single', 'married']) for (const amount of AMOUNTS) add(h, amount);
  for (const h of ['single1', 'married2'])
    for (const amount of [10_000, 50_000, 250_000, 800_000]) add(h, amount);
  for (const h of Object.keys(HOUSEHOLDS).slice(4))
    for (const amount of [50_000, 250_000, 800_000]) add(h, amount);
  // Ticino and Valais convert the lump sum into a yearly annuity by age and sex (LT art. 38 cpv. 2;
  // LF art. 33b al. 1).
  if (code === 'ti' || code === 'vs')
    for (const h of ['single', 'married'])
      for (const [age, gender] of [
        [40, 1],
        [40, 2],
        [55, 1],
        [60, 2],
        [65, 2],
        [70, 1],
      ])
        for (const amount of [250_000, 400_000, 500_000, 650_000, 800_000, 1_000_000, 1_500_000])
          add(h, amount, age, gender);
  return cases;
}

await mkdir(outDir, { recursive: true });
for (const code of cantons) {
  const canton = CANTONS[code];
  const names = new Map();
  const cases = [];
  for (const [n, c] of grid(code).entries()) {
    const rows = await post('API_calculateManyCapitalTaxes', {
      SimKey: null,
      TaxYear: taxYear,
      TaxGroupID: canton.id,
      ...HOUSEHOLDS[c.household],
      Gender: c.gender,
      AgeAtPayment: c.age,
      Capital: c.amount,
    });
    const estv = {};
    for (const bfs of canton.communes) {
      const row = rows.find((r) => r.Location?.BfsID === bfs);
      if (!row) throw new Error(`${code} ${taxYear} case ${n}: no commune ${bfs}.`);
      for (const k of ['TaxCanton', 'TaxCity', 'TaxChurch', 'TaxFed'])
        if (typeof row[k] !== 'number') throw new Error(`${code} ${taxYear} case ${n}: no ${k}.`);
      names.set(bfs, row.Location.BfsName);
      estv[bfs] = [row.TaxCanton, row.TaxCity, row.TaxChurch, row.TaxFed];
    }
    cases.push({ ...c, estv });
  }
  const head = JSON.stringify(
    {
      what: 'What the Federal Tax Administration’s calculator computes on a lump sum from the 2nd pillar or pillar 3a, for made-up cases in three communes of the canton, in whole francs: [canton, commune, church, federal] by BFS number. Gender 1 is a man, 2 a woman.',
      calculator: 'https://swisstaxcalculator.estv.admin.ch/',
      operations: ['API_calculateManyCapitalTaxes'],
      writtenBy: 'node scripts/estv-capital-golden.mjs',
      canton: code.toUpperCase(),
      communes: Object.fromEntries(names),
      households: HOUSEHOLDS,
      taxYear,
      retrievedOn: new Date().toISOString().slice(0, 10),
    },
    null,
    2,
  ).replace(/\n\}$/, '');
  const file = path.join(outDir, `capital-${code}-${taxYear}.json`);
  await writeFile(
    file,
    `${head},\n  "cases": [\n${cases.map((x) => `    ${JSON.stringify(x)}`).join(',\n')}\n  ]\n}\n`,
  );
  console.error(`${code} ${taxYear}: ${cases.length} cases, ${path.relative(repoRoot, file)}`);
}
