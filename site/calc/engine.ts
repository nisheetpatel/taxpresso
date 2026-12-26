// The pillar 3a page's sums (/en/3a/): the app's own tax engine, run in the visitor's browser on a
// rough salary, exactly as the app does before it has read a document (packages/optimizer,
// pillar3aPlan). Nothing is sent anywhere: the page has no server to send it to.
// site/calc/build.mjs bundles this file without what a sum doesn't need (the questions, the forms).
import {
  type HouseholdInput,
  ordinaryTaxEstimator,
  pillar3aPlan,
} from '../../packages/optimizer/src/index.js';
import type { SupportedCanton } from '../../packages/rules-ch/src/index.js';
import { CANTONS, type CantonEntry } from '../../extension/src/cantons.js';
import { pillar3aRight } from '../../extension/src/pillar3a-right.js';

/** The tax year of the page: its limits, its rates and its 31 December. */
export const CALC_YEAR = 2026;

export interface Ask {
  canton: SupportedCanton;
  /** A commune of the canton, by the value `communes` gives; absent, the canton's main one. */
  commune?: string | undefined;
  /** Gross salary of the year in whole francs, one per adult: two for a couple (0: no income). */
  salaries: readonly number[];
  children: number;
}

export interface Answer {
  /** What may be paid in this year, everyone together, in whole francs. */
  room: number;
  /** The income tax that payment saves, in whole francs. */
  saving: number;
  /** The income tax without it, in whole francs. */
  tax: number;
}

export const CODES = Object.keys(CANTONS) as SupportedCanton[];

export const communes = (canton: SupportedCanton) => CANTONS[canton].communes(CALC_YEAR);

/** The commune shown first: the canton's main town, as the app assumes it without an answer. */
export function mainCommune(canton: SupportedCanton): string {
  const c = CANTONS[canton];
  if (!c.plan) return 'geneve';
  const main = c.plan.defaultCommune;
  const found = communes(canton).find((x) => c.communeOf?.(x.slug, CALC_YEAR) === main);
  if (!found) throw new Error(`${canton}: no commune for ${main}`);
  return found.slug;
}

const PEOPLE = ['p1', 'p2'] as const;

/**
 * The answers the cantons ask for besides, for the household the page describes: employees working
 * full time all year, young children at home with both parents or with the only one, nobody retired,
 * and no rent, church or other deduction counted.
 */
function ownAnswers(canton: SupportedCanton, ask: Ask): object | undefined {
  const each = <T>(v: T) => Array.from({ length: ask.children }, () => v);
  const both = <T>(v: T) => Object.fromEntries(ask.salaries.map((_, i) => [PEOPLE[i]!, v]));
  const alone = ask.salaries.length === 1;
  const parent = alone && ask.children > 0;
  switch (canton) {
    case 'BE':
      return { ownHousehold: true };
    case 'VD':
      return {
        ownHousehold: true,
        rent: { value: 0, status: 'estimate' },
        ...(parent ? { mainUpkeep: true } : {}),
      };
    case 'BS':
      return {
        workRate: both(100),
        referenceAge: both(false),
        childrenMinor: each(true),
        ...(parent ? { cohabiting: false, mainUpkeep: true } : {}),
      };
    case 'TI':
      return { workRate: both(100), childrenMinor: each(true) };
    case 'ZG':
      return {
        children: each({ under15: true, minor: true }),
        ...(parent ? { mainCare: true } : {}),
      };
    case 'LU':
      return { children: each({ livesWithYou: true, under14: true }) };
    case 'SG':
      return {
        children: each({ stage: 'preschool', minor: true }),
        ...(parent ? { mainUpkeep: true } : {}),
      };
    case 'FR':
      return { children: each({ age: 'child', under14: true }) };
    case 'AG':
      return { childBands: each('under14'), ...(parent ? { mainUpkeep: true } : {}) };
    case 'BL':
      return { childrenOwnIncome: each(false), ...(parent ? { mainUpkeep: true } : {}) };
    default:
      return undefined;
  }
}

/** The household as the app's plans read it. */
export function household(ask: Ask): HouseholdInput {
  const entry: CantonEntry = CANTONS[ask.canton];
  const slug = ask.commune ?? mainCommune(ask.canton);
  const own = ownAnswers(ask.canton, ask);
  return {
    canton: ask.canton,
    taxYear: CALC_YEAR,
    couple: ask.salaries.length > 1,
    children: ask.children,
    ...(entry.plan
      ? {
          other: {
            plan: entry.plan,
            commune: entry.communeOf?.(slug, CALC_YEAR) ?? entry.plan.defaultCommune,
            ...(own ? { known: { cantonal: own } } : {}),
          },
        }
      : { commune: slug as NonNullable<HouseholdInput['commune']> }),
    people: ask.salaries.map((francs, i) => {
      const earns = francs > 0;
      return {
        person: PEOPLE[i]!,
        ...(earns ? { grossCentimes: francs * 100 } : {}),
        paidCentimes: 0,
        ...pillar3aRight({
          canton: ask.canton,
          sources: earns ? ['salary'] : [],
          fund: undefined,
          contributes: false,
          grossCentimes: earns ? francs * 100 : undefined,
          earns,
          partYear: false,
        }),
      };
    }),
  };
}

const francs = (centimes: number) => Math.round(centimes / 100);

/** What pillar 3a saves the household, or undefined when its canton's engine gives no tax. */
export function answer(ask: Ask): Answer | undefined {
  const h = household(ask);
  const plan = pillar3aPlan(h);
  const tax = ordinaryTaxEstimator(h)?.taxWith(
    h.people.map((p) => ({
      person: p.person,
      kind: 'pillar3a' as const,
      centimes: 0,
    })),
  );
  if (!plan.saving || !tax) return undefined;
  const all = [plan.saving.totalCentimes, tax.totalCentimes, plan.roomCentimes];
  if (!all.every(Number.isFinite)) return undefined;
  return {
    room: francs(plan.roomCentimes),
    saving: francs(plan.saving.totalCentimes),
    tax: francs(tax.totalCentimes),
  };
}

export interface Row extends Answer {
  canton: SupportedCanton;
}

/** The same household in every canton's main town (its own commune in its own canton), least tax first. */
export function everywhere(ask: Ask): Row[] {
  return CODES.flatMap((canton) => {
    const a = answer({ ...ask, canton, commune: canton === ask.canton ? ask.commune : undefined });
    return a ? [{ canton, ...a }] : [];
  }).sort((a, b) => a.tax - b.tax);
}
