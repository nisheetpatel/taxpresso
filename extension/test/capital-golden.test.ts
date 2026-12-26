// The tax on lump sums from the 2nd pillar and pillar 3a against the Federal Tax Administration's
// own calculator (SPEC.md section 13, item 2), in the cantons other than Geneva:
// test/golden/estv/capital-<canton>-2026.json holds what swisstaxcalculator.estv.admin.ch answers
// on "capital benefits from pension provision", recorded by scripts/estv-capital-golden.mjs, a dev
// tool. Nothing here uses the network. The people are made up.
//
// Every case goes through the canton's own computeReturn, as the app calls it. The calculator
// answers in whole francs, tax by tax (canton, commune, church, federal). A figure matches when it
// is within a franc. Where the calculator parts from what the canton's documents say, the documents
// win: `DIFFERENCES` says why, and how far apart the two may be (docs/sources/<c>/NOTES.md).
import { readFileSync } from 'node:fs';
import type { CantonRules, CapitalInput, HouseholdInput } from '@taxpresso/rules-ch';
import { annuityPerThousand, tiParamsFor } from '@taxpresso/rules-ti';
import { describe, expect, it } from 'vitest';
import { CANTONS as REGISTRY } from '../src/cantons.js';

type Church = 'none' | 'reformed' | 'catholic' | 'christ_catholic';
interface Case {
  household: string;
  amount: number;
  age: number;
  /** 1 a man, 2 a woman. */
  gender: 1 | 2;
  /** By commune number: canton, commune, church, federal, in francs. */
  estv: Record<string, [number, number, number, number]>;
}
interface Golden {
  communes: Record<string, string>;
  cases: Case[];
}
const load = (canton: string) =>
  JSON.parse(
    readFileSync(
      new URL(`../../test/golden/estv/capital-${canton}-2026.json`, import.meta.url),
      'utf8',
    ),
  ) as Golden;

const HOUSEHOLDS: Record<string, { couple?: true; children?: number; church?: [Church, Church?] }> =
  {
    single: {},
    married: { couple: true },
    single1: { children: 1 },
    married2: { couple: true, children: 2 },
    singleReformed: { church: ['reformed'] },
    singleCatholic: { church: ['catholic'] },
    singleChristCatholic: { church: ['christ_catholic'] },
    marriedReformed: { couple: true, church: ['reformed', 'reformed'] },
    marriedMixed: { couple: true, church: ['reformed', 'catholic'] },
    marriedOneReformed: { couple: true, church: ['reformed', 'none'] },
  };

/** What a canton's household input needs besides, and where it parts from the calculator. */
interface Canton {
  code:
    | 'ZH'
    | 'BE'
    | 'VD'
    | 'BS'
    | 'BL'
    | 'ZG'
    | 'LU'
    | 'SG'
    | 'FR'
    | 'TI'
    | 'AG'
    | 'JU'
    | 'NE'
    | 'VS'
    | 'SO'
    | 'TG';
  /** The canton's own answers, by church, commune number and children. */
  cantonal?(church: [Church, Church?] | undefined, bfs: number, children: number): object;
  /** What the engine should give where it isn't the calculator's figure, in francs. */
  expected?(c: Case, bfs: number, estv: Case['estv'][string]): Partial<Expected>;
  /** Cases the canton's documents don't settle: refused, never compared. */
  refused?(c: Case, bfs: number): boolean;
}
interface Expected {
  canton: number;
  commune: number;
  church: number;
  /** How far a figure may be from the calculator's, in francs: one by default. */
  within: number;
}

const both = (church?: [Church, Church?]) =>
  church ? { church: { p1: church[0], ...(church[1] ? { p2: church[1] } : {}) } } : {};

/** Couples whose spouses aren't in the same church. */
const MIXED = new Set(['marriedMixed', 'marriedOneReformed']);

/**
 * Ticino, where the rate is between the law's 2 and 3 %: how much more the tax is than the
 * calculator's, in francs, because it starts each category of the income tariff CHF 100 late
 * (packages/rules-ti/test/estv-golden.test.ts; the law wins). Both rates are the tax on the
 * annuity in whole CHF 100 over that annuity.
 */
function tariffGap(c: Case): number {
  const income = tiParamsFor(2026).income;
  const { step, categories } = (
    HOUSEHOLDS[c.household]!.couple || HOUSEHOLDS[c.household]!.children
      ? income.family
      : income.single
  ).value;
  const factor = annuityPerThousand(c.age, c.gender === 2 ? 'women' : 'men');
  const annuity = Math.floor((c.amount * factor) / 1000 / step) * (step / 100);
  const i = categories.findIndex(([top]) => annuity <= top);
  const [top, rate, tax] = categories[i]!;
  const [below, , taxBelow] = i > 0 ? categories[i - 1]! : [0, 0, 0];
  const law =
    tax === null
      ? taxBelow! / 100 + ((annuity - below) * rate) / 100_000
      : (taxBelow! + ((annuity - below) * (tax - taxBelow!)) / (top - below)) / 100;
  const late = taxBelow! / 100 + ((annuity - below - (i > 0 ? 100 : 0)) * rate) / 100_000;
  const within = (t: number) => Math.min(0.03, Math.max(0.02, t / annuity));
  return (within(law) - within(late)) * c.amount;
}

const CANTONS: Canton[] = [
  {
    code: 'ZH',
    cantonal: both,
    // The rate in percent is cut after three decimals (zh-na-tariff-weisung-steuerrechnungen-zstb-
    // 173-1 p. 11, Rz 67); the calculator doesn't cut it: at most 0.001 % of the lump sum less.
    expected: (c) => ({ within: 1 + c.amount * 0.00001 * 1.3 }),
  },
  {
    code: 'BE',
    cantonal: (church, _, children) => ({
      ...(children ? { marriedTariff: true } : {}),
      ...both(church),
    }),
    // Spouses in two churches, or one in none: how their tax is shared is in a law that isn't in the
    // library, so the church tax is left out and said (as for the income tax).
    expected: (c) => (MIXED.has(c.household) ? { church: 0 } : {}),
  },
  {
    code: 'VD',
    cantonal: (_, __, children) => (children ? { ownHousehold: true } : {}),
    // The law gives spouses a quotient and is silent on single parents (vd-2026-law-li art. 49 al.
    // 4); the calculator divides by 1.3 for them.
    refused: (c) => c.household === 'single1',
  },
  {
    code: 'BS',
    cantonal: (church, _, children) => ({
      church: church !== undefined,
      childrenMinor: Array.from({ length: children }, () => true),
      cohabiting: false,
    }),
    // The city: the canton levies the whole tax (bs-2026-guide-wegleitung-b p. 9), which the
    // calculator shows in two halves, as if the city levied one. The sum is the same.
    // It also drops what is under CHF 100, which the law says of the income tariffs only (bs-na-
    // law-stg § 36 Abs. 3; § 39 doesn't): at most 8 % of CHF 99 more here.
    expected: (c, bfs, [cantonal, communal]) => ({
      ...(bfs === 2701 ? { canton: cantonal + communal, commune: 0 } : {}),
      within: c.amount % 100 === 0 ? 1 : 1 + 99 * 0.08,
    }),
  },
  {
    code: 'BL',
    cantonal: (church, _, children) => ({
      ...both(church),
      childrenOwnIncome: Array.from({ length: children }, () => false),
    }),
    // Only the Roman Catholic church tax is computed (docs/sources/bl/NOTES.md).
    expected: (c) => (c.household === 'singleCatholic' ? {} : { church: 0 }),
  },
  {
    code: 'ZG',
    cantonal: (church, _, children) => ({
      // No Christ Catholic parish levies a tax in the canton (zg-2026-communal-steuerfuesse).
      ...(church?.[0] === 'christ_catholic' ? {} : both(church)),
      children: Array.from({ length: children }, () => ({ under15: true, minor: true })),
    }),
  },
  {
    code: 'LU',
    cantonal: (church, _, children) => ({
      ...(church
        ? { church: { ...both(church).church, children: Array(children).fill('none') } }
        : {}),
      children: Array.from({ length: children }, () => ({ livesWithYou: true, under14: true })),
    }),
  },
  {
    code: 'FR',
    cantonal: (church, _, children) => ({
      // No Christ Catholic parish levies a tax in the canton: the calculator has a rate of 0.
      ...(church?.[0] === 'christ_catholic' ? {} : both(church)),
      children: Array.from({ length: children }, () => ({ age: 'child', under14: true })),
    }),
    // As on the income: the documents don't say how spouses of two churches share the tax, so it is
    // left out with a note. The calculator takes half of each. A net total of exactly CHF 10,000 is
    // taxed: the law frees what is under it (LICD art. 39 al. 4), the calculator that sum too.
    expected: (c, bfs) =>
      c.household === 'single' && c.amount === 10_000
        ? { canton: 100, commune: { 2196: 80, 2125: 74.3, 2228: 63.9 }[bfs]! }
        : MIXED.has(c.household)
          ? { church: 0 }
          : {},
  },
  {
    code: 'SG',
    cantonal: (church, bfs, children) => ({
      // The city has three church areas; the calculator has the rate of this one.
      ...(church
        ? {
            church: {
              ...both(church).church,
              ...(bfs === 3203 ? { area: 'St. Gallen Centrum (C)' } : {}),
            },
          }
        : {}),
      children: Array.from({ length: children }, () => ({ stage: 'school', minor: true })),
    }),
  },
  {
    code: 'TI',
    cantonal: (_, __, children) =>
      children ? { childrenMinor: Array.from({ length: children }, () => true) } : {},
    expected: (c, _, estv) => {
      const late = tariffGap(c);
      const commune = estv[1] / estv[0];
      // The circular's rate has four decimals of a percent: up to CHF 0.75 on 1.5 million more.
      return { canton: estv[0] + late, commune: estv[1] + late * commune, within: 1.5 };
    },
  },
  {
    code: 'AG',
    cantonal: (church, bfs, children) => ({
      // Aarau and Baden have further parishes; the calculator has the rate of the commune's own.
      ...(church
        ? {
            church: {
              ...both(church).church,
              ...(bfs === 4045 ? {} : { parish: bfs === 4001 ? 'Aarau' : 'Baden' }),
            },
          }
        : {}),
      childBands: Array.from({ length: children }, () => 'under14'),
      ...(children ? { mainUpkeep: true } : {}),
    }),
    // As on the income: the documents don't say how spouses of two churches share the tax, so it is
    // left out with a note. The calculator takes half of each.
    expected: (c) => (MIXED.has(c.household) ? { church: 0 } : {}),
  },
  {
    code: 'JU',
    // No parish of the third church: the canton has two (ju-2026-law-li; packages/rules-ju).
    cantonal: (church, _, children) => ({
      ...both(church?.map((x) => (x === 'christ_catholic' ? 'none' : x)) as typeof church),
      ...(children
        ? {
            children: Array.from({ length: children }, () => ({ age: 'child', under14: true })),
            aloneWithChildren: true,
          }
        : {}),
    }),
    expected: (c) => (MIXED.has(c.household) ? { church: 0 } : {}),
  },
  {
    code: 'NE',
    cantonal: (_, __, children) => ({
      children: Array.from({ length: children }, () => ({ band: 'under14' })),
    }),
    // The churches' contribution is voluntary, not a tax: the calculator shows what they ask for
    // (ne-2026-tariff-afc-feuille-cantonale p. 25).
    // CHF 123,456 of a couple is taxed at the least rate, 2.5 %: the calculator takes it on the
    // franc, the law on whole CHF 100 like any income (LCdir art. 40bquater al. 4): CHF 1.74 less.
    expected: (c) => ({
      church: 0,
      ...(c.household === 'married' && c.amount === 123_456 ? { within: 2 } : {}),
    }),
  },
  {
    code: 'VS',
    cantonal: (church, _, children) => ({
      ...(church
        ? {
            church: Object.fromEntries(
              church.map((c, i) => [`p${i + 1}`, c === 'christ_catholic' ? 'none' : c]),
            ),
          }
        : {}),
      children: Array.from({ length: children }, () => ({ band: 'from6', under14: true })),
    }),
    // The rate comes from the income scale, whose indexation the canton's printed annex drops the
    // decimals of at each step, the calculator once only (packages/rules-vs/src/tariff.ts): its rate
    // is up to 0.0007 % of the lump sum higher. It takes at most CHF 2,440 off a couple's tax; the
    // canton's list for 2026 says 2,450 (vs-2026-deductions-forfaitaires p. 1).
    expected: (c, _, [cantonal, communal]) => ({
      ...(cantonal === 197_560 ? { canton: cantonal - 10, commune: communal - 10 } : {}),
      within: 1 + c.amount * 0.000007,
    }),
  },
  { code: 'SO', cantonal: both },
  {
    code: 'TG',
    // Thurgau has no Christian Catholic church tax, nor has the calculator.
    cantonal: (church, _, children) => ({
      ...(church
        ? {
            church: Object.fromEntries(
              church.map((c, i) => [`p${i + 1}`, c === 'christ_catholic' ? 'none' : c]),
            ),
          }
        : {}),
      children: Array.from({ length: children }, () => ({ band: 'under16', under14: true })),
    }),
  },
];

const input = (canton: Canton, rules: CantonRules, c: Case, bfs: number, name: string) => {
  const h = HOUSEHOLDS[c.household]!;
  // The federal list adds the canton to names that exist elsewhere: "Wil (SG)".
  const names = [name, name.replace(/ \([A-Z]{2}\)$/, '')].map((n) => n.toLowerCase());
  const commune = rules
    .communes(2026)
    .find((x) => (x.bfs === null ? names.includes(x.name.toLowerCase()) : x.bfs === bfs));
  if (!commune) throw new Error(`${name} (${bfs}) isn't in the canton's list`);
  const capital: CapitalInput = {
    benefits: [
      {
        person: 'p1',
        pillar: 'pillar2',
        amount: { value: c.amount * 100 },
        date: '2026-06-01',
        reason: 'retirement',
      },
    ],
    annuitant: { p1: { age: c.age, column: c.gender === 2 ? 'women' : 'men' } },
  };
  const household: HouseholdInput = {
    taxYear: 2026,
    commune: commune.bfs ?? commune.name,
    civilStatus: h.couple ? 'married' : 'single',
    people: h.couple ? [{ id: 'p1' }, { id: 'p2' }] : [{ id: 'p1' }],
    ...(h.children
      ? {
          children: Array.from({ length: h.children }, () => ({
            custody: 'full' as const,
            livesWithYou: true,
          })),
        }
      : {}),
    cantonal: canton.cantonal?.(h.church, bfs, h.children ?? 0) ?? {},
    capital,
  };
  return household;
};

describe.each(CANTONS)('the federal calculator on lump sums, $code 2026', (canton) => {
  const golden = load(canton.code.toLowerCase());
  const rules = REGISTRY[canton.code].rules as CantonRules;
  const run = (c: Case, bfs: number) =>
    rules.computeReturn(input(canton, rules, c, bfs, golden.communes[bfs]!));
  const each = golden.cases.flatMap((c) =>
    Object.entries(c.estv).map(([bfs, estv]) => ({ c, bfs: Number(bfs), estv })),
  );

  it('gives the calculator’s taxes, or what the documents say instead', () => {
    expect(each.length).toBeGreaterThanOrEqual(72 * 3);
    const differences: string[] = [];
    let compared = 0;
    for (const { c, bfs, estv } of each) {
      const at = `${c.household}, ${c.amount}, ${golden.communes[bfs]}, ${c.gender === 2 ? 'woman' : 'man'} ${c.age}`;
      const r = run(c, bfs);
      const icc = r.capital?.icc;
      if (canton.refused?.(c, bfs)) {
        expect(icc, at).toBeNull();
        continue;
      }
      if (!icc) {
        differences.push(`${at}: not computed (${r.unsupported.map((x) => x.en).join(' ')})`);
        continue;
      }
      compared += 1;
      const want = {
        canton: estv[0],
        commune: estv[1],
        church: estv[2],
        within: 1,
        ...canton.expected?.(c, bfs, estv),
      };
      const got = (id: string) =>
        (icc.steps ?? []).filter((s) => s.id === id).reduce((s, x) => s + x.line.amount, 0);
      const near = (what: string, ours: number, theirs: number, within = want.within) => {
        if (Math.abs(ours - theirs * 100) > within * 100)
          differences.push(`${what}, ${at}: ${(ours / 100).toFixed(2)}, calculator ${theirs}`);
      };
      near('canton', got('cantonal'), want.canton);
      near('commune', got('communal'), want.commune);
      near('church', got('church'), want.church);
      const f = r.capital!.ifd;
      // Between 0 and CHF 25 the documents don't say whether the federal minimum applies.
      if (f) near('federal', f.tax.amount, estv[3], 1);
      else if (estv[3] >= 25) differences.push(`federal, ${at}: not computed, there ${estv[3]}`);
    }
    expect(differences.slice(0, 40)).toEqual([]);
    expect(compared).toBeGreaterThanOrEqual(23 * 2 * 3);
  });
});
