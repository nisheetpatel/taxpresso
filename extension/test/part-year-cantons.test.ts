// A year of arrival from abroad or of departure abroad, in every canton whose rules compute one
// (rules-ch, PartYearLaw): what must hold whatever the canton's law. The figures worked out by hand
// from each canton's documents are in its own package (packages/rules-<c>/test/part-year.test.ts).
// Synthetic households only.
import { describe, expect, it } from 'vitest';
import { days360, type HouseholdInput, type TaxResult } from '@taxpresso/rules-ch';
import { CANTONS, type CantonEntry } from '../src/cantons.js';

const amt = (francs: number) => ({ value: Math.round(francs * 100) });
const ENTRIES = Object.values(CANTONS).filter((c) => c.rules.partYear && c.plan);

/** Vaud's 2026 guide isn't published yet (transport, rents, the cap for children): its 2025 there. */
const yearOf = (c: CantonEntry) => (c.code === 'VD' ? 2025 : 2026);

/** What a canton asks beside the shared household: rents (for `days` of the year), ages. */
const own = (c: CantonEntry, kids: number, days = 360): Pick<HouseholdInput, 'cantonal'> => {
  const rent = amt((12_000 * days) / 360);
  const each = <T>(x: T) => Array.from({ length: kids }, () => x);
  const cantonal: Partial<Record<string, object>> = {
    VD: { rent },
    BE: { ownHousehold: true, church: kids ? { p1: 'none', p2: 'none' } : { p1: 'none' } },
    SG: { children: each({ stage: 'preschool', minor: true }) },
    // Half-time: under 6 months at a higher rate, the flat work costs are refused (rules-ti).
    TI: { childrenMinor: each(true), workRate: kids ? { p1: 40, p2: 40 } : { p1: 40 } },
    FR: { children: each({ age: 'child', under14: true }) },
    JU: {
      children: each({ age: 'child', under14: true }),
      workRate: kids ? { p1: 100, p2: 60 } : { p1: 100 },
    },
    NE: { children: each({ band: 'under4' }) },
    BS: {
      childrenMinor: each(true),
      workRate: kids ? { p1: 100, p2: 60 } : { p1: 100 },
      referenceAge: { p1: false },
    },
    ZG: { rent, children: each({ under15: true, minor: true }) },
    TG: { children: each({ band: 'under16', under14: true }) },
    VS: { living: 'alone', children: each({ band: 'under6', under14: true }) },
    SO: { childAges: each('under14') },
  };
  const x = cantonal[c.code];
  return x ? { cantonal: x } : {};
};

/** Basel-Stadt's value of the savings rests on a whole year's income (rules-bs): tax-free there. */
const savings = (c: CantonEntry, francs: number) => amt(c.code === 'BS' ? 70_000 : francs);

const single = (c: CantonEntry): HouseholdInput => ({
  taxYear: yearOf(c),
  commune: c.plan!.defaultCommune,
  civilStatus: 'single',
  people: [
    {
      id: 'p1',
      employments: [
        { gross: amt(60_000), socialContributions: amt(3_840), pensionFund: amt(3_000) },
      ],
      commuteMode: { by: 'public_transport' },
      commuteCost: amt(400),
      mealDays: 60,
      pillar3a: amt(5_000),
    },
  ],
  household: { healthPremiums: amt(3_000), donations: amt(200) },
  movable: [{ owner: 'p1', value: savings(c, 400_000), income: amt(1_000) }],
  ...own(c, 0),
});

const family = (c: CantonEntry): HouseholdInput => ({
  taxYear: yearOf(c),
  commune: c.plan!.defaultCommune,
  civilStatus: 'married',
  children: [
    { custody: 'full', livesWithYou: true, under14: true },
    { custody: 'full', livesWithYou: true, under14: true },
  ],
  people: [
    {
      id: 'p1',
      employments: [
        { gross: amt(70_000), socialContributions: amt(4_480), pensionFund: amt(4_000) },
      ],
      pillar3a: amt(7_258),
    },
    {
      id: 'p2',
      employments: [
        { gross: amt(30_000), socialContributions: amt(1_920), pensionFund: amt(1_000) },
      ],
    },
  ],
  household: { healthPremiums: amt(6_000), childcare: amt(300) },
  movable: [{ owner: 'p1', value: savings(c, 500_000), income: amt(1_500) }],
  ...own(c, 2),
});

/** The household with the same monthly pay, premiums and costs for `days` of the year. */
function shareOf(c: CantonEntry, h: HouseholdInput, days: number): HouseholdInput {
  const part = (a: { value: number }) => ({ value: Math.round((a.value * days) / 360) });
  return {
    ...h,
    ...own(c, h.children?.length ?? 0, days),
    people: h.people.map((p) => ({
      ...p,
      employments: p.employments!.map((e) => ({
        gross: part(e.gross),
        socialContributions: part(e.socialContributions!),
        pensionFund: part(e.pensionFund!),
      })),
      ...(p.commuteCost ? { commuteCost: part(p.commuteCost) } : {}),
      ...(p.mealDays ? { mealDays: Math.round((p.mealDays * days) / 360) } : {}),
    })),
    household: {
      ...h.household,
      healthPremiums: part(h.household!.healthPremiums!),
      ...(h.household!.childcare ? { childcare: part(h.household!.childcare) } : {}),
    },
  };
}

const ARRIVALS = ['02-01', '04-16', '07-01', '10-01'];
const DEPARTURES = ['02-15', '03-31', '06-30', '09-15', '11-30'];

/**
 * A maximum of the tax that these figures reach and the canton's documents leave open for part of a
 * year: Ticino's brake on the wealth tax, a whole 3a payment leaving little of six weeks' income.
 */
const REFUSED: Record<string, RegExp> = { 'TI family 02-15': /LT art\. 49a/ };

/** Every amount of a result, wherever it is. */
function amounts(x: unknown, out: number[] = []): number[] {
  if (Array.isArray(x)) for (const y of x) amounts(y, out);
  else if (x && typeof x === 'object') {
    for (const [k, v] of Object.entries(x)) {
      if (k === 'amount' && typeof v === 'number') out.push(v);
      else amounts(v, out);
    }
  }
  return out;
}

for (const c of ENTRIES) {
  const y = yearOf(c);
  const compute = (input: HouseholdInput): TaxResult => c.plan!.computeReturn(input);
  describe(`${c.code}: part of a year`, () => {
    for (const [name, household] of [
      ['single', single(c)],
      ['family', family(c)],
    ] as const) {
      it(`${name}: from 1 January or to 31 December is a full year`, () => {
        const whole = compute(household);
        expect(whole.total, whole.unsupported.map((t) => t.en).join(' ')).not.toBeNull();
        for (const period of [
          { kind: 'arrival', date: `${y}-01-01` },
          { kind: 'departure', date: `${y}-12-31` },
        ] as const) {
          expect(compute({ ...household, period })).toEqual(whole);
        }
      });

      it(`${name}: whole centimes, at no more than the rate of the year`, () => {
        for (const [kind, dates] of [
          ['arrival', ARRIVALS],
          ['departure', DEPARTURES],
        ] as const) {
          for (const monthDay of dates) {
            const date = `${y}-${monthDay}`;
            const days =
              kind === 'arrival' ? days360(date, `${y}-12-31`) : days360(`${y}-01-01`, date);
            const r = compute({ ...shareOf(c, household, days), period: { kind, date } });
            const refused = REFUSED[`${c.code} ${name} ${monthDay}`];
            if (refused) {
              expect(r.total).toBeNull();
              expect(r.unsupported.map((t) => t.en).join(' ')).toMatch(refused);
              continue;
            }
            expect(
              r.unsupported.map((t) => t.en),
              date,
            ).toEqual([]);
            for (const a of amounts(r)) expect(Number.isInteger(a), `${date}: ${a}`).toBe(true);
            const p = r.partYear!;
            expect(p.days).toBe(days);
            for (const tax of ['icc', 'ifd'] as const) {
              expect(r[tax]!.taxableIncome.amount).toBeLessThanOrEqual(p[tax]!.rateTotal.amount);
            }
            expect(r.total).toBeGreaterThanOrEqual(0);
          }
        }
      });

      it(`${name}: the tax grows with the days, for the same pay by month`, () => {
        // The same monthly pay, premiums and costs, from later and later in the year, without 3a.
        const h: HouseholdInput = {
          ...household,
          people: household.people.map((p) => {
            const q = { ...p };
            delete q.pillar3a;
            return q;
          }),
        };
        let last = -1;
        let rate = 0;
        for (const month of [12, 11, 10, 8, 6, 4, 3, 2]) {
          const days = (13 - month) * 30;
          const r = compute({
            ...shareOf(c, h, days),
            period: { kind: 'arrival', date: `${y}-${String(month).padStart(2, '0')}-01` },
          });
          expect(r.total, `${month}: ${r.unsupported.map((t) => t.en).join(' ')}`).not.toBeNull();
          expect(r.total!).toBeGreaterThanOrEqual(last);
          last = r.total!;
          // The same pay by month: the same income for the rate, but for savings' income and rounding.
          rate ||= r.partYear!.icc!.rateTotal.amount;
          expect(Math.abs(r.partYear!.icc!.rateTotal.amount - rate)).toBeLessThan(50_000);
        }
        const whole = compute(shareOf(c, h, 360));
        expect(whole.total!).toBeGreaterThanOrEqual(last);
      });
    }

    it('says how it was computed, in four languages, without an em-dash', () => {
      const r = compute({ ...family(c), period: { kind: 'arrival', date: `${y}-07-01` } });
      expect(r.unsupported.map((t) => t.en)).toEqual([]);
      expect(r.assumptions[0]!.en).toContain(`arrived from abroad on 1 July ${y}`);
      for (const t of [...r.assumptions.slice(0, 3), ...r.unverifiedRules]) {
        for (const lang of ['en', 'fr'] as const) expect(t[lang]).not.toMatch(/[\u2014]/);
      }
      for (const t of r.assumptions.slice(0, 3)) {
        expect(t.de).toBeTruthy();
        expect(t.it).toBeTruthy();
      }
    });

    it('takes the wealth on 31 December, or on the day you left', () => {
      const said = (kind: 'arrival' | 'departure', date: string) =>
        JSON.stringify(compute({ ...single(c), period: { kind, date } }).icc);
      expect(said('arrival', `${y}-07-01`)).not.toContain('the day you left');
      expect(said('departure', `${y}-06-30`)).not.toMatch(
        /value on 31 December|au 31 décembre des/i,
      );
    });

    it('refuses self-employment, whatever the canton', () => {
      const base = single(c);
      for (const taxYear of new Set([y, 2026])) {
        const r = compute({
          ...base,
          taxYear,
          people: base.people.map((p) => ({ ...p, selfEmploymentProfit: amt(20_000) })),
          period: { kind: 'arrival', date: `${taxYear}-07-01` },
        });
        expect(r).toMatchObject({ icc: null, ifd: null, total: null });
        // The cantons' rules on a business are for 2026: an earlier year is refused for that first.
        expect(r.unsupported[0]!.en).toMatch(
          taxYear === 2026
            ? /Self-employment in the year you arrived/
            : /Self-employment: .* for the tax year 2026 only/,
        );
      }
    });
  });
}
