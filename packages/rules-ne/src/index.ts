// Deterministic Neuchâtel cantonal and communal income and wealth tax (impôt direct cantonal et
// communal), and the federal tax the tax office derives from the return, tax year 2026, every
// constant cited (SPEC.md section 7). Pure functions and data, wired into the extension as a preview
// behind the canton registry (extension/src/cantons.ts, docs/design/cantons.md). The federal rules,
// the pillar 3a rule and the helpers every canton shares are in packages/rules-ch.
// Citations: "p." is the page of the PDF file. The lines are those the 2025 guide explains
// (ne-2025-guide-instructions-generales-pp), its amounts of 2026 the canton's guide for departures
// and deaths (ne-2026-guide-depart-deces-pp); the return itself is not in the sources library
// (docs/sources/ne/NOTES.md).
export { computeReturn, allLines, COMPUTE_RULES } from './compute.js';
export {
  assess,
  ASSESS_RULES,
  asIncomeItem,
  asWealthItem,
  communeOf,
  communeRef,
  formLines,
  NeInputError,
  NeUnsupported,
  pc,
  rateText,
  subtotals,
  type NeAssessInput,
} from './assess.js';
export {
  isNeTaxYear,
  NE_TAX_YEARS,
  neParamsFor,
  type NeTaxYear,
  type NeYearParams,
} from './params.js';
export type { FlatShare, NeAmounts, Tapered } from './amounts.js';
export { communeByRef, communesFor, foldName, slugOf, type NeCommune } from './communes.js';
export {
  anyRubric,
  ASSETS,
  byForm,
  byWealthForm,
  COSTS,
  DEBTS,
  DEDUCTIONS,
  FEDERAL_RUBRICS,
  INCOME,
  lineNumber,
  rubric,
  RUBRICS,
  SOCIAL,
  WEALTH_RUBRICS,
  wealthRubric,
  type FederalCode,
  type Rubric,
  type RubricCode,
  type WealthCode,
} from './rubrics.js';
export { baseTax, inSteps, rateAmount, rateOf, rounded, taxAt, type NeScale } from './tariff.js';
export {
  carCost,
  otherCostsFlat,
  prorated,
  sideJobFlat,
  tapered,
  twoEarnerDeduction,
} from './rules.js';
export {
  amountSteps,
  childrenAtCharge,
  churchContribution,
  coefficientRule,
  communeMove,
  familyRate,
  sharedCustody,
  vehicleStep,
} from './law.js';
export { ESTIMATE_TEXT, NOTE } from './explain.js';
export type { Cited } from '@taxpresso/rules-ch';
export type * from './types.js';
// Neuchâtel behind the canton interface (packages/rules-ch, canton.ts).
export { neuchatelInput, rules, type NeuchatelCantonal } from './canton.js';
export { NE_BUSINESS, NE_BUSINESS_WEALTH } from './business.js';
export { NE_LUMP_SUM, NE_LUMP_SUM_RATE } from './capital.js';
export { NE_HOME, NE_TURNS_TEN, RENTAL_SLICES, rentalValueOf } from './home.js';
export { NE_PART_YEAR, nePeriodParams } from './part-year.js';
// The federal tax, as the tax office derives it from the return.
export {
  FEDERAL_CHAPTER,
  FEDERAL_DIFFERENT,
  FEDERAL_NOTE,
  federalLines,
  federalReturn,
} from './ifd.js';
// The ledger read into Neuchâtel's household input, its keys and the communes its questionnaire offers.
export {
  NEUCHATEL_READING,
  neuchatelInputFromFacts,
  NOTE_VALUABLES,
  type NeuchatelLedgerInput,
} from './from-ledger.js';
export { CHILD_AGES, communeOfAnswer, communeOptions, neKeys, type CommuneOption } from './keys.js';
// How a Neuchâtel result reads in the generic views, and the official terms of the return.
export { view } from './view.js';
export { NE_TERMS } from './terms.js';
export { NE_OFFICIAL_DOCUMENTS, type OfficialDocument } from './official-documents.js';
