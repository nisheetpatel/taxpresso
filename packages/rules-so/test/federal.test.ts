// The federal tax is the same in every canton (LIFD; packages/rules-ch): for the same household,
// Solothurn's federal tax must give Geneva's and Bern's, to the centime. Checked on seeded synthetic
// households through the three cantons' interfaces; then the lines for one household.
import type { HouseholdInput, PersonInput } from '@taxpresso/rules-ch';
import { communesFor as bernCommunes, rules as bern, type BernCantonal } from '@taxpresso/rules-be';
import { COMMUNES_2026, rules as geneva } from '@taxpresso/rules-ge';
import { describe, expect, it } from 'vitest';
import {
  communesFor,
  federalTotals,
  rules as solothurn,
  type ChildAge,
  type SolothurnCantonal,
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

const SOLOTHURN = communesFor(2026).value.map((c) => c.bfs);
const BERN = bernCommunes(2026).value.map((c) => c.bfs);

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
  const by = pick([
    'public_transport',
    'car',
    'motorbike',
    'bike',
    'walk',
    'home',
    undefined,
  ] as const);
  if (by) {
    p.commuteMode =
      by === 'car' || by === 'motorbike'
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
 * A household every canton computes without what their engines do differently (see the cases
 * below, and the other cantons' federal tests): no benefits replacing a salary, no medical costs or
 * donations, no payments to political parties, no side job. Childcare for a child of any age: the
 * costs of a child of 14 or more count in no canton's engine.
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
    children: Array.from({ length: kids }, () => {
      const under14 = maybe(0.3) ? maybe(0.7) : undefined;
      return {
        custody: shared && maybe(0.8) ? 'shared' : 'full',
        ...(maybe(0.4) ? { childcare: amt(500, 40_000) } : {}),
        ...(under14 !== undefined ? { under14 } : {}),
      };
    }),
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

/**
 * What only Solothurn asks: no church (opt-in), each child's age (under 14 when the household says so
 * or says nothing, as the other cantons take it), and in shared custody who mainly bears the
 * children's upkeep.
 */
function solothurnOwn(h: Shared): SolothurnCantonal {
  const ages = (h.children ?? []).map((c): ChildAge =>
    c.under14 === false ? pick(['under16', 'under18'] as const) : 'under14',
  );
  const church = {
    p1: 'none' as const,
    ...(h.civilStatus === 'married' ? { p2: 'none' as const } : {}),
  };
  return {
    church: ages.length ? { ...church, children: ages.map(() => 'none' as const) } : church,
    ...(ages.length ? { childAges: ages } : {}),
    ...(h.childSupport ? { mainUpkeep: h.ifdParentalScale ?? false } : {}),
  };
}

/** What only Bern asks (packages/rules-be, test/federal.test.ts). */
function bernOwn(h: Shared): BernCantonal {
  return {
    church: { p1: 'none', ...(h.civilStatus === 'married' ? { p2: 'none' as const } : {}) },
    ...(h.civilStatus !== 'married' ? { ownHousehold: true } : {}),
    ...(h.childSupport === 'none'
      ? { marriedTariff: h.ifdParentalScale ?? false, sharedChildWealth: 'half' as const }
      : {}),
  };
}

describe('the federal tax of a Solothurn household', () => {
  it('equals Geneva’s and Bern’s federal tax for the same household, to the centime (2,000 households)', () => {
    let compared = 0;
    let skipped = 0;
    for (let i = 0; i < 2_000; i++) {
      const h = household();
      const so = solothurn.computeReturn({
        ...h,
        commune: pick(SOLOTHURN),
        cantonal: solothurnOwn(h),
      });
      const ge = geneva.computeReturn({ ...h, commune: pick(COMMUNES_2026).slug });
      const be = bern.computeReturn({ ...h, commune: pick(BERN), cantonal: bernOwn(h) });
      const what = JSON.stringify(h);
      if (!so.icc) {
        skipped++;
        continue;
      }
      expect(Boolean(so.ifd), what).toBe(Boolean(ge.ifd));
      if (!so.ifd || !ge.ifd) continue;
      compared++;
      for (const other of [ge.ifd, be.icc ? be.ifd : ge.ifd]) {
        expect(so.ifd.taxableIncome.amount, what).toBe(other!.taxableIncome.amount);
        expect(so.ifd.scale, what).toBe(other!.scale);
        expect(so.ifd.tax.amount, what).toBe(other!.tax.amount);
        expect(Boolean(so.ifd.tax.estimates?.length), what).toBe(
          Boolean(other!.tax.estimates?.length),
        );
        expect(Boolean(so.ifd.tax.needsOk), what).toBe(Boolean(other!.tax.needsOk));
      }
      expect(so.total, what).toBe(so.icc.taxes.total.amount + so.ifd.tax.amount);
    }
    expect(compared).toBeGreaterThan(1_700);
    expect(skipped).toBeLessThan(200);
  });

  it('puts each federal deduction on the line of the same deduction, in the law’s order', () => {
    const v = (francs: number) => ({ value: chf(francs) });
    const r = solothurn.computeReturn({
      taxYear: 2026,
      commune: 2601,
      civilStatus: 'married',
      people: [
        {
          id: 'p1',
          employments: [
            { gross: v(110_000), socialContributions: v(7_040), pensionFund: v(7_700) },
          ],
          commuteMode: { by: 'public_transport' },
          commuteCost: v(1_100),
          mealDays: 200,
          pillar3a: v(7_258),
          trainingCosts: v(2_000),
        },
        {
          id: 'p2',
          employments: [
            { gross: v(50_000), socialContributions: v(3_200) },
            { gross: v(4_000), side: true },
          ],
          hasPensionFund: false,
          pillar3a: v(9_000),
        },
      ],
      children: [
        { custody: 'full', childcare: v(12_000) },
        { custody: 'full', under14: false },
      ],
      household: {
        healthPremiums: v(9_600),
        medicalCosts: v(9_000),
        donations: v(2_000),
        bankFees: v(200),
      },
      cantonal: {
        church: { p1: 'none', p2: 'none', children: ['none', 'none'] },
        childAges: ['under14', 'under18'],
      },
    });
    expect(r.ifd!.items.map((i) => `${i.code}:${i.person}`)).toEqual([
      'lohn:p1',
      'lohn:p2',
      'nebenerwerb:p2',
      'fahrkosten:p1',
      'verpflegung:p1',
      'berufskosten:p1',
      'berufskosten:p2',
      'nebenerwerb-kosten:p2',
      'vermoegensverwaltung:household',
      'zweitverdienst:household',
      'kinderbetreuung:household',
      'saeule3a:p1',
      'saeule3a:p2',
      'weiterbildung:p1',
      'versicherung:household',
      'krankheit:household',
      'spenden:household',
      'bund-ehepaar:household',
      'kinderabzug:household',
    ]);
    const item = (code: string) => r.ifd!.items.find((i) => i.code === code)!;
    // The federal side job flat of 2026: 20 % of 4,000 is 800, the minimum.
    expect(item('nebenerwerb-kosten').amount).toBe(chf(-800));
    expect(item('versicherung').amount).toBe(chf(-5_100));
    expect(item('krankheit').sources.join(' ')).toMatch(/ch-2026-ifd-instructions/);
    // The same income as the cantonal tax; a limit applied alike in both taxes is said once.
    expect(r.ifd!.grossIncome.amount).toBe(r.icc!.grossIncome.amount);
    expect(
      r.limits.filter((l) => l.code === 'saeule3a' && l.person === 'p2').map((l) => l.tax),
    ).toEqual(['both']);
    expect(r.limits.every((l) => l.rule)).toBe(true);
    expect(federalTotals(r.ifd!.items).taxableIncome.amount).toBe(r.ifd!.taxableIncome.amount);
  });
});
