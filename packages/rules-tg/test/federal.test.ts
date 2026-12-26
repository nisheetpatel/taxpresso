// The federal tax is the same in every canton (LIFD; packages/rules-ch): for the same household, the
// federal tax Thurgau's tax office derives from the return (./src/ifd.ts) must give Geneva's federal
// tax, to the centime, and St. Gallen's (whose own test compares it with Zurich's, Bern's and others).
// Checked on seeded synthetic households through the three cantons' interfaces; then the lines for one household; then the places where Thurgau's
// documents take a federal deduction in their own way, each pinned with its document
// (docs/sources/tg/NOTES.md).
import { type HouseholdInput, type PersonInput } from '@taxpresso/rules-ch';
import { COMMUNES_2026, rules as geneva } from '@taxpresso/rules-ge';
import { communesFor as sgCommunes, rules as stGallen } from '@taxpresso/rules-sg';
import { describe, expect, it } from 'vitest';
import {
  communesFor,
  FEDERAL_NOTE,
  federalTotals,
  rules as thurgau,
  type ChildBand,
  type ThurgauCantonal,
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

const R = rng(20261015);
const int = (lo: number, hi: number) => lo + Math.floor(R() * (hi - lo + 1));
const pick = <T>(xs: readonly T[]): T => xs[Math.floor(R() * xs.length)]!;
const maybe = (p = 0.5) => R() < p;
const status = () => pick(['stated', 'stated', 'verified', 'estimate', 'extracted'] as const);
const amt = (lo: number, hi: number) => ({ value: chf(int(lo, hi)), status: status() });

/** Childcare in whole multiples of CHF 3, so four thirds of it is in whole francs. */
const thirds = () => ({ value: chf(3 * int(170, 8_300)), status: status() });

const THURGAU = communesFor(2026).value.map((c) => c.bfs);
const ST_GALLEN = sgCommunes(2026).value.map((c) => c.name);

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
  // No motorbike without public transport: St. Gallen's documents disagree on its rate per km, so it
  // computes no tax to compare with.
  const by = pick(['public_transport', 'car', 'bike', 'walk', 'home', undefined] as const);
  if (by) {
    p.commuteMode =
      by === 'car'
        ? maybe()
          ? { by, transitUsable: true }
          : { by, transitUsable: false, kmOneWay: int(1, 80), days: int(50, 240) }
        : { by };
    if (by === 'public_transport' || (by === 'car' && maybe())) p.commuteCost = amt(200, 6_000);
  }
  if (maybe(0.6)) p.mealDays = int(0, 240);
  if (maybe(0.1)) p.otherProfessionalCosts = amt(100, 8_000);
  if (maybe(0.08)) p.trainingCosts = amt(100, 15_000);
  return p as unknown as PersonInput;
}

/**
 * A household every canton computes without what their forms do differently (see the cases below,
 * and the other cantons' federal tests): no benefits replacing a salary, no medical costs or
 * donations, no payments to political parties, no side job. Its childcare is what counts: Thurgau is
 * given a third more, since it takes 75 % of what was paid (`paidInThurgau`).
 */
function household(): Shared {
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
      ...(maybe(0.4) ? { childcare: thirds() } : {}),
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
  if (Object.keys(hh).length) h.household = hh;
  if (maybe(0.5)) {
    h.movable = Array.from({ length: int(1, 3) }, () => ({
      owner: pick(couple ? (['p1', 'p2', 'household'] as const) : (['p1', 'household'] as const)),
      ...(maybe(0.9) ? { value: amt(100, 2_000_000) } : {}),
      ...(maybe(0.7) ? { income: amt(0, 30_000) } : {}),
    }));
  }
  return h as unknown as Shared;
}

/** The same household with four thirds of its childcare: Thurgau counts 75 % (StV § 11c). */
const paidInThurgau = (h: Shared): Shared => ({
  ...h,
  ...(h.children
    ? {
        children: h.children.map((c) =>
          c.childcare
            ? { ...c, childcare: { ...c.childcare, value: (c.childcare.value * 4) / 3 } }
            : c,
        ),
      }
    : {}),
});

/**
 * What only Thurgau asks: no church (opt-in), each child's age and training (a minor when its
 * custody is shared), nobody at the AHV age, and with shared custody without child support how the
 * parents live and who does more.
 */
function thurgauOwn(h: Shared): ThurgauCantonal {
  const couple = h.civilStatus === 'married';
  const band = (c: NonNullable<Shared['children']>[number]): ChildBand => {
    if (c.under14 !== false) return 'under16';
    return c.custody === 'shared'
      ? pick(['under16', 'minor', 'minor_training'] as const)
      : pick(['under16', 'minor', 'minor_training', 'training', 'training_20'] as const);
  };
  return {
    church: { p1: 'none', ...(couple ? { p2: 'none' as const } : {}) },
    old: { p1: false, ...(couple ? { p2: false } : {}) },
    ...(h.children?.length ? { children: h.children.map((c) => ({ band: band(c) })) } : {}),
    ...(h.childSupport === 'none'
      ? {
          sharedCare: pick(['together_more', 'together_less', 'apart_more', 'apart_less'] as const),
        }
      : {}),
  };
}

function three(h: Shared) {
  const tg = thurgau.computeReturn({
    ...paidInThurgau(h),
    commune: pick(THURGAU),
    cantonal: thurgauOwn(h),
  });
  const ge = geneva.computeReturn({ ...h, commune: pick(COMMUNES_2026).slug });
  const sg = stGallen.computeReturn({
    ...h,
    commune: pick(ST_GALLEN),
    cantonal: {
      church: { p1: 'none', ...(h.civilStatus === 'married' ? { p2: 'none' as const } : {}) },
      ...(h.children?.length
        ? {
            children: h.children.map((c) => ({
              stage: 'school' as const,
              minor: c.under14 !== false || maybe(),
            })),
          }
        : {}),
      ...(h.childSupport === 'none' ? { mainUpkeep: h.ifdParentalScale ?? false } : {}),
    },
  });
  return { tg, ge, sg };
}

describe('the federal tax of a Thurgau return', () => {
  it('equals Geneva’s and St. Gallen’s for the same household, to the centime (2,000 households)', () => {
    let compared = 0;
    for (let i = 0; i < 2_000; i++) {
      const h = household();
      const { tg, ge, sg } = three(h);
      const what = JSON.stringify(h);
      expect(tg.icc, what).not.toBeNull();
      expect(Boolean(tg.ifd), what).toBe(Boolean(ge.ifd));
      if (!tg.ifd || !ge.ifd) continue;
      compared++;
      for (const other of [ge.ifd, sg.icc ? sg.ifd : ge.ifd]) {
        expect(other, what).not.toBeNull();
        expect(tg.ifd.taxableIncome.amount, what).toBe(other!.taxableIncome.amount);
        expect(tg.ifd.scale, what).toBe(other!.scale);
        expect(tg.ifd.scaleTax.amount, what).toBe(other!.scaleTax.amount);
        expect(tg.ifd.childReduction.amount, what).toBe(other!.childReduction.amount);
        expect(tg.ifd.tax.amount, what).toBe(other!.tax.amount);
        expect(Boolean(tg.ifd.tax.estimates?.length), what).toBe(
          Boolean(other!.tax.estimates?.length),
        );
        expect(Boolean(tg.ifd.tax.needsOk), what).toBe(Boolean(other!.tax.needsOk));
      }
    }
    expect(compared).toBeGreaterThan(1_900);
  });

  it('puts each federal deduction on its line, in the return’s order, and cites the federal rules', () => {
    const r = thurgau.computeReturn({
      taxYear: 2026,
      commune: 4946,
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
      children: [
        { custody: 'full', under14: true, childcare: { value: chf(12_000) } },
        { custody: 'full', under14: false },
      ],
      household: {
        healthPremiums: { value: chf(9_600) },
        medicalCosts: { value: chf(9_000) },
        donations: { value: chf(2_000) },
        bankFees: { value: chf(200) },
      },
      cantonal: {
        church: { p1: 'none', p2: 'none' },
        children: [{ band: 'under16' }, { band: 'training' }],
      },
    });
    const codes = r.ifd!.items.map((i) => i.code);
    expect(codes, codes.join(' ')).toEqual(FEDERAL_LINES);
    expect(r.ifd!.items.find((i) => i.code === 'bund-ehepaare')?.sources.join(' ')).toMatch(
      /ch-2026-ifd-progression-deductions/,
    );
    // The same income lines as the cantonal tax: one income page.
    expect(r.ifd!.grossIncome.amount).toBe(r.icc!.grossIncome.amount);
    expect(r.total).toBe(r.icc!.taxes.total.amount + r.ifd!.tax.amount);
    const ded = (code: string) => r.ifd!.items.find((i) => i.code === code)?.amount;
    // Person 2: the federal 3 % flat on 46,800 is under its minimum, 2,000; the side job's, 20 % of
    // 4,000 = 800.
    expect(ded('berufskosten-p2')).toBe(chf(-2_000));
    expect(ded('nebenkosten-p2')).toBe(chf(-800));
    // Childcare: 75 % of 12,000, under the federal maximum too.
    expect(ded('drittbetreuung')).toBe(chf(-9_000));
    expect(r.limits.every((l) => l.rule)).toBe(true);
    const t = federalTotals(r.ifd!.items);
    expect(t.taxableIncome.amount).toBe(r.ifd!.taxableIncome.amount);
    expect(r.ifd!.netIncomeBase.amount).toBe(
      r.ifd!.grossIncome.amount - r.ifd!.totalDeductions.amount,
    );
  });

  it('a child who lives elsewhere: the federal tax is not computed, the cantonal one is', () => {
    const r = thurgau.computeReturn({
      taxYear: 2026,
      commune: 4946,
      civilStatus: 'married',
      people: [{ id: 'p1', employments: [{ gross: { value: chf(80_000) } }] }, { id: 'p2' }],
      children: [{ custody: 'full', under14: false, livesWithYou: false }],
      cantonal: { children: [{ band: 'training_20' }] },
    });
    expect(r.icc).not.toBeNull();
    expect([r.ifd, r.total, r.unsupported]).toEqual([null, null, [FEDERAL_NOTE.elsewhere]]);
  });
});

/** The federal lines of the household above, as the return orders them. */
const FEDERAL_LINES = [
  'lohn-p1',
  'lohn-p2',
  'nebenerwerb-p2',
  'fahrkosten-p1',
  'verpflegung-p1',
  'berufskosten-p1',
  'berufskosten-p2',
  'nebenkosten-p2',
  'saeule3a-p1',
  'saeule3a-p2',
  'versicherung',
  'vermoegensverwaltung',
  'drittbetreuung',
  'weiterbildung-p1',
  'zweiverdiener',
  'krankheit',
  'zuwendungen',
  'bund-kinder',
  'bund-ehepaare',
];

describe('illness costs and donations on the federal Nettoeinkommen', () => {
  const ded = (items: readonly { code: string; amount: number }[], code: string) =>
    -(items.find((i) => i.code === code)?.amount ?? 0);
  const h: Shared = {
    taxYear: 2026,
    commune: '',
    civilStatus: 'single',
    people: [{ id: 'p1', employments: [{ gross: { value: chf(100_000) } }] }],
    household: { medicalCosts: { value: chf(9_000) }, donations: { value: chf(50_000) } },
  };

  it('both are measured before the other, as St. Gallen, not as Geneva', () => {
    // 100,000 salary: the 3 % flat is 3,000, so the net income is 97,000. Costs 9,000 less 5 % of
    // it, 4,850: 4,150. Donations: at most 20 % of 97,000 = 19,400, where Geneva takes 20 % of
    // 92,850 (ch-2026-ifd-instructions-personnes-physiques p. 9: "revenu net selon chiffre 20").
    const tg = thurgau.computeReturn({ ...h, commune: 4566 }).ifd!;
    const ge = geneva.computeReturn({ ...h, commune: 'geneve' }).ifd!;
    const sg = stGallen.computeReturn({
      ...h,
      commune: 'St. Gallen',
      cantonal: { church: { p1: 'none' } },
    }).ifd!;
    expect(ded(tg.items, 'krankheit')).toBe(chf(4_150));
    expect(ded(tg.items, 'zuwendungen')).toBe(chf(19_400));
    expect(tg.taxableIncome.amount).toBe(sg.taxableIncome.amount);
    expect(ded(tg.items, 'zuwendungen') - ded(ge.items, '73.00')).toBe(chf(830));
  });
});
