// The salary is said before the commune: the status asks for what is missing, and never says that
// the income is. A made-up person, a temporary folder.
import { describe, expect, it } from 'vitest';
import { connect } from './source-tax-households.js';

describe('a salary, and no commune yet', () => {
  it.each(['ZH', 'GE'])('%s: says the open questions come first', async (canton) => {
    const t = await connect();
    try {
      for (const [id, value] of Object.entries({ canton, civil_status: 'single', children: 0 }))
        await t.call('answer_question', { id, value });
      expect((await t.call('get_status')).text).toContain('no income figure yet');
      await t.fact('plan.gross_salary', 84_000);
      const { text } = await t.call('get_status');
      expect(text).toContain('tax: shows once the open questions are answered');
      expect(text).not.toContain('no income figure yet');
      const { journey, estimate } = await t.state();
      expect(journey).toMatchObject({ hasFigures: false, incomeGiven: true });
      expect(JSON.stringify(estimate)).toMatch(/"missing":\["[^"]*commune/);
    } finally {
      await t.close();
    }
  });
});
