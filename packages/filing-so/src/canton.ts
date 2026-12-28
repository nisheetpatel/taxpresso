// Solothurn's filing side behind the canton interface (packages/rules-ch, canton.ts, CantonFiling):
// the form map (./form-map.ts, the law's lines, provisional), the values to type from Solothurn's
// engine (./items.ts), the headings, and what the assistant is told about typing them.
//
// Where to type: eTax Solothurn, the canton's electronic channel, or the paper form
// (so-2026-law-steuergesetz § 140bis, p. 60; so-na-efiling-steuerverordnung-21-etax §§ 1 to 5, p. 1
// and 2): the return comes with an access code, the user registers with a mobile number and an e-mail
// address, gets a one-time password, sends the return with its documents and gets a receipt; for 72
// hours after sending they can still correct it (§ 4). Taxpresso hasn't seen the application's pages
// (docs/sources/so/NOTES.md, Gaps), so it names no menu of it.
import {
  lumpSumFormItems,
  type CopyLabels,
  type FormItem,
  type FormMap,
} from '@taxpresso/filing-ge';
import type { CantonFiling } from '@taxpresso/rules-ch';
import type { SoTaxResult } from '@taxpresso/rules-so';
import { SO_FORM_NOTE, SO_LUMP_SUMS, solothurnFormMap } from './form-map.js';
import { SO_COPY_LABELS, solothurnFormItems, solothurnLineOf } from './items.js';

export const filing: CantonFiling<FormMap<string>, FormItem, CopyLabels> = {
  canton: 'SO',
  formMap: solothurnFormMap,
  // No line has a number: the keys of the engine are never shown as one.
  unnumbered: true,
  formOrder(taxYear) {
    const order = new Map(solothurnFormMap(taxYear).rubrics.map((r, i) => [r.key, i] as const));
    return (code) => order.get(code);
  },
  lineOf: solothurnLineOf,
  salaryLine: () => 'lohn',
  // The form couldn't be had: the terms are the law's.
  formNote: () => SO_FORM_NOTE,
  formValues: (result) => [
    ...solothurnFormItems(result as SoTaxResult),
    ...lumpSumFormItems(result, SO_LUMP_SUMS),
  ],
  labels: SO_COPY_LABELS,
  words: {
    amounts: ' (for Solothurn that is how Taxpresso gives them: its form couldn’t be read)',
    guide:
      'Solothurn: type them in eTax Solothurn, the canton’s online return, or on the paper form. The user signs in with the access code that comes with the return, their mobile number and their e-mail address, and gets a one-time password: they type all of these themselves. They send the return with its documents there and get a receipt; for 72 hours after sending they can still correct it. The lines here are the terms of the tax law in the order of the law, without numbers: Taxpresso has neither the form nor its guide, so never give a line number, and find the line that says the same. Lines worked out from the household (the deduction when both spouses earn, the social deductions, the tax-free wealth): check them if eTax Solothurn fills them in. The accounts and securities: list each one, their totals are the lines here. A business: its net result, a loss with its minus sign, and its net assets, from its accounts. For the home they own and live in: its rental value (Mietwert), its upkeep, its Katasterwert, and the mortgage with the debts. The federal tax has no lines of its own here: the tax office works it out.',
    persons:
      'Person 1 is you (p1), Person 2 your spouse or partner (p2): put each value under the same person in the return. Registered partners file as a married couple.',
    example: 'AB',
  },
  checksPdf: false,
};
