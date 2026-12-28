// The home its owners live in, in every canton whose rules compute it (rules-ch, OwnHomeLaw): what
// must hold whatever the canton's law. The figures worked out by hand from each canton's documents
// are in its own package (packages/rules-<c>/test/home.test.ts). Synthetic households only.
import { describe, expect, it } from 'vitest';
import {
  HOME_REFUSED,
  type HouseholdInput,
  type OwnHomeInput,
  type TaxResult,
} from '@taxpresso/rules-ch';
import { CANTONS } from '../src/cantons.js';
import { householdOf } from './home-households.js';

const amt = (francs: number) => ({ value: Math.round(francs * 100) });
const ENTRIES = Object.values(CANTONS).filter((c) => c.rules.home && c.plan);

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

const said = (r: TaxResult) => r.unsupported.map((t) => t.en).join(' ');

it('is computed in the cantons whose documents settle it', () => {
  expect(ENTRIES.map((c) => c.code).sort()).toEqual([
    'AG',
    'BE',
    'BL',
    'BS',
    'FR',
    'JU',
    'LU',
    'NE',
    'SG',
    'SO',
    'TG',
    'TI',
    'VD',
    'VS',
    'ZG',
    'ZH',
  ]);
});

for (const c of ENTRIES) {
  const law = c.rules.home!;
  const compute = (input: HouseholdInput): TaxResult => c.plan!.computeReturn(input);
  /** The canton's own answers, in the middle of what they can be. */
  const { single, family, home } = householdOf(c);
  const withHome = (h: HouseholdInput, more: Partial<OwnHomeInput> = {}): HouseholdInput => ({
    ...h,
    home: { ...home(h), ...more },
  });

  describe(`${c.code}: the home its owners live in`, () => {
    for (const [name, h] of [
      ['single', single],
      ['family', family],
    ] as const) {
      it(`${name}: whole centimes, never below zero, whatever the home and the mortgage`, () => {
        for (const rental of [0, 1, 6_000, 14_437, 20_000, 48_000, 150_000]) {
          for (const value of [0, 90_000, 640_123, 2_400_000]) {
            for (const [debts, interest] of [
              [0, 0],
              [300_000, 6_050],
              [1_900_000, 95_000],
            ] as const) {
              for (const built of [1850, 1990, 2016, 2024]) {
                const r = compute({
                  ...withHome(h, {
                    built,
                    rentalValue: amt(rental),
                    rentalValueFederal: amt(rental * 1.1),
                    taxValue: amt(value),
                    ...(built === 1990 ? { upkeep: amt(rental / 2 + 900) } : {}),
                  }),
                  household: {
                    ...h.household,
                    ...(debts ? { debts: amt(debts), debtInterest: amt(interest) } : {}),
                  },
                });
                if (r.total === null) {
                  // A maximum of the tax the canton's documents leave open: said, never computed around.
                  expect(said(r)).not.toBe('');
                  continue;
                }
                for (const a of amounts(r)) {
                  expect(Number.isInteger(a), `${rental} ${value}: ${a}`).toBe(true);
                }
                expect(r.total).toBeGreaterThanOrEqual(0);
                expect(r.icc!.taxableIncome.amount).toBeGreaterThanOrEqual(0);
                expect(r.ifd!.taxableIncome.amount).toBeGreaterThanOrEqual(0);
                expect(r.icc!.taxes.total.amount + r.ifd!.tax.amount).toBe(r.total);
              }
            }
          }
        }
      });

      it(`${name}: a home without a mortgage never lowers a tax, and a mortgage never raises one`, () => {
        const without = compute(h);
        const free = compute(withHome(h));
        const owing = compute({
          ...withHome(h),
          household: { ...h.household, debts: amt(400_000), debtInterest: amt(8_000) },
        });
        for (const r of [without, free, owing]) expect(r.total, said(r)).not.toBeNull();
        expect(free.icc!.taxableIncome.amount).toBeGreaterThan(without.icc!.taxableIncome.amount);
        expect(free.ifd!.taxableIncome.amount).toBeGreaterThan(without.ifd!.taxableIncome.amount);
        expect(free.total!).toBeGreaterThan(without.total!);
        expect(owing.total!).toBeLessThan(free.total!);
      });
    }

    it('deducts the higher of the flat rate and the actual costs', () => {
      const at = (upkeep: number) => compute(withHome(single, { upkeep: amt(upkeep) }));
      const flat = at(100);
      expect(flat.home?.icc.used).toBe('flat');
      const actual = at(7_000);
      expect(actual.home?.icc.used).toBe('actual');
      expect(actual.home?.ifd.used).toBe('actual');
      expect(actual.icc!.taxableIncome.amount).toBeLessThan(flat.icc!.taxableIncome.amount);
      expect((actual.limits ?? []).filter((l) => l.rule === 'home_upkeep').length).toBeGreaterThan(
        0,
      );
    });

    it('is a floor while a value is missing', () => {
      const h = withHome(single);
      const partial = (drop: keyof OwnHomeInput) => {
        const x = { ...h.home! };
        delete x[drop];
        return compute({ ...h, home: x });
      };
      const whole = compute(h);
      for (const drop of [
        'taxValue',
        ...(law.rentalValues ? [] : (['rentalValue'] as const)),
        ...(law.federalValue ? (['rentalValueFederal'] as const) : []),
        ...(law.landApart ? (['landValue'] as const) : []),
      ] as const) {
        const r = partial(drop);
        expect(r.complete, drop).toBe(false);
        expect(r.incomplete.map((t) => t.en).join(' '), drop).toMatch(/isn’t known yet/);
        expect(r.total!, drop).toBeLessThanOrEqual(whole.total!);
      }
    });

    it('refuses a year of arrival or departure, a new building and what the answers put outside', () => {
      const reason = { en: 'Outside.', fr: 'Dehors.', de: 'Outside.', it: 'Outside.' };
      for (const [input, why] of [
        [
          { ...withHome(single), period: { kind: 'arrival', date: '2026-07-01' } },
          HOME_REFUSED.partYear.en,
        ],
        [withHome(single, { built: 2026 }), HOME_REFUSED.newHome.en],
        [withHome(single, { refused: [reason] }), reason.en],
      ] as const) {
        const r = compute(input);
        expect(r).toMatchObject({ icc: null, ifd: null, total: null });
        expect(r.unsupported[0]!.en).toBe(why);
        expect(r.homeRefused?.[0]?.en).toBe(why);
        expect(r.home).toBeUndefined();
      }
    });

    it('says how it was counted in four languages, without an em-dash, citing its documents', () => {
      const r = compute(withHome(family));
      const about = [...(law.notes ?? []), ...r.assumptions.filter((t) => /home/.test(t.en))];
      expect(about.length).toBeGreaterThan(0);
      for (const t of [
        ...about,
        law.name,
        law.letter,
        law.form,
        ...(law.unverified?.(home(family), 2026, family.commune) ?? []),
      ]) {
        for (const lang of ['en', 'fr', 'de', 'it'] as const) {
          expect(t[lang], `${lang}: ${t.en}`).toBeTruthy();
          expect(t[lang]).not.toMatch(/[\u2014]/);
        }
      }
      const { value, icc, ifd } = r.home!;
      for (const l of [value, icc.rental, icc.upkeep, ifd.rental, ifd.upkeep]) {
        expect(l!.sources.join(' ')).toMatch(new RegExp(`${c.code.toLowerCase()}-|ch-`));
      }
    });
  });
}
