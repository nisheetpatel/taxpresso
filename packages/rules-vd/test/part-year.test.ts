// A year of arrival from abroad or of departure abroad in Vaud (src/part-year.ts): the guide's
// worked example, and taxes worked out by hand from the official scales. Synthetic people only.
import { partYear, yearHousehold, type HouseholdInput } from '@taxpresso/rules-ch';
import { describe, expect, it } from 'vitest';
import {
  computeReturn,
  NOTE,
  rules,
  VD_PART_YEAR,
  vaudInput,
  type VaudCantonal,
} from '../src/index.js';

const chf = (francs: number) => Math.round(francs * 100);
const amt = (francs: number) => ({ value: chf(francs) });

describe('Exemple du guide (vd-2025-guide p. 7): arrival on 1 March 2025', () => {
  // Salary from March to December 15,000, December bonus 1,000, securities paying 300 on 30
  // September, 300,000 of securities on 31 December.
  const input: HouseholdInput<VaudCantonal> = {
    taxYear: 2025,
    commune: 'Lausanne',
    civilStatus: 'single',
    people: [{ id: 'p1', employments: [{ gross: amt(16_000), nonPeriodic: amt(1_000) }] }],
    movable: [{ owner: 'p1', value: amt(300_000), income: amt(300) }],
    cantonal: { rent: amt(0) },
    period: { kind: 'arrival', date: '2025-03-01' },
  };

  it('taxes 16,300 and takes 19,300 for the rate', () => {
    const r = rules.computeReturn(input);
    expect(r.partYear!.days).toBe(300);
    expect(r.icc!.grossIncome.amount).toBe(chf(16_300));
    const year = yearHousehold(input, partYear(2025, 'arrival', '2025-03-01'), VD_PART_YEAR);
    expect(computeReturn(vaudInput(year)).icc!.grossIncome.amount).toBe(chf(19_300));
  });

  it('taxes the wealth for 300 days', () => {
    // vd-2025-tariff-fortune: 300,000 costs 502.85; x 300 / 360 = 419.04, 419.05.
    const r = rules.computeReturn(input);
    expect(r.icc!.wealth.taxableWealth.amount).toBe(chf(300_000));
    expect(r.icc!.taxes.wealthBase.amount).toBe(chf(419.05));
  });
});

describe('arriving alone on 1 May 2026, Lausanne', () => {
  const input: HouseholdInput<VaudCantonal> = {
    taxYear: 2026,
    commune: 'Lausanne',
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
    movable: [{ owner: 'p1', value: amt(200_000), income: amt(500) }],
    cantonal: { rent: amt(0) },
    period: { kind: 'arrival', date: '2026-05-01' },
  };

  it('taxes the 240 days at the rate of the year, by hand', () => {
    // The period: net 53,160; 3 % = 1,594.80, 1,595 (between 2,000 and 4,000 x 240 / 360 = 1,333 and
    // 2,667); savings 500; 3a 7,258. 44,807, in whole hundreds 44,800.
    // The year: net 79,740; 3 % = 2,392; 79,740 + 500 - 2,392 - 7,258 = 70,590, 70,500.
    // vd-2026-tariff-revenu: 70,500 costs 5,383.00, 7.635461 %; 44,800 at that rate = 3,420.69,
    // 3,420.70. LRIPP 5 %: 171.05. Canton (3,420.70 - 171.05) x 155 % = 5,036.95. Lausanne 78.5 %:
    // 2,685.25. vd-2026-tariff-fortune: 200,000 costs 260.85, x 240 / 360 = 173.90; x 155 % =
    // 269.55; x 78.5 % = 136.50.
    const r = rules.computeReturn(input);
    expect(r.unsupported).toEqual([]);
    expect(r.icc!.taxableIncome.amount).toBe(chf(44_800));
    expect(r.partYear!.icc!.rateTotal.amount).toBe(chf(70_500));
    const x = r.icc!.taxes;
    expect(x.incomeBase.amount).toBe(chf(3_420.7));
    expect(x.incomeReduction.amount).toBe(chf(-171.05));
    expect(x.cantonalIncome.amount).toBe(chf(5_036.95));
    expect(x.communalIncome.amount).toBe(chf(2_685.25));
    expect(x.wealthBase.amount).toBe(chf(173.9));
    expect(x.cantonalWealth.amount).toBe(chf(269.55));
    expect(x.communalWealth.amount).toBe(chf(136.5));
    // Federal, as in Zurich's test: 44,800 x 983.25 / 70,500 = 624.81, 624.80.
    expect(r.ifd!.tax.amount).toBe(chf(624.8));
    expect(r.total).toBe(chf(8_128.25 + 624.8));
  });

  it('stays a ceiling when a 2026 amount of the full year is not published', () => {
    // The rent is above 2025's cap: the housing deduction, the full year's in proportion, is a lower
    // bound, so the tax of the period is "at most" too.
    const r = rules.computeReturn({ ...input, cantonal: { rent: amt(20_000) } });
    expect(r.unsupported).toEqual([]);
    expect(r.ceiling).toEqual([NOTE.housing2026]);
  });

  it('converts benefits replacing a salary (vd-2025-guide p. 6)', () => {
    const people = [{ ...input.people[0]!, unemploymentBenefits: amt(4_000) }];
    const r = rules.computeReturn({ ...input, people });
    // 4,000 more here; 6,000 more for the rate.
    expect(r.icc!.taxableIncome.amount).toBe(chf(48_800));
    expect(r.partYear!.icc!.rateTotal.amount).toBe(chf(76_500));
  });

  it('a year from 1 January is a full year', () => {
    const whole = { ...input };
    delete whole.period;
    expect(
      rules.computeReturn({ ...input, period: { kind: 'arrival', date: '2026-01-01' } }),
    ).toEqual(rules.computeReturn(whole));
  });
});

describe('a couple with a child leaving on 30 June 2026', () => {
  it('gives the social deductions in proportion and the parts for the rate', () => {
    const r = rules.computeReturn({
      taxYear: 2026,
      commune: 'Lausanne',
      civilStatus: 'married',
      children: [{ custody: 'full', livesWithYou: true, under14: true }],
      people: [
        {
          id: 'p1',
          employments: [
            { gross: amt(60_000), socialContributions: amt(3_840), pensionFund: amt(3_000) },
          ],
        },
        {
          id: 'p2',
          employments: [
            { gross: amt(20_000), socialContributions: amt(1_300), pensionFund: amt(700) },
          ],
        },
      ],
      household: { healthPremiums: amt(8_000) },
      cantonal: { rent: amt(12_000) },
      period: { kind: 'departure', date: '2026-06-30' },
    });
    const amount = (code: string) => r.icc!.items.find((i) => i.code === code)?.amount;
    // 180 of 360 days. Work costs: 3 % of 53,160 = 1,595 and of 18,000 = 540, at least 2,000 / 2.
    // Two earners 1,700 / 2; premiums 8,000, at most (9,900 + 1,300) / 2; the supplement (1,300 +
    // 1,000) / 2 (vd-2026-deductions).
    expect(amount('235')).toBe(chf(-850));
    expect(amount('300')).toBe(chf(-5_600));
    expect(amount('725')).toBe(chf(-1_150));
    // 71,160 - 1,595 - 1,000 - 850 - 5,600 = 62,115; less 1,150: 60,965, 60,900.
    expect(r.icc!.taxableIncome.amount).toBe(chf(60_900));
    // The year: 142,320 - 3,190 - 2,000 - 1,700 - 11,200 - 2,300 = 121,930, 121,900; by 2.3 parts,
    // 53,000, which costs 3,675.00 (vd-2026-tariff-revenu), 6.933962 %; 60,900 at that rate: 4,222.80.
    expect(r.partYear!.icc!.rateTotal.amount).toBe(chf(121_900));
    expect(r.icc!.rateIncome.amount).toBe(chf(53_000));
    expect(r.icc!.taxes.incomeBase.amount).toBe(chf(4_222.8));
  });
});
