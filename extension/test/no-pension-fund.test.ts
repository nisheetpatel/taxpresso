// Someone who lives from their own business, with no pension fund: a buy-in isn't offered, as its
// question isn't asked (data/ch/2026/questions.yaml, lpp_buyin). Pillar 3a is, with 20 % of the
// result. Synthetic people, temporary folders.
import type { SourceTaxCanton } from '@taxpresso/rules-ch';
import { describe, expect, it } from 'vitest';
import { connect, ribeiro } from './source-tax-households.js';

const OWN = {
  'residence:p1': 'swiss',
  'income_sources:p1': ['self_employment'],
  'business_form:p1': 'sole_proprietor',
  'business_year:p1': 'calendar',
  'business_place:p1': 'home_commune',
  'business_special:p1': [],
  'business_losses:p1': false,
};

async function plans(
  canton: SourceTaxCanton,
  answers: Record<string, unknown>,
  facts: [string, number][],
) {
  const t = await connect();
  try {
    await t.answer({ ...ribeiro(canton), ...answers });
    for (const [key, value] of facts) await t.fact(key, value);
    const { planning, plan } = await t.state();
    return {
      buyIn: planning!.lpp,
      room: plan!.result.people[0]!.roomCentimes,
      said: (await t.call('list_optimizations')).text,
    };
  } finally {
    await t.close();
  }
}

describe('without a pension fund', () => {
  it.each(['ZH', 'VD', 'TI'] as const)('%s: no buy-in for a business alone', async (canton) => {
    const r = await plans(canton, OWN, [['plan.business_profit', 80_000]]);
    expect(r.room).toBe(1_600_000);
    expect(r.buyIn.noFund).toBe(true);
    expect(r.said).not.toMatch(/buy-in/i);
  });

  it('offers it to an employee, and to whoever says what their fund allows', async () => {
    const employee = await plans('ZH', { 'residence:p1': 'swiss' }, [
      ['plan.gross_salary', 84_000],
    ]);
    expect(employee.buyIn.noFund).toBeUndefined();
    expect(employee.said).toMatch(/buy-in/i);
    const own = await plans('ZH', OWN, [
      ['plan.business_profit', 80_000],
      ['plan.lpp_buyin_capacity', 20_000],
    ]);
    expect(own.buyIn.noFund).toBeUndefined();
    expect(own.said).toMatch(/buy-in/i);
  });
});
