// Solothurn filing side (SPEC.md section 10): the return's lines in the order of the law, since the
// form and its guide couldn't be had (docs/sources/so/NOTES.md), and the values to type on it from
// Solothurn's engine, which the shared copy panel (@taxpresso/filing-ge, buildCopyPanel) lays out.
// eTax Solothurn is an online application: the user types the values; the check of the official PDF
// is Geneva's only for now.
export {
  FORM_SO_2026,
  SO_FORM_NOTE,
  SO_LUMP_SUMS,
  SO_PAGE_IDS,
  solothurnFormMap,
  type SoPageId,
} from './form-map.js';
export { SO_COPY_LABELS, solothurnFormItems, solothurnLineOf } from './items.js';
// Solothurn behind the canton interface (packages/rules-ch, canton.ts).
export { filing } from './canton.js';
