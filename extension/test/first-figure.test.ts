// The first tax, from a rough salary only: the page's figure, the savings and the comparison for
// people taxed at source all start from the same tax. Synthetic people, temporary folders.
import { ordinaryTaxEstimator } from '@taxpresso/optimizer';
import type { SourceTaxCanton } from '@taxpresso/rules-ch';
import { view as genevaView } from '@taxpresso/rules-ge';
import { describe, expect, it } from 'vitest';
import { connect, PLACES, ribeiro } from './source-tax-households.js';

type Ws = Awaited<ReturnType<typeof connect>>['ws'];

/** The income tax of the page's own figure, and the one the plans start from. */
function both(ws: Ws) {
  const { h } = ws.planHousehold();
  const result = ws.estimate().result!;
  return {
    page: h.other ? h.other.plan.incomeTax(result) : genevaView.incomeTax(result as never),
    plans: ordinaryTaxEstimator(h)!.taxWith([]),
  };
}

const swiss = { 'residence:p1': 'swiss' };
const people = {
  ...Object.fromEntries((Object.keys(PLACES) as SourceTaxCanton[]).map((c) => [c, ribeiro(c)])),
  GE: { ...ribeiro('ZH'), canton: 'GE', commune: 'meyrin', 'work_commune:p1': 'meyrin' },
} as Record<string, Record<string, unknown>>;

describe('the first tax from a rough salary', () => {
  it.each(Object.keys(people))('%s: the page and the plans count the same tax', async (canton) => {
    for (const salary of [84_000, 20_000]) {
      const t = await connect();
      try {
        await t.answer({ ...people[canton], ...swiss });
        await t.fact('plan.gross_salary', salary);
        const { page, plans } = both(t.ws);
        expect(page, `CHF ${salary}`).toEqual(plans);
      } finally {
        await t.close();
      }
    }
  });
});
