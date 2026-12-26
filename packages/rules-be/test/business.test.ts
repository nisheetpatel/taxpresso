// Self-employment, the simple case, in Bern (src/business.ts): a business worked out by hand from
// the guide and the law, one beside a salary, a couple with a loss, the wealth tax's maximum, and
// what is refused. No worked example with a business is in the Bern documents. Synthetic people only.
import { BUSINESS_OUTSIDE, BUSINESS_SAID, type HouseholdInput } from '@taxpresso/rules-ch';
import { describe, expect, it } from 'vitest';
import { NOTE, rules, type BernCantonal, type BeTaxResult } from '../src/index.js';

const chf = (francs: number) => Math.round(francs * 100);
const amt = (francs: number) => ({ value: chf(francs) });
type Person = HouseholdInput['people'][number];
type Business = NonNullable<Person['business']>;

const accounts: Business = {
  turnover: amt(140_000),
  costsGoods: amt(12_000),
  costsOther: amt(30_000),
  depreciation: amt(4_000),
  interest: amt(1_000),
  avsYear: amt(8_000),
  avsEarlier: amt(600),
  currentAssets: amt(30_000),
  fixedAssets: amt(12_000),
  liabilities: amt(9_000),
};
const household = (
  person: Partial<Person>,
  more: Partial<HouseholdInput<BernCantonal>> = {},
): HouseholdInput<BernCantonal> => ({
  taxYear: 2026,
  commune: 351,
  civilStatus: 'single',
  people: [{ id: 'p1', ...person }],
  household: { healthPremiums: amt(4_800) },
  movable: [{ owner: 'p1', value: amt(40_000), income: amt(200) }],
  cantonal: { ownHousehold: true },
  ...more,
});
const lines = (r: BeTaxResult, tax: 'icc' | 'ifd' = 'icc') =>
  Object.fromEntries((r[tax]?.items ?? []).map((i) => [`${i.code} ${i.person}`, i.amount / 100]));

describe('a business in the city of Bern, 2026', () => {
  // Revenue 140,000 less charges 47,000 and the own contributions 8,600, staff costs of the
  // business: 84,400. Losses not deducted yet: 5,000 for the canton, 4,000 for the federal tax.
  // Pillar 3a without a pension fund: 20 % of 84,400 = 16,880 of the 20,000 paid.
  // Reineinkommen 84,400 - 5,000 + 200 - 16,880 - 2,450 = 60,270; less the general deduction 5,300
  // and 2,400 for a household of one's own: 52,570. Federal: 84,400 - 4,000 + 200 - 16,880 - 1,800
  // = 61,920. Wealth 40,000 + (42,000 - 9,000) = 73,000.
  const r = rules.computeReturn(
    household({
      business: { ...accounts, priorLosses: { cantonal: amt(5_000), federal: amt(4_000) } },
      pillar3a: amt(20_000),
    }),
  );

  it('the lines of the return', () => {
    expect(r.unsupported).toEqual([]);
    expect(lines(r)).toEqual({
      '9-erfolg p1': 84_400,
      '9-verlust p1': -5_000,
      '3.0-ertrag household': 200,
      'saeule-3a p1': -16_880,
      '4.2 household': -2_450,
      'allgemein household': -5_300,
      'alleinstehend household': -2_400,
    });
    expect(lines(r, 'ifd')).toEqual({
      '9-erfolg p1': 84_400,
      '9-verlust p1': -4_000,
      '3.0-ertrag household': 200,
      'saeule-3a p1': -16_880,
      '4.2 household': -1_800,
    });
    expect(r.icc?.netIncome.amount).toBe(chf(60_270));
    expect(r.icc?.taxableIncome.amount).toBe(chf(52_570));
    expect(r.ifd?.taxableIncome.amount).toBe(chf(61_920));
    // 612 at 58,000, then 39 x 2.97 = 115.83: 727.83, 727.80 to 5 Rappen.
    expect(r.ifd?.tax.amount).toBe(chf(727.8));
    expect(r.icc?.wealth.items.map((i) => [i.code, i.person, i.amount])).toEqual([
      ['3.0-vermoegen', 'household', chf(40_000)],
      ['9-eigenkapital', 'p1', chf(33_000)],
    ]);
    expect(r.icc?.wealth.taxableWealth.amount).toBe(chf(73_000));
  });

  it('cites the guide and the law', () => {
    const cited = (code: string) => r.icc!.items.find((i) => i.code === code)!.sources.join(' ');
    expect(cited('9-erfolg')).toMatch(/be-2025-wegleitung-np-de p\. 56/);
    expect(cited('9-verlust')).toMatch(/Art\. 35/);
    expect(r.unverifiedRules).toContainEqual(BUSINESS_SAID.losses3a);
  });
});

it('a couple, one with a salary and one with a business: 2 % of both, at most the lower', () => {
  const couple = (business: Business) =>
    household(
      {},
      {
        civilStatus: 'married',
        people: [
          { id: 'p1', employments: [{ gross: amt(100_000), pensionFund: amt(6_000) }] },
          { id: 'p2', business, pillar3a: amt(1_000) },
        ],
        children: [{ custody: 'full', livesWithYou: true, under14: true, childcare: amt(5_000) }],
        cantonal: {},
      },
    );
  // 60,000 - 47,000 - 8,600 = 4,400, 3a at most 880: 3,520 is left. 2 % of 94,000 + 4,400 = 1,968.
  const profit = rules.computeReturn(couple({ ...accounts, turnover: amt(60_000) }));
  expect(lines(profit)).toMatchObject({
    '9-erfolg p2': 4_400,
    'saeule-3a p2': -880,
    'zweiverdiener household': -1_968,
  });
  // Federal: the lower income, 3,520, under the minimum of the deduction.
  expect(lines(profit, 'ifd')).toMatchObject({ 'zweiverdiener household': -3_520 });

  // A loss comes off the other's salary; no 3a, nothing for two earners, the childcare counts.
  const loss = rules.computeReturn(couple({ ...accounts, turnover: amt(37_000) }));
  for (const tax of ['icc', 'ifd'] as const) {
    expect(lines(loss, tax)).toMatchObject({
      '9-erfolg p2': -18_600,
      '2.1-betreuung household': -5_000,
    });
    expect(lines(loss, tax)['saeule-3a p2']).toBeUndefined();
    expect(lines(loss, tax)['zweiverdiener household']).toBeUndefined();
  }
});

it('the family allowances the fund paid count as earned income, on the line for allowances', () => {
  const r = rules.computeReturn(
    household({ business: { ...accounts, familyAllowances: amt(2_760) } }),
  );
  expect(lines(r)['2.23-taggelder p1']).toBe(2_760);
  expect(lines(r, 'ifd')['2.23-taggelder p1']).toBe(2_760);
  // "damit diese richtig in die Bemessungsgrundlage [...] des Zweiverdienerabzuges einfliessen"
  // (be-2025-wegleitung-np-de p. 115): 2 % of 94,000 + 84,400 + 2,760 = 3,623.20.
  const two = rules.computeReturn(
    household(
      {},
      {
        civilStatus: 'married',
        people: [
          { id: 'p1', employments: [{ gross: amt(100_000), pensionFund: amt(6_000) }] },
          { id: 'p2', business: { ...accounts, familyAllowances: amt(2_760) } },
        ],
        cantonal: {},
      },
    ),
  );
  expect(lines(two)['zweiverdiener household']).toBe(-3_623);
});

it('is a floor when the wealth tax’s maximum applies and the business has wealth', () => {
  // StG Art. 66 Abs. 2 counts an interest on the business wealth, at the AVS's rate, not given.
  const rich = (business: Business) =>
    rules.computeReturn(
      household(
        { business },
        {
          movable: [{ owner: 'p1', value: amt(3_000_000) }],
          cantonal: { ownHousehold: true, church: { p1: 'none' } },
        },
      ),
    );
  const r = rich(accounts);
  expect(r.icc!.taxes.wealthCap).not.toBeNull();
  expect(r.complete).toBe(false);
  expect(r.floor).toEqual([NOTE.wealthCapBusiness]);
  // Without business wealth there is no such interest.
  const none = { ...accounts };
  delete none.currentAssets;
  delete none.fixedAssets;
  delete none.liabilities;
  expect(rich(none).floor).toBeUndefined();
});

it('refuses what is outside the simple case', () => {
  const r = rules.computeReturn(household({ business: { refused: [BUSINESS_OUTSIDE.farm!] } }));
  expect([r.icc, r.ifd, r.total]).toEqual([null, null, null]);
  expect(r.unsupported).toEqual([BUSINESS_OUTSIDE.farm]);
});
