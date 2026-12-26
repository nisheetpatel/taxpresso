// The salary is said before the commune: the tax shows at once, with the canton's capital until they
// say where they live (docs/design/simple.md, "The first figure"). A made-up person, a temporary
// folder.
import { describe, expect, it } from 'vitest';
import { connect } from './source-tax-households.js';

describe('a salary, and no commune yet', () => {
  it.each(['ZH', 'GE'])(
    '%s: gives the first figure, and says which commune it counts',
    async (canton) => {
      const t = await connect();
      try {
        for (const [id, value] of Object.entries({ canton, civil_status: 'single', children: 0 }))
          await t.call('answer_question', { id, value });
        expect((await t.call('get_status')).text).toContain('no income figure yet');
        await t.fact('plan.gross_salary', 84_000);
        const { text } = await t.call('get_status');
        expect(text).toMatch(/tax: about CHF [\d,]+ \(estimate\)/);
        expect(text).not.toContain('no income figure yet');
        const { journey, estimate } = await t.state();
        expect(journey).toMatchObject({ hasFigures: true, incomeGiven: true });
        expect(JSON.stringify(estimate)).toMatch(/No commune yet: the rate of the city of/);
      } finally {
        await t.close();
      }
    },
  );
});
