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
import { communeOfAnswer as zurichPlace } from '../../packages/rules-zh/src/index.js';
import { partOfAnswer, partOptions } from '../../packages/rules-vd/src/index.js';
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
  /** One of two unmarried people sharing a home, so not alone in it (the couples page). */
  shares?: boolean;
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

/** The canton's communes; one whose parts have rates of their own (Uster, Le Chenit) once per part. */
export function communes(canton: SupportedCanton): readonly { slug: string; name: string }[] {
  const all = CANTONS[canton].communes(CALC_YEAR);
  // Zurich's list has its parts already; Vaud's (fractions de commune) are a question of their own.
  if (canton !== 'VD') return all;
  const parts = partOptions(CALC_YEAR);
  return all.flatMap((c) => {
    const own = parts.filter((p) => p.commune === c.slug);
    if (!own.length) return [c];
    return own.map((p) => ({
      slug: p.value,
      name: p.part === c.name ? c.name : `${c.name}, ${p.part}`,
    }));
  });
}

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
export function ownAnswers(canton: SupportedCanton, ask: Ask, slug: string): object | undefined {
  const each = <T>(v: T) => Array.from({ length: ask.children }, () => v);
  const both = <T>(v: T) => Object.fromEntries(ask.salaries.map((_, i) => [PEOPLE[i]!, v]));
  const alone = ask.salaries.length === 1;
  const parent = alone && ask.children > 0;
  switch (canton) {
    case 'BE':
      return { ownHousehold: !ask.shares };
    case 'ZH': {
      const variant = zurichPlace(CALC_YEAR, slug)?.variant;
      return variant ? { communeVariant: variant } : undefined;
    }
    case 'VD': {
      const part = partOfAnswer(CALC_YEAR, slug, slug.split(':')[0]!);
      return {
        ...(part ? { communePart: part } : {}),
        ownHousehold: true,
        rent: { value: 0, status: 'estimate' },
        ...(parent ? { mainUpkeep: true } : {}),
      };
    }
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
    case 'NE':
      return { children: each({ band: 'under14' }) };
    case 'VS':
      return {
        children: each({ band: 'under6', under14: true }),
        ...(alone ? { living: 'alone' } : {}),
      };
    case 'TG':
      return { children: each({ band: 'under16', under14: true }) };
    case 'SO':
      return { childAges: each('under14'), ...(parent ? { mainUpkeep: true } : {}) };
    case 'JU':
      return {
        workRate: both(100),
        children: each({ age: 'child', under14: true }),
        ...(parent ? { aloneWithChildren: true } : {}),
      };
    default:
      return undefined;
  }
}

/** The household as the app's plans read it. */
export function household(ask: Ask): HouseholdInput {
  const entry: CantonEntry = CANTONS[ask.canton];
  const slug = ask.commune ?? mainCommune(ask.canton);
  const own = ownAnswers(ask.canton, ask, slug);
  return {
    canton: ask.canton,
    taxYear: CALC_YEAR,
    couple: ask.salaries.length > 1,
    children: ask.children,
    ...(entry.plan
      ? {
          other: {
            plan: entry.plan,
            commune: entry.communeOf?.(slug.split(':')[0], CALC_YEAR) ?? entry.plan.defaultCommune,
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

/** The household's income tax for the year in whole francs, nothing paid into pillar 3a. */
function taxOf(h: HouseholdInput): number | undefined {
  const tax = ordinaryTaxEstimator(h)?.taxWith(
    h.people.map((p) => ({ person: p.person, kind: 'pillar3a' as const, centimes: 0 })),
  );
  return tax && Number.isFinite(tax.totalCentimes) ? francs(tax.totalCentimes) : undefined;
}

/** What pillar 3a saves the household, or undefined when its canton's engine gives no tax. */
export function answer(ask: Ask): Answer | undefined {
  const h = household(ask);
  const plan = pillar3aPlan(h);
  const tax = taxOf(h);
  if (!plan.saving || tax === undefined) return undefined;
  if (![plan.saving.totalCentimes, plan.roomCentimes].every(Number.isFinite)) return undefined;
  return {
    room: francs(plan.roomCentimes),
    saving: francs(plan.saving.totalCentimes),
    tax,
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

// ---- The couples page (/en/married/): the same two salaries, with and without a wedding ----------

export interface Couple {
  canton: SupportedCanton;
  commune?: string | undefined;
  /** Both gross salaries of the year in whole francs (0: no income). No children. */
  salaries: readonly [number, number];
}

export interface Pair {
  /** Each one's own income tax, unmarried and living together, in whole francs. */
  apart: readonly [number, number];
  /** The couple's income tax, in whole francs. */
  married: number;
  /** What being married adds to the year's tax; negative: what it takes off. */
  more: number;
}

/** Both taxes of a couple without children, or undefined when its canton's engine gives one of them no tax. */
export function pair({ salaries, ...where }: Couple): Pair | undefined {
  const alone = (salary: number) =>
    // Without an income there is no income tax (a few cantons ask a small personal tax of everyone).
    salary > 0 ? taxOf(household({ ...where, salaries: [salary], children: 0, shares: true })) : 0;
  const [first, second] = [alone(salaries[0]), alone(salaries[1])];
  const married = taxOf(household({ ...where, salaries, children: 0 }));
  if (first === undefined || second === undefined || married === undefined) return undefined;
  return { apart: [first, second], married, more: married - first - second };
}

export interface PairRow extends Pair {
  canton: SupportedCanton;
}

/** The same couple in every canton's main town (its own commune in its own canton), cheapest wedding first. */
export function pairEverywhere(ask: Couple): PairRow[] {
  return CODES.flatMap((canton) => {
    const p = pair({ ...ask, canton, commune: canton === ask.canton ? ask.commune : undefined });
    return p ? [{ canton, ...p }] : [];
  }).sort((a, b) => a.more - b.more);
}

// ---- The communes page (/en/communes/): one salary in every commune ------------------------------

/** The year's income tax of one employee, single and without children, in whole francs. */
export const taxIn = (canton: SupportedCanton, commune: string, salary: number) =>
  taxOf(household({ canton, commune, salaries: [salary], children: 0 }));
