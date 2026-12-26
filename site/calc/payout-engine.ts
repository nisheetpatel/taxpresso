// The payout page's sums (/en/payout/): the separate tax on a lump sum from a pension fund or
// pillar 3a, by the app's own engine, run in the visitor's browser. Nothing is sent anywhere.
import type {
  HouseholdInput,
  SupportedCanton,
  TaxResult,
} from '../../packages/rules-ch/src/index.js';
import { CANTONS } from '../../extension/src/cantons.js';
import { CALC_YEAR, CODES, communes, mainCommune, ownAnswers } from './engine.js';

export { CODES, communes, mainCommune };

/** Where the rate goes by the age and sex of the person paid: the lump sum counts as an annuity. */
export const BY_AGE: readonly string[] = ['TI', 'VS'];

export interface Payout {
  canton: SupportedCanton;
  /** A commune of the canton, by the value `communes` gives; absent, the canton's main one. */
  commune?: string | undefined;
  /** What is paid out in one year, in whole francs. */
  amount: number;
  /** A couple filing together. */
  married: boolean;
  /** These two count in the cantons of BY_AGE only. */
  age?: number;
  woman?: boolean;
}

type Rules = { computeReturn(input: HouseholdInput): TaxResult };

export interface PayoutTax {
  /** The canton, the commune and the federal tax together, in whole francs. */
  tax: number;
  /** The law doesn't settle a federal tax of less than CHF 25: then it is left out of `tax`. */
  small: boolean;
}

/** The tax on one lump sum, or undefined when the canton's engine gives none. */
export function payoutTax(ask: Payout): PayoutTax | undefined {
  const entry = CANTONS[ask.canton];
  const slug = ask.commune ?? mainCommune(ask.canton);
  const own = ownAnswers(
    ask.canton,
    { canton: ask.canton, salaries: ask.married ? [0, 0] : [0], children: 0 },
    slug,
  );
  const commune = entry.communeOf?.(slug.split(':')[0], CALC_YEAR) ?? slug;
  const capital = {
    benefits: [
      {
        person: 'p1',
        pillar: 'pillar2',
        amount: { value: ask.amount * 100 },
        date: `${CALC_YEAR}-06-01`,
        reason: 'retirement',
      },
    ],
    annuitant: { p1: { age: ask.age ?? 65, column: ask.woman ? 'women' : 'men' } },
  };
  const input = {
    taxYear: CALC_YEAR,
    commune,
    civilStatus: ask.married ? 'married' : 'single',
    people: ask.married ? [{ id: 'p1' }, { id: 'p2' }] : [{ id: 'p1' }],
    // Geneva's rules read the lump sums among the canton's own answers.
    ...(ask.canton === 'GE' ? { cantonal: { capital } } : { capital, cantonal: own ?? {} }),
  } as unknown as HouseholdInput;
  const paid = (entry.rules as unknown as Rules).computeReturn(input).capital;
  if (!paid?.icc) return undefined;
  const centimes = paid.icc.tax.amount + (paid.ifd?.tax.amount ?? 0);
  return { tax: Math.round(centimes / 100), small: !paid.ifd };
}

/** The same sum in equal parts, one a year, at the rates of the page's year: the taxes added up. */
export function spread(ask: Payout, years: number): PayoutTax | undefined {
  const part = payoutTax({ ...ask, amount: Math.round(ask.amount / years) });
  return part && { tax: part.tax * years, small: part.small };
}

/** How many years the page compares. */
export const YEARS = [1, 2, 3, 4, 5] as const;

export interface PayoutRow {
  canton: SupportedCanton;
  tax: number;
}

/** The same payout in every canton's main town (its own commune in its own canton), least tax first. */
export function payoutEverywhere(ask: Payout): PayoutRow[] {
  return CODES.flatMap((canton) => {
    const p = payoutTax({
      ...ask,
      canton,
      commune: canton === ask.canton ? ask.commune : undefined,
    });
    return p ? [{ canton, tax: p.tax }] : [];
  }).sort((a, b) => a.tax - b.tax);
}
