// The tax on lump sums from the 2nd pillar and pillar 3a in Thurgau (src/capital.ts): the worked
// examples of the tax practice (StP 39 Nr. 2) and figures by hand from the law (StG § 39). Every case
// of the federal calculator is in extension/test/capital-golden.test.ts. Synthetic people only.
import type { CapitalInput, HouseholdInput, TaxResult } from '@taxpresso/rules-ch';
import { describe, expect, it } from 'vitest';
import { rules, type ThurgauCantonal } from '../src/index.js';

const chf = (francs: number) => Math.round(francs * 100);
const benefit = (
  person: 'p1' | 'p2',
  pillar: 'pillar2' | 'pillar3a',
  francs: number,
): CapitalInput['benefits'][number] => ({
  person,
  pillar,
  amount: { value: chf(francs) },
  date: '2026-06-01',
  reason: 'retirement',
});
const taxed = (
  benefits: CapitalInput['benefits'],
  more: Partial<HouseholdInput<ThurgauCantonal>> = {},
  capital: Partial<CapitalInput> = {},
): TaxResult =>
  rules.computeReturn({
    taxYear: 2026,
    commune: 4566,
    civilStatus: 'single',
    people: [{ id: 'p1' }],
    capital: { benefits, ...capital },
    ...more,
  });
const levies = (r: TaxResult) =>
  Object.fromEntries((r.capital?.icc?.steps ?? []).map((s) => [s.id, s.line.amount]));
const COUPLE = { civilStatus: 'married', people: [{ id: 'p1' }, { id: 'p2' }] } as const;

describe('the worked examples of StP 39 Nr. 2', () => {
  it('765,000 for someone on their own: 18,360, and Frauenfeld’s multipliers', () => {
    // 18,360 x 109 % = 20,012.40; the commune and its schools, 142 % = 26,071.20.
    expect(levies(taxed([benefit('p1', 'pillar2', 765_000)]))).toEqual({
      base: chf(18_360),
      cantonal: chf(20_012.4),
      communal: chf(26_071.2),
    });
  });

  it('765,000 for a married person: 15,300', () => {
    expect(levies(taxed([benefit('p1', 'pillar2', 765_000)], COUPLE)).base).toBe(chf(15_300));
  });

  // The page still takes the 11.5 % of an older federal tariff, which starts at 941,400 in 2026: a
  // fifth of 102,880 (5,692 and 13 % of the 747,600 above 152,400; art. 36 al. 2 LIFD,
  // ch-2026-ifd-progression-deductions p. 4).
  it('900,000 of a couple, in three lump sums: a fifth of the federal tariff of 2026', () => {
    const r = taxed(
      [
        benefit('p1', 'pillar2', 600_000),
        benefit('p1', 'pillar3a', 130_000),
        benefit('p2', 'pillar3a', 170_000),
      ],
      COUPLE,
    );
    expect(r.unsupported).toEqual([]);
    expect(r.capital?.ifd?.tax.amount).toBe(chf(20_576));
    expect(levies(r).base).toBe(chf(18_000));
  });
});

it('is taxed in whole hundreds of francs, like every income', () => {
  // 123,400 x 2.4 % = 2,961.60; x 109 % = 3,228.14.
  expect(levies(taxed([benefit('p1', 'pillar3a', 123_456)]))).toMatchObject({
    base: chf(2_961.6),
    cantonal: chf(3_228.15),
  });
});

it('a parent living alone with their child has the couples’ rate (StP 39 Nr. 2 ch. 2.1)', () => {
  const r = taxed([benefit('p1', 'pillar2', 250_000)], {
    children: [{ custody: 'full', livesWithYou: true }],
    cantonal: { children: [{ band: 'under16', under14: true }] },
  });
  expect(levies(r).base).toBe(chf(5_000));
});

it('each church takes half in a mixed marriage (StV § 56)', () => {
  const one = levies(
    taxed([benefit('p1', 'pillar2', 250_000)], {
      ...COUPLE,
      cantonal: { church: { p1: 'reformed', p2: 'reformed' } },
    }),
  );
  const half = levies(
    taxed([benefit('p1', 'pillar2', 250_000)], {
      ...COUPLE,
      cantonal: { church: { p1: 'reformed', p2: 'none' } },
    }),
  );
  expect(one.church).toBeGreaterThan(0);
  expect(half.church! * 2).toBe(one.church);
});

it('after a move to another commune, the one where it fell due taxes it: not computed', () => {
  const r = taxed([benefit('p1', 'pillar2', 250_000)], {}, { moved: 'within_canton' });
  expect(r.capital?.icc ?? null).toBeNull();
  expect(r.unsupported.map((t) => t.en).join(' ')).toMatch(/StV § 54b, StG § 11 Abs\. 3/);
});
