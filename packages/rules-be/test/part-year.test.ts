// A year of arrival from abroad or of departure abroad in Bern (src/part-year.ts): taxes worked out
// by hand from the law and the official rate tables; Bern's documents give no worked example.
// Synthetic people only.
import type { HouseholdInput } from '@taxpresso/rules-ch';
import { describe, expect, it } from 'vitest';
import { rules, type BernCantonal } from '../src/index.js';

const chf = (francs: number) => Math.round(francs * 100);
const amt = (francs: number) => ({ value: chf(francs) });
/** Bern: canton 2.975, commune 1.54 (2026). */
const BERN = 351;

describe('arriving alone on 1 May 2026, Bern', () => {
  const input = (wealth: number, income: number): HouseholdInput<BernCantonal> => ({
    taxYear: 2026,
    commune: BERN,
    civilStatus: 'single',
    people: [
      {
        id: 'p1',
        employments: [
          { gross: amt(60_000), socialContributions: amt(3_840), pensionFund: amt(3_000) },
        ],
        pillar3a: amt(7_258),
      },
    ],
    movable: [{ owner: 'p1', value: amt(wealth), income: amt(income) }],
    cantonal: { ownHousehold: true, church: { p1: 'none' } },
    period: { kind: 'arrival', date: '2026-05-01' },
  });

  it('taxes the 240 days at the rate of the year, by hand', () => {
    // The period: net 53,160; 3 % = 1,595 (between 1,333 and 2,667); savings 500; 3a 7,258:
    // 44,807. Insurance 2,450, general 5,300 and single 2,400, each x 240 / 360: 1,633, 3,533,
    // 1,600. 38,041.
    // The year: 79,740 + 500 - 2,392 - 7,258 = 70,590; less 2,450, 5,300 and 2,400: 60,440.
    // be-2026-tariff-einkommen-alleinstehende p. 4: 60,400 at 4.0200 %; 38,000 x 4.02 % = 1,527.60.
    // Wealth 200,000 (Art. 65): 41,000 x 0.4 + 123,000 x 0.7 per mille = 102.50, x 240 / 360 = 68.33.
    // 1,595.93 x 2.975 = 4,747.89; x 1.54 = 2,457.73.
    const r = rules.computeReturn(input(200_000, 500));
    expect(r.unsupported).toEqual([]);
    expect(r.icc!.taxableIncome.amount).toBe(chf(38_041));
    expect(r.partYear!.icc!.rateTotal.amount).toBe(chf(60_440));
    const x = r.icc!.taxes;
    expect(x.simpleIncome.amount).toBe(chf(1_527.6));
    expect(x.simpleWealth.amount).toBe(chf(68.33));
    expect(x.cantonal.amount).toBe(chf(4_747.89));
    expect(x.communal.amount).toBe(chf(2_457.73));
    expect(x.wealthCap).toBeNull();
    // Federal, as in Zurich's test: 624.80.
    expect(r.ifd!.tax.amount).toBe(chf(624.8));
    expect(r.total).toBe(chf(7_205.62 + 624.8));
  });

  it('takes the maximum burden on wealth for the days (Art. 66 and 73)', () => {
    // 400,000: 16.40 + 97.30 + 184,000 x 0.8 per mille = 260.90, x 240 / 360 = 173.93; x 4.515 =
    // 785.29. The maximum: 2.4 per mille of 400,000 = 960 (25 % of 500 is less), x 240 / 360 = 640.
    const r = rules.computeReturn(input(400_000, 500));
    expect(r.icc!.taxes.simpleWealth.amount).toBe(chf(173.93));
    expect(r.icc!.taxes.wealthCap!.amount).toBe(chf(640 - 785.29));
    expect(r.unverifiedRules.some((t) => t.en.includes('legal maximum'))).toBe(true);
  });

  it('computes nothing where the maximum depends on whose year’s yield counts', () => {
    const r = rules.computeReturn(input(600_000, 8_000));
    expect(r).toMatchObject({ icc: null, ifd: null, total: null });
    expect(r.unsupported[0]!.en).toMatch(/legal maximum/);
    // Where the wealth tax is far under it, it changes nothing.
    expect(rules.computeReturn(input(200_000, 8_000)).total).not.toBeNull();
  });

  it('refuses benefits replacing a salary: Bern’s documents don’t say they are regular', () => {
    const base = input(200_000, 500);
    const r = rules.computeReturn({
      ...base,
      people: [{ ...base.people[0]!, unemploymentBenefits: amt(4_000) }],
    });
    expect(r.total).toBeNull();
    expect(r.unsupported[0]!.en).toMatch(/Benefits replacing a salary/);
  });

  it('a year from 1 January is a full year', () => {
    const whole = input(200_000, 500);
    delete whole.period;
    expect(
      rules.computeReturn({ ...whole, period: { kind: 'arrival', date: '2026-01-01' } }),
    ).toEqual(rules.computeReturn(whole));
  });
});

describe('a couple with a child and a modest income, leaving on 30 June 2026', () => {
  it('gives the social deductions in proportion, the modest income one as for the year', () => {
    const r = rules.computeReturn({
      taxYear: 2026,
      commune: BERN,
      civilStatus: 'married',
      children: [{ custody: 'full', livesWithYou: true, under14: true }],
      people: [
        {
          id: 'p1',
          employments: [
            { gross: amt(20_000), socialContributions: amt(1_300), pensionFund: amt(700) },
          ],
        },
        {
          id: 'p2',
          employments: [
            { gross: amt(4_000), socialContributions: amt(260), pensionFund: amt(140) },
          ],
        },
      ],
      period: { kind: 'departure', date: '2026-06-30' },
    });
    const amount = (code: string) => r.icc!.items.find((i) => i.code === code)?.amount;
    // 180 of 360 days: insurance (4,900 + 700) / 2; two earners 2 % of 21,600; general 2 x 5,300 / 2;
    // the child 8,300 / 2. The year: 43,200 - 4,000 - 5,600 - 864 - 10,600 - 8,300 = 13,836; the
    // modest income deduction 2,800 (Art. 40 Abs. 6 and 7), half of it here.
    expect(amount('4.2')).toBe(chf(-2_800));
    expect(amount('zweiverdiener')).toBe(chf(-432));
    expect(amount('allgemein')).toBe(chf(-5_300));
    expect(amount('2.1-kinder')).toBe(chf(-4_150));
    expect(amount('bescheiden')).toBe(chf(-1_400));
    expect(r.partYear!.icc!.rateTotal.amount).toBe(chf(11_036));
    // 21,600 - 2,000 - 2,800 - 432 - 5,300 - 4,150 - 1,400 = 5,518.
    expect(r.icc!.taxableIncome.amount).toBe(chf(5_518));
    // be-2026-tariff-einkommen-verheiratete p. 1: 11,000 at 2.1000 %; 5,500 x 2.1 % = 115.50.
    expect(r.icc!.taxes.simpleIncome.amount).toBe(chf(115.5));
  });
});
