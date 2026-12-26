// A year of arrival from abroad or of departure abroad in Thurgau (src/part-year.ts): the worked
// examples of the tax office's practice, line by line. An arrival on 1 August (StP 55 Nr. 4, without
// its house, which part of a year doesn't take), a couple leaving on 30 September (StP 11 Nr. 4), and
// the tax credit for minor children (StP 188a Nr. 2). Synthetic people only.
import type { HouseholdInput } from '@taxpresso/rules-ch';
import { describe, expect, it } from 'vitest';
import {
  rules,
  tgParamsFor,
  tgPeriodParams,
  type ChildBand,
  type ThurgauCantonal,
} from '../src/index.js';

const chf = (francs: number) => Math.round(francs * 100);
const amt = (francs: number) => ({ value: chf(francs) });
type Input = HouseholdInput<ThurgauCantonal>;
const FRAUENFELD = 4566;
const compute = (input: Input) => {
  const r = rules.computeReturn(input);
  expect(r.unsupported).toEqual([]);
  return r;
};
/** A line of the period, in francs. */
const line = (input: Input, code: string) => {
  const amount = compute(input).icc!.items.find((i) => i.code === code)?.amount;
  return amount === undefined ? null : amount / 100;
};

describe('StP 55 Nr. 4: someone alone, arriving on 1 August (5 months)', () => {
  // The 13th salary of the example counts as it is in both columns: given as paid once.
  const input: Input = {
    taxYear: 2026,
    commune: FRAUENFELD,
    civilStatus: 'single',
    people: [
      {
        id: 'p1',
        employments: [{ gross: amt(36_000), nonPeriodic: amt(6_000) }],
        commuteCost: amt(1_000),
        mealDays: 100,
        trainingCosts: amt(500),
      },
    ],
    movable: [{ owner: 'p1', value: amt(160_000), income: amt(2_000) }],
    household: { debtInterest: amt(4_000), healthPremiums: amt(5_000) },
    period: { kind: 'arrival', date: '2026-08-01' },
  };

  it('cuts the maximum of the meals to 1,333 and takes 3 % of the pay: 1,080', () => {
    expect(compute(input).partYear!.days).toBe(150);
    expect(line(input, 'lohn-p1')).toBe(36_000);
    expect(line(input, 'fahrkosten-p1')).toBe(-1_000);
    expect(line(input, 'verpflegung-p1')).toBe(-1_333);
    expect(line(input, 'berufskosten-p1')).toBe(-1_080);
    expect(line(input, 'weiterbildung-p1')).toBe(-500);
    expect(line(input, 'schuldzinsen')).toBe(-4_000);
    // The example's maximum for the premiums, 3,100 (an older year's), gives its 1,292.
    const P = tgParamsFor(2026);
    const { insurance } = P.amounts;
    const older = { ...insurance, value: { ...insurance.value, other: chf(3_100) } };
    const cut = tgPeriodParams(
      { ...P, amounts: { ...P.amounts, insurance: older } },
      { kind: 'arrival', days: 150, from: '2026-08-01', to: '2026-12-31' },
    ).amounts;
    expect(cut.insurance.value.other).toBe(chf(1_292));
    // 2026: 3,500 a year (StG § 34 Abs. 1 Ziff. 9).
    expect(line(input, 'versicherung')).toBe(-1_458);
  });

  it('converts what is regular to a year, and leaves the rest as it is', () => {
    const r = compute(input);
    expect(r.icc!.taxableIncome.amount).toBe(
      chf(36_000 + 2_000 - 1_000 - 1_333 - 1_080 - 500 - 4_000 - 1_458),
    );
    // The example's column for the rate: 72,000 and 6,000 of salary, 2,000 of securities, travel
    // 2,400, meals 3,200, other costs 2,340, training 500, loan interest 4,000; premiums 3,500.
    expect(r.partYear!.icc!.rateTotal.amount).toBe(
      chf(72_000 + 6_000 + 2_000 - 2_400 - 3_200 - 2_340 - 500 - 4_000 - 3_500),
    );
    // By hand with the annex of the tax law: 64,000 pays 3,155.00, 4.9297 %; 28,600 at that rate.
    const simple = r.icc!.taxes.simpleIncome;
    expect(simple.how.en).toContain('4.9297 %');
    expect(simple.amount).toBe(chf(1_409.9));
  });

  it('takes the wealth of 31 December, less the whole tax-free amount, for 5 of 12 months', () => {
    const r = compute(input);
    expect(r.icc!.wealth.taxableWealth.amount).toBe(chf(60_000));
    // 1.1 per mille of 60,000 is 66; for 150 of 360 days 27.50.
    expect(r.icc!.taxes.simpleWealth.amount).toBe(chf(27.5));
  });

  it('says what the documents say, and nothing they leave open about the days or the limits', () => {
    const r = compute(input);
    const said = r.assumptions.map((x) => x.en).join('\n');
    expect(said).toMatch(/You arrived from abroad on 1 August 2026/);
    expect(said).toMatch(/satzbestimmendes Einkommen/);
    expect(said).toMatch(/work costs with receipts, childcare, the interest of loans/);
    expect(r.unverifiedRules.map((x) => x.en).join('\n')).not.toMatch(
      /Days are counted|Debt interest counts|every yearly flat amount/,
    );
  });
});

describe('StP 11 Nr. 4: a couple leaving on 30 September (9 months)', () => {
  const input: Input = {
    taxYear: 2026,
    commune: FRAUENFELD,
    civilStatus: 'married',
    people: [
      { id: 'p1', employments: [{ gross: amt(66_000) }] },
      { id: 'p2', employments: [{ gross: amt(44_000) }] },
    ],
    movable: [{ owner: 'household', value: amt(560_000), income: amt(6_000) }],
    period: { kind: 'departure', date: '2026-09-30' },
  };

  it('converts 66,000 and 44,000 to 88,000 and 58,667, the income of securities stays 6,000', () => {
    const r = compute(input);
    expect(r.partYear!.days).toBe(270);
    // Less the flat work costs of 2026: 3 %, at least 2,000 a year.
    const flat = (year: number) => Math.max(2_000, Math.min(4_000, year * 0.03));
    expect(r.partYear!.icc!.rateTotal.amount / 100).toBeCloseTo(
      88_000 + 58_666.67 + 6_000 - flat(88_000) - flat(58_667),
      -1,
    );
    // 560,000 less 200,000 of tax-free wealth: 360,000, as in the example, for 270 days.
    expect(r.icc!.wealth.taxableWealth.amount).toBe(chf(360_000));
    expect(r.icc!.taxes.simpleWealth.amount).toBe(chf(297));
  });
});

describe('families', () => {
  const family = (kind: 'arrival' | 'departure', date: string, bands: ChildBand[]): Input => ({
    taxYear: 2026,
    commune: FRAUENFELD,
    civilStatus: 'married',
    people: [
      { id: 'p1', employments: [{ gross: amt(60_000) }] },
      { id: 'p2', employments: [{ gross: amt(20_000) }] },
    ],
    children: bands.map(() => ({ custody: 'full' as const, livesWithYou: true })),
    cantonal: { children: bands.map((band) => ({ band, under14: band === 'under16' })) },
    period: { kind, date },
  });

  it('StP 188a Nr. 2: three children, 150 francs arriving on 1 July, 225 leaving on 30 September', () => {
    const three: ChildBand[] = ['under16', 'under16', 'under16'];
    const credit = (i: Input) => compute(i).icc!.taxes.childCredit?.amount;
    expect(credit(family('arrival', '2026-07-01', three))).toBe(-chf(150));
    expect(credit(family('departure', '2026-09-30', three))).toBe(-chf(225));
  });

  it('gives the child deductions in proportion, in full for the rate (StG § 36 Abs. 4)', () => {
    const r = compute(family('arrival', '2026-07-01', ['under16', 'minor_training']));
    // 7,400 and 8,500 a year.
    expect(r.icc!.items.find((i) => i.code === 'kinderabzug')?.amount).toBe(-chf(3_700 + 4_250));
  });

  it('StP 55 Nr. 3 ch. 2.5: childcare counts as paid, also for the rate', () => {
    const base = family('departure', '2026-06-30', ['under16']);
    const care: Input = { ...base, cantonal: { ...base.cantonal, childcare: [amt(4_000)] } };
    const year = (i: Input) => compute(i).partYear!.icc!.rateTotal.amount;
    // 75 % of the bills.
    expect(year(base) - year(care)).toBe(chf(3_000));
    const household: Input = { ...base, household: { childcare: amt(4_000) } };
    expect(year(base) - year(household)).toBe(chf(3_000));
  });
});

describe('a year from 1 January', () => {
  it('is a full year', () => {
    const whole: Input = {
      taxYear: 2026,
      commune: FRAUENFELD,
      civilStatus: 'single',
      people: [{ id: 'p1', employments: [{ gross: amt(80_000) }] }],
    };
    expect(
      rules.computeReturn({ ...whole, period: { kind: 'arrival', date: '2026-01-01' } }),
    ).toEqual(rules.computeReturn(whole));
  });
});
