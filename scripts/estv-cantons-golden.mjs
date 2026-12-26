#!/usr/bin/env node
// Dev tool, needs network: for the cantons other than Geneva, records what the Federal Tax
// Administration's own calculator (swisstaxcalculator.estv.admin.ch) holds and computes, into
// test/golden/estv/<canton>-<year>.json:
//
// - `rates`: the multipliers of every commune of the canton (canton, commune, the three churches),
//   on income and on wealth, by BFS number;
// - `cases`: the taxes of made-up cases in the canton's capital, from the taxable income of each
//   tax and the taxable wealth: four households, a range of incomes and of wealth, and the three
//   churches;
// - `communes`, in Valais only: what a person alone pays in every commune on a few taxable incomes.
//   A Valais commune has a coefficient and an index of its own that widens the classes of the scale
//   (loi fiscale, art. 178), and the calculator's list of multipliers gives the coefficient only.
//   In Solothurn: the personal tax of one adult in every commune, without a church and in each of
//   the three (`personal`): communes and parishes may ask for one too (StG § 2), and the list of
//   multipliers leaves it out.
//
// Each canton's engine is then compared with its file offline (packages/rules-<canton>/test).
// SPEC.md section 13, item 2: a dev-time cross-check, never called at runtime; the extension itself
// makes no network call. Geneva has its own, finer recorder: scripts/estv-golden.mjs.
//
//   node scripts/estv-cantons-golden.mjs                    every canton, 2025 and 2026
//   node scripts/estv-cantons-golden.mjs --canton zh,be     only these
//   node scripts/estv-cantons-golden.mjs --year 2026        one year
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
const years = opt('--year') ? [Number(opt('--year'))] : [2025, 2026];

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(repoRoot, 'test', 'golden', 'estv');
const BASE =
  'https://swisstaxcalculator.estv.admin.ch/delegate/ost-integration/v1/lg-proxy/operation/c3b67379_ESTV';
const PAUSE_MS = 120;

/** The calculator's number of each canton, and the BFS number of its capital. */
const CANTONS = {
  zh: { id: 26, capital: 261, name: 'Zürich' },
  be: { id: 4, capital: 351, name: 'Bern' },
  vd: { id: 23, capital: 5586, name: 'Lausanne' },
  bs: { id: 6, capital: 2701, name: 'Basel' },
  bl: { id: 5, capital: 2829, name: 'Liestal' },
  fr: { id: 7, capital: 2196, name: 'Fribourg' },
  ti: { id: 21, capital: 5002, name: 'Bellinzona' },
  lu: { id: 12, capital: 1061, name: 'Luzern' },
  ag: { id: 1, capital: 4001, name: 'Aarau' },
  sg: { id: 16, capital: 3203, name: 'St. Gallen' },
  zg: { id: 25, capital: 1711, name: 'Zug' },
  ju: { id: 11, capital: 6711, name: 'Delémont' },
  ne: { id: 13, capital: 6458, name: 'Neuchâtel' },
  vs: {
    id: 24,
    capital: 6266,
    name: 'Sion',
    years: [2026],
    everyCommune: [30_000, 60_000, 100_000, 150_000, 1_000_000],
    // Its church tax is a share of the communal tax, so the tax cut changes it, and a couple of whom
    // one belongs to the church pays half of it: households for both.
    households: {
      marriedCatholic: [2, [], 2],
      married2Catholic: [2, [5, 9], 2],
      single1Catholic: [1, [5], 2],
      marriedOneCatholic: [2, [], 2, 5],
    },
  },
  // The parishes tax by confession, and a family of two confessions pays a share: households for it.
  so: {
    id: 18,
    capital: 2601,
    name: 'Solothurn',
    years: [2026],
    personalTaxes: true,
    households: {
      marriedOneCatholic: [2, [], 2, 5],
      married2OneCatholic: [2, [5, 9], 2, 5],
      marriedMixed: [2, [], 1, 2],
      single1Catholic: [1, [5], 2],
    },
  },
  tg: {
    id: 20,
    capital: 4566,
    name: 'Frauenfeld',
    years: [2026],
    // Half the church tax when one of a couple belongs to the church, and half to each church when
    // they belong to two; the tax credit for children comes off the church tax too, or not.
    households: {
      marriedMixed: [2, [], 1, 2],
      marriedOneReformed: [2, [], 1, 5],
      married2Reformed: [2, [5, 9], 1],
    },
  },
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
      if (!json || json.response === undefined) throw new Error('no response field');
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
const household = (relationship, children, confession = 5, spouse = confession) => ({
  Relationship: relationship,
  Confession1: confession,
  Confession2: relationship === 2 ? spouse : 0,
  Children: children.map((Age) => ({ Age })),
});
const HOUSEHOLDS = {
  single: household(1, []),
  married: household(2, []),
  married2: household(2, [5, 9]),
  single1: household(1, [5]),
  singleReformed: household(1, [], 1),
  singleCatholic: household(1, [], 2),
  singleChristCatholic: household(1, [], 3),
  marriedReformed: household(2, [], 1),
};

const INCOMES = [
  0, 5_000, 7_300, 10_000, 13_333, 15_000, 20_000, 25_000, 30_000, 33_333, 35_000, 40_000, 45_000,
  50_000, 55_000, 60_000, 61_700, 70_000, 80_000, 90_000, 99_999, 100_000, 110_000, 123_456,
  150_000, 175_000, 200_000, 250_000, 300_000, 400_000, 500_000, 750_000, 1_000_000, 2_000_000,
  5_000_000,
];
const WEALTH = [
  50_000, 100_000, 150_000, 200_000, 300_000, 500_000, 800_000, 1_000_000, 1_500_000, 2_000_000,
  3_000_000, 5_000_000, 10_000_000,
];

function grid(own) {
  const cases = [];
  for (const h of ['single', 'married', 'married2', 'single1'])
    for (const income of INCOMES) cases.push({ household: h, income, wealth: 0 });
  for (const h of ['single', 'married'])
    for (const wealth of WEALTH) cases.push({ household: h, income: 60_000, wealth });
  for (const h of [
    'singleReformed',
    'singleCatholic',
    'singleChristCatholic',
    'marriedReformed',
    ...own,
  ])
    for (const [income, wealth] of [
      [60_000, 0],
      [150_000, 500_000],
    ])
      cases.push({ household: h, income, wealth });
  return cases;
}

/** The calculator's own total is left out: it is the sum of these. */
const KEEP = [
  'IncomeSimpleTaxCanton',
  'IncomeSimpleTaxCity',
  'IncomeTaxCanton',
  'IncomeTaxCity',
  'IncomeTaxChurch',
  'FortuneSimpleTaxCanton',
  'FortuneSimpleTaxCity',
  'FortuneTaxCanton',
  'FortuneTaxCity',
  'FortuneTaxChurch',
  'PersonalTax',
  'IncomeTaxFed',
];

await mkdir(outDir, { recursive: true });
for (const code of cantons) {
  const canton = CANTONS[code];
  for (const taxYear of years.filter((y) => canton.years?.includes(y) ?? true)) {
    const rows = await post('API_exportManySimpleRates', {
      SimKey: null,
      TaxYear: taxYear,
      TaxGroupID: canton.id,
    });
    const rates = rows
      .map((r) => ({
        bfs: r.Location.BfsID,
        name: r.Location.BfsName,
        income: {
          canton: r.IncomeRateCanton,
          commune: r.IncomeRateCity,
          reformed: r.IncomeRateProtestant,
          catholic: r.IncomeRateRoman,
          christCatholic: r.IncomeRateChrist,
        },
        wealth: {
          canton: r.FortuneRateCanton,
          commune: r.FortuneRateCity,
          reformed: r.FortuneRateProtestant,
          catholic: r.FortuneRateRoman,
          christCatholic: r.FortuneRateChrist,
        },
      }))
      .sort((a, b) => a.bfs - b.bfs);
    const capital = rows.find((r) => r.Location.BfsID === canton.capital);
    if (!capital) throw new Error(`${code} ${taxYear}: no ${canton.name} (BFS ${canton.capital}).`);

    const own = Object.fromEntries(
      Object.entries(canton.households ?? {}).map(([h, args]) => [h, household(...args)]),
    );
    const households = { ...HOUSEHOLDS, ...own };
    const cases = [];
    const todo = grid(Object.keys(own));
    for (const [n, c] of todo.entries()) {
      const response = await post('API_calculateSimpleTaxes', {
        SimKey: null,
        TaxYear: taxYear,
        TaxLocationID: capital.Location.TaxLocationID,
        ...households[c.household],
        TaxableIncomeCanton: c.income,
        TaxableIncomeFed: c.income,
        TaxableFortune: c.wealth,
      });
      const estv = {};
      for (const k of KEEP) {
        if (typeof response[k] !== 'number')
          throw new Error(`${code} ${taxYear} case ${n}: no ${k}.`);
        estv[k] = response[k];
      }
      if (response.Location?.BfsID !== canton.capital)
        throw new Error(`${code} ${taxYear} case ${n}: answered for another commune.`);
      cases.push({ ...c, estv });
    }

    // The taxes of one person alone in every commune: the simple tax by the commune's own scale and
    // the communal tax (`tax`: that times the coefficient), and the tax on a wealth of one million.
    const communes = [];
    for (const row of canton.everyCommune
      ? rows.sort((a, b) => a.Location.BfsID - b.Location.BfsID)
      : []) {
      const incomes = [];
      let wealth;
      let personal;
      for (const income of canton.everyCommune) {
        const r = await post('API_calculateSimpleTaxes', {
          SimKey: null,
          TaxYear: taxYear,
          TaxLocationID: row.Location.TaxLocationID,
          ...HOUSEHOLDS.single,
          TaxableIncomeCanton: income,
          TaxableIncomeFed: income,
          TaxableFortune: 1_000_000,
        });
        if (r.Location?.BfsID !== row.Location.BfsID)
          throw new Error(`${code} ${taxYear}: answered for another commune.`);
        incomes.push({ income, simple: r.IncomeSimpleTaxCity, tax: r.IncomeTaxCity });
        wealth = r.FortuneTaxCity;
        personal = r.PersonalTax;
      }
      communes.push({
        bfs: row.Location.BfsID,
        name: row.Location.BfsName,
        incomes,
        wealthOfOneMillion: wealth,
        personal,
      });
    }
    // The personal tax of one adult in every commune: without a church, and in each of the three.
    for (const row of canton.personalTaxes
      ? rows.sort((a, b) => a.Location.BfsID - b.Location.BfsID)
      : []) {
      const personal = {};
      for (const [church, who] of [
        ['none', 'single'],
        ['reformed', 'singleReformed'],
        ['catholic', 'singleCatholic'],
        ['christCatholic', 'singleChristCatholic'],
      ]) {
        const r = await post('API_calculateSimpleTaxes', {
          SimKey: null,
          TaxYear: taxYear,
          TaxLocationID: row.Location.TaxLocationID,
          ...HOUSEHOLDS[who],
          TaxableIncomeCanton: 60_000,
          TaxableIncomeFed: 60_000,
          TaxableFortune: 0,
        });
        if (r.Location?.BfsID !== row.Location.BfsID)
          throw new Error(`${code} ${taxYear}: answered for another commune.`);
        personal[church] = r.PersonalTax;
      }
      communes.push({ bfs: row.Location.BfsID, name: row.Location.BfsName, personal });
    }

    const head = JSON.stringify(
      {
        what: 'What the Federal Tax Administration’s calculator holds and computes: the multipliers of every commune of the canton, in percent, and the taxes of made-up cases in its capital, from the taxable income of each tax and the taxable wealth, in whole francs.',
        calculator: 'https://swisstaxcalculator.estv.admin.ch/',
        operations: ['API_exportManySimpleRates', 'API_calculateSimpleTaxes'],
        writtenBy: 'node scripts/estv-cantons-golden.mjs',
        canton: code.toUpperCase(),
        capital: { bfs: canton.capital, name: canton.name },
        households,
        taxYear,
        retrievedOn: new Date().toISOString().slice(0, 10),
      },
      null,
      2,
    ).replace(/\n\}$/, '');
    const list = (items) => items.map((x) => `    ${JSON.stringify(x)}`).join(',\n');
    const file = path.join(outDir, `${code}-${taxYear}.json`);
    await writeFile(
      file,
      `${head},\n  "rates": [\n${list(rates)}\n  ],\n  "cases": [\n${list(cases)}\n  ]${
        communes.length ? `,\n  "communes": [\n${list(communes)}\n  ]` : ''
      }\n}\n`,
    );
    console.error(
      `${code} ${taxYear}: ${rates.length} communes, ${cases.length} cases written to ${path.relative(repoRoot, file)}`,
    );
  }
}
