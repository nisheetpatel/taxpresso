// A year of arrival from abroad or of departure abroad in Lucerne (src/part-year.ts): the worked
// example of the Steuerbuch (lu-2026-deductions-steuerbuch-band1 p. 219, without its home and
// support deduction, which Taxpresso doesn't cover), then taxes worked out by hand from the
// official rate table. Synthetic people only.
import type { HouseholdInput } from '@taxpresso/rules-ch';
import { describe, expect, it } from 'vitest';
import { rules, type LucerneCantonal } from '../src/index.js';

const chf = (francs: number) => Math.round(francs * 100);
const amt = (francs: number) => ({ value: chf(francs) });
type Input = HouseholdInput<LucerneCantonal>;

/** Net pay of `net`, with pension fund contributions. */
const job = (net: number) => ({
  gross: amt(net * 1.1),
  socialContributions: amt(net * 0.07),
  pensionFund: amt(net * 0.03),
});

describe('Steuerbuch p. 219: arriving alone on 1 May', () => {
  const input: Input = {
    taxYear: 2026,
    commune: 'Luzern',
    civilStatus: 'single',
    people: [
      {
        id: 'p1',
        employments: [job(40_000)],
        commuteMode: { by: 'public_transport' },
        commuteCost: amt(1_000),
      },
    ],
    household: { healthPremiums: amt(3_000) },
    movable: [{ owner: 'p1', value: amt(0), income: amt(2_000) }],
    period: { kind: 'arrival', date: '2026-05-01' },
  };
  const r = rules.computeReturn(input);
  const amount = (code: string) => r.icc!.items.find((i) => i.code === code)?.amount;

  it('its lines: travel 1,000, flat costs 1,333, insurance 1,733 of 2,600', () => {
    expect(r.unsupported).toEqual([]);
    expect(amount('100')).toBe(chf(40_000));
    expect(amount('WV4')).toBe(chf(2_000));
    expect(amount('208t')).toBe(chf(-1_000));
    expect(amount('220')).toBe(chf(-1_333));
    expect(amount('270')).toBe(chf(-1_733));
    expect(r.icc!.taxableIncome.amount).toBe(chf(42_000 - 1_000 - 1_333 - 1_733));
  });

  it('for the rate: 60,000 and 2,000, less 1,500, 2,000 and 2,600', () => {
    expect(r.partYear!.icc!.rateTotal.amount).toBe(chf(62_000 - 1_500 - 2_000 - 2_600));
  });

  it('the tax, by hand', () => {
    // lu-2026-tariff-berechnungstabelle-einkommen: 55,900 pays 1,953.50, 3.49463 %; 37,900 x
    // 3.49463 % = 1,324.46 a unit; the state and Luzern 1.45 units each: 1,920.47; Personalsteuer 50.
    const x = r.icc!.taxes;
    expect(x.incomePerUnit.amount).toBe(chf(1_324.46));
    expect(x.cantonal.amount).toBe(chf(1_920.47));
    expect(x.communal.amount).toBe(chf(1_920.47));
    expect(x.personal.amount).toBe(chf(50));
    expect(x.total.amount).toBe(chf(2 * 1_920.47 + 50));
  });

  it('taxes wealth for the days: 237,000 at 0.75 per mille, 177.75, for 240 days: 118.50', () => {
    const rich = rules.computeReturn({
      ...input,
      movable: [{ owner: 'p1', value: amt(300_000), income: amt(2_000) }],
    });
    expect(rich.icc!.taxes.wealthPerUnit.amount).toBe(chf(118.5));
    // The flat costs of keeping securities, 0.3 % a year: 900, 600 for the days.
    expect(rich.icc!.items.find((i) => i.code === 'WV6')?.amount).toBe(chf(-600));
  });

  it('the flat work costs go by whole months, rounded up (p. 106)', () => {
    // From 16 April: 8.5 months, 9 of 12: 2,000 x 9 / 12.
    const mid = rules.computeReturn({ ...input, period: { kind: 'arrival', date: '2026-04-16' } });
    expect(mid.icc!.items.find((i) => i.code === '220')?.amount).toBe(chf(-1_500));
  });

  it('a year from 1 January is a full year', () => {
    const whole = { ...input };
    delete whole.period;
    expect(
      rules.computeReturn({ ...whole, period: { kind: 'arrival', date: '2026-01-01' } }),
    ).toEqual(rules.computeReturn(whole));
  });
});

describe('a couple with a child, leaving on 30 June 2026', () => {
  const r = rules.computeReturn({
    taxYear: 2026,
    commune: 'Luzern',
    civilStatus: 'married',
    children: [{ custody: 'full', livesWithYou: true, under14: true }],
    people: [
      { id: 'p1', employments: [job(21_600)] },
      { id: 'p2', employments: [job(7_200)] },
    ],
    cantonal: { children: [{ livesWithYou: true, under14: true }] },
    period: { kind: 'departure', date: '2026-06-30' },
  });
  const amount = (code: string) => r.icc!.items.find((i) => i.code === code)?.amount;

  it('halves the deductions; the degressive one is the year’s, in proportion', () => {
    // The year: 57,600 - 2 x 2,000 - 5,000 (both earn) = 48,600: 14 % of 80,700 - 48,600 = 4,494.
    expect(amount('326')).toBe(chf(-2_500));
    expect(amount('340')).toBe(chf(-2_247));
    expect(amount('350')).toBe(chf(-4_050));
    expect(amount('353')).toBe(chf(-1_000));
    // 28,800 - 2,000 - 2,500 - 2,247 - 4,050 - 1,000; the year 48,600 - 4,494 - 8,100 - 2,000.
    expect(r.icc!.taxableIncome.amount).toBe(chf(17_003));
    expect(r.partYear!.icc!.rateTotal.amount).toBe(chf(34_006));
    // 34,000 with the family tariff: 343.00, 1.00882 %; 17,000 x 1.00882 % = 171.50.
    expect(r.icc!.taxes.incomePerUnit.amount).toBe(chf(171.5));
  });

  it('no Personalsteuer: they aren’t taxable in the canton at the end of the year (§ 230)', () => {
    expect(r.icc!.taxes.personal.amount).toBe(0);
    expect(r.assumptions.some((t) => t.en.includes('Personalsteuer'))).toBe(false);
  });
});
