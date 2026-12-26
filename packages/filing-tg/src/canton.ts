// Thurgau's filing side behind the canton interface (packages/rules-ch, canton.ts, CantonFiling): the
// form map (./form-map.ts), the values to type from Thurgau's engine (./items.ts), the column
// headings, and what the assistant is told about typing them. The check of the official PDF is
// Geneva's only for now.
//
// Where to type (docs/sources/tg/NOTES.md, Filing): eFisc, the canton's program, or the paper return,
// to the tax office of the commune (tg-na-stp-155-1-steuererklaerung 3.2); filed online, a
// confirmation takes the place of the signature (tg-na-stp-153a-2-elektronisches-verfahren 1.). What
// goes with it: the salary certificates and the lists of securities, claims and debts, and a
// business's accounts (tg-na-law-steuergesetz § 156, p. 58 and 59).
import {
  lumpSumFormItems,
  type CopyLabels,
  type FormItem,
  type FormMap,
} from '@taxpresso/filing-ge';
import type { CantonFiling } from '@taxpresso/rules-ch';
import type { TgTaxResult } from '@taxpresso/rules-tg';
import { TG_FORM_NOTE, TG_LUMP_SUMS, thurgauFormMap } from './form-map.js';
import { TG_COPY_LABELS, thurgauFormItems, thurgauLineOf } from './items.js';

export const filing: CantonFiling<FormMap<string>, FormItem, CopyLabels> = {
  canton: 'TG',
  formMap: thurgauFormMap,
  formOrder(taxYear) {
    const order = new Map(thurgauFormMap(taxYear).rubrics.map((r, i) => [r.key, i] as const));
    return (code) => order.get(code);
  },
  lineOf: (key, person) => thurgauLineOf(key, person),
  salaryLine: (person) => thurgauLineOf('salary.gross', person)!,
  // The return's own numbers couldn't be read: the codes are this program's names, never shown.
  unnumbered: true,
  formNote: () => TG_FORM_NOTE,
  formValues: (result) => [
    ...thurgauFormItems(result as TgTaxResult),
    ...lumpSumFormItems(result, TG_LUMP_SUMS),
  ],
  labels: TG_COPY_LABELS,
  words: {
    amounts: '',
    guide:
      'Thurgau: type them in eFisc, the canton’s own program, or on the paper return, which goes to the tax office of the commune (Gemeindesteueramt). Filed online, a confirmation takes the place of the signature. Taxpresso couldn’t get the 2026 return itself: the lines below follow the tax law, and the short name each one starts with (lohn-p1, saeule3a-p1) is Taxpresso’s own, only for mark_entered. Never read it out as a number of the return: name the line by its German term and have the user look for that term. Sums (Total, Nettoeinkommen, Reineinkommen, steuerbares Einkommen and Vermögen) are to compare, not to type. With the return go the salary certificates (Lohnausweise) and the lists of securities and debts; with a business, its accounts. The return has no federal part: the tax office derives the federal tax. Taxpresso never sends anything.',
    persons:
      'Person 1 is you (p1), Person 2 your spouse or partner (p2). If the return names them the other way round, swap them. Registered partners file as a married couple.',
    example: 'E',
  },
  checksPdf: false,
};
