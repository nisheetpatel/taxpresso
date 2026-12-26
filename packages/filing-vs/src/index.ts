// Valais's filing side (SPEC.md section 10): the form map of the Valais return (its pages 2 to 4 and
// its annexes 1 to 5, as printed, cited) and the values to type on it from the Valais engine, which
// the shared copy panel (@taxpresso/filing-ge, buildCopyPanel) lays out in the form's order.
export {
  FORM_VS_2026,
  valaisFormMap,
  VS_FORM_KEYS,
  VS_FORM_NOTE,
  VS_LUMP_SUMS,
  VS_PAGE_IDS,
  type VsPageId,
} from './form-map.js';
export { valaisFormItems, valaisLineOf, VS_COPY_LABELS } from './items.js';
// Valais behind the canton interface (packages/rules-ch, canton.ts).
export { filing } from './canton.js';
