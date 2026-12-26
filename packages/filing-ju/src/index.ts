// Jura filing side (SPEC.md section 10): the form map of the Jura return (codes 100 to 915C, pages 2
// to 4, cited) and the values to type on it from Jura's engine, which the shared copy panel
// (@taxpresso/filing-ge, buildCopyPanel) lays out in the form's order. The check of the official PDF
// is Geneva's only for now.
export {
  FORM_JU_2026,
  JU_FORM_NOTE,
  JU_LUMP_SUMS,
  JU_PAGE_IDS,
  juraFormMap,
  type JuPageId,
} from './form-map.js';
export { JU_COPY_LABELS, juraFormItems, juraLineOf } from './items.js';
// Jura behind the canton interface (packages/rules-ch, canton.ts).
export { filing } from './canton.js';
