// Valais's filing side behind the canton interface (packages/rules-ch, canton.ts, CantonFiling): the
// form map of the year (./form-map.ts), the values to type from the Valais engine (./items.ts), the
// column headings, and what is said about typing them. The check of the official PDF is Geneva's only
// for now.
//
// Where to type (docs/sources/vs/NOTES.md, Filing channels): VSTax, the canton's free program, which
// can send the return online (vs-2025-efiling-vstax), or the paper return. Who is who: the return's
// contribuable 1 and contribuable 2 (vs-2025-form-personnes-physiques p. 1 and 2).
import {
  lumpSumFormItems,
  type CopyLabels,
  type FormItem,
  type FormMap,
} from '@taxpresso/filing-ge';
import type { CantonFiling } from '@taxpresso/rules-ch';
import type { VsTaxResult } from '@taxpresso/rules-vs';
import { valaisFormMap, VS_FORM_NOTE, VS_LUMP_SUMS } from './form-map.js';
import { valaisFormItems, valaisLineOf, VS_COPY_LABELS } from './items.js';

export const filing: CantonFiling<FormMap<string>, FormItem, CopyLabels> = {
  canton: 'VS',
  formMap: valaisFormMap,
  formOrder(taxYear) {
    // The order you fill it in: annexes 1 to 5, then pages 2, 3 and 4; a line by its key, else by its
    // code as printed.
    const form = valaisFormMap(taxYear);
    const order = new Map<string, number>();
    form.rubrics.forEach((r, i) => {
      if (!order.has(r.key)) order.set(r.key, i);
    });
    form.rubrics.forEach((r, i) => {
      if (r.code && !order.has(r.code)) order.set(r.code, i);
    });
    return (code) => order.get(code);
  },
  lineOf: valaisLineOf,
  salaryLine: (person) => (person === 'p2' ? '310a' : '310'),
  formNote: () => VS_FORM_NOTE,
  formValues: (result) => [
    ...valaisFormItems(result as VsTaxResult),
    ...lumpSumFormItems(result, VS_LUMP_SUMS),
  ],
  labels: VS_COPY_LABELS,
  words: {
    amounts: ' (sans les centimes)',
    guide:
      'Valais: type them in VSTax, the canton’s free program, installed on the user’s computer (it can send the return online), or on the paper return. VSTax is not a web page: you can’t fill it with the browser, so the user types each value from this list, code by code. Start with the annexes, whose totals carry to the return: annexe 1 (pensions, to 610 and 720), annexe 2 (the home, to 1110), annexe 3 (the securities list, to 1210, 1800 and 3200), annexe 4 (the debts, to 1720, 3600 and 3800) and annexe 5, one part per person (net salaries to 310, professional costs to 1910 or 1920). Then page 2 the income, page 3 the deductions, page 4 the wealth. The return has no federal part and no line for the deduction for a modest income: the tax office works both out. Lines VSTax works out (the totals 800, 1600, 2300, 2400, 2600, 3500, 4000 and 4100, the child deduction 2510): only check them.',
    persons:
      'Contribuable 1 is you (p1), contribuable 2 your spouse or registered partner (p2); on page 2 the codes of contribuable 2 carry an “a” (310a). If your return has you the other way round, swap them. Registered partners file as a married couple.',
    example: 'A5-1',
  },
  checksPdf: false,
};
