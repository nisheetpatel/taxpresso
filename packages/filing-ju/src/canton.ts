// Jura's filing side behind the canton interface (packages/rules-ch, canton.ts, CantonFiling): the
// form map (./form-map.ts), the values to type from Jura's engine (./items.ts), and what the assistant
// says about typing them. The check of the official PDF is Geneva's only for now.
//
// Where to type (docs/sources/ju/NOTES.md, Filing channels): JuraTax Online, reached from the canton's
// Guichet virtuel and signed there with SwissID; JuraTax Logiciel, a free program for the computer; or
// the paper return.
import {
  lumpSumFormItems,
  type CopyLabels,
  type FormItem,
  type FormMap,
} from '@taxpresso/filing-ge';
import type { CantonFiling } from '@taxpresso/rules-ch';
import type { JuTaxResult } from '@taxpresso/rules-ju';
import { JU_FORM_NOTE, JU_LUMP_SUMS, juraFormMap } from './form-map.js';
import { JU_COPY_LABELS, juraFormItems, juraLineOf } from './items.js';

export const filing: CantonFiling<FormMap<string>, FormItem, CopyLabels> = {
  canton: 'JU',
  formMap: juraFormMap,
  formOrder(taxYear) {
    const order = new Map<string, number>();
    juraFormMap(taxYear).rubrics.forEach((r, i) => {
      if (!order.has(r.key)) order.set(r.key, i);
    });
    return (code) => order.get(code);
  },
  lineOf: (key) => juraLineOf(key),
  salaryLine: () => '100',
  formNote: () => JU_FORM_NOTE,
  formValues: (result) => [
    ...juraFormItems(result as JuTaxResult),
    ...lumpSumFormItems(result, JU_LUMP_SUMS),
  ],
  labels: JU_COPY_LABELS,
  words: {
    amounts: ' (en francs entiers)',
    guide:
      'Jura: type them in JuraTax Online (the canton’s service in its Guichet virtuel, signed with SwissID), in JuraTax Logiciel, its free program for the computer, or on the paper return: page 2 the income, page 3 the deductions, page 4 the wealth. The forms behind some lines are not laid out here: 4 the home (300 or 310), 5A the accounts and securities (340 and 740), 7 the professional costs (500), 8 the debts (530 and 800), 9 the medical costs (570), 11 the training (549). In JuraTax the user fills those pages from their documents and checks that the line comes to Taxpresso’s amount; on paper the total goes on the line. Deductions go in as positive amounts: the return prints the minus sign. Lines JuraTax works out (505, 525, 575, 580, 600 to 680, 860, 870 and the totals): only check them. A business: its accounts and the canton’s form for the self-employed come first. The return has no federal part: the tax office derives the federal tax.',
    persons:
      'The taxpayer (contribuable) is you (p1); your spouse or registered partner (conjoint-e, p2) has the lines whose code ends in C, 100C for 100. If your return has you the other way round, swap them. Child support received (260) and other income (400) stand on your line: if they are your spouse’s, use the C line.',
    example: 'P3',
  },
  checksPdf: false,
};
