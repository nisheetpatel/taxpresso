// What stays open about the ordinary assessment after tax at source (NOV, TOU), end to end through
// the MCP tools and the dashboard API: never "your choice", "final" or "nothing to decide" before the
// documents and the answers settle it, and never a decline recorded while it may be compulsory. The
// cases of the review of 26 December 2026, all with made-up people.
import type { SourceTaxCanton } from '@taxpresso/rules-ch';
import { cantonSourceTax } from '@taxpresso/rules-ch/source-tax-tables';
import { describe, expect, it } from 'vitest';
import { createApi, type DashboardState } from '../src/api.js';
import { connect, ribeiro } from './source-tax-households.js';

type Session = Awaited<ReturnType<typeof connect>>;
type Planning = NonNullable<DashboardState['planning']>;

async function household(
  canton: SourceTaxCanton,
  answers: Record<string, unknown>,
  facts: [string, unknown][],
  run: (t: Session) => Promise<void>,
) {
  const t = await connect();
  try {
    await t.answer({ ...ribeiro(canton), ...answers });
    for (const [key, value] of facts) await t.fact(key, value);
    await run(t);
  } finally {
    await t.close();
  }
}
const NO: [string, unknown][] = [
  ['plan.tou_other_income', false],
  ['plan.tou_taxable_wealth', false],
];
const salary = (francs: number): [string, unknown] => ['plan.gross_salary', francs];
const planningOf = async (t: Session): Promise<Planning> => (await t.state()).planning!;
const reason = (p: Planning, id: string) => p.tou.reasons.find((r) => r.id === id);
const decline = (t: Session) =>
  t.call('decide_optimization', { id: 'tou', choice: 'decline', confirmed: true });
/** Everything the chat and the dashboard say about it. */
async function said(t: Session): Promise<string> {
  const states = await Promise.all((['en', 'fr', 'de', 'it'] as const).map((l) => t.state(l)));
  return [
    (await t.call('list_optimizations')).text,
    (await t.call('get_status')).text,
    ...states.flatMap((s) => s.journey.about.map((f) => JSON.stringify(f.text ?? {}))),
  ].join('\n');
}

/** A flat of one's own, 600,000 with a mortgage of 400,000, a rental value of 18,000. */
const HOME = {
  special: ['real_estate'],
  swiss_property: 'own_flat',
  swiss_property_owner: 'p1',
  swiss_property_built: 1998,
  swiss_property_special: [],
  swiss_property_loan: false,
  // Asked in one canton each.
  home_valued: 2012,
  home_surface: 80,
  home_type: 'flat',
  home_renovated: 'no',
};
const HOME_VALUES: [string, unknown][] = [
  ['plan.property_value', 600_000],
  ['plan.property_rental_value', 18_000],
  ['plan.mortgage_balance', 400_000],
  ['plan.mortgage_interest', 6_000],
];

describe('someone taxed at source who owns their home', () => {
  it.each(['BE', 'BS', 'AG', 'BL', 'ZH', 'LU', 'VD', 'NE', 'VS'] as const)(
    '%s: the rental value makes it compulsory, whatever they answered, and the tax is computed',
    async (canton) => {
      await household(canton, HOME, [salary(84_000), ...NO, ...HOME_VALUES], async (t) => {
        const s = await t.state();
        expect(s.planning!.tou.mode).toBe('compulsory');
        expect(reason(s.planning!, 'other_income')?.status).toBe('yes');
        expect(s.journey.atSource).toMatchObject({ how: 'counts' });
        expect(s.journey.atSource?.balanceCentimes).toEqual(expect.any(Number));
        expect(s.journey.about.map((f) => f.id)).toContain('tou_compulsory');
        expect((await decline(t)).error).toBe(true);
      });
    },
  );

  it.each([
    ['SG', 'St. Gallen'],
    ['TG', 'Thurgau'],
  ] as const)(
    '%s: no amount is published, so it may be compulsory, and says why',
    async (c, name) => {
      await household(c, HOME, [salary(84_000), ...NO, ...HOME_VALUES], async (t) => {
        const s = await t.state();
        expect(s.planning!.tou.mode).toBe('check');
        expect(reason(s.planning!, 'other_income')).toMatchObject({
          status: 'check',
          why: 'not_published',
        });
        const no = await decline(t);
        expect(no.error).toBe(true);
        expect(no.text).toMatch(/may be compulsory here/);
        expect((await t.state()).planning!.tou.decision).toBeUndefined();
        const text = await said(t);
        expect(text).toContain(`${name} publishes no amount from which it counts`);
        expect(text).not.toMatch(/stays final|tax for the year;/);
      });
    },
  );

  it('is open until the rental value is known, and never says who owns nothing', async () => {
    await household('BE', HOME, [salary(84_000), ...NO], async (t) => {
      const p = await planningOf(t);
      expect(p.tou.mode).toBe('check');
      expect(reason(p, 'other_income')).toMatchObject({ status: 'check', why: 'home_value' });
      expect((await t.call('list_optimizations')).text).toMatch(/You own a property/);
      expect((await decline(t)).error).toBe(true);
    });
  });
});

describe('back to tax at source', () => {
  it('BE: divorced this year, taxed ordinarily while married: compulsory at 84,000', async () => {
    await household(
      'BE',
      { civil_status: 'divorced', back_to_source: true },
      [salary(84_000), ...NO],
      async (t) => {
        const p = await planningOf(t);
        expect(p.tou.mode).toBe('compulsory');
        expect(reason(p, 'back_to_source')?.status).toBe('yes');
        expect((await t.call('list_optimizations')).text).toMatch(/compulsory/);
        expect((await decline(t)).error).toBe(true);
      },
    );
  });

  it('is a choice for someone divorced who was never taxed ordinarily', async () => {
    await household(
      'BE',
      { civil_status: 'divorced', back_to_source: false },
      [salary(84_000), ...NO],
      async (t) => expect((await planningOf(t)).tou.mode).toBe('choice'),
    );
  });
});

it('ZH: last year due to be assessed ordinarily (125,000), it stays at 110,500 this year', async () => {
  await household('ZH', { 'tou:p1': 'already' }, [salary(110_500), ...NO], async (t) => {
    expect((await planningOf(t)).tou.mode).toBe('in_place');
  });
});

it('a new arrival from abroad starts again: an ordinary assessment of before is no reason', async () => {
  await household(
    'ZH',
    { moved: 'from_abroad', 'arrival_date:p1': '2026-08-01', 'tou:p1': 'already' },
    [salary(35_000), ['plan.extra_pay', 'none'], ...NO],
    async (t) => {
      const p = await planningOf(t);
      expect(p.tou.mode).not.toBe('in_place');
      expect(reason(p, 'previous_tou')?.status).toBe('no');
    },
  );
});

describe('while it may be compulsory', () => {
  it('SG: other income of an unpublished amount: nothing is declined, nothing is final', async () => {
    await household(
      'SG',
      {},
      [salary(84_000), ['plan.tou_other_income', true], ['plan.tou_taxable_wealth', false]],
      async (t) => {
        const s = await t.state();
        expect(s.planning!.tou.mode).toBe('check');
        const no = await decline(t);
        expect(no.error).toBe(true);
        expect(no.text).toMatch(/isn't final/);
        // They can still ask for it.
        const yes = await t.call('decide_optimization', {
          id: 'tou',
          choice: 'request',
          confirmed: true,
        });
        expect(yes.error, yes.text).toBeFalsy();
      },
    );
  });

  it('a decline recorded while it was a choice does not hold once it may be compulsory', async () => {
    await household('SG', {}, [salary(84_000), ...NO], async (t) => {
      await t.fact('plan.months_worked', 12);
      await t.fact('plan.extra_pay', 'none');
      expect((await decline(t)).error).toBeFalsy();
      expect((await t.state()).journey.atSource?.how).toBe('final');
      await t.fact('plan.tou_other_income', true);
      const s = await t.state();
      expect(s.journey.atSource?.how).toBe('open');
      expect(s.journey.about.map((f) => f.id)).not.toContain('tou_chosen_decline');
      expect(s.journey.touChoice).toBe(true);
      expect(await said(t)).toMatch(/That was before what is open above/);
    });
  });
});

describe('someone who also works for themselves', () => {
  const both = {
    'income_sources:p1': ['salary', 'self_employment'],
    'business_form:p1': 'sole_proprietor',
    'business_year:p1': 'calendar',
    'business_place:p1': 'home_commune',
    'business_special:p1': [],
    'business_losses:p1': false,
  };
  it.each(['BS', 'ZH'] as const)('%s: never a choice on a "no"', async (canton) => {
    await household(canton, both, [salary(84_000), ...NO], async (t) => {
      const p = await planningOf(t);
      expect(['compulsory', 'check']).toContain(p.tou.mode);
      expect(reason(p, 'other_income')?.status).not.toBe('no');
      expect((await decline(t)).error).toBe(true);
    });
  });
});

describe('how the pay came', () => {
  /** Six months at 7,000: the tax of a month six times, or the rate of a year's 84,000. */
  it.each([
    ['VD', 521_220],
    ['BS', 504_000],
    ['FR', 562_800],
    ['NE', 598_080], // 14.24 % of 7,000 (A0N, the federal file of the canton's tariffs), six times
    ['BL', 482_160],
    ['LU', 431_760],
    ['AG', 382_200],
    ['BE', 546_000],
    ['SG', 469_140],
    ['ZH', 325_500],
    ['ZG', 156_660],
    ['TG', 446_040], // 10.62 % of 7,000 (A0N, the canton's tariff file), six times
  ] as const)('%s: six months at 7,000 are withheld as by hand', async (canton, byHand) => {
    await household(canton, {}, [salary(42_000), ...NO], async (t) => {
      let p = await planningOf(t);
      // The tax follows the month's pay, or the year's: a 13th salary only counts in the first case.
      const yearly = canton === 'VD' || canton === 'FR';
      expect(p.inputs[0]!.ask).toEqual(yearly ? ['months'] : ['months', 'extra_pay']);
      expect(p.tou.differenceCentimes).toBeUndefined();
      expect(p.tou.open?.needs).toContain('months');
      const before = (await t.call('list_optimizations')).text;
      expect(before).toMatch(/plan\.months_worked/);
      expect(before).not.toMatch(/about CHF [\d,]+ (back|more to pay)\. Say it is an estimate/);
      await t.fact('plan.months_worked', 6);
      await t.fact('plan.extra_pay', 'none');
      p = await planningOf(t);
      expect(p.tou.withheld?.totalCentimes).toBe(byHand);
      expect(p.tou.differenceCentimes).toEqual(expect.any(Number));
      expect(p.tou.open).toBeUndefined();
    });
  });

  it('ZH: a 13th salary is taxed with the month it is paid in: 13 × 6,500', async () => {
    await household('ZH', {}, [salary(84_500), ...NO], async (t) => {
      await t.fact('plan.months_worked', 12);
      await t.fact('plan.extra_pay', 'thirteenth');
      const p = await planningOf(t);
      expect(p.tou.withheld?.totalCentimes).toBe(694_720);
      expect(p.tou.withheld!.totalCentimes).toBeGreaterThan(
        cantonSourceTax('ZH', 'A0N', 8_450_000).taxCentimes,
      );
    });
  });

  it('VD: the rate is the year’s, so a 13th salary changes nothing and is not asked for', async () => {
    await household('VD', {}, [salary(84_500), ...NO], async (t) => {
      const p = await planningOf(t);
      expect(p.inputs[0]!.ask).toEqual(['months']);
      await t.fact('plan.months_worked', 12);
      const after = await planningOf(t);
      expect(after.tou.withheld?.totalCentimes).toBe(
        cantonSourceTax('VD', 'A0N', 8_450_000).taxCentimes,
      );
      expect(after.tou.differenceCentimes).toEqual(expect.any(Number));
    });
  });

  it('a bonus of an unknown amount leaves a range, never a verdict', async () => {
    await household('ZH', {}, [salary(84_500), ...NO], async (t) => {
      await t.fact('plan.months_worked', 12);
      await t.fact('plan.extra_pay', 'bonus');
      const p = await planningOf(t);
      expect(p.tou.differenceCentimes).toBeUndefined();
      expect(p.tou.open?.needs).toEqual(['bonus']);
      expect((await t.call('list_optimizations')).text).toMatch(/box 12/);
      expect(p.inputs[0]!.ask).toEqual(['months', 'extra_pay']);
    });
  });

  it('the dashboard saves both answers, and refuses one that makes no sense', async () => {
    await household('ZH', {}, [salary(84_500), ...NO], async (t) => {
      const api = createApi(t.ws);
      const save = async (field: string, value: unknown) => {
        const res = await api({
          method: 'POST',
          path: '/planning',
          query: new URLSearchParams('lang=en'),
          headers: {},
          body: Buffer.from(JSON.stringify({ person: 'p1', field, value })),
          csrf: 'csrf-token',
        });
        return { status: res.status, state: res.body as DashboardState };
      };
      expect((await save('monthsWorked', 13)).status).toBe(400);
      expect((await save('monthsWorked', 2.5)).status).toBe(400);
      expect((await save('extraPay', 'sometimes')).status).toBe(400);
      expect((await save('monthsWorked', 12)).status).toBe(200);
      const { status, state } = await save('extraPay', 'none');
      expect(status).toBe(200);
      expect(state.planning!.inputs[0]).toMatchObject({ monthsWorked: 12, extraPay: 'none' });
      expect(state.planning!.tou.open).toBeUndefined();
      expect(state.planning!.tou.differenceCentimes).toEqual(expect.any(Number));
    });
  });

  it('is not asked once the tax withheld is known, nor of someone who has no choice', async () => {
    await household('ZH', {}, [salary(84_500), ...NO], async (t) => {
      await t.fact('plan.source_tax_withheld', 7_000);
      const p = await planningOf(t);
      expect(p.inputs[0]!.ask).toEqual([]);
      expect(p.tou.differenceCentimes).toEqual(expect.any(Number));
    });
    await household('ZH', {}, [salary(125_000)], async (t) => {
      expect((await planningOf(t)).inputs[0]!.ask).toEqual([]);
    });
  });
});

describe('a year of arrival', () => {
  const ARRIVED = { moved: 'from_abroad', 'arrival_date:p1': '2026-08-01' };
  it('ZH: a bonus inside a typed salary is not multiplied over the year', async () => {
    // Five months at 7,000 and a bonus of 17,000: 101,000 for the limit, not 124,800.
    await household('ZH', ARRIVED, [salary(52_000), ...NO], async (t) => {
      const p = await planningOf(t);
      expect(p.tou.mode).toBe('check');
      expect(reason(p, 'gross')).toMatchObject({ status: 'check', why: 'one_off' });
      expect(p.inputs[0]!.ask).toContain('extra_pay');
      expect((await decline(t)).error).toBe(true);
    });
  });

  it('is compulsory when the same salary was paid month by month, without anything one-off', async () => {
    await household('ZH', ARRIVED, [salary(52_000), ...NO, ['plan.extra_pay', 'none']], async (t) =>
      expect((await planningOf(t)).tou.mode).toBe('compulsory'),
    );
  });
});

it('leaving: the deadline is the day they deregister, and no date contradicts it', async () => {
  await household(
    'ZH',
    { moved: 'leaving_switzerland', 'departure_date:p1': '2026-11-30' },
    [salary(77_000), ...NO],
    async (t) => {
      const p = await planningOf(t);
      expect(p.tou.deadlineOn).toBe('departure');
      const text = await said(t);
      expect(text).not.toMatch(/(until|by|Deadline:) 2026-11-30/);
      expect(text).toMatch(/deregister/);
    },
  );
});

it('LU: a planned buy-in in the comparison is said to be planned', async () => {
  await household(
    'LU',
    { 'lpp_buyin:p1': false },
    [
      salary(110_000),
      ...NO,
      ['plan.lpp_buyin_capacity', 40_000],
      ['plan.lpp_buyin_amount', 20_000],
      ['plan.months_worked', 12],
      ['plan.extra_pay', 'none'],
    ],
    async (t) => {
      const p = await planningOf(t);
      expect(p.tou.plannedBuyInCentimes).toBe(2_000_000);
      const { text } = await t.call('list_optimizations');
      expect(text).toMatch(/counts the pension fund buy-in of CHF 20,000 they plan, not paid yet/);
    },
  );
});

it('ZH 84,500: never offered as a way to pay less when it only costs more', async () => {
  await household(
    'ZH',
    { 'pillar3a:p1': true },
    [
      salary(84_500),
      ['plan.has_pension_fund', true],
      ['plan.pillar3a_paid', 7_258],
      ['plan.pillar3a_paid_2025', 7_258],
      ...NO,
      ['plan.months_worked', 12],
      ['plan.extra_pay', 'none'],
    ],
    async (t) => {
      const s = await t.state();
      expect(s.planning!.tou.differenceCentimes).toBeLessThan(0);
      expect(s.journey.savings).toBeNull();
      const { text } = await t.call('get_status');
      expect(text).toMatch(/doesn't lower their tax/);
      expect(text).not.toMatch(/how to lower this/);
    },
  );
});

it('a pension or self-employment outside the comparison is named by what it is', async () => {
  await household(
    'BE',
    { 'income_sources:p1': ['salary', 'pension'] },
    [salary(60_000), ...NO],
    async (t) => {
      expect((await planningOf(t)).tou.problem).toBe('income_not_counted');
    },
  );
});
