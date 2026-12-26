// Thurgau through the canton interface (packages/rules-ch, canton.ts): computeReturn gives exactly
// what the engine gives for the same household, childcare given for the household counts where it can
// be told apart per child, a fact that would change Thurgau's tax and that its engine does not read
// is refused, and the communes are the table's. Synthetic only.
import {
  ATTESTATION_FIELDS_2026,
  BUSINESS_DOCUMENT_FIELDS_2026,
  CAPITAL_FIELDS_2026,
  DOCUMENT_FIELDS_WEALTH_2026,
  homeFields,
  SALARY_CERTIFICATE_FIELDS_2026,
  type HouseholdInput,
} from '@taxpresso/rules-ch';
import { describe, expect, it } from 'vitest';
import {
  communesFor,
  computeReturn,
  FEDERAL_NOTE,
  NOTE,
  rules,
  TgInputError,
  type TgEngineInput,
  type ThurgauCantonal,
} from '../src/index.js';

const chf = (francs: number) => Math.round(francs * 100);
const amt = (francs: number) => ({ value: chf(francs) });

/** The same household as the canton interface takes it: Thurgau's extras under `cantonal`. */
function household(e: TgEngineInput): HouseholdInput<ThurgauCantonal> {
  const { church, sharedCare, children, communeBfs, people, ...shared } = e;
  const old = Object.fromEntries(
    people.filter((p) => p.old !== undefined).map((p) => [p.id, p.old]),
  );
  const cantonal: ThurgauCantonal = {
    ...(church ? { church } : {}),
    ...(sharedCare ? { sharedCare } : {}),
    ...(Object.keys(old).length ? { old } : {}),
    ...(children ? { children: children.map((c) => (c.band ? { band: c.band } : {})) } : {}),
  };
  return {
    ...shared,
    commune: communeBfs,
    people: people.map((p) => {
      const q = { ...p };
      delete q.old;
      return q;
    }),
    ...(children
      ? {
          children: children.map((c) => {
            const q = { ...c };
            delete q.band;
            return q;
          }),
        }
      : {}),
    ...(Object.keys(cantonal).length ? { cantonal } : {}),
  };
}

const HOUSEHOLDS: TgEngineInput[] = [
  {
    taxYear: 2026,
    communeBfs: 4566,
    civilStatus: 'single',
    church: { p1: 'reformed' },
    people: [
      {
        id: 'p1',
        employments: [
          { gross: amt(92_000), socialContributions: amt(5_888), pensionFund: amt(4_600) },
        ],
        commuteMode: { by: 'public_transport' },
        commuteCost: amt(1_200),
        mealDays: 200,
        otherProfessionalCosts: amt(300),
        pillar3a: amt(7_258),
      },
    ],
    household: {
      healthPremiums: amt(4_200),
      savingsInterest: amt(50),
      medicalCosts: amt(4_000),
      donations: amt(1_000),
    },
    movable: [{ owner: 'p1', value: amt(150_000), income: amt(400) }],
  },
  {
    taxYear: 2026,
    communeBfs: 4671,
    civilStatus: 'married',
    church: { p1: 'catholic', p2: 'reformed' },
    people: [
      {
        id: 'p1',
        employments: [
          {
            gross: amt(130_000),
            socialContributions: amt(8_320),
            pensionFund: amt(9_100),
            canteen: true,
          },
        ],
        commuteMode: { by: 'car', transitUsable: false, kmOneWay: 15, days: 220 },
        mealDays: 200,
        pillar3a: amt(7_258),
        pillar3aCatchUp: amt(3_000),
      },
      {
        id: 'p2',
        employments: [
          { gross: amt(60_000), socialContributions: amt(3_840), pensionFund: amt(2_700) },
          { gross: amt(6_000), side: true },
        ],
        commuteMode: { by: 'public_transport' },
        commuteCost: amt(1_100),
        pillar3a: amt(7_258),
        trainingCosts: amt(2_574),
      },
    ],
    children: [
      { custody: 'full', band: 'under16', under14: true, childcare: amt(18_000) },
      { custody: 'full', band: 'minor_training', under14: false },
      { custody: 'full', band: 'training_20', under14: false, livesWithYou: false },
    ],
    household: {
      healthPremiums: amt(11_000),
      debtInterest: amt(2_000),
      debts: amt(30_000),
      politicalParty: amt(500),
      alimonyPaid: amt(4_000),
    },
    movable: [
      { owner: 'household', value: amt(450_000), income: amt(1_000) },
      { owner: 'child0', value: amt(3_000), income: amt(5) },
    ],
  },
  {
    taxYear: 2026,
    communeBfs: 4946,
    civilStatus: 'divorced',
    people: [
      {
        id: 'p1',
        employments: [
          { gross: amt(75_000), socialContributions: amt(4_800), pensionFund: amt(3_750) },
        ],
        commuteMode: { by: 'bike' },
        pillar3a: amt(5_070),
        alimonyReceived: amt(6_000),
        replacementIncome: amt(2_000),
      },
    ],
    children: [{ custody: 'full', band: 'under16', childcare: amt(4_000) }],
    household: {
      childSupportReceived: amt(9_600),
      healthPremiums: amt(5_600),
      healthSubsidy: amt(1_200),
    },
    movable: [{ owner: 'p1', value: amt(20_000), income: amt(20) }],
  },
  {
    taxYear: 2026,
    communeBfs: 4864,
    civilStatus: 'married',
    church: { p1: 'catholic', p2: 'none' },
    people: [
      {
        id: 'p1',
        pensionAvs: amt(24_000),
        pensionOccupational: amt(4_000),
        pensionOther: amt(1_000),
        old: true,
      },
      { id: 'p2', pensionAvs: amt(20_000), old: true },
    ],
    household: {
      healthPremiums: amt(9_200),
      lifeInsurancePremiums: amt(1_000),
      bankFees: amt(800),
      medicalCosts: amt(4_500),
      donations: amt(300),
      cash: amt(5_000),
      lifeInsuranceValue: amt(80_000),
      vehicles: amt(12_000),
      otherAssets: amt(3_000),
      otherIncome: amt(500),
    },
    movable: [{ owner: 'p1', value: amt(400_000), income: amt(3_000) }],
  },
  {
    taxYear: 2026,
    communeBfs: 4401,
    civilStatus: 'divorced',
    childSupport: 'none',
    sharedCare: 'apart_more',
    ifdParentalScale: false,
    church: { p1: 'catholic' },
    people: [
      {
        id: 'p1',
        employments: [
          { gross: amt(58_000), socialContributions: amt(3_712), pensionFund: amt(2_320) },
        ],
        commuteMode: { by: 'public_transport' },
        commuteCost: amt(800),
        mealDays: 100,
        pillar3a: amt(3_068),
        unemploymentBenefits: amt(1_500),
      },
    ],
    children: [{ custody: 'shared', band: 'under16', under14: true, childcare: amt(9_000) }],
    household: { healthPremiums: amt(3_000), childSupportPaid: amt(0) },
    movable: [{ owner: 'p1', value: amt(130_000) }],
  },
];

/** Seeded variations around the households above, so many branches go through both paths. */
function variations(n: number): TgEngineInput[] {
  let seed = 20_261_226;
  const r = () => (seed = (seed * 1_103_515_245 + 12_345) % 2 ** 31) / 2 ** 31;
  const pick = <T>(xs: readonly T[]): T => xs[Math.floor(r() * xs.length)]!;
  const numbers = communesFor(2026).value.map((c) => c.bfs);
  const confessions = ['catholic', 'reformed', 'none'] as const;
  return Array.from({ length: n }, (_, i) => {
    const base = HOUSEHOLDS[i % HOUSEHOLDS.length]!;
    return {
      ...base,
      communeBfs: pick(numbers),
      ...(base.church || r() < 0.3
        ? {
            church: {
              p1: pick(confessions),
              ...(base.civilStatus === 'married' ? { p2: pick(confessions) } : {}),
            },
          }
        : {}),
      ...(base.childSupport === 'none' && r() < 0.5
        ? {
            childSupport: pick(['pays', 'receives', 'none'] as const),
            sharedCare: pick([
              'together_more',
              'together_less',
              'apart_more',
              'apart_less',
            ] as const),
          }
        : {}),
      people: base.people.map((p) => ({
        ...p,
        ...(r() < 0.5 ? { pillar3a: amt(Math.floor(r() * 40_000)) } : {}),
        ...(r() < 0.3 ? { trainingCosts: amt(Math.floor(r() * 20_000)) } : {}),
        ...(r() < 0.2
          ? {
              commuteMode: {
                by: pick(['car', 'motorbike'] as const),
                transitUsable: false,
                kmOneWay: 30,
                days: 230,
              },
            }
          : {}),
      })),
      household: {
        ...base.household,
        ...(r() < 0.5 ? { medicalCosts: amt(Math.floor(r() * 20_000)) } : {}),
        ...(r() < 0.5 ? { donations: amt(Math.floor(r() * 30_000)) } : {}),
        ...(r() < 0.3 ? { politicalParty: amt(Math.floor(r() * 25_000)) } : {}),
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

describe('Thurgau through the canton interface', () => {
  it('gives exactly what the engine gives', () => {
    for (const e of [...HOUSEHOLDS, ...variations(300)]) {
      expect(rules.computeReturn(household(e))).toEqual(computeReturn(e));
    }
  });

  it('computes the cantonal, communal and federal tax of each household', () => {
    for (const e of HOUSEHOLDS) {
      const r = rules.computeReturn(household(e));
      expect(r.icc).not.toBeNull();
      // A child who does not live with you is not supported yet for the federal tax (fail closed).
      if (e.children?.some((c) => c.livesWithYou === false)) {
        expect([r.unsupported, r.ifd, r.total]).toEqual([[FEDERAL_NOTE.elsewhere], null, null]);
        continue;
      }
      expect(r.unsupported).toEqual([]);
      expect(r.total).toBe(r.icc!.taxes.total.amount + r.ifd!.tax.amount);
    }
  });

  it('takes childcare given for the household where it can be told apart per child', () => {
    const h = household(HOUSEHOLDS[0]!);
    const kid = { custody: 'full' as const, under14: true };
    const of = (r: ReturnType<typeof rules.computeReturn>) =>
      r.icc?.items.find((i) => i.code === 'drittbetreuung')?.amount;
    const one: HouseholdInput<ThurgauCantonal> = {
      ...h,
      children: [kid],
      cantonal: { ...h.cantonal, children: [{ band: 'under16' }] },
    };
    // One child under 14: its childcare, as if given for it.
    const r = rules.computeReturn({ ...one, household: { ...h.household, childcare: amt(8_000) } });
    expect(r).toEqual(
      rules.computeReturn({ ...one, children: [{ ...kid, childcare: amt(8_000) }] }),
    );
    expect(of(r)).toBe(-chf(6_000));
    // Two, within one child's limit: any split gives the same.
    const two: HouseholdInput<ThurgauCantonal> = {
      ...h,
      children: [kid, kid],
      cantonal: { ...h.cantonal, children: [{ band: 'under16' }, { band: 'under16' }] },
    };
    const care = (francs: number) => ({ ...h.household, childcare: amt(francs) });
    expect(of(rules.computeReturn({ ...two, household: care(10_000) }))).toBe(-chf(7_500));
    // Above it, the split decides: not computed until it is given per child.
    const split = rules.computeReturn({ ...two, household: care(30_000) });
    expect([split.icc, split.unsupported]).toEqual([null, [NOTE.childcareSplit]]);
    const each = rules.computeReturn({
      ...two,
      household: care(30_000),
      cantonal: { ...two.cantonal, childcare: [amt(20_000), amt(10_000)] },
    });
    expect(of(each)).toBe(-chf(10_100 + 7_500));
    // No child who can have it: not counted, and said so.
    const none = rules.computeReturn({ ...h, household: care(5_000) });
    expect(none.notCounted).toContainEqual(NOTE.childcareNoChild);
    expect(of(none)).toBeUndefined();
  });

  it('leaves aside the facts that do not change Thurgau’s tax', () => {
    const e = HOUSEHOLDS[0]!;
    const h = household(e);
    const p1 = h.people[0]!;
    expect(
      rules.computeReturn({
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
      }),
    ).toEqual(computeReturn(e));
  });

  it('refuses a fact Thurgau does not read, a commune by name and an unknown commune', () => {
    const h = household(HOUSEHOLDS[0]!);
    const refused: HouseholdInput<ThurgauCantonal>[] = [
      { ...h, cantonal: { ...h.cantonal, childcare: [amt(1_000)] } },
      {
        ...h,
        children: [{ custody: 'full', childcare: amt(1_000) }],
        cantonal: { ...h.cantonal, children: [{ band: 'under16' }] },
        household: { childcare: amt(5_000) },
      },
      { ...h, movable: [{ owner: 'someone', value: amt(1_000) }] as never },
      { ...h, commune: 261 },
      { ...h, commune: 'frauenfeld' },
      { ...h, cantonal: { children: [{ band: 'under16' }] } },
    ];
    for (const x of refused) expect(() => rules.computeReturn(x)).toThrow(TgInputError);
    expect(() => rules.computeReturn({ ...h, taxYear: 2025 })).toThrow(/not supported/);
  });

  it('lists the communes with their number and multiplier, cited', () => {
    const communes = rules.communes(2026);
    expect(communes).toHaveLength(80);
    expect(new Set(communes.map((c) => c.slug)).size).toBe(80);
    expect(communes.find((c) => c.slug === 'frauenfeld')).toEqual({
      bfs: 4566,
      slug: 'frauenfeld',
      name: 'Frauenfeld',
      rates: { value: [14_200], source: communesFor(2026).source },
    });
    expect(() => rules.communes(2027)).toThrow(/not supported/);
  });

  it('gives the shared keys, its own and what each document gives', () => {
    expect([rules.canton, rules.taxYears, rules.sourcesIndex]).toEqual([
      'TG',
      [2026],
      'docs/sources/tg',
    ]);
    expect(Object.keys(rules.keys(2026))).toEqual(
      expect.arrayContaining([
        'salary.gross',
        'securities.isin',
        'profile.commune',
        'tg.child_band',
        'tg.shared_children',
        'tg.church',
        'tg.old_age',
      ]),
    );
    expect(rules.documents(2026)).toEqual(
      Object.entries({
        salary_certificate: SALARY_CERTIFICATE_FIELDS_2026,
        ...ATTESTATION_FIELDS_2026,
        ...DOCUMENT_FIELDS_WEALTH_2026,
        ...homeFields(false),
        ...BUSINESS_DOCUMENT_FIELDS_2026,
        ...CAPITAL_FIELDS_2026,
      }).map(([kind, keys]) => ({ kind, keys })),
    );
  });
});
