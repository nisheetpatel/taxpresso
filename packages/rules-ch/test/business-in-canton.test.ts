// Self-employment in the cantons other than Geneva, the part they share
// (../src/business/in-canton.ts and ledger.ts): where the result, the owner's own contributions, the
// losses of earlier years and the wealth go, what is refused, and how the answers and documents are
// read. The cantons here are made up; each canton's own lines are tested in its package. Dupont is
// made up too.
import type { Fact } from '@taxpresso/ledger';
import { describe, expect, it } from 'vitest';
import {
  addParts,
  amountOf,
  BUSINESS_MISSING,
  BUSINESS_OUTSIDE,
  BUSINESS_REFUSED,
  BUSINESS_SAID,
  businessFromFacts,
  businessItems,
  businessKeys,
  businessOf,
  businessReturn,
  type BusinessInput,
  type HouseholdInput,
  type PersonInput,
  type SelfEmploymentLaw,
  type TaxResult,
} from '../src/index.js';

const words = (x: string) => ({ en: x, fr: x, de: x, it: x });
const chf = (francs: number) => Math.round(francs * 100);
const fr = (francs: number) => ({ value: chf(francs), status: 'stated' as const });

/** Everything inside the result line, the wealth as the equity: Bern's way. */
const INSIDE: SelfEmploymentLaw = {
  name: words('the canton of Modèle'),
  lines: { main: { p1: '100', p2: '101' }, side: { p1: '110', p2: '111' } },
  allowances: { p1: '300', p2: '301' },
  wealth: 'equity',
  sources: { result: 'xx-result p. 1', avs: 'xx-avs p. 1', losses: 'xx-losses p. 1', wealth: 'xx' },
};
/** The contributions and the losses on lines of their own, assets and debts apart. */
const APART: SelfEmploymentLaw = {
  ...INSIDE,
  lines: {
    ...INSIDE.lines,
    avs: { p1: '280', p2: '280' },
    losses: { p1: '290', p2: '290' },
  },
  wealth: 'apart',
};

const ACCOUNTS: BusinessInput = {
  turnover: fr(120_000),
  costsOther: fr(30_000),
  interest: fr(1_000),
  currentAssets: fr(40_000),
  fixedAssets: fr(10_000),
  liabilities: fr(15_000),
  avsYear: fr(8_000),
  avsEarlier: fr(500),
  priorLosses: { cantonal: fr(5_000), federal: fr(6_000) },
};
const person = (business: BusinessInput, more: Partial<PersonInput> = {}): PersonInput => ({
  id: 'p1',
  business,
  ...more,
});
interface Got {
  code: string;
  person: string;
  amount: number;
}
const got = (law: SelfEmploymentLaw, p: PersonInput, tax: 'icc' | 'ifd'): Got[] =>
  businessItems(businessOf(law, p, 2026)!, law.lines, tax, (code, who, _tr, amount) => ({
    code,
    person: who,
    amount,
  }));

describe('the lines of a business', () => {
  it('puts the contributions and the losses inside the result, each tax with its own losses', () => {
    // 120,000 - 31,000 = 89,000; less 8,500 of contributions: 80,500; less the losses.
    expect(got(INSIDE, person(ACCOUNTS), 'icc')).toEqual([
      { code: '100', person: 'p1', amount: chf(75_500) },
    ]);
    expect(got(INSIDE, person(ACCOUNTS), 'ifd')).toEqual([
      { code: '100', person: 'p1', amount: chf(74_500) },
    ]);
  });

  it('gives them lines of their own where the return has them', () => {
    expect(got(APART, person(ACCOUNTS), 'ifd')).toEqual([
      { code: '100', person: 'p1', amount: chf(89_000) },
      { code: '280', person: 'p1', amount: chf(-8_500) },
      { code: '290', person: 'p1', amount: chf(-6_000) },
    ]);
  });

  it('uses the line of a side occupation for someone with a salary too', () => {
    const both = person(ACCOUNTS, { employments: [{ gross: fr(60_000) }] });
    expect(got(INSIDE, both, 'icc')[0]?.code).toBe('110');
    const p2: PersonInput = { id: 'p2', business: ACCOUNTS };
    expect(got(INSIDE, p2, 'icc')[0]?.code).toBe('101');
  });

  it('keeps a loss of the year negative, and earns nothing without accounts', () => {
    const loss = person({ turnover: fr(10_000), costsOther: fr(16_000), avsYear: fr(500) });
    expect(got(INSIDE, loss, 'icc')).toEqual([{ code: '100', person: 'p1', amount: chf(-6_500) }]);
    expect(businessOf(INSIDE, loss, 2026)?.earned).toBe(chf(-6_500));
    // The contributions alone say nothing of the year: no line until the accounts are in.
    const early = businessOf(INSIDE, person({ avsYear: fr(500) }), 2026)!;
    expect(early.known).toBe(false);
    expect(early.earned).toBe(0);
    expect(got(APART, person({ avsYear: fr(500) }), 'icc')).toEqual([]);
  });

  it('takes a rough profit as it is, an estimate after the contributions', () => {
    const f = businessOf(
      INSIDE,
      { id: 'p1', business: { avsYear: fr(500) }, selfEmploymentProfit: fr(60_000) },
      2026,
    )!;
    expect(f.rough).toBe(true);
    expect(f.earned).toBe(chf(60_000));
    expect(
      got(INSIDE, { id: 'p1', business: {}, selfEmploymentProfit: fr(60_000) }, 'ifd'),
    ).toEqual([{ code: '100', person: 'p1', amount: chf(60_000) }]);
    // The accounts win over it.
    expect(
      businessOf(INSIDE, person(ACCOUNTS, { selfEmploymentProfit: fr(1) }), 2026)?.earned,
    ).toBe(chf(80_500));
  });

  it('measures pillar 3a on the result after the contributions, and after the losses where said', () => {
    expect(businessOf(INSIDE, person(ACCOUNTS), 2026)?.for3a('icc').earned).toBe(chf(80_500));
    const law: SelfEmploymentLaw = { ...INSIDE, lossesLower3a: 'xx-3a p. 8' };
    const f = businessOf(law, person(ACCOUNTS), 2026)!;
    expect([f.for3a('icc').earned, f.for3a('ifd').earned]).toEqual([chf(75_500), chf(74_500)]);
    expect([...f.for3a('icc').trace.sources]).toContain('xx-3a p. 8');
    expect(f.for3a('icc').losses).toEqual({ amount: chf(5_000), source: 'xx-3a p. 8' });
    expect(businessOf(INSIDE, person(ACCOUNTS), 2026)!.for3a('icc').losses).toBeUndefined();
  });

  it('gives the wealth as the equity, or the assets and the debts apart', () => {
    const f = businessOf(INSIDE, person(ACCOUNTS), 2026)!;
    expect(f.equity?.amount).toBe(chf(35_000));
    expect(f.assets?.amount).toBe(chf(50_000));
    expect(f.debts?.amount).toBe(chf(-15_000));
    // Two businesses of a couple on one line of the return.
    expect(addParts([f.assets, f.assets])?.amount).toBe(chf(100_000));
    expect(addParts([undefined])).toBeUndefined();
    expect(businessOf(INSIDE, person({ turnover: fr(1) }), 2026)?.equity).toBeUndefined();
  });

  it('reads family allowances paid by the fund apart from the result', () => {
    const f = businessOf(INSIDE, person({ ...ACCOUNTS, familyAllowances: fr(3_600) }), 2026)!;
    expect(f.allowances?.amount).toBe(chf(3_600));
    expect(f.earned).toBe(chf(80_500));
  });
});

const RESULT = {
  taxYear: 2026,
  commune: 'x',
  icc: { netIncome: { amount: chf(50_000) } },
  ifd: {},
  total: 100,
  assumptions: [],
  notCounted: [],
  unsupported: [],
  unverifiedRules: [],
} as unknown as TaxResult;
const household = (people: PersonInput[], taxYear = 2026): HouseholdInput => ({
  taxYear,
  commune: 1,
  civilStatus: 'single',
  people,
});
const run = (input: HouseholdInput, law = INSIDE, result = RESULT) => {
  const seen: HouseholdInput[] = [];
  const r = businessReturn(input, law, (x) => {
    seen.push(x);
    return result;
  });
  return { r, seen };
};

describe('the return of a household with a business', () => {
  it('leaves a household without one alone', () => {
    expect(run(household([{ id: 'p1' }])).r).toBe(RESULT);
  });

  it('computes no tax outside the simple case, and says why', () => {
    const refused = [BUSINESS_OUTSIDE.vat!];
    const { r, seen } = run(household([person({ ...ACCOUNTS, refused })]));
    expect([r.icc, r.ifd, r.total]).toEqual([null, null, null]);
    expect(r.unsupported).toEqual(refused);
    expect(seen[0]?.people[0]).toEqual({ id: 'p1' });
  });

  it('has the rules for 2026 only', () => {
    expect(run(household([person(ACCOUNTS)], 2025)).r.unsupported).toEqual([BUSINESS_REFUSED.year]);
  });

  it('says what it took as given and what is still missing', () => {
    const full = run(household([person(ACCOUNTS)])).r;
    expect(full.assumptions).toContainEqual(BUSINESS_SAID.asGiven);
    expect(full.notCounted).toEqual([]);
    const early = run(household([person({})])).r;
    expect(early.notCounted).toEqual([BUSINESS_SAID.noAccounts]);
    const half = run(household([person({ turnover: fr(50_000) })])).r;
    expect(half.notCounted).toEqual([BUSINESS_SAID.noAvs, BUSINESS_SAID.noBalance]);
    const rough = run(household([{ id: 'p1', selfEmploymentProfit: fr(50_000) }])).r;
    expect(rough.notCounted).toEqual([]);
  });

  it('says which line a business beside a salary is on', () => {
    const p = person(ACCOUNTS, { employments: [{ gross: fr(60_000) }] });
    const said = run(household([p])).r.assumptions.map((x) => x.en);
    expect(said.some((x) => x.includes('line 110') && x.includes('line 100'))).toBe(true);
  });

  it('says so when the two taxes’ losses differ and the line shows one', () => {
    const inside = run(household([person(ACCOUNTS)])).r.assumptions;
    expect(inside).toContainEqual(BUSINESS_SAID.lossesDiffer);
    const apart = run(household([person(ACCOUNTS)]), APART).r.assumptions;
    expect(apart).not.toContainEqual(BUSINESS_SAID.lossesDiffer);
  });

  it('says a loss can be carried when nothing is left to tax', () => {
    const none = { ...RESULT, icc: { netIncome: { amount: chf(-6_000) } } } as unknown as TaxResult;
    const p = person({ turnover: fr(10_000), costsOther: fr(16_000) });
    expect(run(household([p]), INSIDE, none).r.notCounted).toContainEqual(
      BUSINESS_SAID.lossCarried,
    );
  });
});

// ---------------------------------------------------------------------------------------- ledger

let n = 0;
const fact = (key: string, value: unknown, more: Partial<Fact> = {}): Fact =>
  ({
    id: `f${n++}`,
    key,
    person: 'p1',
    value,
    status: 'stated',
    taxYear: 2026,
    ...more,
  }) as unknown as Fact;
const SIMPLE = [
  fact('profile.income_sources', ['self_employment']),
  fact('profile.business_form', 'sole_proprietor'),
  fact('profile.business_year', 'calendar'),
  fact('profile.business_place', 'home_commune'),
  fact('profile.business_special', []),
  fact('profile.business_losses', false),
];
const read = (facts: Fact[]) => businessFromFacts({ facts, people: [{ id: 'p1' }], sum: amountOf });
const but = (key: string, ...more: Fact[]) => [...SIMPLE.filter((f) => f.key !== key), ...more];

describe('a business read from the ledger', () => {
  it('leaves someone without a business alone', () => {
    expect(read([fact('profile.income_sources', ['salary'])]).people).toEqual([{ id: 'p1' }]);
  });

  it('reads the accounts and the contributions', () => {
    const r = read([
      ...SIMPLE,
      fact('business.turnover', chf(90_000), { instance: 'd1' }),
      fact('avs.contributions_year', chf(7_000), { instance: 'd2' }),
      fact('avs.family_allowances', chf(2_400), { instance: 'd2' }),
    ]);
    expect(r.missing).toEqual([]);
    expect(r.people[0]?.business?.turnover?.value).toBe(chf(90_000));
    expect(r.people[0]?.business?.avsYear?.value).toBe(chf(7_000));
    expect(r.people[0]?.business?.familyAllowances?.value).toBe(chf(2_400));
  });

  it('asks while an answer is open, or the losses are said and not given', () => {
    for (const key of [
      'profile.business_form',
      'profile.business_year',
      'profile.business_place',
      'profile.business_special',
      'profile.business_losses',
    ]) {
      expect(read(but(key)).missing).toEqual([BUSINESS_MISSING]);
    }
    const losses = but('profile.business_losses', fact('profile.business_losses', true));
    expect(read(losses).missing).toEqual([BUSINESS_MISSING]);
    const one = [...losses, fact('business.losses_icc', chf(4_000))];
    expect(read(one).missing).toEqual([BUSINESS_MISSING]);
    const both = read([...one, fact('business.losses_ifd', chf(4_500))]);
    expect(both.missing).toEqual([]);
    expect(both.people[0]?.business?.priorLosses?.federal?.value).toBe(chf(4_500));
  });

  it('refuses every answer outside the simple case, whatever else is open', () => {
    const cases: [string, unknown, string][] = [
      ['profile.business_form', 'partnership', 'partnership'],
      ['profile.business_year', 'no_closing', 'no_closing'],
      ['profile.business_year', 'two_closings', 'two_closings'],
      ['profile.business_year', 'stopped', 'stopped'],
      ['profile.business_place', 'other_commune', 'other_commune'],
      ['profile.business_place', 'outside_canton', 'outside_canton'],
      ...(businessKeys({})['profile.business_special']!.values as string[]).map(
        (v): [string, unknown, string] => ['profile.business_special', [v], v],
      ),
    ];
    for (const [key, value, why] of cases) {
      const r = read([fact('profile.income_sources', ['self_employment']), fact(key, value)]);
      expect(r.missing, why).toEqual([]);
      expect(r.people[0]?.business?.refused, why).toEqual([BUSINESS_OUTSIDE[why]]);
    }
  });

  it('asks again for an answer of another canton’s questions', () => {
    const r = read(but('profile.business_place', fact('profile.business_place', 'outside_geneva')));
    expect(r.missing).toEqual([BUSINESS_MISSING]);
  });

  it('refuses someone taxed at source, and a second set of accounts', () => {
    expect(
      read([...SIMPLE, fact('profile.taxed_at_source', true)]).people[0]?.business?.refused,
    ).toEqual([BUSINESS_OUTSIDE.taxed_at_source]);
    const two = [...SIMPLE, fact('business.turnover', 1, { instance: 'd1' })];
    two.push(fact('business.turnover', 1, { instance: 'd2' }));
    expect(read(two).people[0]?.business?.refused).toEqual([BUSINESS_OUTSIDE.several]);
  });

  it('takes the rough profit until the accounts are in', () => {
    const rough = [...SIMPLE, fact('plan.business_profit', chf(70_000))];
    const r = read(rough);
    expect(r.people[0]?.selfEmploymentProfit).toMatchObject({
      value: chf(70_000),
      status: 'estimate',
    });
    expect(r.notes).toHaveLength(1);
    const later = read([...rough, fact('business.turnover', chf(80_000), { instance: 'd1' })]);
    expect(later.people[0]?.selfEmploymentProfit).toBeUndefined();
  });
});
