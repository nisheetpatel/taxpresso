// The home its owners live in, shared by every canton but Geneva (../src/property/home.ts): the
// upkeep choice for each tax, the two rental values, what is missing, and every refusal. The canton
// here is made up; each canton's own figures are tested in its package. Dupont is made up too.
import type { Fact, VaultDocument } from '@taxpresso/ledger';
import { describe, expect, it } from 'vitest';
import {
  amountOf,
  HOME_AT_SOURCE,
  HOME_NOTE,
  HOME_OUTSIDE,
  HOME_REFUSED,
  homeFromFacts,
  homeLines,
  homeNet,
  homeRefusals,
  homeReturn,
  olderThan,
  ownHome,
  type HouseholdInput,
  type OwnHomeInput,
  type OwnHomeLaw,
  type TaxResult,
} from '../src/index.js';

const words = (x: string) => ({ en: x, fr: x, de: x, it: x });
const LAW: OwnHomeLaw = {
  name: words('the canton of Modèle'),
  terms: { rental: 'Eigenmietwert', value: 'Steuerwert', upkeep: 'Unterhalt' },
  form: { en: 'the list', fr: 'la liste', de: 'in der Liste', it: 'nella lista' },
  letter: words('the valuation letter'),
  sources: { rental: 'xx-rental p. 1', value: 'xx-value p. 1', upkeep: 'xx-upkeep p. 1' },
  flat: { value: { years: 10, young: 1000, old: 2000 }, source: 'xx-flat p. 1' },
  federalValue: false,
};
const fr = (francs: number) => ({ value: francs * 100, status: 'stated' as const });
const HOME: OwnHomeInput = {
  kind: 'flat',
  owner: 'household',
  built: 1990,
  taxValue: fr(800_000),
  rentalValue: fr(20_000),
};
const household = (home?: OwnHomeInput, more: Partial<HouseholdInput> = {}): HouseholdInput => ({
  taxYear: 2026,
  commune: 1,
  civilStatus: 'married',
  people: [{ id: 'p1' }, { id: 'p2' }],
  ...(home ? { home } : {}),
  ...more,
});

describe('the building’s age at the start of the tax year', () => {
  it('takes the year it was finished', () => {
    // Finished during 2015: between 10 and 11 years old on 1 January 2026, more than 10.
    expect(olderThan(2015, 10, 2026)).toBe(true);
    expect(olderThan(2016, 10, 2026)).toBe(false);
    expect(olderThan(2005, 20, 2026)).toBe(true);
    expect(olderThan(2006, 20, 2026)).toBe(false);
  });
});

describe('the rental value and its upkeep', () => {
  it('deducts the flat rate when no costs are given', () => {
    const f = ownHome(LAW, HOME, 2026, 1);
    expect(f.icc.rental?.amount).toBe(20_000_00);
    expect(f.icc.upkeep?.amount).toBe(-4_000_00);
    expect(f.ifd.upkeep?.amount).toBe(-4_000_00);
    expect([f.icc.used, f.ifd.used]).toEqual(['flat', 'flat']);
    expect(f.value?.amount).toBe(800_000_00);
    expect(f.gross).toEqual({ icc: 20_000_00, ifd: 20_000_00 });
    expect(f.assumptions).toEqual([HOME_NOTE.choice, HOME_NOTE.noCosts]);
    expect(f.incomplete).toEqual([]);
    expect(homeNet(f.icc)?.amount).toBe(16_000_00);
  });

  it('takes the higher of the flat rate and the costs, for each tax apart', () => {
    // A canton with 30 % whatever the age: flat 6,000; the federal tax 10 % of a building of 2018:
    // 2,000. Costs of 5,000 count for the federal tax only.
    const law: OwnHomeLaw = {
      ...LAW,
      flat: { value: { years: 0, young: 3000, old: 3000 }, source: 'xx-flat p. 1' },
    };
    const f = ownHome(law, { ...HOME, built: 2018, upkeep: fr(5_000) }, 2026, 1);
    expect(f.icc.upkeep?.amount).toBe(-6_000_00);
    expect(f.icc.used).toBe('flat');
    expect(f.ifd.upkeep?.amount).toBe(-5_000_00);
    expect(f.ifd.used).toBe('actual');
    expect(f.limits.map((l) => [l.tax, l.given, l.limit, l.counted])).toEqual([
      ['icc', 5_000_00, 6_000_00, 6_000_00],
      ['ifd', 5_000_00, 2_000_00, 5_000_00],
    ]);
    expect(f.assumptions).toEqual([HOME_NOTE.choice]);
  });

  it('cuts the canton’s flat rate to its maximum, and says so only when it cuts (Neuchâtel)', () => {
    // 20 % of 20,000 = 4,000, at most 3,000 for a building over ten years old; the federal flat
    // rate has no maximum. Costs of 3,500 are then more than the canton's flat rate.
    const law: OwnHomeLaw = {
      ...LAW,
      flat: { ...LAW.flat, value: { ...LAW.flat.value, max: { young: 2_000_00, old: 3_000_00 } } },
    };
    const f = ownHome(law, HOME, 2026, 1);
    expect(f.icc.upkeep?.amount).toBe(-3_000_00);
    expect(f.icc.upkeep?.how.en).toContain('at most CHF 3’000.00');
    expect(f.ifd.upkeep?.amount).toBe(-4_000_00);
    const costs = ownHome(law, { ...HOME, upkeep: fr(3_500) }, 2026, 1);
    expect([costs.icc.upkeep?.amount, costs.icc.used]).toEqual([-3_500_00, 'actual']);
    expect([costs.ifd.upkeep?.amount, costs.ifd.used]).toEqual([-4_000_00, 'flat']);
    // A young building: 10 % = 2,000, within its maximum, so nothing is said of it.
    const young = ownHome(law, { ...HOME, built: 2020 }, 2026, 1);
    expect(young.icc.upkeep?.amount).toBe(-2_000_00);
    expect(young.icc.upkeep?.how.en).not.toContain('at most CHF');
  });

  it('takes the canton’s federal rental value where it gives one', () => {
    const law = { ...LAW, federalValue: true };
    const f = ownHome(law, { ...HOME, rentalValueFederal: fr(24_000) }, 2026, 1);
    expect(f.icc.rental?.amount).toBe(20_000_00);
    expect(f.ifd.rental?.amount).toBe(24_000_00);
    // Not known yet: the federal tax is a floor, never the canton's value in its place.
    const open = ownHome(law, HOME, 2026, 1);
    expect(open.ifd.rental).toBeUndefined();
    expect(open.incomplete).toHaveLength(1);
  });

  it('takes each tax’s own share of the letter’s rental value (Thurgau)', () => {
    const law: OwnHomeLaw = {
      ...LAW,
      rentalShare: {
        value: 6000,
        source: 'xx-share p. 1',
        of: words('of the letter’s value'),
        federal: { value: 8000, source: 'xx-share p. 2' },
      },
    };
    const h = ownHome(law, HOME, 2026, 1);
    expect(h.icc.rental?.amount).toBe(12_000_00);
    expect(h.icc.upkeep?.amount).toBe(-2_400_00);
    expect(h.ifd.rental?.amount).toBe(16_000_00);
    expect(h.ifd.upkeep?.amount).toBe(-3_200_00);
    expect(h.ifd.rental?.sources).toContain('xx-share p. 2');
    expect(h.ifd.rental?.sources).not.toContain('xx-share p. 1');
    // Without a federal share, both taxes take the same one, as before.
    const same = { ...law.rentalShare! };
    delete same.federal;
    expect(ownHome({ ...law, rentalShare: same }, HOME, 2026, 1).ifd.rental?.amount).toBe(
      12_000_00,
    );
  });

  it('says what is not known yet, and counts nothing for it', () => {
    const f = ownHome(
      LAW,
      { kind: 'house', owner: 'p1', built: 1990, mortgageUnknown: true },
      2026,
      1,
    );
    expect(f.incomplete).toHaveLength(2);
    expect(f.incomplete.map((x) => x.en).join(' ')).toContain('the valuation letter');
    expect(f.ceiling).toEqual([HOME_NOTE.mortgage]);
    expect(homeLines(f)).toEqual([]);
    expect(homeNet(f.icc)).toBeUndefined();
  });

  it('cites a source on every line, and follows the facts', () => {
    const f = ownHome(LAW, { ...HOME, rentalValue: { ...fr(20_000), facts: ['f1'] } }, 2026, 1);
    for (const l of homeLines(f)) expect(l.sources.length).toBeGreaterThan(0);
    expect(f.icc.upkeep?.facts).toContain('f1');
    expect(f.ifd.upkeep?.sources).toContain('ch-2026-ifd-instructions-personnes-physiques p. 6');
  });
});

describe('outside the simple case: no tax, and why', () => {
  it('refuses a part year, a building of this year, another tax year, and what is said', () => {
    expect(homeRefusals(household(HOME), LAW)).toEqual([]);
    expect(homeRefusals(household(), LAW)).toEqual([]);
    expect(
      homeRefusals(household(HOME, { period: { kind: 'arrival', date: '2026-04-01' } }), LAW),
    ).toEqual([HOME_REFUSED.partYear]);
    expect(homeRefusals(household({ ...HOME, built: 2026 }), LAW)).toEqual([HOME_REFUSED.newHome]);
    expect(homeRefusals(household(HOME, { taxYear: 2029 }), LAW)).toEqual([HOME_REFUSED.year]);
    const refused = [HOME_OUTSIDE.several!];
    expect(homeRefusals(household({ ...HOME, refused }), LAW)).toEqual(refused);
    const own = [words('Not in this canton.')];
    expect(homeRefusals(household(HOME), { ...LAW, refuse: () => own })).toEqual(own);
  });

  it('computes nothing around a refused home, and marks a missing value', () => {
    const line = { amount: 100, label: words('x'), how: words('x'), sources: ['x'], inputs: [] };
    const engine = (h: HouseholdInput) =>
      ({
        icc: { home: h.home },
        ifd: {},
        total: 100,
        unsupported: [],
        notCounted: [],
        unverifiedRules: [],
        assumptions: [],
        incomplete: [],
        complete: true,
        line,
      }) as unknown as TaxResult;
    const no = homeReturn(household({ ...HOME, refused: [HOME_OUTSIDE.let!] }), LAW, engine);
    expect([no.icc, no.ifd, no.total]).toEqual([null, null, null]);
    expect(no.unsupported).toEqual([HOME_OUTSIDE.let]);
    const yes = homeReturn(household(HOME), LAW, engine);
    expect(yes.total).toBe(100);
    expect(yes.complete).toBe(true);
    expect(yes.home?.icc.rental?.amount).toBe(20_000_00);
    const open = homeReturn(household({ kind: 'flat', owner: 'p1', built: 1990 }), LAW, engine);
    expect(open.complete).toBe(false);
    expect(open.incomplete).toHaveLength(2);
    expect(homeReturn(household(), LAW, engine).home).toBeUndefined();
  });
});

describe('the ledger', () => {
  let n = 0;
  const fact = (key: string, value: Fact['value'], more: Partial<Fact> = {}): Fact =>
    ({
      id: `f${(n += 1)}`,
      key,
      person: 'household',
      value,
      status: 'stated',
      source: {},
      ...more,
    }) as Fact;
  const doc = (id: string, kind: VaultDocument['kind'], taxYear?: number): VaultDocument =>
    ({ id, kind, ...(taxYear ? { taxYear } : {}) }) as VaultDocument;
  const answers = (over: Record<string, Fact['value'] | undefined> = {}) =>
    Object.entries({
      'profile.special': ['real_estate'],
      'profile.swiss_property': 'own_flat',
      'profile.swiss_property_owner': 'both',
      'profile.swiss_property_built': 1990,
      'profile.swiss_property_special': [],
      'profile.swiss_property_loan': false,
      ...over,
    })
      .filter(([, v]) => v !== undefined)
      .map(([k, v]) => fact(k, v));
  const read = (
    facts: Fact[],
    documents: VaultDocument[] = [],
    law: OwnHomeLaw = LAW,
    people: { id: 'p1' | 'p2' }[] = [{ id: 'p1' }, { id: 'p2' }],
  ) => homeFromFacts({ taxYear: 2026, law, facts, all: facts, documents, people, sum: amountOf });

  it('reads nothing without real estate, and asks while an answer is open', () => {
    expect(read([fact('profile.special', [])])).toEqual({ missing: [] });
    for (const key of [
      'profile.swiss_property',
      'profile.swiss_property_owner',
      'profile.swiss_property_built',
      'profile.swiss_property_special',
      'profile.swiss_property_loan',
    ]) {
      expect(read(answers({ [key]: undefined })).missing).toHaveLength(1);
    }
    const vaud = { ...LAW, answers: { surface: 'vd.home_surface' } };
    expect(read(answers(), [], vaud).missing).toHaveLength(1);
    expect(read(answers({ 'vd.home_surface': 120 }), [], vaud).home?.facts).toEqual({
      surface: 120,
    });
  });

  it('refuses each answer outside the simple case, whatever else is open', () => {
    for (const v of ['let', 'other_canton', 'several', 'abroad', 'other']) {
      const r = read([fact('profile.special', ['real_estate']), fact('profile.swiss_property', v)]);
      expect(r.missing).toEqual([]);
      expect(r.home?.refused).toEqual([HOME_OUTSIDE[v]]);
    }
    expect(read(answers({ 'profile.swiss_property_owner': 'others' })).home?.refused).toEqual([
      HOME_OUTSIDE.others,
    ]);
    for (const v of [
      'moved',
      'part_let',
      'business',
      'works',
      'subsidy',
      'carried',
      'usufruct',
      'leasehold',
    ]) {
      expect(read(answers({ 'profile.swiss_property_special': [v] })).home?.refused).toEqual([
        HOME_OUTSIDE[v],
      ]);
    }
  });

  // Being taxed at source is worked out from the permit, never stored: the caller says whether the
  // canton leaves open that the home makes the ordinary assessment compulsory.
  it('refuses a home at source only while the canton leaves the ordinary assessment open', () => {
    const run = (atSourceOpen?: boolean) =>
      homeFromFacts({
        taxYear: 2026,
        law: LAW,
        facts: answers(),
        all: answers(),
        documents: [],
        people: [{ id: 'p1' }],
        sum: amountOf,
        ...(atSourceOpen === undefined ? {} : { atSourceOpen }),
      }).home?.refused;
    expect(run()).toBeUndefined();
    expect(run(false)).toBeUndefined();
    expect(run(true)).toEqual([HOME_AT_SOURCE]);
    expect(HOME_AT_SOURCE.en).toMatch(/tax office/);
  });

  it('takes the latest letter’s values, never two added up, and the year’s costs together', () => {
    const facts = [
      ...answers(),
      fact('property.tax_value', 700_000_00, { instance: 'a' }),
      fact('property.tax_value', 800_000_00, { instance: 'b' }),
      fact('property.rental_value', 21_000_00, { instance: 'b' }),
      fact('property.upkeep', 1_000_00, { instance: 'c' }),
      fact('property.upkeep', 2_500_00, { instance: 'd' }),
      fact('plan.property_value', 900_000_00),
    ];
    const docs = [
      doc('a', 'property_values', 2026),
      doc('b', 'property_values', 2026),
      doc('c', 'property_upkeep_invoices', 2026),
      doc('d', 'ppe_charges_statement', 2026),
    ];
    const home = read(facts, docs).home!;
    expect(home.taxValue?.value).toBe(800_000_00);
    expect(home.rentalValue?.value).toBe(21_000_00);
    expect(home.upkeep?.value).toBe(3_500_00);
    expect([home.kind, home.owner, home.built]).toEqual(['flat', 'household', 1990]);
  });

  it('takes an earlier year’s valuation only where the canton says it still holds', () => {
    const value = fact('property.tax_value', 700_000_00, { instance: 'a' });
    const docs = [doc('a', 'property_values', 2023)];
    const run = (law: OwnHomeLaw) =>
      homeFromFacts({
        taxYear: 2026,
        law,
        facts: answers(),
        all: [...answers(), value],
        documents: docs,
        people: [{ id: 'p1' }],
        sum: amountOf,
      }).home;
    expect(run(LAW)?.taxValue).toBeUndefined();
    expect(run({ ...LAW, valuationHolds: true })?.taxValue?.value).toBe(700_000_00);
  });

  it('takes the user’s rough figures as estimates until the papers are in', () => {
    const facts = [
      ...answers({ 'profile.swiss_property_loan': true }),
      fact('plan.property_value', 900_000_00),
      fact('plan.property_rental_value', 19_000_00),
      fact('plan.mortgage_balance', 500_000_00),
      fact('plan.mortgage_interest', 7_500_00),
    ];
    const r = read(facts);
    expect(r.home?.taxValue).toMatchObject({ value: 900_000_00, status: 'estimate' });
    expect(r.home?.rentalValue).toMatchObject({ value: 19_000_00, status: 'estimate' });
    expect(r.mortgage?.debts).toMatchObject({ value: 500_000_00, status: 'estimate' });
    expect(r.mortgage?.debtInterest).toMatchObject({ value: 7_500_00, status: 'estimate' });
    // The statement is in: the debts are read with the household's, the rough figures no longer.
    const statement = [...facts, fact('debt.interest', 7_812_00, { instance: 'm' })];
    expect(read(statement, [doc('m', 'mortgage_statement', 2026)]).mortgage).toBeUndefined();
    // Neither: the taxes are a ceiling, and it is said.
    expect(read(answers({ 'profile.swiss_property_loan': true })).home?.mortgageUnknown).toBe(true);
  });

  it('gives a single person’s home to them, whatever "both" was answered for before', () => {
    expect(read(answers(), [], LAW, [{ id: 'p1' }]).home?.owner).toBe('p1');
  });
});
