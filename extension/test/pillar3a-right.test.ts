// Who may pay into pillar 3a and with which limit (../src/pillar3a-right.ts): only someone with an
// earned income in the year (OPP3 art. 7 al. 1, ch-na-law-opp3 p. 6), each on their own in a couple;
// on benefits, as the canton's documents say; and no pension fund taken for granted at a salary
// where it isn't compulsory (LPP art. 7 al. 1, ch-na-law-lpp p. 3).
import { describe, expect, it } from 'vitest';
import { LPP_ENTRY_SALARY } from '@taxpresso/rules-ch';
import { pillar3aRight, type RightInput } from '../src/pillar3a-right.js';
import type { Person } from './scenarios/people.js';
import { walk } from './scenarios/runner.js';

const right = (p: Partial<RightInput>) =>
  pillar3aRight({
    canton: 'GE',
    sources: ['salary'],
    fund: undefined,
    contributes: false,
    grossCentimes: 9_000_000,
    earns: true,
    partYear: false,
    ...p,
  });

describe('who may pay into pillar 3a', () => {
  it('needs an earned income in the year', () => {
    const none = { grossCentimes: undefined, earns: false };
    expect(right({})).toEqual({ hasPensionFund: true });
    expect(right({ ...none, sources: ['pension'] }).no3a).toBe('no_earned_income');
    expect(right({ ...none, sources: [] }).no3a).toBe('no_earned_income');
    // The year the work ends, a pension besides the salary: the full payment (art. 7 al. 4).
    expect(right({ sources: ['salary', 'pension'] }).no3a).toBeUndefined();
    // Not answered yet, or a salary that a document shows: nobody is refused.
    expect(right({ ...none, sources: undefined }).no3a).toBeUndefined();
    expect(right({ sources: ['pension'], earns: true }).no3a).toBeUndefined();
  });

  it('on benefits only, follows the canton’s document, or says it isn’t settled', () => {
    const benefits = { sources: ['replacement_income'], grossCentimes: undefined, earns: false };
    for (const canton of ['BE', 'BL', 'FR', 'LU', 'NE', 'VS', 'VD', 'ZG', 'TG'] as const) {
      expect(right({ ...benefits, canton }).no3a, canton).toBeUndefined();
    }
    for (const canton of ['GE', 'ZH', 'BS', 'SG', 'TI', 'AG', undefined] as const) {
      expect(right({ ...benefits, canton }).no3a, canton).toBe('benefits_unclear');
    }
  });

  it('takes no pension fund at a salary where it isn’t compulsory, unless something says so', () => {
    const at = (grossCentimes: number, more: Partial<RightInput> = {}) =>
      right({ grossCentimes, ...more });
    expect(at(LPP_ENTRY_SALARY.value)).toEqual({ hasPensionFund: false, noFundAssumed: true });
    expect(at(LPP_ENTRY_SALARY.value + 100)).toEqual({ hasPensionFund: true });
    expect(at(1_200_000, { fund: true })).toEqual({ hasPensionFund: true });
    expect(at(1_200_000, { contributes: true })).toEqual({ hasPensionFund: true });
    // Part of a year: the law compares a whole year's salary (LPP art. 2 al. 2).
    expect(at(1_200_000, { partYear: true })).toEqual({ hasPensionFund: true });
    expect(at(1_200_000, { sources: ['salary', 'replacement_income'] })).toEqual({
      hasPensionFund: true,
    });
  });
});

describe('what the plans say', () => {
  const person = (id: string, answers: Person['answers'], rough: Person['rough']): Person => ({
    id,
    story: 'A made-up person.',
    canton: answers.canton as Person['canton'],
    answers,
    rough,
  });
  const couple = {
    civil_status: 'married',
    children: 0,
    'income_sources:p1': ['salary'],
    'residence:p1': 'swiss',
    'residence:p2': 'swiss',
  };

  it('counts only the spouse who works', async () => {
    const zh = { ...couple, canton: 'ZH', commune: 'Winterthur' };
    const salary = { key: 'plan.gross_salary', person: 'p1', value: 110_000 } as const;
    const one = await walk(person('one', { ...zh, 'income_sources:p2': [] }, [salary]));
    expect(one.optimizations).toMatch(/- you: room left CHF 7,258/);
    expect(one.optimizations).toMatch(
      /- your spouse or partner: may not pay into 3a this year.*ch-na-law-opp3 p\. 6 \(art\. 7 al\. 1\)/,
    );
    const plan = one.structured.optimizations.pillar3a as {
      roomCentimes: number;
      people: { roomCentimes: number }[];
    };
    expect(plan.people.map((p) => p.roomCentimes)).toEqual([725_800, 0]);
    expect(plan.roomCentimes).toBe(725_800);
  });

  it('asks a retired person for no salary and shows no saving', async () => {
    const w = await walk(
      person(
        'retired',
        {
          canton: 'BS',
          civil_status: 'single',
          children: 0,
          commune: 'Basel',
          'church:p1': false,
          'income_sources:p1': ['pension'],
          'residence:p1': 'swiss',
        },
        [{ key: 'plan.pension_income', person: 'p1', value: 48_000 }],
      ),
    );
    expect(w.optimizations).toMatch(/- you: may not pay into 3a this year/);
    expect(w.optimizations).not.toMatch(/room left|is full|ask for a rough|if the room is paid in/);
    expect(w.next.id).not.toBe('save');
  });

  it('on benefits, sends to the tax office where no document settles it, and cites the one that does', async () => {
    const jobless = (canton: string, commune: string) =>
      walk(
        person(
          `jobless-${canton}`,
          {
            canton,
            civil_status: 'single',
            children: 0,
            commune,
            'income_sources:p1': ['replacement_income'],
            'residence:p1': 'swiss',
            rent: 18_000,
          },
          [{ key: 'plan.replacement_income', person: 'p1', value: 40_000 }],
        ),
      );
    expect((await jobless('GE', 'Meyrin')).optimizations).toMatch(
      /no Geneva document Taxpresso has says whether they are enough.*asks the tax office or the 3a provider/,
    );
    expect((await jobless('SG', 'Wil')).optimizations).toMatch(
      /unemployment benefits keep the right while they last.*sg-na-deductions-saeule-3a p\. 3/,
    );
    const zug = (await jobless('ZG', 'Zug')).optimizations;
    expect(zug).toMatch(/room left CHF 7,258/);
    expect(zug).toMatch(
      /keep the right to pay in while they last \(zg-2025-guide-wegleitung p\. 36\)/,
    );
    expect(zug).not.toMatch(/ask for a rough yearly salary/);
  });
});
