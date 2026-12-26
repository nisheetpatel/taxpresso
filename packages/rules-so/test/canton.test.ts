// Solothurn through the canton interface (packages/rules-ch, canton.ts): computeReturn gives exactly
// what the engine gives for the same household, a fact that would change Solothurn's tax and that
// its engine does not read is refused, and the ledger's answers reach the engine. Synthetic only.
import type { Fact, FactValue, Owner } from '@taxpresso/ledger';
import { SALARY_CERTIFICATE_FIELDS_2026, type HouseholdInput } from '@taxpresso/rules-ch';
import { describe, expect, it } from 'vitest';
import {
  computeReturn,
  rules,
  SoInputError,
  solothurnInputFromFacts,
  type SoEngineInput,
  type SolothurnCantonal,
} from '../src/index.js';

const amt = (francs: number) => ({ value: Math.round(francs * 100) });

const ENGINE: SoEngineInput = {
  taxYear: 2026,
  commune: 2581, // Olten
  civilStatus: 'divorced',
  childSupport: 'none',
  mainUpkeep: true,
  ifdParentalScale: true,
  church: { p1: 'reformed', children: ['reformed', 'none'] },
  people: [
    {
      id: 'p1',
      employments: [
        { gross: amt(95_000), socialContributions: amt(6_080), pensionFund: amt(6_000) },
      ],
      commuteMode: { by: 'public_transport' },
      commuteCost: amt(1_200),
      mealDays: 200,
      pillar3a: amt(3_000),
    },
  ],
  children: [
    { custody: 'shared', age: 'under14', childcare: amt(10_000) },
    { custody: 'shared', age: 'under16' },
  ],
  household: { healthPremiums: amt(7_000), vehicles: amt(15_000) },
  movable: [{ owner: 'p1', value: amt(240_000), income: amt(900) }],
};
const HOUSEHOLD: HouseholdInput<SolothurnCantonal> = {
  taxYear: 2026,
  commune: 2581,
  civilStatus: 'divorced',
  childSupport: 'none',
  ifdParentalScale: true,
  people: ENGINE.people,
  children: [{ custody: 'shared' }, { custody: 'shared' }],
  household: ENGINE.household!,
  movable: ENGINE.movable!,
  cantonal: {
    mainUpkeep: true,
    church: { p1: 'reformed', children: ['reformed', 'none'] },
    childAges: ['under14', 'under16'],
    childcare: [amt(10_000), undefined],
  },
};

describe('Solothurn through the canton interface', () => {
  it('gives exactly what the engine gives', () => {
    const r = rules.computeReturn(HOUSEHOLD);
    expect(r).toEqual(computeReturn(ENGINE));
    expect(r.unsupported).toEqual([]);
    expect(r.icc!.divisor).toBe(19);
    expect(r.total).toBe(r.icc!.taxes.total.amount + r.ifd!.tax.amount);
  });

  it('refuses a fact Solothurn does not read, and a commune given by its name', () => {
    const rest = { mainUpkeep: true };
    const refused: HouseholdInput<SolothurnCantonal>[] = [
      { ...HOUSEHOLD, movable: [{ owner: 'someone', value: amt(1_000) }] as never },
      { ...HOUSEHOLD, cantonal: { ...rest, childAges: ['under14'] } },
      { ...HOUSEHOLD, cantonal: { ...rest, childcare: [amt(1), amt(1), amt(1)] } },
      { ...HOUSEHOLD, commune: 'Olten' },
      { ...HOUSEHOLD, commune: 351 },
    ];
    for (const x of refused) expect(() => rules.computeReturn(x)).toThrow(SoInputError);
    expect(() => rules.computeReturn({ ...HOUSEHOLD, taxYear: 2025 })).toThrow(/not supported/);
  });

  it('gives the shared keys, its own and what each document gives', () => {
    expect(rules.canton).toBe('SO');
    expect(rules.taxYears).toEqual([2026]);
    expect(Object.keys(rules.keys(2026))).toEqual(
      expect.arrayContaining([
        'salary.gross',
        'securities.isin',
        'profile.commune',
        'so.church',
        'so.child_church',
        'so.child_age',
        'so.main_upkeep',
        'so.widowed_recent',
        'so.child_care',
      ]),
    );
    expect(rules.documents(2026)[0]).toEqual({
      kind: 'salary_certificate',
      keys: SALARY_CERTIFICATE_FIELDS_2026,
    });
    expect(rules.sourcesIndex).toBe('docs/sources/so');
  });
});

describe('the ledger read for Solothurn', () => {
  let n = 0;
  const fact = (key: string, value: FactValue, person: Owner = 'household'): Fact => ({
    id: `f_${++n}`,
    key,
    person,
    value,
    status: 'stated',
    taxYear: 2026,
    createdAt: '2027-01-10T10:00:00.000Z',
    source: { method: 'user', via: 'chat' },
  });
  const read = (...facts: Fact[]) =>
    solothurnInputFromFacts(
      2026,
      [
        fact('profile.commune', '2601'),
        fact('profile.income_sources', ['employment'], 'p1'),
        ...facts,
      ],
      [],
    ).input!;

  it('takes the commune by its number and each answer only Solothurn asks', () => {
    const input = read(
      fact('profile.civil_status', 'married'),
      fact('profile.children_count', 2),
      fact('profile.children_custody', 'with_household'),
      fact('so.church', 'catholic', 'p1'),
      fact('so.church', 'none', 'p2'),
      fact('so.child_church', 'catholic', 'child1'),
      fact('so.child_age', 'under14', 'child1'),
      fact('so.child_age', 'under18', 'child2'),
      fact('so.child_care', 400_000, 'child1'),
    );
    expect(input.commune).toBe(2601);
    expect(input.cantonal).toMatchObject({
      childAges: ['under14', 'under18'],
      church: { p1: 'catholic', p2: 'none', children: ['catholic', undefined] },
    });
    expect(input.cantonal!.childcare?.[0]).toMatchObject({ value: 400_000 });
  });

  it('counts no church tax until every adult answered', () => {
    const input = read(
      fact('profile.civil_status', 'married'),
      fact('so.church', 'catholic', 'p1'),
    );
    expect(input.cantonal?.church).toBeUndefined();
  });

  it('reads the widowed person’s answer only for a widowed person', () => {
    const own = (civil: string) =>
      read(fact('profile.civil_status', civil), fact('so.widowed_recent', true)).cantonal
        ?.recentlyWidowed;
    expect(own('widowed')).toBe(true);
    expect(own('single')).toBeUndefined();
  });
});
