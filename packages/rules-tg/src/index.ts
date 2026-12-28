// Deterministic Thurgau cantonal, communal and church income and wealth tax (Staats-, Gemeinde- und
// Kirchensteuer) and the federal tax the tax office derives from the same return, tax year 2026, every
// constant cited (SPEC.md section 7). Pure functions and data, wired into the extension behind the
// canton registry (extension/src/cantons.ts, docs/design/cantons.md). The federal rules, the pillar 3a
// rule and the helpers every canton shares are in packages/rules-ch.
// Citations: "p." is the page of the PDF file; the chapters of the tax office's practice (Thurgauer
// Steuerpraxis, StP) are short web pages, cited whole or with their number in brackets. No 2026 guide
// or form could be fetched, so no line has a Ziffer. Open points: docs/sources/tg/NOTES.md.
export { computeReturn, allLines } from './compute.js';
export {
  assess,
  asIncomeItem,
  asWealthItem,
  communeOf,
  communeRef,
  pc,
  percentOf,
  TgInputError,
  subtotals,
  type TgAssessInput,
} from './assess.js';
export {
  isTgTaxYear,
  TG_TAX_YEARS,
  tgParamsFor,
  type TgTaxYear,
  type TgYearParams,
} from './params.js';
export type { TgAmounts } from './amounts.js';
export { communeByBfs, communesFor, slugOf, type Confession, type TgCommune } from './communes.js';
export {
  ALLOWANCES,
  ASSETS,
  DEBTS,
  DEDUCTIONS,
  INCOME,
  NET_DEDUCTIONS,
  FEDERAL_RUBRICS,
  FEDERAL_SOCIAL,
  federalRubric,
  ORDER,
  PERSON_CODES,
  RUBRICS,
  rubric,
  SOCIAL,
  WEALTH_ORDER,
  WEALTH_RUBRICS,
  wealthRubric,
  type Rubric,
} from './rubrics.js';
export {
  bracketTenths,
  fourDecimals,
  incomeTariffTax,
  wealthTariffTax,
  type IncomeTariff,
  type IncomeTariffTax,
  type WealthTariff,
} from './tariff.js';
export {
  childcareDeduction,
  childDeduction,
  donations,
  insuranceCap,
  isMinor,
  oldDeduction,
  otherFlat,
  sideJobFlat,
  vehicleCost,
} from './rules.js';
export {
  buyInRule,
  childcareRule,
  childRule,
  churchRule,
  communeAtYearEnd,
  creditRule,
  familySituation,
  LAW_RULES,
  leastCollected,
  multipliedTax,
  otherCostsRule,
  sharedCustody,
  sideJobRule,
  splittingRule,
  tariffRounding,
} from './law.js';
export { ESTIMATE_TEXT, NOTE } from './explain.js';
export type { Cited } from '@taxpresso/rules-ch';
export type * from './types.js';
// Thurgau behind the canton interface (packages/rules-ch, canton.ts).
export { rules, thurgauInput, type ThurgauCantonal } from './canton.js';
export { TG_BUSINESS } from './business.js';
export { TG_LUMP_SUM, TG_LUMP_SUM_RATE } from './capital.js';
export { PROPERTY_TAX, TG_HOME } from './home.js';
export { TG_PART_YEAR, tgPeriodParams } from './part-year.js';
// The federal tax the tax office derives from the same return.
export { FEDERAL_NOTE, federalReturn, federalTotals } from './ifd.js';
// The ledger read into Thurgau's household input.
export {
  NOTE_VALUABLES,
  THURGAU_READING,
  thurgauInputFromFacts,
  type ThurgauLedgerInput,
} from './from-ledger.js';
// The keys of the questionnaire and the communes it offers.
export {
  CHILD_BANDS,
  communeOfAnswer,
  communeOptions,
  CONFESSIONS,
  SHARED_CARE,
  tgKeys,
  type CommuneOption,
} from './keys.js';
// How a Thurgau result reads in the generic views, and the official terms.
export { view } from './view.js';
export { TG_TERMS } from './terms.js';
export { TG_OFFICIAL_DOCUMENTS, type OfficialDocument } from './official-documents.js';
