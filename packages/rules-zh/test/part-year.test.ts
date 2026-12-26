// A year of arrival from abroad or of departure abroad in Zurich (src/part-year.ts): the guide's
// worked example of a couple leaving on 31 May 2026, taxes worked out by hand from the law and the
// tax bill's instructions, and what is refused. Synthetic people only.
import type { HouseholdInput } from '@taxpresso/rules-ch';
import { describe, expect, it } from 'vitest';
import { rules, type ZurichCantonal } from '../src/index.js';

const chf = (francs: number) => Math.round(francs * 100);
const amt = (francs: number) => ({ value: chf(francs) });

describe('Wegleitung 2026 unterjährig, Beispiel (zh-2026-guide-unterjaehrig p. 33 to 38)', () => {
  // The couple leaves on 31 May 2026: 150 of 360 days. Left out here: the home they own (line 188,
  // 12,250), which Taxpresso doesn't prepare; so the totals are the printed ones less 12,250.
  // Person 2's work costs are printed as a total only (1,333): here 500 of travel and the flat
  // amount's minimum, 2,000 x 150 / 360 = 833.
  const input: HouseholdInput<ZurichCantonal> = {
    taxYear: 2026,
    commune: 261,
    civilStatus: 'married',
    children: [{ custody: 'full' }, { custody: 'full' }],
    people: [
      {
        id: 'p1',
        employments: [
          {
            gross: amt(37_210),
            socialContributions: amt(2_474),
            pensionFund: amt(2_489),
            canteen: true,
          },
        ],
        commuteMode: { by: 'bike' },
        mealDays: 100,
        pillar3a: amt(7_258),
      },
      {
        id: 'p2',
        employments: [
          { gross: amt(18_650), socialContributions: amt(1_240), pensionFund: amt(1_257) },
        ],
        commuteMode: { by: 'public_transport' },
        commuteCost: amt(500),
      },
    ],
    household: {
      healthPremiums: amt(3_025),
      accidentPremiums: amt(850),
      lifeInsurancePremiums: amt(3_660),
      debtInterest: amt(4_688),
      donations: amt(120),
      politicalParty: amt(100),
    },
    movable: [{ owner: 'p1', value: amt(150_000), income: amt(1_872) }],
    period: { kind: 'departure', date: '2026-05-31' },
  };
  const r = rules.computeReturn(input);
  const amount = (code: string, items = r.icc!.items) => items.find((i) => i.code === code)?.amount;

  it('reduces the amounts of the form as printed (Staatssteuer)', () => {
    expect(r.unsupported).toEqual([]);
    expect(r.partYear).toMatchObject({
      kind: 'departure',
      from: '2026-01-01',
      to: '2026-05-31',
      days: 150,
    });
    expect(amount('100')).toBe(chf(32_247));
    expect(amount('101')).toBe(chf(16_153));
    // Bike 700 -> 292, canteen meals 1,600 -> 667, 3 % of 32,247 = 967: 1,926.
    expect(amount('220')).toBe(chf(-1_926));
    expect(amount('240')).toBe(chf(-1_333));
    expect(amount('250')).toBe(chf(-4_688));
    // Pillar 3a: the whole year's maximum.
    expect(amount('260')).toBe(chf(-7_258));
    // Premiums 7,535, at most 5,800 -> 2,417 and 2 x 1,300 -> 1,083.
    expect(amount('270')).toBe(chf(-3_500));
    expect(amount('284')).toBe(chf(-100));
    expect(amount('290')).toBe(chf(-2_583));
    expect(amount('324')).toBe(chf(-120));
    expect(amount('370')).toBe(chf(-7_833));
    // 390: 33,181 printed, less 12,250.
    expect(r.icc!.taxableIncome.amount).toBe(chf(20_931));
  });

  it('and the federal column, whose printed total leaves out its own line 284 (100)', () => {
    // Printed: insurance 1,542 + 583 = 2,125, two earners 5,875, children 5,667, couple 1,167;
    // total of the deductions 23,205, where its lines add up to 23,305; taxable 32,363.
    // So 32,363 - 100 - 12,250 = 20,013.
    expect(r.ifd!.taxableIncome.amount).toBe(chf(20_013));
  });
});

describe('arriving alone on 1 May 2026, Zürich', () => {
  const input: HouseholdInput<ZurichCantonal> = {
    taxYear: 2026,
    commune: 261,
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
    period: { kind: 'arrival', date: '2026-05-01' },
  };

  it('taxes the 240 days at the rate of the year, by hand', () => {
    // The period: net 53,160; 3 % = 1,594.80, 1,595 (between 2,000 and 4,000 x 240 / 360 = 1,333 and
    // 2,667); savings 500; 3a 7,258. 53,160 + 500 - 1,595 - 7,258 = 44,807.
    // The year: net 53,160 x 360 / 240 = 79,740; 3 % = 2,392; 79,740 + 500 - 2,392 - 7,258 = 70,590.
    // Basic tariff 2026 on 70,500 (Rz 45): 58,800 costs 100 + 144 + 320 + 485 + 672 + 917 = 2,638;
    // 11,700 x 8 % = 936; 3,574, or 5.0695 %, 5.069 % (Rz 67).
    // 44,800 x 5.069 % = 2,270.91, 2,270 (Rz 71).
    // Wealth 200,000: (200,000 - 81,000) x 0.5 per mille = 59.50 x 240 / 360 = 39.67, 39.
    // Simple tax 2,309. Canton 95 %: 2,193.55. City 119 %: 2,747.71, 2,747.70. Personal tax
    // 24 x 240 / 360 = 16.
    const r = rules.computeReturn(input);
    expect(r.unsupported).toEqual([]);
    expect(r.icc!.taxableIncome.amount).toBe(chf(44_807));
    expect(r.partYear!.icc!.rateTotal.amount).toBe(chf(70_590));
    expect(r.icc!.taxes.simpleIncome.amount).toBe(chf(2_270));
    expect(r.icc!.taxes.simpleWealth.amount).toBe(chf(39));
    expect(r.icc!.taxes.cantonal.amount).toBe(chf(2_193.55));
    expect(r.icc!.taxes.communal.amount).toBe(chf(2_747.7));
    expect(r.icc!.taxes.personalTax.amount).toBe(chf(16));
    expect(r.icc!.taxes.total.amount).toBe(chf(4_957.25));
    // Federal, single scale 2026: 70,500 costs 612.00 + 125 x 2.97 = 983.25;
    // 44,800 x 983.25 / 70,500 = 624.81, down to 624.80.
    expect(r.ifd!.tax.amount).toBe(chf(624.8));
    expect(r.total).toBe(chf(4_957.25 + 624.8));
  });

  it('counts a bonus as it is, with its share of the contributions', () => {
    // 10,000 of the 60,000 are a bonus: the contributions 3,840 and 3,000 are taken on it for a
    // sixth, 640 and 500. The year: gross 50,000 x 1.5 + 10,000 = 85,000; 3,200 x 1.5 + 640 = 5,440;
    // 2,500 x 1.5 + 500 = 4,250; net 75,310; 3 % = 2,259.30, 2,259. 75,310 + 500 - 2,259 - 7,258 = 66,293.
    const people = input.people.map((p) => ({
      ...p,
      employments: p.employments!.map((e) => ({ ...e, nonPeriodic: amt(10_000) })),
    }));
    const r = rules.computeReturn({ ...input, people });
    expect(r.icc!.taxableIncome.amount).toBe(chf(44_807));
    expect(r.partYear!.icc!.rateTotal.amount).toBe(chf(66_293));
    expect(r.unverifiedRules.some((t) => t.en.includes('bonus'))).toBe(true);
  });

  it('refuses what the documents leave open, with the reason', () => {
    const [p] = input.people;
    const refused = (people: HouseholdInput<ZurichCantonal>['people'], what: RegExp) => {
      const r = rules.computeReturn({ ...input, people });
      expect(r).toMatchObject({ icc: null, ifd: null, total: null });
      expect(r.unsupported.map((t) => t.en).join(' ')).toMatch(what);
      for (const t of r.unsupported) for (const s of [t.fr, t.de, t.it]) expect(s).toBeTruthy();
    };
    refused([{ ...p!, unemploymentBenefits: amt(4_000) }], /Benefits replacing a salary/);
    refused(
      [{ ...p!, employments: [{ gross: amt(60_000), otherBenefits: amt(5_000) }] }],
      /box 4 to 7/,
    );
  });

  it('a year from 1 January is a full year', () => {
    const whole = { ...input };
    delete whole.period;
    expect(
      rules.computeReturn({ ...input, period: { kind: 'arrival', date: '2026-01-01' } }),
    ).toEqual(rules.computeReturn(whole));
  });
});
