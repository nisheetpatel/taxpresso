// Deterministic Solothurn State, communal, church and personal tax (Staats-, Gemeinde- und
// Kirchensteuern, Personalsteuer) and the federal tax, tax year 2026, every constant cited (SPEC.md
// section 7). Pure functions and data, wired into the extension behind the canton registry
// (extension/src/cantons.ts, docs/design/cantons.md). The federal rules, the pillar 3a rule and the
// helpers every canton shares are in packages/rules-ch.
// Citations: "p." is the page of the PDF file (the law and the ordinances print the same numbers).
export { computeReturn, allLines } from './compute.js';
export {
  SoInputError,
  asItem,
  assess,
  churchLevy,
  communeOf,
  incomeTotals,
  wealthTotals,
  type SoAssessInput,
} from './assess.js';
export {
  SO_TAX_YEARS,
  soParamsFor,
  isSoTaxYear,
  type SoTaxYear,
  type SoYearParams,
} from './params.js';
export type { SoAmounts } from './amounts.js';
export { churchShares } from './church.js';
export {
  CHURCHES,
  communeByRef,
  communesFor,
  foldName,
  percentOf,
  slugOf,
  type Church,
  type Confession,
  type SoCommune,
} from './communes.js';
export {
  ASSETS,
  DEBTS,
  DEDUCTIONS,
  FEDERAL_RUBRICS,
  FEDERAL_SOCIAL,
  INCOME,
  RUBRIC_ORDER,
  RUBRICS,
  rubric,
  SOCIAL,
  WEALTH_FREE,
  type FederalRubricCode,
  type Rubric,
  type RubricCode,
} from './rubrics.js';
export {
  incomeRate,
  incomeSimpleTax,
  stepsTotal,
  tariffFraction,
  wealthSimpleTax,
  type Divisor,
  type StepTariff,
} from './tariff.js';
export {
  donationDeduction,
  drivingCost,
  flatShare,
  mealsDeduction,
  medicalDeduction,
  pensionerDeduction,
  round5,
  twoEarnerDeduction,
} from './rules.js';
export {
  CHURCH_RULE,
  DIVISOR_RULE,
  MULTIPLIERS,
  PERSONAL_RULE,
  SHARED_CHILDREN,
  TAX_ROUNDING,
} from './law.js';
export { ESTIMATE_TEXT, NOTE } from './explain.js';
export type { Cited } from '@taxpresso/rules-ch';
export type * from './types.js';
// Solothurn behind the canton interface (packages/rules-ch, canton.ts).
export { solothurnInput, rules, type SolothurnCantonal } from './canton.js';
export { SO_BUSINESS } from './business.js';
export { SO_LUMP_SUM, SO_LUMP_SUM_SHARE } from './capital.js';
export { SO_HOME, SO_TURNS_TEN } from './home.js';
export { SO_PART_YEAR, soPeriodParams } from './part-year.js';
// The federal tax of a Solothurn household.
export { FEDERAL_NOTE, federalReturn, federalTotals } from './ifd.js';
// The ledger read into Solothurn's household input, its keys and the communes its questionnaire offers.
export {
  NOTE_VALUABLES,
  SOLOTHURN_READING,
  solothurnInputFromFacts,
  type SolothurnLedgerInput,
} from './from-ledger.js';
export {
  CHILD_AGES,
  communeOfAnswer,
  communeOptions,
  CONFESSIONS,
  soKeys,
  type CommuneOption,
} from './keys.js';
// How a Solothurn result reads in the generic views, and the official terms of the return.
export { view } from './view.js';
export { SO_TERMS } from './terms.js';
export { SO_OFFICIAL_DOCUMENTS, type OfficialDocument } from './official-documents.js';
