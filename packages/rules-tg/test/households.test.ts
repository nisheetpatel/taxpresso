// Synthetic households (no real data), each derived by hand from the cited constants, line by line,
// in the comment above it. Amounts in CHF; the engine works in centimes. Each household's taxable
// income lands on a row the annex to the tax law prints (tg-2026-tariff-einfache-steuer), so its
// einfache Steuer is read in the table, not computed: the row and its page are in the comment. The
// cantonal (109 %), communal and church taxes are rounded to the nearest 5 centimes (NOTE.rounding).
// Communal and church rates: ch-na-simulateur-fiscal, 2026.
import { describe, expect, it } from 'vitest';
import {
  allLines,
  computeReturn,
  NOTE,
  type SharedCare,
  type TgEngineInput,
  type TgTaxResult,
} from '../src/index.js';

const chf = (francs: number) => Math.round(francs * 100);
const amt = (francs: number) => ({ value: chf(francs) });
const find = (r: TgTaxResult, code: string) =>
  r.icc?.items.filter((i) => i.code === code).reduce((s, i) => s + i.amount, 0);
const wealth = (r: TgTaxResult, code: string) =>
  r.icc?.wealth.items.filter((i) => i.code === code).reduce((s, i) => s + i.amount, 0);

describe('H1: single, Frauenfeld, employed, securities, Evangelical', () => {
  // Salary: 92,000 - 5,888 (box 9) - 4,600 (box 10.1) = 81,512. Securities 400. Income: 81,912.
  // Travel: the pass, 1,200 (at most 6,000). Meals: 200 days x 15 = 3,000 (at most 3,200).
  // Other costs: 3 % of 81,512 = 2,445.36, to the franc 2,445 (between 2,000 and 4,000).
  // 3a: 7,258. Insurance: 4,200 + interest 50 = 4,250, at most 3,500.
  // Deductions: 17,403. Nettoeinkommen: 64,509.
  // Illness: 4,000 less 5 % of 64,509 = 3,225.45, to the franc 3,225: 775. Donations: 1,000.
  // Reineinkommen = taxable: 62,734, taxed as 62,700: 3,064.00 (p. 16).
  // Canton 109 %: 3,339.76, 3,339.75. Frauenfeld 142 %: 4,350.88, 4,350.90.
  // Wealth: 150,000 - 100,000 = 50,000 at 1.1 per mille: 55.00; canton 59.95; Frauenfeld 78.10.
  // Church, Evangelisch 16 %: (3,064 + 55) x 16 % = 499.04, 499.05.
  // Total: 3,339.75 + 4,350.90 + 59.95 + 78.10 + 499.05 = 8,327.75.
  const r = computeReturn({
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
        pillar3a: amt(7_258),
        old: false,
      },
    ],
    household: {
      healthPremiums: amt(4_200),
      savingsInterest: amt(50),
      medicalCosts: amt(4_000),
      donations: amt(1_000),
    },
    movable: [{ owner: 'p1', value: amt(150_000), income: amt(400) }],
  });

  it('lines of the return', () => {
    expect(r.unsupported).toEqual([]);
    expect(find(r, 'lohn-p1')).toBe(chf(81_512));
    expect(find(r, 'wertschriften')).toBe(chf(400));
    expect(find(r, 'fahrkosten-p1')).toBe(chf(-1_200));
    expect(find(r, 'verpflegung-p1')).toBe(chf(-3_000));
    expect(find(r, 'berufskosten-p1')).toBe(chf(-2_445));
    expect(find(r, 'saeule3a-p1')).toBe(chf(-7_258));
    expect(find(r, 'versicherung')).toBe(chf(-3_500));
    expect(find(r, 'krankheit')).toBe(chf(-775));
    expect(find(r, 'zuwendungen')).toBe(chf(-1_000));
    expect(r.icc?.grossIncome.amount).toBe(chf(81_912));
    expect(r.icc?.totalDeductions.amount).toBe(chf(17_403));
    expect(r.icc?.netIncomeBase.amount).toBe(chf(64_509));
    expect(r.icc?.taxableIncome.amount).toBe(chf(62_734));
    expect(r.icc?.splitting).toBe(false);
    expect(wealth(r, 'v-wertschriften')).toBe(chf(150_000));
    expect(wealth(r, 'freibetrag')).toBe(chf(-100_000));
    expect(r.icc?.wealth.taxableWealth.amount).toBe(chf(50_000));
  });

  it('taxes', () => {
    const x = r.icc!.taxes;
    expect(x.simpleIncome.amount).toBe(chf(3_064));
    expect(x.cantonalIncome.amount).toBe(chf(3_339.75));
    expect(x.communalIncome.amount).toBe(chf(4_350.9));
    expect(x.simpleWealth.amount).toBe(chf(55));
    expect(x.cantonalWealth.amount).toBe(chf(59.95));
    expect(x.communalWealth.amount).toBe(chf(78.1));
    expect(x.church?.amount).toBe(chf(499.05));
    expect(x.childCredit).toBeNull();
    expect(x.total.amount).toBe(chf(8_327.75));
    // With the federal tax the tax office derives from the same return (./ifd.ts).
    expect(r.total).toBe(x.total.amount + r.ifd!.tax.amount);
    expect(r.commune).toEqual({ bfs: 4566, name: 'Frauenfeld', rate: 14_200 });
    expect(r.estimates).toEqual([]);
    expect(r.unverifiedRules).toEqual(
      expect.arrayContaining([NOTE.rounding, NOTE.churchRates, NOTE.donationsAbove]),
    );
    expect(r.assumptions).toContainEqual(NOTE.wholeYear);
    expect(r.notCounted).toContainEqual(NOTE.fireLevy);
  });

  it('every line cites its sources', () => {
    for (const l of allLines(r)) expect(l.sources.length, l.label.en).toBeGreaterThan(0);
    const x = r.icc!.taxes;
    expect(x.simpleIncome.sources.join(' ')).toContain('tg-na-law-steuergesetz § 37');
    expect(x.communalIncome.sources.join(' ')).toContain('ch-na-simulateur-fiscal');
  });
});

describe('H2: married, two earners, two children, Kreuzlingen, a mixed marriage', () => {
  // Person 1: 130,000 - 8,320 - 9,100 = 112,580. Car, no usable public transport: 15 km x 2 x 220
  // days = 6,600 km: 3,000 x 0.60 + 2,000 x 0.50 + 1,600 x 0.40 = 3,440. Canteen: 200 x 7.50 =
  // 1,500 (at most 1,600). Other: 3 % of 112,580 = 3,377.40, 3,377. 3a: 7,258.
  // Person 2: 60,000 - 3,840 - 2,700 = 53,460. Travel 1,100. Other: 3 % = 1,603.80, the minimum
  // 2,000. 3a: 7,258. Training: 2,574 (at most 13,000).
  // Securities 1,000. Income: 167,040.
  // Debt interest 2,000. Insurance: 11,000, at most 7,000 + 2 x 1,000 = 9,000. Childcare, the
  // younger child: 75 % of 18,000 = 13,500, at most 10,100. Party 500.
  // Deductions: 15,575 + 12,932 + 21,600 = 50,107. Reineinkommen: 116,933.
  // Children: 7,400 (under 16) + 8,500 (17, in training) = 15,900. Taxable 101,033, taxed as
  // 101,000 with Vollsplitting: 4,419.95 (p. 28).
  // Canton 109 %: 4,817.75. Kreuzlingen 136 %: 6,011.13, 6,011.15.
  // Wealth: 450,000 - 30,000 - 200,000 - 2 x 100,000 = 20,000: 22.00; canton 23.98, 24.00;
  // Kreuzlingen 29.92, 29.90.
  // Church: half of 4,441.95 at 15 % (Catholic) = 333.15; half at 16 % (Evangelical) = 355.35.
  // Tax credit: 2 x 100 = 200.
  // Total: 4,817.75 + 6,011.15 + 24.00 + 29.90 + 688.50 - 200 = 11,371.30.
  const input: TgEngineInput = {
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
      },
      {
        id: 'p2',
        employments: [
          { gross: amt(60_000), socialContributions: amt(3_840), pensionFund: amt(2_700) },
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
    ],
    household: {
      healthPremiums: amt(11_000),
      debtInterest: amt(2_000),
      debts: amt(30_000),
      politicalParty: amt(500),
    },
    movable: [{ owner: 'household', value: amt(450_000), income: amt(1_000) }],
  };
  const r = computeReturn(input);

  it('lines of the return', () => {
    expect(r.unsupported).toEqual([]);
    expect(find(r, 'fahrkosten-p1')).toBe(chf(-3_440));
    expect(find(r, 'verpflegung-halb-p1')).toBe(chf(-1_500));
    expect(find(r, 'berufskosten-p1')).toBe(chf(-3_377));
    expect(find(r, 'berufskosten-p2')).toBe(chf(-2_000));
    expect(find(r, 'weiterbildung-p2')).toBe(chf(-2_574));
    expect(find(r, 'versicherung')).toBe(chf(-9_000));
    expect(find(r, 'drittbetreuung')).toBe(chf(-10_100));
    expect(find(r, 'parteien')).toBe(chf(-500));
    expect(find(r, 'kinderabzug')).toBe(chf(-15_900));
    // No deduction for two earners in Thurgau: the federal tax has one.
    expect(find(r, 'zweiverdiener')).toBe(0);
    expect(r.ifd?.items.some((i) => i.code === 'zweiverdiener')).toBe(true);
    expect(r.icc?.grossIncome.amount).toBe(chf(167_040));
    expect(r.icc?.totalDeductions.amount).toBe(chf(50_107));
    expect(r.icc?.netIncome.amount).toBe(chf(116_933));
    expect(r.icc?.taxableIncome.amount).toBe(chf(101_033));
    expect(r.icc?.splitting).toBe(true);
    expect(r.icc?.rateIncome.amount).toBe(chf(50_500));
    expect(wealth(r, 'freibetrag')).toBe(chf(-200_000));
    expect(wealth(r, 'freibetrag-kinder')).toBe(chf(-200_000));
    expect(r.icc?.wealth.taxableWealth.amount).toBe(chf(20_000));
  });

  it('taxes', () => {
    const x = r.icc!.taxes;
    expect(x.simpleIncome.amount).toBe(chf(4_419.95));
    expect(x.cantonalIncome.amount).toBe(chf(4_817.75));
    expect(x.communalIncome.amount).toBe(chf(6_011.15));
    expect(x.cantonalWealth.amount).toBe(chf(24));
    expect(x.communalWealth.amount).toBe(chf(29.9));
    expect(x.churchShares.map((s) => [s.person, s.rate, s.share])).toEqual([
      ['p1', 1_500, 50],
      ['p2', 1_600, 50],
    ]);
    expect(x.church?.amount).toBe(chf(688.5));
    expect(x.childCredit?.amount).toBe(chf(-200));
    expect(x.total.amount).toBe(chf(11_371.3));
    expect(r.total).toBe(x.total.amount + r.ifd!.tax.amount);
    expect(r.assumptions).toContainEqual(NOTE.churchMixed);
  });

  it('one member only: half of that church’s tax (StV § 56 Abs. 2)', () => {
    const one = computeReturn({ ...input, church: { p1: 'catholic', p2: 'none' } });
    expect(one.icc?.taxes.church?.amount).toBe(chf(333.15));
    // Both in one church: the whole of it, 4,441.95 x 15 % = 666.29, 666.30.
    const both = computeReturn({ ...input, church: { p1: 'catholic', p2: 'catholic' } });
    expect(both.icc?.taxes.church?.amount).toBe(chf(666.3));
    const none = computeReturn({ ...input, church: { p1: 'none', p2: 'none' } });
    expect(none.icc?.taxes.church).toBeNull();
  });
});

describe('H3: single parent, Weinfelden, child support received', () => {
  // Salary: 75,000 - 4,800 - 3,750 = 66,450. Securities 20. Child support 9,600. Income: 76,070.
  // Travel 900. Other: 3 % = 1,993.50, the minimum 2,000. 3a 5,070. Insurance: 5,600 less the
  // subsidy 1,200 = 4,400, at most 3,500 + 1,000. Childcare: 75 % of 4,000 = 3,000.
  // Deductions: 15,370. Reineinkommen: 60,700. Child 7,400: 53,300 with Vollsplitting: 1,280.45
  // (p. 13).
  // Canton 109 %: 1,395.70. Weinfelden 144 %: 1,843.85. No wealth tax. Tax credit 100.
  // Total: 3,139.55.
  const r = computeReturn({
    taxYear: 2026,
    communeBfs: 4946,
    civilStatus: 'divorced',
    people: [
      {
        id: 'p1',
        employments: [
          { gross: amt(75_000), socialContributions: amt(4_800), pensionFund: amt(3_750) },
        ],
        commuteMode: { by: 'public_transport' },
        commuteCost: amt(900),
        pillar3a: amt(5_070),
      },
    ],
    children: [{ custody: 'full', band: 'under16', under14: true, childcare: amt(4_000) }],
    household: {
      childSupportReceived: amt(9_600),
      healthPremiums: amt(5_600),
      healthSubsidy: amt(1_200),
    },
    movable: [{ owner: 'p1', value: amt(20_000), income: amt(20) }],
  });

  it('lines and taxes', () => {
    expect(r.unsupported).toEqual([]);
    expect(find(r, 'kinderalimente')).toBe(chf(9_600));
    expect(find(r, 'versicherung')).toBe(chf(-4_400));
    expect(find(r, 'drittbetreuung')).toBe(chf(-3_000));
    expect(r.icc?.taxableIncome.amount).toBe(chf(53_300));
    expect(r.icc?.splitting).toBe(true);
    const x = r.icc!.taxes;
    expect(x.simpleIncome.amount).toBe(chf(1_280.45));
    expect(x.cantonalIncome.amount).toBe(chf(1_395.7));
    expect(x.communalIncome.amount).toBe(chf(1_843.85));
    expect(x.simpleWealth.amount).toBe(0);
    expect(x.church).toBeNull();
    expect(x.childCredit?.amount).toBe(chf(-100));
    expect(x.total.amount).toBe(chf(3_139.55));
    expect(r.notCounted).toContainEqual(NOTE.churchNotAsked);
  });
});

describe('H4: retired, Steckborn', () => {
  it('widowed: the deduction from the AHV age without being asked, by the net income', () => {
    // AHV 24,000 + pension fund 6,000 + securities 500 = 30,500. Insurance 5,000, at most 3,500.
    // Reineinkommen 27,000: 10,100 above 16,900, ten full thousands: 4,200 - 10 x 200 = 2,200.
    // Taxable 24,800: 531.00 (p. 5). Canton 578.80 (578.79); Steckborn 121 % 642.50 (642.51).
    // Wealth 300,000 - 100,000: 220.00; canton 239.80; Steckborn 266.20. Total 1,727.30.
    const r = computeReturn({
      taxYear: 2026,
      communeBfs: 4864,
      civilStatus: 'widowed',
      people: [{ id: 'p1', pensionAvs: amt(24_000), pensionOccupational: amt(6_000) }],
      household: { healthPremiums: amt(5_000) },
      movable: [{ owner: 'p1', value: amt(300_000), income: amt(500) }],
    });
    expect(r.unsupported).toEqual([]);
    expect(find(r, 'altersabzug')).toBe(chf(-2_200));
    expect(r.icc?.taxableIncome.amount).toBe(chf(24_800));
    const x = r.icc!.taxes;
    expect(x.simpleIncome.amount).toBe(chf(531));
    expect(x.cantonalIncome.amount).toBe(chf(578.8));
    expect(x.communalIncome.amount).toBe(chf(642.5));
    expect(x.cantonalWealth.amount).toBe(chf(239.8));
    expect(x.communalWealth.amount).toBe(chf(266.2));
    expect(x.total.amount).toBe(chf(1_727.3));
    expect(r.assumptions).toContainEqual(NOTE.pensions);
  });

  it('a couple, both at the AHV age: the deduction for each', () => {
    // 24,000 + 22,000 + 4,000 = 50,000, insurance 7,000: 43,000, 18 full thousands above 24,300:
    // 4,200 - 3,600 = 600 each. Taxable 41,800 with Vollsplitting: 596.00 (p. 10).
    const couple = (old: boolean | undefined) =>
      computeReturn({
        taxYear: 2026,
        communeBfs: 4864,
        civilStatus: 'married',
        people: [
          {
            id: 'p1',
            pensionAvs: amt(24_000),
            pensionOccupational: amt(4_000),
            ...(old === undefined ? {} : { old }),
          },
          { id: 'p2', pensionAvs: amt(22_000), ...(old === undefined ? {} : { old }) },
        ],
        household: { healthPremiums: amt(9_000) },
      });
    const r = couple(true);
    expect(find(r, 'altersabzug')).toBe(chf(-1_200));
    expect(r.icc?.taxableIncome.amount).toBe(chf(41_800));
    expect(r.icc?.taxes.simpleIncome.amount).toBe(chf(596));
    expect(find(couple(false), 'altersabzug')).toBe(0);
    // Not asked: left out, and said so.
    expect(couple(undefined).assumptions).toContainEqual(NOTE.oldNotAsked);
  });
});

describe('H5: shared custody, Arbon', () => {
  const input: TgEngineInput = {
    taxYear: 2026,
    communeBfs: 4401,
    civilStatus: 'divorced',
    childSupport: 'none',
    sharedCare: 'apart_more',
    ifdParentalScale: false,
    people: [
      {
        id: 'p1',
        employments: [
          { gross: amt(80_000), socialContributions: amt(5_120), pensionFund: amt(4_000) },
        ],
      },
    ],
    children: [{ custody: 'shared', band: 'under16', under14: true, childcare: amt(20_000) }],
    household: { healthPremiums: amt(6_000) },
  };

  it('without child support, living apart: half each of every child’s amount (StV § 12a Abs. 2)', () => {
    const r = computeReturn(input);
    expect(r.unsupported).toEqual([]);
    // Childcare: 75 % of 20,000 = 15,000, at most half of 10,100.
    expect(find(r, 'drittbetreuung')).toBe(chf(-5_050));
    // Insurance: 3,500 + half of 1,000.
    expect(find(r, 'versicherung')).toBe(chf(-4_000));
    expect(find(r, 'kinderabzug')).toBe(chf(-3_700));
    expect(wealth(r, 'freibetrag-kinder')).toBe(chf(-50_000));
    expect(r.icc?.taxes.childCredit?.amount).toBe(chf(-50));
    expect(r.icc?.splitting).toBe(true);
    expect(r.assumptions).toContainEqual(NOTE.shared_apart_more);
  });

  it('who has Vollsplitting and the child deduction, by the answer', () => {
    const by = (sharedCare: SharedCare) => {
      const r = computeReturn({ ...input, sharedCare });
      return [r.icc?.splitting, find(r, 'kinderabzug'), r.icc?.taxes.childCredit?.amount ?? 0];
    };
    expect(by('apart_less')).toEqual([false, chf(-3_700), chf(-50)]);
    expect(by('together_more')).toEqual([true, chf(-7_400), chf(-100)]);
    expect(by('together_less')).toEqual([false, 0, 0]);
  });

  it('with child support: the one who receives it counts the child (StG § 36 Abs. 7)', () => {
    const receives = computeReturn({ ...input, childSupport: 'receives' });
    expect([receives.icc?.splitting, find(receives, 'kinderabzug')]).toEqual([true, chf(-7_400)]);
    const pays = computeReturn({
      ...input,
      childSupport: 'pays',
      household: { ...input.household, childSupportPaid: amt(7_200) },
    });
    expect([pays.icc?.splitting, find(pays, 'kinderabzug')]).toEqual([false, 0]);
    expect(find(pays, 'kinderalimente-bezahlt')).toBe(chf(-7_200));
    expect(find(pays, 'drittbetreuung')).toBe(0);
    expect(pays.notCounted).toContainEqual(NOTE.childcareOtherParent);
  });

  it('not computed without the answers, or for an adult child', () => {
    const noSupport = { ...input };
    delete noSupport.childSupport;
    expect(computeReturn(noSupport).unsupported).toEqual([NOTE.childSupport]);
    const noCare = { ...input };
    delete noCare.sharedCare;
    expect(computeReturn(noCare).unsupported).toEqual([NOTE.sharedCare]);
    const adult = computeReturn({
      ...input,
      children: [{ custody: 'shared', band: 'training', under14: false }],
    });
    expect([adult.icc, adult.unsupported]).toEqual([null, [NOTE.adultShared]]);
  });
});
