// Deterministic Valais cantonal and communal income and wealth tax (impôts cantonal et communal), and
// the federal tax the tax office derives from the same return, tax year 2026, every constant cited
// (SPEC.md section 7). Pure functions and data, wired into the extension as a preview behind the
// canton registry (extension/src/cantons.ts, docs/design/cantons.md). The federal rules, the pillar
// 3a rule and the helpers every canton shares are in packages/rules-ch.
// Citations: "p." is the page of the PDF file. The return's codes are those of the 2025 form
// (vs-2025-form-personnes-physiques), the 2026 one isn't published yet.
export { computeReturn, allLines } from './compute.js';
export {
  assess,
  communeOf,
  communeRef,
  subtotals,
  taxCut,
  VsInputError,
  VsUnsupported,
  type VsAssessInput,
} from './assess.js';
export {
  isVsTaxYear,
  VS_TAX_YEARS,
  vsParamsFor,
  type VsTaxYear,
  type VsYearParams,
} from './params.js';
export type { VsAmounts } from './amounts.js';
export { communeByBfs, communesFor, slugOf, type VsCommune } from './communes.js';
export {
  ANNEX5,
  ANNEX5_CODES,
  ASSETS,
  byLine,
  DEBTS,
  DEDUCTIONS,
  FEDERAL_RUBRICS,
  GENERAL,
  INCOME,
  OFFICE,
  PERSON_CODES,
  PERSONAL,
  rubric,
  RUBRICS,
  WEALTH_RUBRICS,
  WEALTH_SOCIAL,
  wealthRubric,
  type Rubric,
  type RubricCode,
  type WealthCode,
} from './rubrics.js';
export {
  incomeRate,
  incomeTax,
  incomeTaxExact,
  wealthRate,
  wealthTax,
  wholeHundreds,
  wholeThousands,
  type IncomeScale,
  type IndexedScale,
  type WealthScale,
} from './tariff.js';
export {
  carCost,
  childAmount,
  debtInterestDeduction,
  fromThird,
  modestIncome,
  pensionerAlone,
  securitiesFlat,
  sideJobFlat,
} from './rules.js';
export { VS_RULES } from './law.js';
export { ESTIMATE_TEXT, NOTE } from './explain.js';
export type { Cited } from '@taxpresso/rules-ch';
export type * from './types.js';
// Valais behind the canton interface (packages/rules-ch, canton.ts).
export { rules, valaisInput, type ValaisCantonal } from './canton.js';
export { VS_BUSINESS } from './business.js';
export { VS_LUMP_SUM, VS_LUMP_SUM_CUT, VS_LUMP_SUM_RATE, vsLumpSumRate } from './capital.js';
export { VS_HOME, VS_RENTAL_VALUE, VS_TURNS_TEN } from './home.js';
export { VS_PART_YEAR, vsPeriodParams } from './part-year.js';
// The federal tax, as the tax office derives it from the return.
export { FEDERAL_NOTE, federalReturn, federalTotals } from './ifd.js';
// The ledger read into Valais's household input, its keys and the communes its questionnaire offers.
export {
  NOTE_VALUABLES,
  VALAIS_READING,
  valaisInputFromFacts,
  type ValaisLedgerInput,
} from './from-ledger.js';
export {
  CHILD_AGES,
  churchCommunes,
  CONFESSIONS,
  communeOfAnswer,
  communeOptions,
  LIVING,
  vsKeys,
  type ChildAge,
  type CommuneOption,
  type Living,
} from './keys.js';
// How a Valais result reads in the generic views, and the official terms of the return.
export { view } from './view.js';
export { VS_TERMS } from './terms.js';
export {
  VS_CITED_DOCUMENTS,
  VS_OFFICIAL_DOCUMENTS,
  type OfficialDocument,
} from './official-documents.js';
