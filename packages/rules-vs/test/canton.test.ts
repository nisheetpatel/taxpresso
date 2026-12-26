// Valais through the canton interface (packages/rules-ch, canton.ts): computeReturn gives exactly
// what the engine gives for the same household, a fact that would change Valais's tax and that its
// engine does not read is refused, and the communes are the official table's. Synthetic only.
import { SALARY_CERTIFICATE_FIELDS_2026, type HouseholdInput } from '@taxpresso/rules-ch';
import { describe, expect, it } from 'vitest';
import {
  communesFor,
  computeReturn,
  NOTE,
  rules,
  VsInputError,
  type ValaisCantonal,
  type VsEngineInput,
} from '../src/index.js';

const chf = (francs: number) => Math.round(francs * 100);
const amt = (francs: number) => ({ value: chf(francs) });

/** The same household as the canton interface takes it: Valais's extras under `cantonal`. */
function household(e: VsEngineInput): HouseholdInput<ValaisCantonal> {
  const { living, church, ownChildcare, people, children, ...shared } = e;
  const referenceAge: NonNullable<ValaisCantonal['referenceAge']> = {};
  const sharedPeople = people.map(({ referenceAge: r, ...p }) => {
    if (r !== undefined) referenceAge[p.id] = r;
    return p;
  });
  const cantonal: ValaisCantonal = {
    ...(living ? { living } : {}),
    ...(church ? { church } : {}),
    ...(ownChildcare !== undefined ? { ownChildcare } : {}),
    ...(Object.keys(referenceAge).length ? { referenceAge } : {}),
    ...(children
      ? {
          children: children.map(({ band, under14 }) => ({
            ...(band ? { band } : {}),
            ...(under14 !== undefined ? { under14 } : {}),
          })),
        }
      : {}),
  };
  return {
    ...shared,
    people: sharedPeople,
    ...(children
      ? {
          children: children.map((c) => {
            const { band, ...rest } = c;
            void band; // under cantonal.children
            return rest;
          }),
        }
      : {}),
    ...(Object.keys(cantonal).length ? { cantonal } : {}),
  };
}

const HOUSEHOLDS: VsEngineInput[] = [
  {
    taxYear: 2026,
    commune: 6266,
    civilStatus: 'single',
    living: 'alone',
    church: { p1: 'catholic' },
    people: [
      {
        id: 'p1',
        employments: [
          { gross: amt(85_000), socialContributions: amt(5_440), pensionFund: amt(5_100) },
        ],
        commuteMode: { by: 'public_transport' },
        commuteCost: amt(1_000),
        mealDays: 200,
        pillar3a: amt(7_258),
      },
    ],
    household: { healthPremiums: amt(4_800), medicalCosts: amt(3_500), donations: amt(400) },
    movable: [{ owner: 'p1', value: amt(260_000), income: amt(900) }],
  },
  {
    taxYear: 2026,
    commune: 6002,
    civilStatus: 'married',
    ownChildcare: true,
    people: [
      {
        id: 'p1',
        employments: [
          {
            gross: amt(110_000),
            socialContributions: amt(7_040),
            pensionFund: amt(8_800),
            canteen: true,
          },
        ],
        commuteCost: amt(1_200),
        mealDays: 180,
        pillar3a: amt(7_258),
      },
      {
        id: 'p2',
        employments: [
          { gross: amt(45_000), socialContributions: amt(2_880), pensionFund: amt(1_800) },
        ],
        commuteMode: { by: 'bike' },
        pillar3a: amt(3_000),
      },
    ],
    children: [
      { custody: 'full', band: 'under6', under14: true, childcare: amt(9_000) },
      { custody: 'full', band: 'from16', under14: false },
    ],
    household: { healthPremiums: amt(12_000), debtInterest: amt(1_500), debts: amt(40_000) },
    movable: [
      { owner: 'household', value: amt(90_000), income: amt(120) },
      { owner: 'child0', value: amt(3_000), income: amt(2) },
    ],
  },
  {
    taxYear: 2026,
    commune: 6136,
    civilStatus: 'widowed',
    living: 'alone',
    people: [
      {
        id: 'p1',
        pensionAvs: amt(26_000),
        pensionOccupational: amt(30_000),
        referenceAge: true,
      },
    ],
    household: {
      healthPremiums: amt(6_200),
      medicalCosts: amt(4_000),
      bankFees: amt(400),
      lifeInsuranceValue: amt(50_000),
      cash: amt(5_000),
      vehicles: amt(12_000),
    },
    movable: [{ owner: 'p1', value: amt(700_000), income: amt(9_000) }],
  },
  {
    taxYear: 2026,
    commune: 6153,
    civilStatus: 'divorced',
    living: 'others',
    childSupport: 'none',
    ifdParentalScale: true,
    people: [
      {
        id: 'p1',
        employments: [
          { gross: amt(90_000), socialContributions: amt(5_760), pensionFund: amt(6_300) },
        ],
        commuteCost: amt(900),
        mealDays: 150,
        pillar3a: amt(7_258),
      },
    ],
    children: [{ custody: 'shared', band: 'from6', under14: true, childcare: amt(4_000) }],
    household: { healthPremiums: amt(5_800), donations: amt(2_000) },
    movable: [{ owner: 'p1', value: amt(40_000), income: amt(20) }],
  },
];

/** Seeded variations around the households above, so many branches go through both paths. */
function variations(n: number): VsEngineInput[] {
  let seed = 20_261_014;
  const r = () => (seed = (seed * 1_103_515_245 + 12_345) % 2 ** 31) / 2 ** 31;
  const pick = <T>(xs: readonly T[]): T => xs[Math.floor(r() * xs.length)]!;
  const communes = communesFor(2026).value.map((c) => c.bfs);
  return Array.from({ length: n }, (_, i) => {
    const base = HOUSEHOLDS[i % HOUSEHOLDS.length]!;
    return {
      ...base,
      commune: pick(communes),
      people: base.people.map((p) => ({
        ...p,
        ...(r() < 0.5 ? { pillar3a: amt(Math.floor(r() * 40_000)) } : {}),
        ...(r() < 0.3 ? { trainingCosts: amt(Math.floor(r() * 15_000)) } : {}),
        ...(r() < 0.2 ? { otherProfessionalCosts: amt(Math.floor(r() * 6_000)) } : {}),
        ...(r() < 0.2
          ? {
              commuteMode: {
                by: 'car' as const,
                transitUsable: false,
                kmOneWay: Math.floor(r() * 120),
                days: 210,
              },
            }
          : {}),
      })),
      household: {
        ...base.household,
        ...(r() < 0.5 ? { medicalCosts: amt(Math.floor(r() * 20_000)) } : {}),
        ...(r() < 0.5 ? { donations: amt(Math.floor(r() * 30_000)) } : {}),
        ...(r() < 0.3 ? { politicalParty: amt(Math.floor(r() * 25_000)) } : {}),
        ...(r() < 0.3 ? { cash: amt(Math.floor(r() * 150_000)) } : {}),
        ...(r() < 0.3 ? { alimonyPaid: amt(Math.floor(r() * 20_000)) } : {}),
      },
      movable: [
        ...(base.movable ?? []),
        {
          owner: 'household',
          value: amt(Math.floor(r() * 1_600_000)),
          income: amt(Math.floor(r() * 30_000)),
        },
      ],
    };
  });
}

describe('Valais through the canton interface', () => {
  it('gives exactly what the engine gives', () => {
    const all = [...HOUSEHOLDS, ...variations(300)];
    for (const e of all) {
      expect(rules.computeReturn(household(e))).toEqual(computeReturn(e));
    }
    // The variations reach both computed and not computed results.
    const computed = all.filter((e) => computeReturn(e).icc).length;
    expect(computed).toBeGreaterThan(200);
    expect(computed).toBeLessThan(all.length);
  });

  it('computes the cantonal and communal tax of each household, and the federal tax derived from it', () => {
    for (const e of HOUSEHOLDS) {
      const r = rules.computeReturn(household(e));
      expect(r.unsupported).toEqual([]);
      expect(r.ifd).not.toBeNull();
      expect(r.total).toBe(r.icc!.taxes.total.amount + r.ifd!.tax.amount);
    }
  });

  it('asks childcare per child: the limit is per child, and so is the choice with your own care', () => {
    const two = household(HOUSEHOLDS[1]!);
    const kids = two.children!.map((c) => ({ custody: c.custody }));
    const h: HouseholdInput<ValaisCantonal> = {
      ...two,
      children: kids,
      household: { ...two.household, childcare: amt(18_000) },
      cantonal: {
        children: [
          { band: 'under6', under14: true },
          { band: 'from6', under14: true },
        ],
      },
    };
    const split = rules.computeReturn(h);
    expect(split.icc).toBeNull();
    expect(split.unsupported).toEqual([NOTE.childcareSplit]);
    const perChild = rules.computeReturn({
      ...h,
      cantonal: { ...h.cantonal, childcare: [amt(13_000), amt(5_000)] },
    });
    expect(perChild.icc!.items.find((i) => i.code === '2512')!.amount).toBe(-chf(10_000 + 5_000));
  });

  it('leaves aside the facts that do not change Valais’s tax', () => {
    const e = HOUSEHOLDS[0]!;
    const h = household(e);
    const p1 = h.people[0]!;
    const more: HouseholdInput<ValaisCantonal> = {
      ...h,
      people: [
        {
          ...p1,
          age: 'adult',
          mealsIccAllowed: true,
          employments: p1.employments!.map((x) => ({ ...x, workCommune: 'geneve' })),
        },
      ],
      movable: h.movable!.map((m) => ({ ...m, withholdingSwiss: amt(500) })),
    };
    expect(rules.computeReturn(more)).toEqual(computeReturn(e));
  });

  it('refuses a fact Valais does not read, and a commune given by name', () => {
    const h = household(HOUSEHOLDS[0]!);
    const refused: HouseholdInput<ValaisCantonal>[] = [
      { ...h, movable: [{ owner: 'someone', value: amt(1_000) }] as never },
      { ...h, commune: 'Sion' },
      { ...h, commune: 5586 },
      { ...h, cantonal: { ...h.cantonal, children: [{ band: 'under6' }] } },
      { ...h, cantonal: { ...h.cantonal, childcare: [amt(1_000)] } },
    ];
    for (const x of refused) expect(() => rules.computeReturn(x)).toThrow(VsInputError);
    expect(() => rules.computeReturn({ ...h, taxYear: 2025 })).toThrow(/not supported/);
  });

  it('lists the communes by their federal number with their coefficient, cited', () => {
    const table = communesFor(2026);
    const list = rules.communes(2026);
    expect(list).toHaveLength(122);
    expect(list.find((c) => c.slug === 'sion')).toEqual({
      bfs: 6266,
      slug: 'sion',
      name: 'Sion',
      rates: { value: [11_000], source: table.source },
    });
    expect(() => rules.communes(2025)).toThrow(/not supported/);
  });

  it('gives the shared keys and what a salary certificate gives', () => {
    expect(rules.canton).toBe('VS');
    expect(rules.taxYears).toEqual([2026]);
    expect(Object.keys(rules.keys(2026))).toEqual(
      expect.arrayContaining(['salary.gross', 'securities.isin', 'accounts.number', 'vs.living']),
    );
    expect(rules.documents(2026)).toContainEqual({
      kind: 'salary_certificate',
      keys: SALARY_CERTIFICATE_FIELDS_2026,
    });
    expect(rules.documents(2026).map((d) => d.kind)).toEqual(
      expect.arrayContaining(['pillar3a_attestation', 'health_premiums', 'bank_attestation']),
    );
    expect(rules.sourcesIndex).toBe('docs/sources/vs');
  });
});
