// Synthetic households that own the home they live in, for every canton: a salary each, two children
// for the couple, no rent. What only one canton asks is here, and a home whose answers fit it.
import type { HouseholdInput, OwnHomeInput } from '@taxpresso/rules-ch';
import type { CantonEntry } from '../src/cantons.js';

const amt = (francs: number) => ({ value: Math.round(francs * 100) });

/** What a canton asks beside the shared household (no rent: they own their home). */
function own(c: CantonEntry, kids: number): Pick<HouseholdInput, 'cantonal'> {
  const each = <T>(x: T) => Array.from({ length: kids }, () => x);
  const cantonal: Partial<Record<string, object>> = {
    BE: { ownHousehold: true, church: kids ? { p1: 'none', p2: 'none' } : { p1: 'none' } },
    SG: { children: each({ stage: 'preschool', minor: true }) },
    TI: { childrenMinor: each(true), workRate: kids ? { p1: 100, p2: 60 } : { p1: 100 } },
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
    ZG: { children: each({ under15: true, minor: true }) },
    VD: { rent: amt(0), furnitureWithin: true },
    TG: { children: each({ band: 'under16', under14: true }) },
    VS: { living: 'alone', children: each({ band: 'under6', under14: true }) },
    SO: { childAges: each('under14') },
  };
  const x = cantonal[c.code];
  return x ? { cantonal: x } : {};
}

/** The home's answers only one canton asks (OwnHomeLaw.answers). */
const ANSWERS: Partial<Record<string, OwnHomeInput['facts']>> = {
  VD: { surface: 124, type: 'detached', renovated: 'no' },
  LU: { valued: 2012 },
};

export function householdOf(c: CantonEntry) {
  const commune = c.plan!.defaultCommune;
  const single: HouseholdInput = {
    taxYear: 2026,
    commune,
    civilStatus: 'single',
    people: [
      {
        id: 'p1',
        employments: [
          { gross: amt(90_000), socialContributions: amt(5_760), pensionFund: amt(5_000) },
        ],
        pillar3a: amt(5_000),
      },
    ],
    household: { healthPremiums: amt(4_800) },
    movable: [{ owner: 'p1', value: amt(60_000), income: amt(300) }],
    ...own(c, 0),
  };
  const family: HouseholdInput = {
    taxYear: 2026,
    commune,
    civilStatus: 'married',
    children: [
      { custody: 'full', livesWithYou: true, under14: true },
      { custody: 'full', livesWithYou: true, under14: true },
    ],
    people: [
      {
        id: 'p1',
        employments: [
          { gross: amt(110_000), socialContributions: amt(7_040), pensionFund: amt(7_000) },
        ],
        pillar3a: amt(7_258),
      },
      {
        id: 'p2',
        employments: [
          { gross: amt(45_000), socialContributions: amt(2_880), pensionFund: amt(1_800) },
        ],
      },
    ],
    household: { healthPremiums: amt(9_600) },
    movable: [{ owner: 'household', value: amt(110_000), income: amt(700) }],
    ...own(c, 2),
  };
  const home = (h: HouseholdInput): OwnHomeInput => ({
    kind: h.people.length > 1 ? 'house' : 'flat',
    owner: h.people.length > 1 ? 'household' : 'p1',
    built: 1988,
    taxValue: amt(700_000),
    rentalValue: amt(18_000),
    ...(c.rules.home?.federalValue ? { rentalValueFederal: amt(21_000) } : {}),
    ...(c.rules.home?.landApart ? { landValue: amt(150_000) } : {}),
    ...(ANSWERS[c.code] ? { facts: ANSWERS[c.code] } : {}),
  });
  return { single, family, home };
}
