// Tax at source in the cantons other than Geneva, tax year 2026: what a canton's file
// (./cantons/<c>.ts) says, and the federal rules it stands on. A person without a settlement permit
// (C) is taxed at source on their pay; an ordinary assessment follows when the law makes it
// compulsory, or when they ask for it (nachträgliche ordentliche Veranlagung, NOV; taxation
// ordinaire ultérieure, TOU; tassazione ordinaria ulteriore, TOU). Geneva has its own
// (packages/rules-ge, 2026/tou.ts and source-tax/), which nothing here changes.
//
// The federal law and the federal tax administration's circular 45 hold in every canton (the
// cantonal laws repeat them); what differs is in the canton's file: from which other income and
// wealth the assessment is compulsory, the church letter of the tariff, how to ask, the names. A
// canton that publishes no amount says so ('not_published'): nothing is guessed. The tables are
// apart (./tables.ts), so that nothing which reads the law brings them along.
import type { SupportedCanton } from '../keys/canton.js';
import type { Text } from '../core/types.js';
import type { Cited } from '../core/cited.js';

export type SourceTaxCanton = Exclude<SupportedCanton, 'GE'>;

/** Which other income, not taxed at source, makes the ordinary assessment compulsory. */
export type OtherIncomeLimit = (
  | { kind: 'at_least' | 'above'; centimes: number }
  /** Any amount. */
  | { kind: 'any' }
  /** The law names the case, and no document of the canton gives an amount. */
  | { kind: 'not_published' }
) & {
  /** What else the canton says about it, as a sentence of its own. */
  also?: Text;
  /** The canton says that a property abroad counts as one in Switzerland does. */
  abroad?: 'counts';
  source: string;
};

/** From which taxable wealth on 31 December the ordinary assessment is compulsory. */
export type WealthLimit = (
  | {
      kind: 'at_least' | 'above';
      centimes: number;
      /** For a couple; absent where the canton gives one amount only. */
      coupleCentimes?: number;
      /** The couple's amount is a single parent's too. */
      singleParentAsCouple?: true;
      /**
       * What the amounts are measured on, where it isn't the taxable wealth. not_said: the canton
       * says "wealth" only. net: what is owned less the debts, the amounts being the ones a canton
       * leaves free of wealth tax: above them there is a taxable wealth, whatever its size.
       * after_debts: a taxable wealth, with the debts taken off and nothing else said.
       */
      basis?: 'not_said' | 'net' | 'after_debts';
      /** What each minor child adds to the amounts. */
      perChildCentimes?: number;
    }
  /** Any taxable wealth. */
  | { kind: 'any' }
  | { kind: 'not_published' }
) & { also?: Text; source: string };

/** Who pays church tax at source: the last letter of the tariff, Y (with) or N (without). */
export type ChurchLetter =
  /** The canton publishes one variant, without church tax. */
  | { kind: 'none'; source: string }
  /**
   * From the church answer the canton's return already asks for (`key`): Y for the churches in
   * `payers`. `couple`: whose church counts for a couple's tariff: the person's own, or either's.
   */
  | {
      kind: 'answer';
      key: string;
      payers: readonly string[];
      couple: 'own' | 'either' | 'not_said';
      source: string;
    }
  /**
   * The canton's tariffs hold church tax for everyone, member or not, and have no church letter.
   * `payers` (of the answer to `key`) owe it in an ordinary assessment too; the others get it back.
   */
  | { kind: 'included'; key: string; payers: readonly string[]; source: string };

export interface SourceTaxLaw {
  canton: SourceTaxCanton;
  taxYear: 2026;
  /**
   * month: the rate of each month's pay (a 13th salary raises it in the month it is paid). year:
   * the rate of the whole year's pay.
   */
  model: Cited<'month' | 'year'>;
  /** The official tariff file the tables were read from. */
  tariffFile: string;
  church: ChurchLetter;
  /** A single parent whose children live with them half the time: only where the canton says it. */
  singleSharedCustody?: Cited<'A0'>;
  names: {
    /** Tax at source: "Quellensteuer". */
    tax: string;
    /** The ordinary assessment afterwards: "nachträgliche ordentliche Veranlagung". */
    assessment: string;
    /** Its usual short name: "NOV", "TOU". */
    short: string;
  };
  /** Gross pay taxed at source per person and year, from which the assessment is compulsory. */
  gross: Cited<number>;
  otherIncome: OtherIncomeLimit;
  /** Self-employment makes it compulsory whatever it earns, beside the amount for other income. */
  selfEmployment?: Cited<'any'>;
  wealth: WealthLimit;
  /** Asking for it when it isn't compulsory: what to do, and the canton's official page or form. */
  request: { how: Text; url: string; label: Text; source: string };
  /** What happens, and what to do, when it is compulsory. */
  compulsory: { how: Text; source: string };
  /** Points of the canton's documents the user should know: what they leave open or word differently. */
  notes: {
    text: Text;
    source: string;
    /** For whoever has a choice only: not said when the assessment is compulsory or in place. */
    unlessCompulsory?: true;
  }[];
  facts: SourceTaxLawFacts;
}

/** Where each statement about the ordinary assessment is written, for the canton. */
export interface SourceTaxLawFacts {
  who: string;
  benefits: string;
  compulsoryCases: string;
  previousTou: string;
  /** Back to tax at source after an ordinary assessment: a separation, a divorce, a lost C permit. */
  backToSource: string;
  onRequest: string;
  deadline: string;
  leaving: string;
  irrevocable: string;
  everyYearAfter: string;
  spouseIncluded: string;
  withheldCredited: string;
  deductionsOnlyWithTou: string;
  howToRequest: string;
  toOrdinary: string;
  partYear: string;
  mixedCouple: string;
  benefitsTaxedByInsurer: string;
}

const LIFD = 'ch-na-law-lifd';
const OIS = 'ch-na-ordonnance-impot-source';
const C45 = 'ch-na-is-circulaire-45';

/** The federal rules, which hold in every canton. */
export const FEDERAL_SOURCE_TAX = {
  who: `${LIFD} p. 49 (art. 83 al. 1 and 2)`,
  benefits: `${LIFD} p. 49 (art. 84 al. 2 let. a and b)`,
  compulsoryCases: `${LIFD} p. 51 (art. 89 al. 1); ${OIS} p. 5 (art. 9); ${C45} p. 64 and 65 (ch. 11.2)`,
  previousTou: `${LIFD} p. 51 (art. 89 al. 5, art. 89a al. 5); ${OIS} p. 5 (art. 9 al. 4)`,
  backToSource: `${OIS} p. 6 (art. 13 al. 1 and 2); ${C45} p. 65 (ch. 11.2)`,
  onRequest: `${LIFD} p. 51 (art. 89a al. 1); ${OIS} p. 5 (art. 10 al. 1)`,
  deadline: `${LIFD} p. 51 (art. 89a al. 3); ${OIS} p. 5 (art. 10 al. 1)`,
  leaving: `${LIFD} p. 51 (art. 89a al. 3); ${C45} p. 65 (ch. 11.3)`,
  irrevocable: `${OIS} p. 5 (art. 10 al. 1); ${C45} p. 65 (ch. 11.3)`,
  everyYearAfter: `${LIFD} p. 51 (art. 89a al. 5); ${C45} p. 65 (ch. 11.3)`,
  spouseIncluded: `${LIFD} p. 51 (art. 89a al. 2); ${C45} p. 65 (ch. 11.3)`,
  withheldCredited: `${LIFD} p. 51 (art. 89 al. 6); ${C45} p. 64 (ch. 11.1)`,
  deductionsOnlyWithTou: `${LIFD} p. 51 (art. 89a al. 4)`,
  howToRequest: `${C45} p. 65 (ch. 11.3)`,
  toOrdinary: `${OIS} p. 6 (art. 12)`,
  /** Less than twelve months: periodic pay counts over a year, a bonus as it is. */
  partYear: `${OIS} p. 5 (art. 9 al. 5); ${C45} p. 64 (ch. 11.2)`,
  mixedCouple: `${C45} p. 15 and 16 (ch. 4.2); ${LIFD} p. 51 (art. 89a al. 2)`,
  benefitsTaxedByInsurer: `${C45} p. 15 (ch. 4.1, barème G)`,
  /** The monthly tables, and the minimum tax where a canton has one. */
  tables: 'ch-na-is-recordformat-salaires p. 8 (ch. 4.3 and 4.4)',
} as const satisfies SourceTaxLawFacts & { tables: string };

/** CHF 120,000 gross per person and year (ch-na-ordonnance-impot-source art. 9 al. 1 and 3). */
export const FEDERAL_GROSS_LIMIT: Cited<number> = {
  value: 12_000_000,
  source: `${OIS} p. 5 (art. 9 al. 1 and 3)`,
};

/** The last day to ask for the ordinary assessment: 31 March of the next year. */
export const assessmentDeadline = (taxYear: number): string => `${taxYear + 1}-03-31`;

/** The most children the tables in Taxpresso count: A0 to A6, B0 to B6, C0 to C6, H1 to H6. */
export const TARIFF_CHILDREN = 6;

const COUNTS = Array.from({ length: TARIFF_CHILDREN + 1 }, (_, n) => n);

/** The tariff codes Taxpresso has for the cantons other than Geneva, without (N) and with (Y) church tax. */
export const SOURCE_TAX_CODES: readonly string[] = ['N', 'Y'].flatMap((letter) => [
  ...['A', 'B', 'C'].flatMap((t) => COUNTS.map((n) => `${t}${n}${letter}`)),
  ...COUNTS.slice(1).map((n) => `H${n}${letter}`),
]);

/** The codes a canton's payslips show: both letters, N alone, or none where church tax is in all. */
export function tariffCodes(law: SourceTaxLaw): readonly string[] {
  if (law.church.kind === 'answer') return SOURCE_TAX_CODES;
  const without = SOURCE_TAX_CODES.filter((c) => c.endsWith('N'));
  return law.church.kind === 'none' ? without : without.map((c) => c.slice(0, 2));
}
