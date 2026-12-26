// Neuchâtel's filing side behind the canton interface (packages/rules-ch, canton.ts, CantonFiling):
// the form map (./form-map.ts), the values to type from Neuchâtel's engine (./items.ts), the column
// headings, and what the assistant is told about typing them. The check of the official PDF is
// Geneva's only for now.
//
// Where to type (docs/sources/ne/NOTES.md, Filing channels): Clic&Tax, the canton's free program for
// Windows, macOS and Linux (ne-na-efiling-clictax-page), whose return and vouchers are sent through
// the canton's Guichet unique or printed, signed and posted; or the official paper form
// (ne-2025-guide-instructions-generales-pp p. 7). Not by e-mail. Clic&Tax is a program, not a web
// page: the assistant's browser can't fill it, so the copy panel is the way. Who is who: the person
// named first in the return's address is column A, the spouse column B; someone alone is column A
// (guide p. 7).
import {
  lumpSumFormItems,
  type CopyLabels,
  type FormItem,
  type FormMap,
} from '@taxpresso/filing-ge';
import type { CantonFiling } from '@taxpresso/rules-ch';
import type { NeTaxResult } from '@taxpresso/rules-ne';
import { NE_FORM_NOTE, NE_LUMP_SUMS, neuchatelFormMap } from './form-map.js';
import { NE_COPY_LABELS, neuchatelFormItems, neuchatelLineOf } from './items.js';

export const filing: CantonFiling<FormMap<string>, FormItem, CopyLabels> = {
  canton: 'NE',
  formMap: neuchatelFormMap,
  formOrder(taxYear) {
    // The annexes that carry to page 2, then its lines; a line by its key.
    const order = new Map(neuchatelFormMap(taxYear).rubrics.map((r, i) => [r.key, i] as const));
    return (code) => order.get(code);
  },
  lineOf: (key, person) => neuchatelLineOf(key, person),
  salaryLine: () => '1.11',
  // The lines are the 2025 guide's, the return itself not in the sources library: always flagged.
  formNote: () => NE_FORM_NOTE,
  formValues: (result) => [
    ...neuchatelFormItems(result as NeTaxResult),
    ...lumpSumFormItems(result, NE_LUMP_SUMS),
  ],
  labels: NE_COPY_LABELS,
  words: {
    amounts: ' (en francs entiers)',
    guide:
      'Neuchâtel: type them in Clic&Tax, the canton’s free program installed on the user’s computer, or on the paper return. From Clic&Tax the user sends the return and its vouchers through the canton’s Guichet unique, or prints, signs and posts them; the tax office takes no e-mail. Clic&Tax is not a web page: you can’t fill it with the browser, so the user types each value from this list, line by line; Taxpresso never sends anything. The one exception: the return for the year someone leaves Switzerland is on paper only, neither in Clic&Tax nor through the Guichet unique. Fill annex 1 (the securities list), annex 2 (professional costs, pension savings, debts) and annex 5 (the home) first: their totals carry to page 2. A business: fill annex 6 from its accounts first; Taxpresso gives its result and its assets, 1.21, 1.22 or 1.24. Lines Clic&Tax works out (the flat amounts, the maximum of 6.8, the totals 2.6, 5.5, 6.15, 6.16, 6.19 and 7.4, the deductions 7.1 and 7.2, the taxable amounts on 11): only check them. The return has no federal part: the tax office derives the federal tax.',
    persons:
      'Column A is the person the return’s address names first: Taxpresso puts you (p1) there and your spouse or partner (p2) in column B. If your return’s address names them the other way round, swap the columns. Someone alone uses column A. Registered partners file as a married couple.',
    example: 'P2',
  },
  checksPdf: false,
};
