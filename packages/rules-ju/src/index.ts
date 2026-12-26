// Deterministic Jura income and wealth tax (impôts d'Etat, communal et ecclésiastique) and the
// federal tax the tax office derives from the return, tax year 2026, every constant cited (SPEC.md
// section 7). Pure functions and data, wired into the extension behind the canton registry
// (extension/src/cantons.ts, docs/design/cantons.md). The federal rules, the pillar 3a rule and the
// helpers every canton shares are in packages/rules-ch.
// Citations: "p." is the page of the PDF file (the 2025 guide prints one less). The return's codes
// are those of the 2025 return and guide: the 2026 ones are not published yet; the scales, the
// indexed amounts and the communes' rates are those of 2026 (docs/sources/ju/NOTES.md).
export * from './2026/tariffs.js';
export * from './2026/amounts.js';
export type { JuAmounts } from './amounts.js';
export * from './communes.js';
export * from './tariff.js';
export * from './rules.js';
export * from './law.js';
export * from './params.js';
export * from './rubrics.js';
export * from './explain.js';
export * from './assess.js';
export { computeReturn, allLines, COMPUTE_RULES } from './compute.js';
export type * from './types.js';
export type { Cited } from '@taxpresso/rules-ch';
// Jura behind the canton interface (packages/rules-ch, canton.ts).
export { juraInput, rules, type JuraCantonal } from './canton.js';
export { JU_BUSINESS } from './business.js';
export { JU_LUMP_SUM, JU_LUMP_SUM_ADDED } from './capital.js';
export { JU_HOME, JU_TURNS_TEN } from './home.js';
export { JU_PART_YEAR, juPeriodParams } from './part-year.js';
// The federal tax, as the tax office derives it from the return.
export * from './ifd.js';
// The ledger read into Jura's household input, its keys and the communes its questionnaire offers.
export * from './from-ledger.js';
export * from './keys.js';
// How a Jura result reads in the generic views, and the official terms of the return.
export { view } from './view.js';
export { JU_TERMS } from './terms.js';
export { JU_OFFICIAL_DOCUMENTS, type OfficialDocument } from './official-documents.js';
