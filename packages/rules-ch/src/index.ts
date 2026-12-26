// What every canton shares (docs/design/cantons.md, section 1): cited constants and exact integer
// arithmetic on centimes, the household input and the result's shapes, the deduction rules that
// take each canton's cited parameters, the federal direct tax (IFD), pillar 3a and pension limits,
// withholding tax and exchange rates, the ESTV source-tax record format, the ledger keys of the
// documents that are the same everywhere, and the canton interface. Every constant is cited
// (SPEC.md section 7). Pure functions and data: no canton, no network, no model.
export {
  estimated,
  type BracketScale,
  type Cited,
  type FederalStep,
  type Param,
} from './core/cited.js';
export {
  bracketTax,
  chf,
  federalScaleTax,
  floorFranc,
  pct,
  percent,
  round5,
  roundCentime,
  roundFranc,
  roundTo,
  share5,
  shareFranc,
  Trace,
} from './core/calc.js';
export { asksOnly, dayIn, decimals, inEach, say, text, type TextLang } from './core/text.js';
export { label, printed, UNLISTED, type FormLang } from './words/labels.js';
export type * from './core/types.js';
export {
  donationDeduction,
  flatProfessional,
  mealsDeduction,
  medicalDeduction,
  pillar3aCapWithoutFund,
  twoEarnerFederal,
} from './core/rules.js';
export {
  answered,
  francTotal,
  mealsCosts,
  mealsHow,
  medicalCosts,
  type Deduction,
  type FormBase,
  type RuleLimit,
  type RuleResult,
} from './core/items.js';
// The ledger read into the household input, the part every canton shares.
export {
  amountOf,
  ASSUMED_PREMIUMS,
  assumedPremiums,
  cantonInputFromFacts,
  factsOfYear,
  householdFromFacts,
  NET_SHARE_OF_GROSS_BP,
  onlyAssumed,
  periodFromFacts,
  type CantonAnswers,
  type CantonLedgerInput,
  type CantonLedgerReading,
  type CantonReading,
  type HouseholdReading,
  type MovableWealth,
  type PeriodReading,
} from './core/from-ledger.js';
// The federal direct tax (IFD): the constants of each year, the federal deductions keyed by
// concept, and the tax on a taxable income.
export {
  IFD_2025,
  IFD_2025_MARRIED,
  IFD_2025_SINGLE,
  type IfdAmounts,
  type MealAmounts,
  type Pillar3aAmounts,
} from './ifd/2025.js';
export {
  IFD_2026_CHILD_TAX_REDUCTION,
  IFD_2026_DEDUCTIONS,
  IFD_2026_MARRIED,
  IFD_2026_MINIMUM_COLLECTED,
  IFD_2026_SINGLE,
  IFD_PROFESSIONAL_FLAT_RATE_BP,
  ifdScaleTax2026,
  ifdTax2026,
} from './ifd/2026.js';
export { IFD_2026, IFD_2026_SIDE_JOB } from './ifd/2026-amounts.js';
export {
  IFD_TAX_YEARS,
  ifdParamsFor,
  ifdSideJobFlat,
  isIfdTaxYear,
  type IfdParams,
  type IfdTaxYear,
} from './ifd/params.js';
export {
  capPerChild,
  childcareCosts,
  childDeduction,
  commuteBase,
  commuteCosts,
  debtInterest,
  donations,
  federalChildcare,
  federalScale,
  IFD_NOTE,
  insurancePremiums,
  marriedCouple,
  pillar3a,
  politicalParty,
  professionalCosts,
  trainingCosts,
  twoEarner,
  type CaredChild,
  type ChildCare,
  type CommuteBase,
  type FederalChildcare,
  type FederalConcept,
} from './ifd/items.js';
export { ifdTax } from './ifd/assess.js';
// A year of arrival from abroad or of departure abroad: the days of tax liability, the conversion
// of periodic income to a year, the federal deductions reduced in proportion, the tax at the rate.
export {
  days360,
  forDays,
  forDaysEach,
  ifdPartYearParams,
  ifdTaxPartYear,
  partYear,
  PartYearError,
  partYearSources,
  toYear,
  type IfdPartYearTax,
  type PartYear,
  type PartYearKind,
} from './ifd/part-year.js';
// The same year for a canton's own tax: the canton's rules run twice, a full year for the rate and
// the period, and what its documents say of it (PartYearLaw).
export {
  daysText,
  dayWords,
  forDaysTax,
  forPeriod,
  ifdParamsOf,
  ifdTaxOf,
  mulDiv,
  partYearRefusals,
  partYearReturn,
  partYearSaid,
  wealthDay,
  PART_YEAR_MAXIMUM,
  PART_YEAR_MAXIMUM_DAYS,
  yearHousehold,
  yearRateLine,
  yearShare,
  type PartYearLaw,
  type PartYearRun,
  type YearRate,
} from './core/part-year.js';
// The federal tax on lump sums from the 2nd pillar and pillar 3a (art. 38 LIFD).
export { IFD_CAPITAL_FIFTH, IFD_CAPITAL_NOTE, ifdCapitalTax } from './ifd/capital.js';
export { IFD_OBJECTION, type ObjectionRule } from './ifd/objection.js';
// The canton interface (docs/design/cantons.md, section 2).
export type {
  CantonCode,
  CantonFiling,
  CantonRules,
  Commune,
  DocumentRule,
  LedgerView,
} from './canton.js';
// How a canton's result reads: one generic view for every canton (compute_tax, the estimate card,
// the final check, the plans).
export type {
  CapitalView,
  IncomeTax,
  ResultView,
  ViewLine,
  ViewRow,
  YearComparisonRow,
  YearPair,
} from './view.js';
// The official terms of a canton's form, for the generic texts (final check, plans, copy panel).
export type { CantonTerms, OfficialDocument } from './terms.js';
// Self-employment, the simple case: a sole proprietorship's year from its accounts, the owner's
// AVS/AI/APG contributions, the losses of earlier years (Geneva's annexe B reads it).
export {
  businessLine,
  businessYear,
  CHARGE_LINES,
  lossWindow,
  resultHow,
  REVENUE_LINES,
  SELF_EMPLOYMENT_FEDERAL,
  SELF_EMPLOYMENT_RULES,
  type BusinessFigure,
  type BusinessYear,
  type ChargeLine,
  type RevenueLine,
} from './business/self-employment.js';
// The same in the cantons other than Geneva: where each figure goes on a canton's return, what is
// refused, and the ledger's answers and documents read into it.
export {
  addParts,
  BUSINESS_REFUSED,
  BUSINESS_SAID,
  BUSINESS_TAX_YEAR,
  businessItems,
  businessLines,
  businessOf,
  businessRefusals,
  businessReturn,
  federalLines,
  joinItems,
  type BusinessEarned,
  type BusinessFigures,
  type BusinessLines,
  type BusinessOwn,
  type BusinessPart,
  type SelfEmploymentLaw,
} from './business/in-canton.js';
export {
  BUSINESS_MISSING,
  BUSINESS_OUTSIDE,
  BUSINESS_ROUGH,
  businessFromFacts,
  businessOfPerson,
  type BusinessReading,
  type PersonBusiness,
} from './business/ledger.js';
// Pillar 3a and the pension fund (2nd pillar): the federal limits, the same for every canton's tax.
export {
  LPP_ENTRY_SALARY,
  pensionFundAssumed,
  PILLAR3A_2026,
  PILLAR3A_2026_FACTS,
  PILLAR3A_WHO,
} from './pension/pillar3a.js';
export {
  LPP_BUYIN_FACTS,
  PILLAR3A_2025,
  PILLAR3A_CATCHUP_2026,
  PILLAR3A_CATCHUP_FACTS,
} from './pension/buy-ins.js';
// Swiss withholding tax (impôt anticipé), the foreign tax credit (DA-1) and the official exchange
// rates. `roundFrancExact` is the withholding module's own rounding to the franc (BigInt, it
// refuses anything but a safe integer); rules-ge has always exported it as `roundFranc`.
export {
  FOREIGN_RESIDUAL_RATES,
  IA_DEPOSIT_INTEREST_EXEMPT,
  IA_RATE,
  IA_ROUNDING,
  IES_MINIMUM,
  iaClaim,
  iaOn,
  residualRate,
  roundFranc as roundFrancExact,
  splitForeignTax,
  type ForeignIncomeKind,
  type ResidualLookup,
  type ResidualRate,
} from './withholding/withholding.js';
export {
  OFFICIAL_RATES,
  officialChf,
  officialChfOrLatest,
  type Conversion,
  type OfficialRate,
} from './withholding/exchange-rates.js';
// Real estate abroad: exempt, counted for the rate; debts and interest split by where the assets
// lie; the federal tax at the rate of the whole income (every canton's).
export {
  ABROAD_RULES,
  exemptPart,
  IFD_UPKEEP_FLAT,
  ifdTaxAtRate,
  shareAbroad,
  splitProblem,
  type IfdAtRate,
  type IncomeSplit,
} from './abroad/property.js';
// A property in Switzerland its owner lives in or lets: the federal rules (the rental value the
// canton sets, the upkeep, flat or actual), and the reform that ends the rental value in 2029.
export {
  federalUpkeep,
  federalUpkeepLine,
  RENTAL_VALUE_REFORM,
  rentalValueTaxed,
  SWISS_PROPERTY_INSTRUCTIONS,
  SWISS_PROPERTY_RULES,
  type FederalUpkeep,
} from './property/swiss.js';
// The home its owners live in, for every canton but Geneva: the engine each canton's law goes
// through, its reading of the ledger, and its keys.
export {
  HOME_NOTE,
  HOME_REFUSED,
  homeLimits,
  homeLines,
  federalFlatOpen,
  homeNet,
  perMilleTax,
  homeRefusals,
  homeReturn,
  olderThan,
  ownHome,
  type FlatUpkeep,
  type HomeFigures,
  type HomeLimit,
  type OwnHomeLaw,
} from './property/home.js';
export {
  HOME_AT_SOURCE,
  HOME_MISSING,
  HOME_OUTSIDE,
  homeFromFacts,
  type HomeReading,
} from './property/home-ledger.js';
// A lump sum from the 2nd pillar or pillar 3a: its keys and the ledger read into it.
export {
  CAPITAL_FIELDS_2026,
  capitalKeys,
  KEYS_CAPITAL_2026,
  type CapitalKey,
  type CapitalTerms,
} from './keys/capital.js';
export {
  ANNUITY_PER_THOUSAND,
  annuityPerThousand,
  yearlyAnnuity,
  type AnnuityColumn,
  type YearlyAnnuity,
} from './capital/annuities.js';
export { lumpSumTariff, type LumpSumTariff, type TariffTax } from './capital/tariff.js';
export {
  CAPITAL_ROUGH,
  CAPITAL_UNREAD,
  capitalFromFacts,
  saidRoughly,
  lumpSumFrom,
} from './capital/ledger.js';
// The tax on them in the cantons other than Geneva: the engine each canton's law goes through.
export {
  LUMP_SUM_REFUSED,
  LUMP_SUM_ROUNDING,
  LUMP_SUM_SAID,
  LUMP_SUM_TAX_YEAR,
  lumpSumBase,
  lumpSumLevy,
  lumpSumLines,
  lumpSumReturn,
  lumpSumView,
  type LumpSumContext,
  type LumpSumLaw,
  type LumpSumPart,
  type LumpSumStep,
  type LumpSumWorked,
} from './capital/in-canton.js';
export {
  BUSINESS_DOCUMENT_FIELDS_2026,
  businessKeys,
  KEYS_BUSINESS_2026,
  type BusinessKey,
  type BusinessTerms,
} from './keys/business.js';
export {
  HOME_FIELDS_2026,
  homeFields,
  homeKeys,
  KEYS_HOME_2026,
  type HomeKey,
  type HomeTerms,
} from './keys/home.js';
// The ESTV record format of the source-tax tariff files (every canton publishes its tariffs in it).
export {
  compactTariff,
  expandTariff,
  parseTariffFile,
  type CompactTariff,
  type TariffFile,
  type TariffRow,
} from './source-tax/ascii.js';
// Tax at source in the cantons other than Geneva: the law, the tariff's code and the words. The
// tables are apart, as '@taxpresso/rules-ch/source-tax-tables' (./source-tax/tables.ts).
export {
  assessmentDeadline,
  FEDERAL_GROSS_LIMIT,
  FEDERAL_SOURCE_TAX,
  SOURCE_TAX_CODES,
  tariffCodes,
  TARIFF_CHILDREN,
  type ChurchLetter,
  type OtherIncomeLimit,
  type SourceTaxCanton,
  type SourceTaxLaw,
  type SourceTaxLawFacts,
  type WealthLimit,
} from './source-tax/law.js';
export { SOURCE_TAX_LAWS, sourceTaxLaw } from './source-tax/cantons/index.js';
export { SOURCE_TAX_DOCUMENTS } from './source-tax/documents.js';
export {
  CantonTariffCodeError,
  cantonTariffs,
  type CantonTariff,
  type CantonTariffAssumption,
  type CantonTariffHousehold,
  type CantonTariffOpen,
  type CantonTariffPerson,
  type CantonTariffWhy,
  normalizeCantonTariff,
} from './source-tax/tariff.js';
export { francsText, sourceTaxReasons, type SourceTaxReason } from './source-tax/words.js';
export { EXTRA_PAY, type ExtraPay, KEYS_SOURCE_TAX_2026 } from './keys/source-tax.js';
// Ledger keys for the documents that are the same in every canton.
export {
  KEYS_SALARY_CERTIFICATE_2026,
  SALARY_CERTIFICATE_FIELDS_2026,
  type SalaryCertificateKey,
} from './keys/salary-certificate.js';
export { KEYS_SECURITIES_2026, type SecurityKey } from './keys/securities.js';
export { KEYS_ECH0196_2026, type Ech0196Key } from './keys/ech0196.js';
// Movable wealth the user describes, and the documents behind it (bank, tax statement, crypto, life
// insurance): the same in every canton.
export {
  KEYS_WEALTH_2026,
  OWNERS,
  WEALTH_KINDS,
  type LineOwner,
  type WealthKey,
  type WealthKind,
} from './keys/wealth.js';
export { DOCUMENT_FIELDS_WEALTH_2026, DOCUMENT_KEYS_WEALTH_2026 } from './keys/wealth-documents.js';
// The attestations every canton asks for (3a, buy-ins, premiums, medical costs, childcare, gifts,
// loans, benefits, pensions) and the note that settles a "Check this" item.
export {
  ATTESTATION_FIELDS_2026,
  KEY_CHECK_NOTE_2026,
  KEYS_ATTESTATIONS_2026,
  type AttestationKey,
} from './keys/attestations.js';
// The household's answers and planning figures every canton asks for.
export { KEYS_HOUSEHOLD_2026, type HouseholdKey } from './keys/household.js';
// When the return is due, canton by canton.
export { FILING_DEADLINES, filingDeadline, type FilingDeadline } from './filing-deadline.js';
// The canton of the tax year: the first question (docs/design/cantons.md, section 3).
export {
  CANTON_ANSWERS,
  isSupportedCanton,
  KEYS_CANTON_2026,
  SUPPORTED_CANTONS,
  type CantonAnswer,
  type SupportedCanton,
} from './keys/canton.js';
