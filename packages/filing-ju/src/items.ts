// The values to type on the Jura return, from Jura's engine (@taxpresso/rules-ju): every line of the
// return it computes, deductions as positive amounts (the return prints their minus sign), the
// spouse's on the C codes; the parts of 525 and 580 the return asks for one by one; and its totals.
// In whole francs. The return has no federal part: the tax office derives the federal tax from it, so
// no value of it is typed. Pure: the copy panel (@taxpresso/filing-ge, buildCopyPanel) places them on
// the form map (./form-map.ts).
import {
  COLUMN_LABELS,
  PART_LABELS,
  weakestStatus,
  type CopyLabels,
  type FormItem,
} from '@taxpresso/filing-ge';
import type { FactStatus } from '@taxpresso/ledger';
import type { Line } from '@taxpresso/rules-ch';
import { INCOME, type Item, type JuTaxResult } from '@taxpresso/rules-ju';

/** The return's two columns are the taxpayer's and the spouse's, told apart by their codes. */
export const JU_COPY_LABELS: CopyLabels = { columns: COLUMN_LABELS, parts: PART_LABELS };

/** Not final while a value needs the user's OK, or rests on an estimate or a part only. */
function statusOf(l: Line): FactStatus {
  if (l.needsOk) return 'extracted';
  if (l.estimates?.length || l.incomplete) return 'estimate';
  return 'computed';
}

/** Lines a business's loss, a home or debts can take below zero. */
const SIGNED = new Set(['140', '170', '480', '490', '560', '590', '840']);
/** One line for both spouses, where the engine has each one's. */
const TOGETHER = new Set(['549']);
/** A line per person, where the engine can only say the household's: on the taxpayer's. */
const TAXPAYER = new Set(['260', '400']);

/** One or several lines added up into the value of a line of the return. */
function value(code: string, person: Item['person'], lines: readonly Line[]): FormItem {
  const amount = lines.reduce((s, l) => s + l.amount, 0);
  const facts = [...new Set(lines.flatMap((l) => l.facts ?? []))];
  return {
    code,
    person,
    column: 'amount',
    amount: SIGNED.has(code) ? amount : Math.abs(amount),
    status: weakestStatus(lines.map(statusOf)),
    source: {
      ...(facts.length ? { facts } : {}),
      rule: [...new Set(lines.flatMap((l) => l.sources))].join('; '),
    },
  };
}

/** Every value Jura's engine gives for its return, as form items. */
export function juraFormItems(r: JuTaxResult): FormItem[] {
  const f = r.form;
  if (!f) return [];
  const out: FormItem[] = [];
  for (const i of f.items) {
    if (!TOGETHER.has(i.code)) {
      const person = i.person === 'household' && TAXPAYER.has(i.code) ? 'p1' : i.person;
      out.push(value(i.code, person, [i]));
    }
  }
  for (const code of TOGETHER) {
    const lines = f.items.filter((i) => i.code === code);
    if (lines.length) out.push(value(code, 'household', lines));
  }
  for (const d of f.details) out.push(value(d.code, 'household', [d]));

  // The totals: each column of page 2 (480, 480C), then down to the taxable income.
  const income = f.items.filter((i) => INCOME.has(i.code));
  const spouse = income.filter((i) => i.person === 'p2');
  const rest = income.filter((i) => i.person !== 'p2');
  if (rest.length) out.push(value('480', 'p1', rest));
  if (spouse.length) out.push(value('480', 'p2', spouse));
  out.push(
    value('490', 'household', [f.grossIncome]),
    value('560', 'household', [f.netIncome]),
    value('590', 'household', [f.incomeAfterCosts]),
    value('690', 'household', [f.taxableIncome]),
  );

  // Page 4, only when there is something to declare.
  const w = f.wealth;
  if (w.grossWealth.amount > 0 || w.items.some((i) => i.code === '800' || i.code === '810')) {
    for (const i of w.items) out.push(value(i.code, 'household', [i]));
    out.push(
      value('790', 'household', [w.grossWealth]),
      value('840', 'household', [w.netWealth]),
      value('890', 'household', [w.taxableWealth]),
    );
  }
  return out;
}

/** The line a ledger value goes to on the Jura return (the final check's titles). */
const LINE_OF_KEY: Record<string, string> = {
  'salary.base': '100',
  'salary.gross': '100',
  'salary.net': '100',
  'salary.social_contributions': '100',
  'salary.lpp_ordinary': '100',
  'salary.lpp_buyin': '515',
  'pillar3a.paid': '520',
  'lpp.buyin': '515',
  'replacement.amount': '240',
  'pension.amount': '200',
  'health.premiums': '5250',
  'health.subsidy': '5252',
  'avs.contributions_year': '182',
  'avs.contributions_earlier': '182',
  'avs.family_allowances': '190',
  'debt.interest': '530',
  'debt.balance': '800',
  'property.rental_value': '300',
  'property.tax_value': '700',
  'property.upkeep': '300',
  'childcare.costs': '555',
  'medical.costs': '570',
  'donation.amount': '585',
};

export function juraLineOf(key: string): string | undefined {
  return LINE_OF_KEY[key];
}
