// The plans before 31 December cite the federal law everywhere and the canton's own documents:
// never Geneva's in another canton. Invented couple, one of them with a business.
import { SUPPORTED_CANTONS } from '@taxpresso/rules-ch';
import { describe, expect, it } from 'vitest';
import { connect } from './source-tax-households.js';

async function plans(canton: string) {
  const t = await connect();
  try {
    await t.call('answer_question', { id: 'canton', value: canton });
    await t.call('answer_question', { id: 'civil_status', value: 'married' });
    await t.call('answer_question', { id: 'children', value: 0 });
    await t.call('answer_question', { id: 'income_sources:p1', value: ['salary'] });
    await t.call('answer_question', { id: 'income_sources:p2', value: ['self_employment'] });
    await t.call('set_fact', { key: 'plan.gross_salary', person: 'p1', value: 90_000 });
    const before = (await t.call('list_optimizations')).text;
    await t.call('set_fact', { key: 'plan.business_profit', person: 'p2', value: 70_000 });
    await t.call('set_fact', { key: 'plan.lpp_buyin', person: 'p1', value: 10_000 });
    const { text, structured } = await t.call('list_optimizations');
    return { before, text, structured, planning: (await t.state()).planning };
  } finally {
    await t.close();
  }
}

describe('the plans before 31 December', () => {
  it.each(SUPPORTED_CANTONS)('cite no other canton’s documents in %s', async (canton) => {
    const { text, structured, planning } = await plans(canton);
    const cited = new Set(
      (text + JSON.stringify([structured, planning])).match(/\b[a-z]{2}-(?=\d{4}-|na-)/g),
    );
    expect([...cited].filter((c) => c !== 'ch-' && c !== `${canton.toLowerCase()}-`)).toEqual([]);
    expect(cited).toContain('ch-');
    expect(JSON.stringify([structured, planning])).not.toMatch(/"sources":\[[^\]]*""/);
  });

  it('ask for the profit of a business once, not again when it is known', async () => {
    const { before, text } = await plans('TI');
    expect(before).toMatch(/roughly what profit \(bénéfice net\)/);
    expect(text).not.toMatch(/roughly what profit/);
    expect(text).toMatch(/Self-employed \(your spouse or partner\): .*20 %/);
  });
});
