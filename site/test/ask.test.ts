// The page for people taxed at source (/en/source-tax/): the tax withheld against the tax of a
// return, and the deductions from which a return costs less. The figures come from the app's engine.
import { describe, expect, it } from 'vitest';
import {
  ASKING,
  asked,
  askedEverywhere,
  CLOSE,
  difference,
  MUST,
  room,
} from '../calc/ask-engine.ts';
import { CODES } from '../calc/engine.ts';
import { ASK_EXAMPLE } from '../src/ask-example.ts';
import { PRESS, pressed } from '../src/posters.ts';

const one = (canton: string, salary: number) =>
  ({ canton, salaries: [salary] }) as Parameters<typeof asked>[0];
const two = (canton: string, a: number, b: number) =>
  ({ canton, salaries: [a, b] }) as Parameters<typeof asked>[0];

describe('the page for people taxed at source: sums', () => {
  it('offers every canton whose table Taxpresso has', () => {
    // Ticino's table isn't in the app, and Jura's always has the church tax in it.
    expect(ASKING).toEqual(CODES.filter((c) => c !== 'TI' && c !== 'JU'));
    expect(asked(one('TI', 90_000))).toBeUndefined();
  });

  it('finds the deductions from which a return costs less than the tax withheld', () => {
    for (const canton of ASKING)
      for (const ask of [
        one(canton, 90_000),
        two(canton, 90_000, 0),
        two(canton, 90_000, 54_000),
      ]) {
        const a = asked(ask)!;
        const what = `${canton} ${ask.salaries.join('+')}`;
        expect(a.kind, what).toBe('choice');
        if (a.kind !== 'choice') continue;
        expect(a.difference, what).toBe(a.ordinary - a.withheld);
        if (a.need === 0) {
          expect(a.difference, what).toBeLessThanOrEqual(0);
          continue;
        }
        // Rounded to a hundred francs: a hundred less isn't enough, a hundred more is.
        expect(a.need! % 100, what).toBe(0);
        expect(difference(ask, a.need! + 100)!, what).toBeLessThanOrEqual(0);
        expect(difference(ask, Math.max(a.need! - 100, 0))!, what).toBeGreaterThanOrEqual(0);
      }
  });

  it('gives no choice from CHF 120,000 for either of a couple (OIS art. 9)', () => {
    expect(MUST).toBe(120_000);
    expect(asked(one('GE', 119_999))!.kind).toBe('choice');
    expect(asked(one('GE', 120_000))!.kind).toBe('compulsory');
    expect(asked(two('BE', 40_000, 120_000))!.kind).toBe('compulsory');
    expect(asked(two('BE', 70_000, 70_000))!.kind).toBe('choice');
  });

  it('knows what a full pillar 3a is for everyone who earns', () => {
    expect(room(one('GE', 90_000))).toBe(7258);
    expect(room(two('ZH', 90_000, 0))).toBe(7258);
    expect(room(two('ZH', 90_000, 60_000))).toBe(14_516);
  });

  it('says when no tax is taken from the pay', () => {
    expect(asked(one('GE', 0))!.kind).toBe('nothing');
    expect(asked(one('GE', 5_000))!.kind).toBe('nothing');
  });

  it('keeps the coffee press’s label off its line, and both in the glass', () => {
    for (const [need, have] of [
      [4800, 7258],
      [9700, 7258],
      [0, 0],
      [0, 7258],
      [9700, 0],
      [3000, 3000],
      [2400, 14_516],
      [30_000, 500],
    ] as const) {
      const at = pressed(need, have);
      const what = `${need} ${have}`;
      expect(Math.max(at.need, at.have), what).toBeLessThanOrEqual(PRESS.full);
      expect(at.label + 40, what).toBeLessThanOrEqual(PRESS.full);
      // Light words on coffee, dark ones on the empty glass.
      expect(at.inside, what).toBe(at.label < at.have);
      if (need) expect(Math.abs(at.label - at.need), what).toBeGreaterThanOrEqual(50);
    }
  });

  it('matches the example written in the page', () => {
    const { salary, deductions, canton } = ASK_EXAMPLE;
    const a = asked(one(canton, salary))!;
    expect(a).toMatchObject({ kind: 'choice', need: ASK_EXAMPLE.need });
    expect(difference(one(canton, salary), deductions)).toBe(ASK_EXAMPLE.after);
    expect(ASK_EXAMPLE.after).toBeLessThan(-CLOSE);
    expect(
      askedEverywhere(one(canton, salary)).map((r) => ({
        canton: r.canton,
        need: r.kind === 'choice' ? r.need : r.kind,
      })),
    ).toEqual(ASK_EXAMPLE.rows);
  });

  it('answers for every canton, also where there is no choice', () => {
    const rows = askedEverywhere(one('ZH', 130_000));
    expect(rows.map((r) => r.canton).toSorted()).toEqual([...ASKING].toSorted());
    expect(new Set(rows.map((r) => r.kind))).toEqual(new Set(['compulsory']));
  });
});
