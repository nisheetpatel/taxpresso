// The worked examples of the tax office's practice (Thurgauer Steuerpraxis, StP) and of the tariff's
// annex, against the engine:
// - tg-na-stp-37-1-einkommenssteuer (4.1, 4.2) and tg-2026-tariff-einfache-steuer p. 94: the tax on
//   60,000 (single) and on 120,000 and 650,000 (joint), at a multiplier of 300 %;
// - tg-na-stp-53-1-vermoegenssteuer-berechnung: a couple's wealth with two children;
// - tg-na-stp-188a-2-steuergutschrift: the tax credit for minor children;
// - tg-na-stp-34-19-versicherungspraemien (5.): insurance premiums and savings interest;
// - tg-na-stp-29-3-auto: the car's cost per km;
// - tg-na-stp-36-4-ahv-alter (2.2): the table of the deduction from the AHV age;
// - tg-na-stp-29-18-nebenerwerb: side jobs.
import { describe, expect, it } from 'vitest';
import {
  assess,
  computeReturn,
  incomeTariffTax,
  insuranceCap,
  oldDeduction,
  percentOf,
  sideJobFlat,
  tgParamsFor,
  vehicleCost,
  wealthTariffTax,
} from '../src/index.js';

const chf = (francs: number) => Math.round(francs * 100);
const amt = (francs: number) => ({ value: chf(francs) });
const P = tgParamsFor(2026);
const A = P.amounts;

describe('StP 37 Nr. 1 and the annex p. 94: income tax at 300 %', () => {
  it.each([
    [60_000, false, 2_875, 8_625],
    [120_000, true, 5_750.05, 17_250.15],
    [650_000, true, 46_922.2, 140_766.6],
  ])('taxable %d, joint %s: einfache Steuer %d, tax %d', (income, joint, simple, tax) => {
    const r = incomeTariffTax(P.income.value, chf(income), joint);
    expect(r.tax).toBe(chf(simple));
    expect(percentOf(r.tax, 30_000)).toBe(chf(tax));
  });
});

describe('StP 53 Nr. 1: wealth tax', () => {
  it('2,200,000 less debts 400,000, 200,000 for the couple and 2 x 100,000: 1,400,000, 4,620', () => {
    const free = A.wealthFree.value;
    const taxable = chf(2_200_000 - 400_000) - free.married - 2 * free.perChild;
    expect(taxable).toBe(chf(1_400_000));
    const w = wealthTariffTax(P.wealth.value, taxable);
    expect(w.tax).toBe(chf(1_540));
    expect(percentOf(w.tax, 30_000)).toBe(chf(4_620));
  });
});

describe('StP 188a Nr. 2: the tax credit for minor children', () => {
  const credit = (amount: number) => ({
    amount: chf(amount),
    how: { en: 'Two children', fr: 'Deux enfants', de: 'Zwei Kinder', it: 'Due figli' },
    sources: ['tg-na-law-steuergesetz § 188a Abs. 2 (p. 67)'],
  });
  const on = (income: number, amount: number) =>
    assess({
      taxYear: 2026,
      communeBfs: 4566,
      splitting: true,
      incomeItems: [{ code: 'lohn-p1', person: 'p1', amount: chf(income) }],
      wealthItems: [],
      childCredit: credit(amount),
    }).taxes;

  it('comes off the tax: 200 for two children', () => {
    const x = on(80_000, 200);
    expect(x.childCredit?.amount).toBe(chf(-200));
    expect(x.total.amount).toBe(x.cantonalIncome.amount + x.communalIncome.amount - chf(200));
  });

  it('is never more than the tax, and nothing is paid out (StG § 188a Abs. 3)', () => {
    // 26,000 joint: the rate of 13,000, 0.1231 %, 32.00; canton 34.90 (109 %), Frauenfeld 45.45.
    const x = on(26_000, 200);
    expect(x.simpleIncome.amount).toBe(chf(32));
    expect(x.childCredit?.amount).toBe(-chf(34.9 + 45.45));
    expect(x.total.amount).toBe(0);
  });
});

describe('StP 34 Nr. 19 ch. 5: insurance premiums and savings interest', () => {
  it('a single person: 2,000 + 350 + 150 = 2,500 in full; 2,000 + 1,450 + 150 = 3,600, at most 3,500', () => {
    const on = (premiums: number, interest: number) =>
      computeReturn({
        taxYear: 2026,
        communeBfs: 4566,
        civilStatus: 'single',
        people: [{ id: 'p1', employments: [{ gross: amt(80_000) }] }],
        household: {
          healthPremiums: amt(2_000),
          lifeInsurancePremiums: amt(premiums),
          savingsInterest: amt(interest),
        },
      }).icc?.items.find((i) => i.code === 'versicherung')?.amount;
    expect(on(350, 150)).toBe(chf(-2_500));
    expect(on(1_450, 150)).toBe(chf(-3_500));
  });

  it('the maxima: 7,000 a couple, 3,500 others, 1,000 per child, half in alternating custody', () => {
    const p = A.insurance.value;
    expect(insuranceCap(p, true, 0)).toBe(chf(7_000));
    expect(insuranceCap(p, true, 2)).toBe(chf(9_000));
    expect(insuranceCap(p, false, 0.5)).toBe(chf(4_000));
  });
});

describe('StP 29 Nr. 3: the car per km', () => {
  it.each([
    [4_500, 2_550],
    [8_000, 4_000],
    [12_150, 5_660],
  ])('%d km a year: %d', (km, cost) => {
    // Half a km one way, so the yearly distance is the days' number.
    expect(vehicleCost(0.5, km, A.travel.value.car)).toBe(chf(cost));
  });
});

describe('StP 36 Nr. 4 ch. 2.2: the deduction from the AHV age, by Reineinkommen', () => {
  it.each([
    [17_899, 4_200],
    [17_900, 4_000],
    [18_899, 4_000],
    [18_900, 3_800],
    [36_900, 200],
    [37_899, 200],
    [37_900, 0],
    [90_000, 0],
  ])('others, %d: %d', (net, off) => {
    expect(oldDeduction(chf(net), false, A.old.value)).toBe(chf(off));
  });
  it.each([
    [25_299, 4_200],
    [25_300, 4_000],
    [44_300, 200],
    [45_299, 200],
    [45_300, 0],
  ])('couples, %d: %d each', (net, off) => {
    expect(oldDeduction(chf(net), true, A.old.value)).toBe(chf(off));
  });
});

describe('BKV § 4b, StP 29 Nr. 18: a side job', () => {
  it('20 % of its income, at least 800 and at most 2,400, never more than the income', () => {
    const p = A.sideJob.value;
    expect(sideJobFlat(chf(500), p)).toBe(chf(500));
    expect(sideJobFlat(chf(3_000), p)).toBe(chf(800));
    expect(sideJobFlat(chf(6_000), p)).toBe(chf(1_200));
    expect(sideJobFlat(chf(20_000), p)).toBe(chf(2_400));
  });
});

describe('the amounts, as the law and the ordinances print them', () => {
  it('are these', () => {
    expect(A.travel.value).toMatchObject({ max: chf(6_000), bikePerYear: chf(700) });
    expect(A.meals.value).toEqual({
      perDay: chf(15),
      perYear: chf(3_200),
      halfPerDay: chf(7.5),
      halfPerYear: chf(1_600),
    });
    expect(A.otherFlat.value).toEqual({ rateBp: 300, min: chf(2_000), max: chf(4_000) });
    expect(A.childcare.value).toEqual({ shareBp: 7_500, max: chf(10_100) });
    expect(A.party.value).toBe(chf(10_000));
    expect(A.training.value).toBe(chf(13_000));
    expect(A.donations.value).toEqual({ over: chf(200), max: chf(8_000), shareBp: 2_000 });
    expect(A.child.value).toEqual({
      base: chf(7_400),
      training: chf(8_500),
      trainingFrom20: chf(10_600),
    });
    expect(A.wealthFree.value).toEqual({
      married: chf(200_000),
      other: chf(100_000),
      perChild: chf(100_000),
    });
    expect(A.childCredit.value).toBe(chf(100));
  });
});
