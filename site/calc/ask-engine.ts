// The sums of the page for people taxed at source (/en/source-tax/): what the canton's official
// table takes from the pay, what a tax return would come to, and how much there must be to deduct
// before the return is the cheaper one. The app's own engine and tables, in the visitor's browser.
import {
  type Deduction,
  ordinaryTaxEstimator,
  pillar3aPlan,
} from '../../packages/optimizer/src/index.js';
import type { SupportedCanton } from '../../packages/rules-ch/src/index.js';
import {
  cantonSourceTax,
  CantonTariffError,
  hasCantonTables,
  TARIFF_DATA,
} from '../../packages/rules-ch/src/source-tax/tables.js';
import { sourceTax } from '../../packages/rules-ge/src/index.js';
import { CALC_YEAR, CODES, household } from './engine.js';

/** From this gross pay a year a return is compulsory, for either of a couple (ch-na-ordonnance-impot-source p. 5, art. 9). */
export const MUST = 120_000;
/**
 * Closer than this, in francs a year, a rough salary doesn't settle it: pension fund contributions
 * differ with age by a few percent of the pay, which moves the tax of a return by hundreds of francs,
 * and a request can't be withdrawn.
 */
export const CLOSE = 500;

/**
 * The cantons whose tables Taxpresso has: Geneva's are its own. Not Jura: its tables always have the
 * church tax in them, which a return doesn't add for someone in no church, so the two don't compare.
 */
export const ASKING = CODES.filter(
  (c) => c === 'GE' || (hasCantonTables(c) && TARIFF_DATA[c].church.includes('N')),
);

/** Gross pay of the year in whole francs: one person, or a married couple (0: no income). No children, no church tax. */
export interface Pay {
  canton: SupportedCanton;
  commune?: string | undefined;
  salaries: readonly [number] | readonly [number, number];
}

export type Asked =
  | { kind: 'compulsory' | 'nothing' }
  | {
      kind: 'choice';
      /** The year's tax, in whole francs: taken from the pay, and with a return without more to deduct. */
      withheld: number;
      ordinary: number;
      /** What a return adds before any deduction; negative: what it takes off. */
      difference: number;
      /** Deductions from which a return is no dearer, to a hundred francs; undefined: none are enough. */
      need: number | undefined;
    };

const francs = (centimes: number) => Math.round(centimes / 100);

/** What the official table takes from the year's pay, in centimes, the same pay each month. */
function withheld({ canton, salaries }: Pay): number | undefined {
  // Alone; married with one income; married with two (ch-na-is-circulaire-45, ch. 4: A, B, C).
  const code = salaries.length === 1 ? 'A0N' : salaries.every((s) => s > 0) ? 'C0N' : 'B0N';
  let sum = 0;
  for (const s of salaries) {
    if (!s) continue;
    if (canton === 'GE') sum += sourceTax(CALC_YEAR, code, s * 100, 'year').taxCentimes;
    else if (hasCantonTables(canton)) {
      try {
        sum += cantonSourceTax(canton, code, s * 100).taxCentimes;
      } catch (e) {
        if (e instanceof CantonTariffError) return undefined;
        throw e;
      }
    } else return undefined;
  }
  return sum;
}

/** The income tax with a return, in centimes, by what there is to deduct (each by their share of the pay). */
function ordinary(pay: Pay): ((deductions: number) => number) | undefined {
  const estimator = ordinaryTaxEstimator(household({ ...pay, children: 0 }));
  if (!estimator) return undefined;
  const all = pay.salaries.reduce((a, b) => a + b, 0);
  return (deductions) =>
    estimator.taxWith(
      pay.salaries.map((s, i): Deduction => ({
        person: i ? 'p2' : 'p1',
        kind: 'lpp_buyin',
        centimes: Math.round((deductions * 100 * s) / all),
      })),
    ).totalCentimes;
}

/** A full pillar 3a for everyone who earns, in whole francs. */
export const room = (pay: Pay) =>
  francs(pillar3aPlan(household({ ...pay, children: 0 })).roomCentimes);

export function asked(pay: Pay): Asked | undefined {
  if (pay.salaries.some((s) => s >= MUST)) return { kind: 'compulsory' };
  const taken = withheld(pay);
  if (taken === undefined) return undefined;
  if (!taken) return { kind: 'nothing' };
  const tax = ordinary(pay);
  if (!tax) return undefined;
  const all = pay.salaries.reduce((a, b) => a + b, 0);
  let need: number | undefined;
  if (tax(0) <= taken) need = 0;
  else {
    // In steps of a hundred francs, up to half the pay: the tax only falls as deductions grow.
    let [low, high] = [0, Math.ceil(all / 200)];
    if (tax(high * 100) <= taken) {
      while (high - low > 1) {
        const middle = (low + high) >> 1;
        if (tax(middle * 100) <= taken) high = middle;
        else low = middle;
      }
      need = high * 100;
    }
  }
  return {
    kind: 'choice',
    withheld: francs(taken),
    ordinary: francs(tax(0)),
    difference: francs(tax(0)) - francs(taken),
    need,
  };
}

/** What a return adds to the year's tax with this much to deduct; negative: what it takes off. */
export function difference(pay: Pay, deductions: number): number | undefined {
  const [taken, tax] = [withheld(pay), ordinary(pay)];
  return taken === undefined || !tax ? undefined : francs(tax(deductions)) - francs(taken);
}

export type AskedRow = Asked & { canton: SupportedCanton };

/** The same pay in every canton's main town (the chosen commune in its own canton), the least to deduct first. */
export function askedEverywhere(pay: Pay): AskedRow[] {
  const last = (r: AskedRow) => (r.kind === 'choice' ? (r.need ?? 1e9) : Infinity);
  return ASKING.flatMap((canton) => {
    const a = asked({ ...pay, canton, commune: canton === pay.canton ? pay.commune : undefined });
    return a ? [{ ...a, canton }] : [];
  }).sort((a, b) => (last(a) === last(b) ? 0 : last(a) - last(b)));
}
