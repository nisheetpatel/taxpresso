// Neuchâtel through the canton interface (packages/rules-ch, canton.ts): computeReturn gives exactly
// what the engine gives for the same household, a fact that would change Neuchâtel's tax and that
// its engine does not read is refused, and the communes are the official tables'. Synthetic only.
import { SALARY_CERTIFICATE_FIELDS_2026, type HouseholdInput } from '@taxpresso/rules-ch';
import { describe, expect, it } from 'vitest';
import {
  communesFor,
  computeReturn,
  NeInputError,
  NOTE,
  rules,
  type NeEngineInput,
  type NeuchatelCantonal,
} from '../src/index.js';

const chf = (francs: number) => Math.round(francs * 100);
const amt = (francs: number) => ({ value: chf(francs) });

/** The same household as the canton interface takes it: each child's age band under `cantonal`. */
function household(e: NeEngineInput): HouseholdInput<NeuchatelCantonal> {
  const { children, ...shared } = e;
  const own = children?.map((c) => (c.band !== undefined ? { band: c.band } : {}));
  return {
    ...shared,
    ...(children
      ? {
          children: children.map((c) => ({
            custody: c.custody,
            ...(c.livesWithYou !== undefined ? { livesWithYou: c.livesWithYou } : {}),
            ...(c.childcare ? { childcare: c.childcare } : {}),
          })),
          cantonal: { children: own! },
        }
      : {}),
  };
}

const HOUSEHOLDS: NeEngineInput[] = [
  {
    taxYear: 2026,
    commune: 'Neuchâtel',
    civilStatus: 'single',
    people: [
      {
        id: 'p1',
        employments: [
          { gross: amt(80_000), socialContributions: amt(5_120), pensionFund: amt(4_880) },
        ],
        commuteMode: { by: 'public_transport' },
        commuteCost: amt(1_000),
        mealDays: 200,
        pillar3a: amt(7_258),
      },
    ],
    household: { lifeInsurancePremiums: amt(1_000), savingsInterest: amt(200) },
    movable: [{ owner: 'p1', value: amt(40_000), income: amt(200) }],
  },
  {
    taxYear: 2026,
    commune: 6421,
    civilStatus: 'married',
    people: [
      {
        id: 'p1',
        employments: [
          {
            gross: amt(110_000),
            socialContributions: amt(7_040),
            pensionFund: amt(7_700),
            canteen: true,
          },
        ],
        commuteMode: { by: 'car', transitUsable: false, kmOneWay: 18, days: 220 },
        mealDays: 220,
        pillar3a: amt(7_258),
      },
      {
        id: 'p2',
        employments: [
          { gross: amt(50_000), socialContributions: amt(3_200), pensionFund: amt(2_500) },
          { gross: amt(6_000), side: true },
        ],
        commuteMode: { by: 'public_transport' },
        commuteCost: amt(1_200),
        pillar3a: amt(3_000),
      },
    ],
    children: [
      { custody: 'full', band: 'under4', childcare: amt(9_000) },
      { custody: 'full', band: 'from14' },
    ],
    household: {
      medicalCosts: amt(9_000),
      donations: amt(1_500),
      debtInterest: amt(3_000),
      debts: amt(90_000),
    },
    movable: [
      { owner: 'household', value: amt(150_000), income: amt(1_500) },
      { owner: 'child0', value: amt(4_000), income: amt(10) },
    ],
  },
  {
    taxYear: 2026,
    commune: 'Milvignes',
    civilStatus: 'divorced',
    people: [
      {
        id: 'p1',
        employments: [
          { gross: amt(72_000), socialContributions: amt(4_608), pensionFund: amt(3_600) },
        ],
        commuteMode: { by: 'bike' },
        pillar3a: amt(5_000),
      },
    ],
    children: [{ custody: 'full', band: 'under14', childcare: amt(7_000) }],
    household: { healthSubsidy: amt(1_200), childSupportReceived: amt(9_600) },
  },
  {
    taxYear: 2026,
    commune: 'La Grande Béroche',
    civilStatus: 'widowed',
    people: [{ id: 'p1', pensionAvs: amt(28_000), pensionOccupational: amt(36_000) }],
    household: {
      bankFees: amt(1_200),
      medicalCosts: amt(6_000),
      cash: amt(5_000),
      vehicles: amt(15_000),
      lifeInsuranceValue: amt(60_000),
      otherAssets: amt(10_000),
    },
    movable: [{ owner: 'p1', value: amt(1_350_000), income: amt(18_000) }],
  },
  {
    taxYear: 2026,
    commune: 'Val-de-Ruz',
    civilStatus: 'divorced',
    childSupport: 'pays',
    people: [
      {
        id: 'p1',
        employments: [
          { gross: amt(95_000), socialContributions: amt(6_080), pensionFund: amt(5_700) },
        ],
        commuteMode: { by: 'public_transport' },
        commuteCost: amt(1_500),
        mealDays: 180,
        pillar3a: amt(7_258),
      },
    ],
    children: [{ custody: 'shared', band: 'under14' }],
    household: { childSupportPaid: amt(12_000) },
  },
];

/** Seeded variations around the households above, so many branches go through both paths. */
function variations(n: number): NeEngineInput[] {
  let seed = 20_261_014;
  const r = () => (seed = (seed * 1_103_515_245 + 12_345) % 2 ** 31) / 2 ** 31;
  const pick = <T>(xs: readonly T[]): T => xs[Math.floor(r() * xs.length)]!;
  const names = communesFor(2026).value.map((c) => c.name);
  return Array.from({ length: n }, (_, i) => {
    const base = HOUSEHOLDS[i % HOUSEHOLDS.length]!;
    return {
      ...base,
      commune: pick(names),
      people: base.people.map((p) => ({
        ...p,
        ...(r() < 0.5 ? { pillar3a: amt(Math.floor(r() * 40_000)) } : {}),
        ...(r() < 0.3 ? { trainingCosts: amt(Math.floor(r() * 20_000)) } : {}),
        ...(r() < 0.2
          ? { commuteMode: { by: 'car', transitUsable: false, kmOneWay: 30, days: 230 } }
          : {}),
      })),
      household: {
        ...base.household,
        ...(r() < 0.5 ? { medicalCosts: amt(Math.floor(r() * 20_000)) } : {}),
        ...(r() < 0.5 ? { donations: amt(Math.floor(r() * 30_000)) } : {}),
        ...(r() < 0.3 ? { politicalParty: amt(Math.floor(r() * 15_000)) } : {}),
      },
      movable: [
        ...(base.movable ?? []),
        {
          owner: 'household',
          value: amt(Math.floor(r() * 3_000_000)),
          income: amt(Math.floor(r() * 30_000)),
        },
      ],
    };
  });
}

describe('Neuchâtel through the canton interface', () => {
  it('gives exactly what the engine gives', () => {
    const all = [...HOUSEHOLDS, ...variations(200)];
    for (const e of all) {
      expect(rules.computeReturn(household(e))).toEqual(computeReturn(e));
    }
    expect(all.filter((e) => computeReturn(e).icc).length).toBe(all.length);
  });

  it('computes the cantonal and communal tax of each household, and the federal tax', () => {
    for (const e of HOUSEHOLDS) {
      const r = rules.computeReturn(household(e));
      expect(r.unsupported).toEqual([]);
      expect(r.icc!.taxes.total.amount).toBeGreaterThan(0);
      expect(r.ifd).not.toBeNull();
      expect(r.total).toBe(r.icc!.taxes.total.amount + r.ifd!.tax.amount);
    }
  });

  it('leaves aside the facts that do not change Neuchâtel’s tax', () => {
    const e = HOUSEHOLDS[0]!;
    const h = household(e);
    const p1 = h.people[0]!;
    const other: HouseholdInput<NeuchatelCantonal> = {
      ...h,
      ifdParentalScale: true,
      people: [
        {
          ...p1,
          age: 'adult',
          mealsIccAllowed: true,
          employments: p1.employments!.map((x) => ({ ...x, workCommune: 'geneve' })),
        },
      ],
      movable: h.movable!.map((m) => ({ ...m, withholdingSwiss: amt(70) })),
    };
    expect(rules.computeReturn(other)).toEqual(computeReturn(e));
  });

  it('refuses a fact Neuchâtel does not read, and an unknown commune', () => {
    const h = household(HOUSEHOLDS[0]!);
    const refused: HouseholdInput<NeuchatelCantonal>[] = [
      { ...h, cantonal: { childcare: [amt(5_000)] } },
      { ...h, cantonal: { children: [{ band: 'under4' }] } },
      { ...h, movable: [{ owner: 'someone', value: amt(1_000) }] as never },
      { ...h, commune: 2196 },
      { ...h, commune: 'Lausanne' },
    ];
    for (const x of refused) expect(() => rules.computeReturn(x)).toThrow(NeInputError);
    expect(() => rules.computeReturn({ ...h, taxYear: 2025 })).toThrow(/not supported/);
  });

  it('lists the communes with their numbers and coefficients, cited', () => {
    const communes = rules.communes(2026);
    expect(communes).toHaveLength(24);
    expect(new Set(communes.map((c) => c.slug)).size).toBe(24);
    expect(communes.find((c) => c.slug === 'la-chaux-de-fonds')).toEqual({
      bfs: 6421,
      slug: 'la-chaux-de-fonds',
      name: 'La Chaux-de-Fonds',
      rates: { value: [7_500], source: communesFor(2026).source },
    });
    expect(communes.every((c) => c.rates.value.length === 1)).toBe(true);
    expect(() => rules.communes(2027)).toThrow(/not supported/);
  });

  it('gives the shared keys and its own, and what each document gives', () => {
    expect(rules.canton).toBe('NE');
    expect(rules.taxYears).toEqual([2026]);
    const keys = Object.keys(rules.keys(2026));
    expect(keys).toEqual(
      expect.arrayContaining([
        'salary.gross',
        'securities.isin',
        'accounts.number',
        'profile.commune',
        'ne.child_age',
        'ne.child_care',
      ]),
    );
    expect(rules.documents(2026)).toContainEqual({
      kind: 'salary_certificate',
      keys: SALARY_CERTIFICATE_FIELDS_2026,
    });
    expect(rules.documents(2026).map((d) => d.kind)).toEqual(
      expect.arrayContaining(['pillar3a_attestation', 'health_premiums', 'childcare_invoice']),
    );
    expect(rules.sourcesIndex).toBe('docs/sources/ne');
  });
});

describe('childcare given for the household, and each child’s', () => {
  // A single parent in Val-de-Ruz with one or two children under 14 living with them: childcare up
  // to 20,400 per child (6.13, LCdir art. 36 al. 3).
  const base = (children: number, cantonal: NeuchatelCantonal = {}, care = 9_000) =>
    rules.computeReturn({
      taxYear: 2026,
      commune: 6487,
      civilStatus: 'divorced',
      people: [
        { id: 'p1', employments: [{ gross: amt(90_000), socialContributions: amt(5_760) }] },
      ],
      children: Array.from({ length: children }, () => ({ custody: 'full' as const })),
      household: { childcare: amt(care) },
      cantonal: {
        children: Array.from({ length: children }, () => ({ band: 'under14' as const })),
        ...cantonal,
      },
    });
  const line = (r: ReturnType<typeof base>, code: string) =>
    r.icc?.items.find((i) => i.code === code)?.amount;

  it('one child: the invoices’ total is that child’s, up to the maximum', () => {
    expect(line(base(1), '6.13')).toBe(chf(-9_000));
    expect(line(base(1, {}, 25_000), '6.13')).toBe(chf(-20_400));
  });

  it('two children: any split gives the same within one child’s limit, else it is asked', () => {
    expect(line(base(2), '6.13')).toBe(chf(-9_000));
    const split = base(2, {}, 30_000);
    expect(split.icc).toBeNull();
    expect(split.unsupported).toEqual([NOTE.childcareSplit]);
    const given = base(2, { childcare: [amt(25_000), amt(5_000)] }, 30_000);
    expect(line(given, '6.13')).toBe(chf(-(20_400 + 5_000)));
  });

  it('a child of 14 or more: no childcare, and the result says so', () => {
    const older = base(1, { children: [{ band: 'from14' }] });
    expect(line(older, '6.13')).toBeUndefined();
    expect(older.notCounted).toContainEqual(NOTE.childcareNotCounted);
  });
});
