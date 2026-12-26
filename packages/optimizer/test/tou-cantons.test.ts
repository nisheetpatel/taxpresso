// The ordinary assessment after tax at source in a canton other than Geneva: the shared comparison
// on a made-up law and a made-up tax (10 % of the net, so that the sums can be read). The real
// cantons are in extension/test/source-tax-cantons.test.ts. Synthetic people only.
import { describe, expect, it } from 'vitest';
import type { SourceTaxLaw } from '@taxpresso/rules-ch';
import { type CantonPlan, type HouseholdInput, type TouInput, touPlan } from '../src/index.js';

const CHF = (n: number) => n * 100;
const words = { en: 'x', fr: 'x', de: 'x', it: 'x' };
const facts = new Proxy({}, { get: (_, k) => `made-up ${String(k)}` }) as SourceTaxLaw['facts'];

const law: SourceTaxLaw = {
  canton: 'ZH',
  taxYear: 2026,
  model: { value: 'month', source: 'made-up' },
  tariffFile: 'made-up',
  church: { kind: 'none', source: 'made-up' },
  names: { tax: 'Quellensteuer', assessment: 'Veranlagung', short: 'NOV' },
  gross: { value: CHF(120_000), source: 'made-up gross' },
  otherIncome: { kind: 'at_least', centimes: CHF(3_000), source: 'made-up income' },
  wealth: { kind: 'at_least', centimes: CHF(80_000), source: 'made-up wealth' },
  request: { how: words, url: 'https://www.zh.ch/', label: words, source: 'made-up' },
  compulsory: { how: words, source: 'made-up' },
  notes: [],
  facts,
};

/** 10 % of salary and benefits, less the deductions. */
const plan: CantonPlan = {
  computeReturn: (h) => {
    const sum = h.people.reduce(
      (n, p) =>
        n +
        (p.employments?.reduce((m, e) => m + e.gross.value, 0) ?? 0) +
        (p.replacementIncome?.value ?? 0) -
        (p.pillar3a?.value ?? 0) -
        (p.pensionBuyIn?.value ?? 0),
      0,
    );
    return { made: Math.round(sum / 10) } as never;
  },
  incomeTax: (r) => {
    const n = (r as unknown as { made: number }).made;
    return { cantonalCentimes: n, federalCentimes: 0, totalCentimes: n };
  },
  defaultCommune: 261,
  sources: () => ['made-up tariff'],
  assumptions: { preview: 'zh_preview', communeDefault: 'zh_commune_default' },
  catchUp: { field: 'pillar3a' },
};

const household: HouseholdInput = {
  canton: 'ZH',
  other: { plan },
  couple: false,
  children: 0,
  people: [{ person: 'p1', hasPensionFund: true, paidCentimes: 0, netCentimes: CHF(70_000) }],
};
const input = (over: Partial<TouInput> = {}): TouInput => ({
  taxYear: 2026,
  today: '2026-11-16',
  household,
  people: [
    {
      person: 'p1',
      taxedAtSource: true,
      tou: 'no',
      grossCentimes: CHF(80_000),
      working: true,
      withheld: { centimes: CHF(8_000), from: 'tariff', tariff: 'A0N' },
    },
  ],
  otherIncome: false,
  taxableWealth: false,
  deductions: [{ person: 'p1', kind: 'pillar3a', centimes: CHF(5_000) }],
  ...over,
});

describe('the comparison on a canton’s law', () => {
  it('compares the tax withheld with the canton’s ordinary tax, and cites the canton', () => {
    const r = touPlan(input(), law);
    expect(r.mode).toBe('choice');
    expect(r.ordinary?.totalCentimes).toBe(CHF(6_500));
    expect(r.differenceCentimes).toBe(CHF(1_500));
    expect(r.deadline).toBe('2027-03-31');
    expect(r.reasons.map((x) => [x.id, x.status, x.source])).toEqual([
      ['gross', 'no', 'made-up gross'],
      ['other_income', 'no', 'made-up income'],
      ['taxable_wealth', 'no', 'made-up wealth'],
      ['previous_tou', 'no', 'made-up previousTou'],
    ]);
    expect(r.facts.irrevocable).toBe('made-up irrevocable');
    expect(r.sources).toContain('made-up tariff');
    expect(JSON.stringify(r)).not.toContain('ge-');
    expect(r.thresholds).toEqual({ grossCentimes: CHF(120_000) });
    expect(r.assumptions).toEqual(
      expect.arrayContaining(['income_tax_only', 'withheld_from_tariff']),
    );
    expect(r.open).toBeUndefined();
  });

  it('gives no verdict while how the pay came is open, only what is known', () => {
    const p = input().people[0]!;
    const pay = (withheld: Partial<NonNullable<typeof p.withheld>>) =>
      touPlan(input({ people: [{ ...p, withheld: { ...p.withheld!, ...withheld } }] }), law);
    // The ordinary tax is 6,500. With the same pay each month 6,400 was withheld, with a 13th 6,700.
    const r = pay({ centimes: CHF(6_400), open: ['extra_pay'], highCentimes: CHF(6_700) });
    expect(r.differenceCentimes).toBeUndefined();
    expect(r.open).toEqual({
      needs: ['extra_pay'],
      lowCentimes: CHF(-100),
      highCentimes: CHF(200),
    });
    expect(r.assumptions).toContain('same_pay_each_month');
    // Months unknown: at least what twelve equal months give, and no upper end.
    const months = pay({ open: ['months'] });
    expect(months.open).toEqual({ needs: ['months'], lowCentimes: CHF(1_500) });
    // The figure shown needn't be the least: a bonus in part of a year lowers the year's rate.
    const bonus = pay({ open: ['bonus'], lowCentimes: CHF(6_000), highCentimes: CHF(8_000) });
    expect(bonus.withheld?.totalCentimes).toBe(CHF(8_000));
    expect(bonus.open).toEqual({
      needs: ['bonus'],
      lowCentimes: CHF(-500),
      highCentimes: CHF(1_500),
    });
    // Both ends the same: nothing is open.
    const same = pay({ open: ['extra_pay'], highCentimes: CHF(8_000) });
    expect(same.open).toBeUndefined();
    expect(same.differenceCentimes).toBe(CHF(1_500));
  });

  it('is compulsory from the gross limit, per spouse, and from the canton’s other cases', () => {
    const p = input().people[0]!;
    expect(touPlan(input({ people: [{ ...p, grossCentimes: CHF(120_000) }] }), law).mode).toBe(
      'compulsory',
    );
    expect(touPlan(input({ otherIncome: true }), law).mode).toBe('compulsory');
    expect(touPlan(input({ taxableWealth: true }), law).mode).toBe('compulsory');
    expect(touPlan(input({ taxableWealth: undefined }), law).mode).toBe('unknown');
    expect(touPlan(input({ people: [{ ...p, tou: 'already' }] }), law).mode).toBe('in_place');
  });

  it('leaves it to the tax office where the canton publishes no amount', () => {
    const open: SourceTaxLaw = {
      ...law,
      otherIncome: { kind: 'not_published', source: 'made-up' },
      wealth: { kind: 'not_published', source: 'made-up' },
    };
    expect(touPlan(input({ otherIncome: true }), open).mode).toBe('check');
    expect(touPlan(input({ taxableWealth: true }), open).mode).toBe('check');
    expect(touPlan(input(), open).mode).toBe('choice');
  });

  const status = (over: Partial<TouInput>, l: SourceTaxLaw = law) => {
    const r = touPlan(input(over), l);
    const of = (id: string) => {
      const x = r.reasons.find((y) => y.id === id)!;
      return x.why ? `${x.status}:${x.why}` : x.status;
    };
    return { mode: r.mode, other: of('other_income'), wealth: of('taxable_wealth'), of };
  };
  const any: SourceTaxLaw = { ...law, otherIncome: { kind: 'any', source: 'made-up' } };
  const open: SourceTaxLaw = {
    ...law,
    otherIncome: { kind: 'not_published', source: 'made-up' },
    wealth: { kind: 'not_published', source: 'made-up' },
  };

  it('counts a property’s rental value or rent, whatever the answer on other income', () => {
    const home = (incomeCentimes?: number) => ({
      property: incomeCentimes === undefined ? {} : { incomeCentimes },
    });
    expect(status(home(CHF(18_000)))).toMatchObject({ mode: 'compulsory', other: 'yes' });
    expect(status(home(CHF(2_999)))).toMatchObject({ mode: 'choice', other: 'no' });
    // The value isn't known yet: to check, never a choice.
    expect(status(home())).toMatchObject({ mode: 'check', other: 'check:home_value' });
    expect(status({ ...home(), otherIncome: true })).toMatchObject({ other: 'yes' });
    // Any amount counts: owning is enough. No amount published: the tax office says.
    expect(status(home(), any)).toMatchObject({ mode: 'compulsory', other: 'yes' });
    expect(status(home(CHF(18_000)), open)).toMatchObject({
      mode: 'check',
      other: 'check:not_published',
    });
  });

  it('gives no comparison without the home, and leaves a home abroad to the tax office', () => {
    const r = touPlan(input({ property: {} }), law);
    expect(r.problem).toBe('property_not_counted');
    expect(r.ordinary).toBeUndefined();
    expect(touPlan(input({ property: { incomeCentimes: CHF(500) } }), law).ordinary).toBeDefined();
    const abroad = { property: { abroad: true as const } };
    expect(status(abroad)).toMatchObject({ mode: 'check', other: 'check:home_abroad' });
    expect(status(abroad, any)).toMatchObject({ mode: 'check', other: 'check:home_abroad' });
    // A canton that says a property abroad counts too.
    const counts: SourceTaxLaw = {
      ...law,
      otherIncome: { kind: 'any', abroad: 'counts', source: 'made-up' },
    };
    expect(status(abroad, counts)).toMatchObject({ mode: 'compulsory', other: 'yes' });
  });

  it('counts a property’s value after its mortgage as wealth', () => {
    const net = (n: number) => ({ property: { incomeCentimes: 0, netCentimes: CHF(n) } });
    const free: SourceTaxLaw = {
      ...law,
      wealth: {
        kind: 'above',
        centimes: CHF(130_000),
        coupleCentimes: CHF(260_000),
        perChildCentimes: CHF(16_000),
        basis: 'net',
        source: 'made-up',
      },
    };
    // The tax-free amount: above it there is a taxable wealth.
    expect(status(net(200_000), free)).toMatchObject({ mode: 'compulsory', wealth: 'yes' });
    expect(status(net(130_000), free)).toMatchObject({ mode: 'choice', wealth: 'no' });
    const child = { ...household, children: 1, custody: 'with_household' as const };
    expect(status({ ...net(140_000), household: child }, free).wealth).toBe('no');
    // An amount of taxable wealth: allowances may still bring it below, so it is to check.
    expect(status(net(80_000))).toMatchObject({ mode: 'check', wealth: 'check:property_wealth' });
    expect(status(net(79_999)).wealth).toBe('no');
  });

  it('never calls it a choice for someone self-employed', () => {
    const p = input().people[0]!;
    const own = { people: [{ ...p, selfEmployed: true }] };
    expect(status(own)).toMatchObject({ mode: 'check', other: 'check:own_work' });
    expect(status(own, any)).toMatchObject({ mode: 'compulsory', other: 'yes' });
    // Its profit, once known, is enough on its own.
    const earning = (n: number) => ({
      people: [{ ...p, selfEmployed: true, ownWorkCentimes: CHF(n) }],
    });
    expect(status(earning(3_000)).other).toBe('yes');
    expect(status(earning(2_999)).other).toBe('check:own_work');
    expect(status(own, open)).toMatchObject({ mode: 'check', other: 'check:not_published' });
    const zurich = { ...law, selfEmployment: { value: 'any', source: 'made-up' } } as const;
    expect(status(own, zurich)).toMatchObject({ mode: 'compulsory', other: 'yes' });
  });

  it('is compulsory for whoever is back at source after an ordinary assessment', () => {
    expect(status({ backToSource: 'yes' })).toMatchObject({ mode: 'compulsory' });
    expect(status({ backToSource: 'yes' }).of('back_to_source')).toBe('yes');
    // The question is still open: no choice yet.
    expect(status({ backToSource: 'unknown' })).toMatchObject({ mode: 'unknown' });
    expect(touPlan(input(), law).reasons.map((x) => x.id)).not.toContain('back_to_source');
  });

  it('doesn’t count a bonus over a whole year: to check while the pay isn’t split', () => {
    const p = { ...input().people[0]!, grossCentimes: undefined };
    const gross = (atLeast: number, atMost: number) => ({
      people: [{ ...p, grossAtLeastCentimes: CHF(atLeast), grossAtMostCentimes: CHF(atMost) }],
    });
    expect(status(gross(52_000, 124_800)).of('gross')).toBe('check:one_off');
    expect(status(gross(52_000, 124_800)).mode).toBe('check');
    expect(status(gross(52_000, 119_999)).of('gross')).toBe('no');
    expect(status(gross(120_000, 288_000)).of('gross')).toBe('yes');
  });

  it('says the deadline is the day of the notice, for someone who leaves', () => {
    const r = touPlan(
      input({ deadline: { date: '2026-11-30', source: 'made-up', onDeparture: true } }),
      law,
    );
    expect(r.deadlineOn).toBe('departure');
    expect(touPlan(input(), law).deadlineOn).toBeUndefined();
  });

  it('doesn’t take Geneva’s spouse without activity for a case of the canton', () => {
    const p = input().people[0]!;
    const couple = input({
      household: {
        ...household,
        couple: true,
        people: [...household.people, { person: 'p2', hasPensionFund: false, paidCentimes: 0 }],
      },
      people: [p, { person: 'p2', taxedAtSource: false, working: false }],
    });
    expect(touPlan(couple, law).mode).toBe('choice');
  });

  it('counts benefits an insurance pays itself in the ordinary tax', () => {
    const [p] = household.people;
    const r = touPlan(
      input({
        household: { ...household, people: [{ ...p!, replacementCentimes: CHF(10_000) }] },
      }),
      law,
    );
    expect(r.ordinary?.totalCentimes).toBe(CHF(7_500));
  });

  // The tax withheld with church tax (the letter Y) against an ordinary tax the canton's engine
  // computes without it (Basel-Stadt; a church whose rate the documents don't give): said, so that
  // "back" isn't read as more than it is.
  it('says when church tax is withheld but isn’t in the ordinary tax', () => {
    const churchPlan = (rate: number): CantonPlan => ({
      ...plan,
      computeReturn: (h) => {
        const r = plan.computeReturn(h) as unknown as { made: number };
        const paid = (h.cantonal as { church?: string } | undefined)?.church ? rate : 0;
        return { made: r.made + paid } as never;
      },
    });
    const withChurch = (rate: number, church?: string): HouseholdInput => ({
      ...household,
      other: { plan: churchPlan(rate), known: { cantonal: { ...(church ? { church } : {}) } } },
    });
    const said = (over: Partial<TouInput>) => touPlan(input(over), law).assumptions;
    const missing = 'church_tax_left_out';
    expect(said({ household: withChurch(0, 'reformed'), churchAtSource: true })).toContain(missing);
    expect(
      said({ household: withChurch(CHF(300), 'reformed'), churchAtSource: true }),
    ).not.toContain(missing);
    // The church question isn't answered: the tax withheld may include it, the ordinary tax doesn't.
    expect(said({ household: withChurch(CHF(300)), churchAtSource: true })).toContain(missing);
    expect(said({ household: withChurch(0, 'none') })).not.toContain(missing);
  });

  it('refuses a year the law isn’t for', () => {
    expect(() => touPlan(input({ taxYear: 2025 }), law)).toThrow(/No law/);
  });
});
