// "Before 31 December": pillar 3a room and the tax it would save (SPEC.md section 8, group B).
// The saving is the rules engine run twice, with and without paying the room in. It is an
// estimate: from rough figures and flat deductions only; in Zurich with the rules its documents
// don't spell out applied as in the estimate.
import { PILLAR3A_2026, type Text } from '@taxpresso/rules-ch';
import {
  type Assumption,
  type Deduction,
  earnedOf,
  estimateSources,
  type HouseholdInput,
  type No3aReason,
  noTaxOf,
  notComputedWhy,
  ordinaryTaxEstimator,
  type PersonInput,
  pct,
  savingOf,
} from './tax-with.js';

export interface PersonResult {
  person: 'p1' | 'p2';
  capCentimes: number;
  /** True when the cap depends on an income we don't know yet (no pension fund). */
  capIsMaximum: boolean;
  paidCentimes: number;
  roomCentimes: number;
  /** Why this person has no room at all: no earned income in the year, or that isn't settled. */
  no3a?: No3aReason;
}

export interface SmallerPayment {
  paidInCentimes: number;
  savingCentimes: number;
}

export interface Pillar3aResult {
  people: PersonResult[];
  roomCentimes: number;
  /** An income is known, but the engine computes no tax for the household: why, in its words. */
  notComputed?: Text[];
  /** Only when at least one income is known. */
  saving?: {
    totalCentimes: number;
    cantonalCentimes: number;
    federalCentimes: number;
    /** What a payment smaller than the room saves: the engine run again for each. */
    smaller?: SmallerPayment[];
  };
  assumptions: Assumption[];
  sources: string[];
}

/** Payments people ask about when the whole room is too much for them. Not a tax value. */
const SMALLER_PAYMENTS = [1_000_00, 3_000_00, 5_000_00];

/** `centimes` paid in: into the first person's room, what is over into the other's. */
function split(centimes: number, room: readonly Deduction[]): Deduction[] {
  let left = centimes;
  return room.map((r) => {
    const paid = Math.min(left, r.centimes);
    left -= paid;
    return { ...r, centimes: paid };
  });
}

function capOf(p: PersonInput): { cap: number; isMaximum: boolean } {
  const c = PILLAR3A_2026.value;
  // Only employees and the self-employed may pay in (ch-na-law-opp3 p. 6, art. 7 al. 1).
  if (p.no3a) return { cap: 0, isMaximum: false };
  if (p.hasPensionFund) return { cap: c.capWithPensionFund, isMaximum: false };
  // Without a pension fund: a share of what every activity earns, a business's expected profit after
  // its owner's AVS contributions included (ch-2026-ifd-instructions-personnes-physiques p. 7).
  const earned = earnedOf(p);
  if (earned === undefined) return { cap: c.capWithoutPensionFund, isMaximum: true };
  return {
    cap: Math.min(c.capWithoutPensionFund, pct(Math.max(0, earned), c.shareWithoutPensionFundBp)),
    isMaximum: false,
  };
}

export function pillar3aPlan(h: HouseholdInput): Pillar3aResult {
  const assumptions = new Set<Assumption>(
    h.other
      ? [h.other.plan.assumptions.preview, 'flat_deductions_only']
      : ['flat_deductions_only', 'home_commune_rate'],
  );
  const people: PersonResult[] = h.people.map((p) => {
    const { cap, isMaximum } = capOf(p);
    return {
      person: p.person,
      capCentimes: cap,
      capIsMaximum: isMaximum,
      paidCentimes: p.paidCentimes,
      roomCentimes: Math.max(0, cap - p.paidCentimes),
      ...(p.no3a ? { no3a: p.no3a } : {}),
    };
  });
  const roomCentimes = people.reduce((sum, p) => sum + p.roomCentimes, 0);
  const sources = [PILLAR3A_2026.source, ...estimateSources(h)];
  // The canton's tax can't be computed for the year: the room, no saving, and why.
  const noTax = noTaxOf(h);
  if (noTax) assumptions.add(noTax);
  const estimator = noTax ? undefined : ordinaryTaxEstimator(h);
  if (!estimator) {
    const notComputed = notComputedWhy(h);
    return {
      people,
      roomCentimes,
      ...(notComputed ? { notComputed } : {}),
      assumptions: [...assumptions],
      sources,
    };
  }
  // The engine says what it assumed for this household.
  assumptions.clear();
  for (const a of estimator.assumptions) assumptions.add(a);
  if (h.people.some((p) => p.noFundAssumed && !p.no3a)) assumptions.add('no_pension_fund_assumed');
  // The room paid in on top of what each person already paid: the engine run with and without.
  const paid = h.people.map((p) => ({
    person: p.person,
    kind: 'pillar3a' as const,
    centimes: p.paidCentimes,
  }));
  const room = people.map((p) => ({
    person: p.person,
    kind: 'pillar3a' as const,
    centimes: p.roomCentimes,
  }));
  const saving = savingOf(estimator.taxWith, paid, room);
  const smaller = SMALLER_PAYMENTS.filter((c) => c < roomCentimes).map((c) => ({
    paidInCentimes: c,
    savingCentimes: savingOf(estimator.taxWith, paid, split(c, room)).totalCentimes,
  }));
  return {
    people,
    roomCentimes,
    saving: {
      totalCentimes: saving.totalCentimes,
      cantonalCentimes: saving.cantonalCentimes,
      federalCentimes: saving.federalCentimes,
      ...(smaller.length ? { smaller } : {}),
    },
    assumptions: [...assumptions],
    sources,
  };
}
