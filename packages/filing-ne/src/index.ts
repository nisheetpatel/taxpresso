// Neuchâtel filing side (SPEC.md section 10): the form map of the Neuchâtel return (page 2, lines
// 1.11 to 11, and the annexes that carry to it, cited) and the values to type on it from Neuchâtel's
// engine, which the shared copy panel (@taxpresso/filing-ge, buildCopyPanel) lays out in the form's
// order. Clic&Tax is a program on the computer: the user types the values; the check of the official
// PDF is Geneva's only for now.
export {
  FORM_NE_2026,
  NE_FORM_NOTE,
  NE_LUMP_SUMS,
  NE_PAGE_IDS,
  neuchatelFormMap,
  type NePageId,
} from './form-map.js';
export { NE_COPY_LABELS, neuchatelFormItems, neuchatelLineOf } from './items.js';
// Neuchâtel behind the canton interface (packages/rules-ch, canton.ts).
export { filing } from './canton.js';
