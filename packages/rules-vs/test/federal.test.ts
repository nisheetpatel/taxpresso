// The federal tax is the same in every canton (LIFD; packages/rules-ch): for the same household, the
// federal tax Valais's authority derives from the return (./src/ifd.ts) must give Zurich's and
// Geneva's, to the centime. Checked on seeded synthetic households through the cantons' interfaces;
// then the lines for one household; then the two places where the order of the federal law (illness
// costs, donations, then the social deductions) is not the one of another canton's form, each
// pinned.
import { type HouseholdInput, type IfdTax, type Line, type PersonInput } from '@taxpresso/rules-ch';
import { COMMUNES_2026, rules as geneva } from '@taxpresso/rules-ge';
import { communesFor as zurichCommunes, rules as zurich } from '@taxpresso/rules-zh';
import { describe, expect, it } from 'vitest';
import {
  communesFor,
  federalTotals,
  rules as valais,
  type Item,
  type ValaisCantonal,
} from '../src/index.js';

/** A household as every canton takes it, without what only one asks for. */
type Shared = Omit<HouseholdInput, 'cantonal'>;

const chf = (francs: number) => Math.round(francs * 100);

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const R = rng(20261014);
const int = (lo: number, hi: number) => lo + Math.floor(R() * (hi - lo + 1));
const pick = <T>(xs: readonly T[]): T => xs[Math.floor(R() * xs.length)]!;
const maybe = (p = 0.5) => R() < p;
const status = () => pick(['stated', 'stated', 'verified', 'estimate', 'extracted'] as const);
const amt = (lo: number, hi: number) => ({ value: chf(int(lo, hi)), status: status() });

const VALAIS = communesFor(2026).value.map((c) => c.bfs);
const ZURICH = zurichCommunes(2026)
  .value.filter((c) => new Set(c.rates).size === 1)
  .map((c) => c.bfs);

function person(id: 'p1' | 'p2'): PersonInput {
  const p: Record<string, unknown> = { id };
  if (maybe(0.9)) {
    // As on a real salary certificate: the contributions (boxes 9 and 10) are part of the salary.
    p.employments = Array.from({ length: int(1, 2) }, () => {
      const gross = int(15_000, 220_000);
      const part = (lo: number, hi: number) => amt(Math.floor(gross * lo), Math.floor(gross * hi));
      return {
        gross: { value: chf(gross), status: status() },
        ...(maybe(0.9) ? { socialContributions: part(0.05, 0.07) } : {}),
        ...(maybe(0.7) ? { pensionFund: part(0, 0.1) } : {}),
        ...(maybe(0.1) ? { pensionBuyIn: part(0.01, 0.1) } : {}),
        ...(maybe(0.15) ? { canteen: true } : {}),
      };
    });
  }
  if (maybe(0.08)) p.pensionAvs = amt(10_000, 30_000);
  if (maybe(0.08)) p.pensionOccupational = amt(5_000, 40_000);
  if (maybe(0.05)) p.alimonyReceived = amt(1_000, 20_000);
  if (maybe(0.5)) p.pillar3a = amt(500, 9_000);
  if (maybe(0.1)) p.pensionBuyIn = amt(1_000, 30_000);
  if (maybe(0.2)) p.hasPensionFund = maybe();
  const by = pick(['public_transport', 'car', 'bike', 'walk', 'home', undefined] as const);
  if (by) {
    p.commuteMode =
      by === 'car'
        ? maybe()
          ? { by, transitUsable: true }
          : { by, transitUsable: false, kmOneWay: int(1, 80), days: int(50, 220) }
        : { by };
    if (by === 'public_transport' || (by === 'car' && maybe()) || (by === 'bike' && maybe())) {
      p.commuteCost = amt(200, 6_000);
    }
  }
  if (maybe(0.6)) p.mealDays = int(0, 240);
  if (maybe(0.1)) p.otherProfessionalCosts = amt(100, 8_000);
  if (maybe(0.08)) p.trainingCosts = amt(100, 15_000);
  return p as unknown as PersonInput;
}

/**
 * A household every canton computes without what their forms do differently: no benefits replacing a
 * salary, no side job, no payments to political parties; the illness costs as Zurich takes them, and
 * the donations of people alone as Geneva does.
 */
function household({ medical = false, donations = false } = {}): Shared {
  const civil = pick(['single', 'married', 'married', 'divorced', 'widowed'] as const);
  const couple = civil === 'married';
  const kids = maybe(0.4) ? int(1, 3) : 0;
  const shared = !couple && kids > 0 && maybe(0.4);
  const h: Record<string, unknown> = {
    taxYear: 2026,
    civilStatus: civil,
    people: couple ? [person('p1'), person('p2')] : [person('p1')],
    children: Array.from({ length: kids }, () => ({
      custody: shared && maybe(0.8) ? 'shared' : 'full',
      ...(maybe(0.4) ? { childcare: amt(500, 40_000) } : {}),
      ...(maybe(0.3) ? { under14: maybe(0.7) } : {}),
    })),
  };
  if (shared) {
    h.childSupport = pick(['receives', 'pays', 'none'] as const);
    h.ifdParentalScale = maybe();
  }
  const hh: Record<string, unknown> = {};
  if (maybe(0.7)) hh.healthPremiums = amt(2_000, 20_000);
  if (maybe(0.2)) hh.accidentPremiums = amt(100, 2_000);
  if (maybe(0.1)) hh.healthSubsidy = amt(500, 5_000);
  if (maybe(0.15)) hh.lifeInsurancePremiums = amt(500, 5_000);
  if (maybe(0.15)) hh.savingsInterest = amt(10, 2_000);
  if (maybe(0.08)) hh.alimonyPaid = amt(1_000, 30_000);
  if (maybe(0.15)) hh.debtInterest = amt(100, 10_000);
  if (maybe(0.1)) hh.bankFees = amt(10, 1_000);
  if (medical && maybe(0.3)) hh.medicalCosts = amt(100, 20_000);
  if (donations && !couple && maybe(0.3)) hh.donations = amt(50, 40_000);
  if (maybe(0.5)) {
    h.movable = Array.from({ length: int(1, 3) }, () => ({
      owner: pick(couple ? (['p1', 'p2', 'household'] as const) : (['p1', 'household'] as const)),
      ...(maybe(0.9) ? { value: amt(100, 2_000_000) } : {}),
      ...(maybe(0.7) ? { income: amt(0, 30_000) } : {}),
    }));
  }
  // Valais deducts 1 per mille of the securities without actual costs, for both taxes (1800):
  // actual costs above it, so that every canton deducts the same.
  const value = ((h.movable as { value?: { value: number } }[] | undefined) ?? []).reduce(
    (s, m) => s + (m.value?.value ?? 0),
    0,
  );
  const flat = Math.min(100_000, value / 1_000);
  if (value) hh.bankFees = { value: Math.ceil(flat / 100) * 100 + 100, status: status() };
  if (Object.keys(hh).length) h.household = hh;
  return h as unknown as Shared;
}

/** What only Valais asks: who you live with, each child's age, the AVS reference age. */
function own(h: Shared): ValaisCantonal {
  const pensioned = h.people.filter((p) => p.pensionAvs);
  return {
    ...(h.civilStatus !== 'married' ? { living: pick(['alone', 'others'] as const) } : {}),
    ...(h.children?.length
      ? {
          children: h.children.map((c) =>
            c.under14 === false
              ? { band: pick(['from6', 'from16'] as const), under14: false }
              : { band: pick(['under6', 'from6'] as const), under14: true },
          ),
        }
      : {}),
    ...(pensioned.length
      ? { referenceAge: Object.fromEntries(pensioned.map((p) => [p.id, maybe()])) }
      : {}),
  };
}

const vs = (h: Shared) => valais.computeReturn({ ...h, commune: pick(VALAIS), cantonal: own(h) });
const ge = (h: Shared) => geneva.computeReturn({ ...h, commune: pick(COMMUNES_2026).slug });
const zh = (h: Shared) =>
  zurich.computeReturn({
    ...h,
    commune: pick(ZURICH),
    ...(h.childSupport === 'none' ? { cantonal: { marriedTariff: h.ifdParentalScale } } : {}),
  });

/** The federal figures every canton's result gives, to compare. */
type IfdFigures = IfdTax & { taxableIncome: Line };

function expectSameFederal(a: IfdFigures, b: IfdFigures | null, what: string) {
  expect(b, what).not.toBeNull();
  expect(a.taxableIncome.amount, what).toBe(b!.taxableIncome.amount);
  expect(a.scale, what).toBe(b!.scale);
  expect(a.scaleTax.amount, what).toBe(b!.scaleTax.amount);
  expect(a.childReduction.amount, what).toBe(b!.childReduction.amount);
  expect(a.tax.amount, what).toBe(b!.tax.amount);
  expect(Boolean(a.tax.estimates?.length), what).toBe(Boolean(b!.tax.estimates?.length));
  expect(Boolean(a.tax.needsOk), what).toBe(Boolean(b!.tax.needsOk));
}

describe('the federal tax of a Valais return', () => {
  it('equals Zurich’s federal tax for the same household, to the centime, illness costs included (1,500 households)', () => {
    let compared = 0;
    for (let i = 0; i < 1_500; i++) {
      const h = household({ medical: true });
      const v = vs(h);
      if (!v.icc) continue;
      const z = zh(h);
      const what = JSON.stringify(h);
      expect(Boolean(v.ifd), what).toBe(Boolean(z.ifd));
      if (!v.ifd) continue;
      compared++;
      expectSameFederal(v.ifd, z.ifd, what);
    }
    expect(compared).toBeGreaterThan(1_100);
  });

  it('equals Geneva’s federal tax, with the donations of people alone (1,500 households)', () => {
    let compared = 0;
    for (let i = 0; i < 1_500; i++) {
      const h = household({ donations: true });
      const v = vs(h);
      if (!v.icc) continue;
      const g = ge(h);
      const what = JSON.stringify(h);
      expect(Boolean(v.ifd), what).toBe(Boolean(g.ifd));
      if (!v.ifd) continue;
      compared++;
      expectSameFederal(v.ifd, g.ifd, what);
    }
    expect(compared).toBeGreaterThan(1_100);
  });

  it('puts each federal deduction on its line of the return and of annex 5, in the order it comes off', () => {
    const h: Shared = {
      taxYear: 2026,
      commune: 6266,
      civilStatus: 'married',
      people: [
        {
          id: 'p1',
          employments: [
            {
              gross: { value: chf(110_000) },
              socialContributions: { value: chf(7_040) },
              pensionFund: { value: chf(7_700) },
            },
          ],
          commuteMode: { by: 'public_transport' },
          commuteCost: { value: chf(1_100) },
          mealDays: 200,
          pillar3a: { value: chf(7_258) },
          trainingCosts: { value: chf(2_000) },
        },
        {
          id: 'p2',
          employments: [
            { gross: { value: chf(50_000) }, socialContributions: { value: chf(3_200) } },
            { gross: { value: chf(4_000) }, side: true },
          ],
          hasPensionFund: false,
          pillar3a: { value: chf(9_000) },
        },
      ],
      children: [{ custody: 'full', childcare: { value: chf(12_000) } }, { custody: 'full' }],
      household: {
        healthPremiums: { value: chf(9_600) },
        medicalCosts: { value: chf(9_000) },
        donations: { value: chf(2_000) },
        politicalParty: { value: chf(300) },
        bankFees: { value: chf(200) },
      },
    };
    const r = valais.computeReturn({
      ...h,
      cantonal: {
        children: [
          { band: 'under6', under14: true },
          { band: 'from6', under14: false },
        ],
      },
    });
    const codes = r.ifd!.items.map((i) => `${i.code}:${i.person}`);
    expect(codes, codes.join(' ')).toEqual([
      '310:p1',
      '310a:p2',
      '420a:p2',
      '1800:household',
      '1910.1:p1',
      '1910.2:p1',
      '1910.5:p1',
      '1920.5:p2',
      '2210:p1',
      '2220:p2',
      '2512:household',
      '2520:household',
      '2560:household',
      '2570b:household',
      '2581:p1',
      '2565a:household',
      '2570a:household',
      'marie:household',
      '2510:household',
    ]);
    // The same income lines as the cantonal tax: a side job's flat costs of 800 are off both.
    expect(r.ifd!.grossIncome.amount).toBe(r.icc!.grossIncome.amount);
    expect(r.ifd!.items.find((i) => i.code === '420a')?.amount).toBe(chf(3_200));
    expect(r.total).toBe(r.icc!.taxes.total.amount + r.ifd!.tax.amount);
    // One limit applied alike in both taxes is said once, for both.
    expect(r.limits.filter((l) => l.code === '2220').map((l) => `${l.person} ${l.tax}`)).toEqual([
      'p2 both',
    ]);
    expect(r.limits.every((l) => l.rule)).toBe(true);
    const t = federalTotals(r.ifd!.items);
    expect(t.taxableIncome.amount).toBe(r.ifd!.taxableIncome.amount);
    expect(r.ifd!.netIncome.amount).toBe(r.ifd!.grossIncome.amount - r.ifd!.totalDeductions.amount);
  });
});

describe('the order of the federal law, where another canton’s form has its own', () => {
  const ded = (items: readonly Pick<Item, 'code' | 'amount'>[], code: string) =>
    -(items.find((i) => i.code === code)?.amount ?? 0);

  it('donations: at most 20 % of the income after the illness costs (LIFD art. 33a), as Geneva', () => {
    // 100,000 salary, 3 % off: 97,000. Costs 9,000 less 5 % of 97,000 = 4,150; 20 % of 92,850 =
    // 18,570. Zurich's form takes 20 % before the illness costs: 830 more.
    const h: Shared = {
      taxYear: 2026,
      commune: 6266,
      civilStatus: 'single',
      people: [{ id: 'p1', employments: [{ gross: { value: chf(100_000) } }] }],
      household: { medicalCosts: { value: chf(9_000) }, donations: { value: chf(50_000) } },
    };
    const v = valais.computeReturn({ ...h, cantonal: { living: 'alone' } }).ifd!;
    const g = geneva.computeReturn({ ...h, commune: 'geneve' }).ifd!;
    const z = zurich.computeReturn({ ...h, commune: 261 }).ifd!;
    expect(ded(v.items, '2565a')).toBe(chf(4_150));
    expect(ded(v.items, '2570a')).toBe(chf(18_570));
    expect(v.tax.amount).toBe(g.tax.amount);
    expect(ded(z.items, '324') - ded(v.items, '2570a')).toBe(chf(830));
  });

  it('the married couple deduction is a social one (LIFD art. 35), after the donations’ base: not as Geneva', () => {
    // Geneva's form takes the 2,800 before: its cap is 20 % of 2,800 = 560 lower.
    const h: Shared = {
      taxYear: 2026,
      commune: 6266,
      civilStatus: 'married',
      people: [
        { id: 'p1', employments: [{ gross: { value: chf(60_000) } }] },
        { id: 'p2', employments: [{ gross: { value: chf(40_000) } }] },
      ],
      household: { donations: { value: chf(50_000) } },
    };
    const v = valais.computeReturn(h).ifd!;
    const g = geneva.computeReturn({ ...h, commune: 'geneve' }).ifd!;
    const z = zurich.computeReturn({ ...h, commune: 261 }).ifd!;
    expect(ded(v.items, '2570a') - ded(g.items, '73.00')).toBe(chf(560));
    expect(ded(v.items, '2570a')).toBe(ded(z.items, '324'));
    expect(v.tax.amount).toBe(z.tax.amount);
  });
});
