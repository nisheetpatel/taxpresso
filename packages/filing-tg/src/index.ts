// Thurgau filing side (SPEC.md section 10): the return's lines in the order of the tax law, with its
// terms (the 2026 return itself couldn't be read, docs/sources/tg/NOTES.md, Gaps), and the values to
// type on them from Thurgau's engine, which the shared copy panel (@taxpresso/filing-ge,
// buildCopyPanel) lays out. The check of the official PDF is Geneva's only for now.
export {
  FORM_TG_2026,
  TG_FORM_NOTE,
  TG_LUMP_SUMS,
  TG_PAGE_IDS,
  thurgauFormMap,
  type TgPageId,
} from './form-map.js';
export { TG_COPY_LABELS, thurgauFormItems, thurgauLineOf } from './items.js';
// Thurgau behind the canton interface (packages/rules-ch, canton.ts).
export { filing } from './canton.js';
