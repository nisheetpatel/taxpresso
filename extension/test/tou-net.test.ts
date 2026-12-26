// Taxed at source in Geneva, a payment lowers the tax only with TOU (ge-2026-source-directives p. 10),
// and TOU can cost more than the tax at source (../src/planning.ts, touNet): the saving is given net
// of that, or not at all, and the status line, list_optimizations and the dashboard agree.
import { describe, expect, it } from 'vitest';
import { onlyWith } from '../../ui/src/dashboard/i18n-planning.js';
import type { Person } from './scenarios/people.js';
import { walk } from './scenarios/runner.js';

type Rough = NonNullable<Person['rough']>[number];

/** Single, B permit, taxed at source in Geneva: the ordinary tax is above the tax at source. */
const person = (id: string, rough: Rough[], commune = 'Lancy'): Person => ({
  id,
  story: 'A made-up person, B permit, taxed at source.',
  canton: 'GE',
  answers: {
    civil_status: 'single',
    children: 0,
    commune,
    'income_sources:p1': ['salary'],
    'work_commune:p1': commune,
    'residence:p1': 'permit_other',
    'employer_in_switzerland:p1': true,
    'tou:p1': 'no',
  },
  rough,
});
const salary: Rough = { key: 'plan.gross_salary', person: 'p1', value: 85_000 };
/** The whole year worked: the tax at source is settled by the salary (source-tax-open.test.ts). */
const allYear: Rough = { key: 'plan.months_worked', person: 'p1', value: 12 };
/** Just under the salary from which TOU is compulsory, in a commune whose tax is among the highest. */
const high: Rough = { key: 'plan.gross_salary', person: 'p1', value: 119_900 };

interface Optimizations {
  pillar3a: { roomCentimes: number; saving?: { totalCentimes: number }; held?: string };
  lppBuyIn: { saving?: { totalCentimes: number } };
  tou: {
    differenceCentimes: number;
    net: { paidCentimes: number; allCentimes: number; costsMore: boolean; open?: string[] };
  };
}

describe('a saving that needs TOU', () => {
  it('is not offered when TOU costs more than everything paid in would save', async () => {
    const w = await walk(person('costs-more', [high, allYear], 'Avully'));
    const o = w.structured.optimizations as unknown as Optimizations;
    expect(o.tou.net.costsMore).toBe(true);
    expect(o.tou.net.paidCentimes).toBe(o.tou.differenceCentimes);
    expect(o.tou.net.allCentimes).toBeGreaterThan(o.tou.net.paidCentimes);
    expect(o.tou.net.allCentimes).toBeLessThan(0);
    // The room is a fact; the saving isn't there, and why is said.
    expect(o.pillar3a).toMatchObject({ roomCentimes: 725_800, held: 'tou_costs_more' });
    expect(o.pillar3a.saving).toBeUndefined();
    expect(w.optimizations).not.toMatch(/Estimated tax saving/);
    expect(w.optimizations).toMatch(
      /TOU would cost about CHF \d+ more than the tax at source even with everything paid in, so no saving is shown/,
    );
    // What is left is TOU itself, whose two questions aren't answered: not a choice yet.
    expect(w.next.text).toBe('See whether TOU is compulsory for you: something is still open.');
    expect(w.status).not.toMatch(/if paid in by 31 December/);
  });

  it('is given net of what TOU costs, the same figure everywhere', async () => {
    const buyIn: Rough = { key: 'plan.lpp_buyin_amount', person: 'p1', value: 20_000 };
    const w = await walk(person('worth-it', [salary, allYear, buyIn]));
    const o = w.structured.optimizations as unknown as Optimizations;
    const { net } = o.tou;
    expect(net.costsMore).toBe(false);
    expect(net.paidCentimes).toBeLessThan(0);
    expect(net.allCentimes).toBeGreaterThan(0);
    // The buy-in is only planned: not in what TOU costs today, only in what everything gives.
    expect(o.tou.differenceCentimes).toBeGreaterThan(net.paidCentimes);
    const shown = Math.round(net.allCentimes / 1000) * 10;
    const amount = `CHF ${shown.toLocaleString('en-US')}`;
    expect(w.next.text).toBe(
      `You could save about ${amount} before 31 December, but only if you ask for an ordinary assessment afterwards (TOU): see how.`,
    );
    expect(w.status).toContain(`about ${amount} if paid in by 31 December, only with TOU`);
    expect(w.optimizations).toContain(`net of what TOU costs: about ${amount} less to pay`);
    expect(w.optimizations).not.toMatch(/Estimated tax saving/);
    expect(
      onlyWith('en', { touNet: net }).replaceAll('\u00a0', ' ').replaceAll('’', ','),
    ).toContain(`paying about ${amount} less`);
  });

  it('is the least it can be while how the pay came is open, and says so', async () => {
    const buyIn: Rough = { key: 'plan.lpp_buyin_amount', person: 'p1', value: 40_000 };
    const w = await walk(person('at-least', [salary, buyIn]));
    const o = w.structured.optimizations as unknown as Optimizations;
    expect(o.tou.differenceCentimes).toBeUndefined();
    expect(o.tou.net).toMatchObject({ costsMore: false, open: ['months'] });
    expect(o.tou.net.allCentimes).toBeGreaterThan(0);
    const amount = `CHF ${(Math.round(o.tou.net.allCentimes / 1000) * 10).toLocaleString('en-US')}`;
    expect(w.next.text).toContain(`You could save at least about ${amount} before 31 December`);
    expect(w.optimizations).toMatch(/how many months of work they had in 2026/);
    for (const lang of ['en', 'fr', 'de', 'it'] as const) {
      expect(onlyWith(lang, { touNet: o.tou.net })).toMatch(/at least|au moins|mindestens|almeno/);
    }
  });

  it('is not shown, and not refused either, while how the pay came decides whether TOU pays', async () => {
    const w = await walk(person('too-close', [high], 'Avully'));
    const o = w.structured.optimizations as unknown as Optimizations;
    expect(o.pillar3a).toMatchObject({ held: 'tou_open' });
    expect(o.pillar3a.saving).toBeUndefined();
    expect(o.tou.net.costsMore).toBe(false);
    expect(w.optimizations).toMatch(/Not settled yet/);
  });

  it('is said in the user’s language on the cards', () => {
    const touNet = { paidCentimes: -247_000, allCentimes: -54_000, costsMore: true };
    for (const lang of ['en', 'fr', 'de', 'it'] as const) {
      const text = onlyWith(lang, { touNet });
      expect(text).toMatch(/TOU/);
      expect(text).toMatch(/540/);
      expect(onlyWith(lang, {})).not.toBe(text);
    }
  });
});
