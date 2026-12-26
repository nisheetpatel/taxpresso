// The federal tax is the same in every canton (LIFD; packages/rules-ch): for the same household,
// Neuchâtel's federal tax must give Geneva's, to the centime. Checked on seeded synthetic households
// through the cantons' interfaces; then the places where Neuchâtel's return takes a federal
// deduction otherwise than Geneva's form, each pinned with its documents
// (docs/sources/ne/NOTES.md).
import type { HouseholdInput, PersonInput } from '@taxpresso/rules-ch';
import { COMMUNES_2026, rules as geneva } from '@taxpresso/rules-ge';
import { describe, expect, it } from 'vitest';
import { communesFor, rules as neuchatel, type NeuchatelCantonal } from '../src/index.js';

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

const R = rng(20261226);
const int = (lo: number, hi: number) => lo + Math.floor(R() * (hi - lo + 1));
const pick = <T>(xs: readonly T[]): T => xs[Math.floor(R() * xs.length)]!;
const maybe = (p = 0.5) => R() < p;
const status = () => pick(['stated', 'stated', 'verified', 'estimate', 'extracted'] as const);
const amt = (lo: number, hi: number) => ({ value: chf(int(lo, hi)), status: status() });

function person(id: 'p1' | 'p2'): PersonInput {
  const p: Record<string, unknown> = { id };
  if (maybe(0.9)) {
    // As on a real salary certificate: the contributions (boxes 9 and 10) are part of the salary.
    // From 25,000 net: under 20,000 Neuchâtel's flat costs are 10 %, not at least 2,000 (below).
    p.employments = Array.from({ length: int(1, 2) }, () => {
      const gross = int(25_000, 220_000);
      const part = (lo: number, hi: number) => amt(Math.floor(gross * lo), Math.floor(gross * hi));
      return {
        gross: { value: chf(gross), status: status() },
        ...(maybe(0.9) ? { socialContributions: part(0.05, 0.07) } : {}),
        ...(maybe(0.7) ? { pensionFund: part(0, 0.1) } : {}),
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
  const by = pick(['public_transport', 'car', 'motorbike', 'bike', 'walk', 'home', undefined]);
  if (by) {
    p.commuteMode =
      by === 'car' || by === 'motorbike'
        ? maybe()
          ? { by, transitUsable: true }
          : { by, transitUsable: false, kmOneWay: int(2, 80), days: int(50, 220) }
        : { by };
    if (by === 'public_transport' || (by === 'car' && maybe())) p.commuteCost = amt(200, 6_000);
  }
  if (maybe(0.6)) p.mealDays = int(0, 230);
  if (maybe(0.1)) p.otherProfessionalCosts = amt(100, 8_000);
  if (maybe(0.08)) p.trainingCosts = amt(100, 15_000);
  return p as unknown as PersonInput;
}

/**
 * A household both cantons compute without what their forms do differently (the cases below): no
 * benefits replacing a salary, no side job (Geneva's engine takes none), no net salary under 20,000,
 * no buy-in taken from a salary (box 10.2), no accounts or securities; medical costs or donations,
 * not both, only for one person taxed alone: Geneva's form takes their 5 % and 20 % after the
 * deduction for married couples and before the political parties, and the 20 % after the medical
 * costs; Neuchâtel's table takes both
 * on 6.16 (ne-2026-guide-depart-deces-pp p. 4).
 */
function household(): Shared {
  const civil = pick(['single', 'married', 'married', 'divorced', 'widowed'] as const);
  const couple = civil === 'married';
  const kids = maybe(0.4) ? int(1, 3) : 0;
  const shared = !couple && kids > 0 && maybe(0.5);
  const people = couple ? [person('p1'), person('p2')] : [person('p1')];
  // A single parent without a job: Neuchâtel doesn't count their childcare (LIFD art. 33 al. 3, a
  // direct link with a job, a training or an inability to earn), Geneva's engine does.
  const care = couple || people[0]!.employments !== undefined;
  const h: Record<string, unknown> = {
    taxYear: 2026,
    civilStatus: civil,
    people,
    children: Array.from({ length: kids }, () => {
      const under14 = maybe(0.3) ? maybe(0.7) : undefined;
      return {
        custody: shared && maybe(0.8) ? 'shared' : 'full',
        ...(care && maybe(0.4) ? { childcare: amt(500, 40_000) } : {}),
        ...(under14 !== undefined ? { under14 } : {}),
      };
    }),
  };
  if (shared) {
    h.childSupport = pick(['receives', 'pays', 'none'] as const);
    if (h.childSupport === 'none') h.ifdParentalScale = maybe();
  }
  const hh: Record<string, unknown> = {};
  if (maybe(0.9)) hh.healthPremiums = amt(500, 20_000);
  if (maybe(0.2)) hh.healthSubsidy = amt(100, 5_000);
  if (maybe(0.15)) hh.lifeInsurancePremiums = amt(500, 5_000);
  if (maybe(0.08)) hh.alimonyPaid = amt(1_000, 30_000);
  if (maybe(0.15)) hh.debtInterest = amt(100, 10_000);
  if (!couple && maybe(0.3)) hh.medicalCosts = amt(100, 20_000);
  else if (!couple && maybe(0.4)) hh.donations = amt(50, 30_000);
  else if (maybe(0.15)) hh.politicalParty = amt(100, 15_000);
  h.household = hh;
  return h as unknown as Shared;
}

/** What only Neuchâtel asks: each child's age band. */
const own = (h: Shared): NeuchatelCantonal =>
  h.children?.length
    ? {
        children: h.children.map((c) => ({
          band: c.under14 === false ? ('from14' as const) : pick(['under4', 'under14'] as const),
        })),
      }
    : {};

describe('the federal tax of a Neuchâtel household', () => {
  it('equals Geneva’s federal tax for the same household, to the centime (2,000 households)', () => {
    let compared = 0;
    let skipped = 0;
    for (let i = 0; i < 2_000; i++) {
      const h = household();
      const what = JSON.stringify(h);
      const commune = pick(communesFor(2026).value).bfs;
      const ne = neuchatel.computeReturn({ ...h, commune, cantonal: own(h) });
      const ge = geneva.computeReturn({ ...h, commune: pick(COMMUNES_2026).slug });
      // Neuchâtel's own tax not computed (childcare in alternating custody): nothing to compare.
      if (!ne.icc) {
        skipped++;
        continue;
      }
      expect(Boolean(ne.ifd), what).toBe(Boolean(ge.ifd));
      if (!ne.ifd || !ge.ifd) continue;
      compared++;
      expect(ne.ifd.taxableIncome.amount, what).toBe(ge.ifd.taxableIncome.amount);
      expect(ne.ifd.scale, what).toBe(ge.ifd.scale);
      expect(ne.ifd.scaleTax.amount, what).toBe(ge.ifd.scaleTax.amount);
      expect(ne.ifd.childReduction.amount, what).toBe(ge.ifd.childReduction.amount);
      expect(ne.ifd.tax.amount, what).toBe(ge.ifd.tax.amount);
      expect(Boolean(ne.ifd.tax.needsOk), what).toBe(Boolean(ge.ifd.tax.needsOk));
    }
    expect(compared).toBeGreaterThan(1_700);
    expect(skipped).toBeLessThan(250);
  }, 120_000);

  const alone = (p: Partial<PersonInput>, more: Partial<Shared> = {}): Shared => ({
    taxYear: 2026,
    commune: '',
    civilStatus: 'single',
    people: [{ id: 'p1', ...p }],
    household: { healthPremiums: { value: chf(20_000) } },
    ...more,
  });
  const both = (h: Shared) => ({
    ne: neuchatel.computeReturn({ ...h, commune: 'Neuchâtel' }).ifd!,
    ge: geneva.computeReturn({ ...h, commune: 'geneve' }).ifd!,
  });

  it('medical costs and donations: 5 % and 20 % of the same net income (6.16), as the canton’s table', () => {
    // Net salary 100,000, flat costs 3,000, premiums 2,700 (no pension fund): 6.16 is 94,300.
    // 6.17: 20,000 - 4,715 = 15,285. 6.18: at most 18,860. Geneva: 20 % of 94,300 - 15,285.
    const { ne, ge } = both(
      alone(
        { employments: [{ gross: { value: chf(100_000) } }] },
        {
          household: {
            healthPremiums: { value: chf(20_000) },
            medicalCosts: { value: chf(20_000) },
            donations: { value: chf(30_000) },
          },
        },
      ),
    );
    expect(ne.incomeAfterDeductions.amount).toBe(chf(94_300));
    expect(ne.items.find((i) => i.code === '6.17')?.amount).toBe(chf(-15_285));
    expect(ne.items.find((i) => i.code === '6.18')?.amount).toBe(chf(-18_860));
    expect(ge.taxableIncome.amount - ne.taxableIncome.amount).toBe(chf(18_860 - 15_803));
  });

  it('a net salary under 20,000: 10 % of it for other costs, not at least 2,000 (table, 6.4)', () => {
    // 15,000: Neuchâtel's 6.4 gives 1,500 for both taxes; Geneva's federal column 2,000.
    const { ne, ge } = both(alone({ employments: [{ gross: { value: chf(15_000) } }] }));
    expect(ne.items.find((i) => i.code === '6.4-autres')?.amount).toBe(chf(-1_500));
    expect(ne.taxableIncome.amount - ge.taxableIncome.amount).toBe(chf(500));
  });
});
