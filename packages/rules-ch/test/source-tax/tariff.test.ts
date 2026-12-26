// The tariff code derived from the household (circular 45, ch. 4), with a made-up canton's church
// rules. Synthetic people only.
import { describe, expect, it } from 'vitest';
import {
  cantonTariffs,
  normalizeCantonTariff,
  tariffCodes,
  type CantonTariffHousehold,
  type CantonTariffPerson,
} from '../../src/index.js';
import { madeUpLaw } from './law.fixture.js';

/** Church tax in every tariff, member or not. */
const INCLUDED = {
  kind: 'included',
  key: 'fr.church',
  payers: ['catholic'],
  source: 'made-up p. 2',
} as const;

const p1 = (over: Partial<CantonTariffPerson> = {}): CantonTariffPerson => ({
  person: 'p1',
  atSource: true,
  incomeSources: ['salary'],
  church: 'none',
  ...over,
});
const p2 = (over: Partial<CantonTariffPerson> = {}): CantonTariffPerson => ({
  ...p1(),
  person: 'p2',
  ...over,
});
const law = madeUpLaw();
const of = (h: Partial<CantonTariffHousehold>, l = law) =>
  cantonTariffs({ couple: false, children: 0, people: [p1()], ...h }, l).map(
    (t) => t.code ?? t.open,
  );

describe('the tariff of each person taxed at source', () => {
  it('is A0 for a single person without children in the household', () => {
    expect(of({})).toEqual(['A0N']);
    expect(of({ children: 2, custody: 'elsewhere' })).toEqual(['A0N']);
    expect(of({ people: [p1({ atSource: false })] })).toEqual([]);
  });

  it('is H with the children for a single parent living alone with them', () => {
    const h = { children: 2, custody: 'with_household', livesWithOtherParent: false } as const;
    expect(of(h)).toEqual(['H2N']);
    expect(of({ ...h, livesWithOtherParent: undefined })).toEqual(['answers_missing']);
  });

  it('goes, of unmarried parents living together, to the one who earns more', () => {
    const h = { children: 1, custody: 'with_household', livesWithOtherParent: true } as const;
    expect(of(h)).toEqual(['answers_missing']);
    expect(of({ ...h, earnsMore: true })).toEqual(['H1N']);
    expect(of({ ...h, earnsMore: false })).toEqual(['A0N']);
  });

  it('is B or C for a couple, by the spouse’s income, with the children for both', () => {
    const h = { couple: true, children: 2, custody: 'with_household' } as const;
    expect(of({ ...h, people: [p1(), p2({ atSource: false, incomeSources: ['none'] })] })).toEqual([
      'B2N',
    ]);
    expect(of({ ...h, people: [p1(), p2()] })).toEqual(['C2N', 'C2N']);
    // Self-employed spouses and benefits replacing pay count as income too.
    for (const s of ['self_employment', 'replacement_income']) {
      expect(of({ ...h, people: [p1(), p2({ atSource: false, incomeSources: [s] })] })).toEqual([
        'C2N',
      ]);
    }
    expect(of({ ...h, people: [p1(), p2({ incomeSources: undefined, atSource: false })] })).toEqual(
      ['answers_missing'],
    );
  });

  it('gives A0 for shared custody where the canton says so, and only to a single parent', () => {
    const said = madeUpLaw({ singleSharedCustody: { value: 'A0', source: 'made-up p. 9' } });
    const h = { couple: false, children: 2, custody: 'shared', people: [p1()] } as const;
    const [tariff] = cantonTariffs(h, said);
    expect(tariff).toMatchObject({ code: 'A0N', why: 'shared_custody', assumptions: [] });
    expect(tariff!.sources).toContain('made-up p. 9');
    expect(of({ ...h, couple: true, people: [p1(), p2()] }, said)).toEqual([
      'shared_custody',
      'shared_custody',
    ]);
  });

  it('leaves open what the circular doesn’t settle', () => {
    expect(of({ children: 1, custody: 'shared', livesWithOtherParent: false })).toEqual([
      'shared_custody',
    ]);
    expect(
      of({ couple: true, people: [p1(), p2({ atSource: false, incomeSources: ['pension'] })] }),
    ).toEqual(['spouse_pension']);
    expect(of({ children: 7, custody: 'with_household', livesWithOtherParent: false })).toEqual([
      'too_many_children',
    ]);
    expect(of({ children: undefined })).toEqual(['answers_missing']);
  });

  it('ends with the church letter of the person’s own church', () => {
    expect(of({ people: [p1({ church: 'catholic' })] })).toEqual(['A0Y']);
    expect(of({ people: [p1({ church: 'other' })] })).toEqual(['A0N']);
    expect(of({ people: [p1({ church: undefined })] })).toEqual(['church_missing']);
    expect(
      of({ couple: true, people: [p1({ church: 'catholic' }), p2({ church: undefined })] }),
    ).toEqual(['C0Y', 'church_missing']);
  });

  it('takes either spouse’s church where the canton does, and says so where it doesn’t say', () => {
    const couple = {
      couple: true,
      people: [p1({ church: 'catholic' }), p2({ church: 'none' })],
    } as const;
    const with_ = (c: 'either' | 'not_said') =>
      madeUpLaw({
        church: { ...(law.church as { kind: 'answer' } & typeof law.church), couple: c },
      });
    expect(of(couple, with_('either'))).toEqual(['C0Y', 'C0Y']);
    expect(of(couple, with_('not_said'))).toEqual(['church_couple', 'church_couple']);
    expect(of({ couple: true, people: [p1(), p2()] }, with_('not_said'))).toEqual(['C0N', 'C0N']);
  });

  it('has no letter, and needs no church answer, where every tariff holds church tax', () => {
    const all = madeUpLaw({ church: INCLUDED });
    expect(of({ people: [p1({ church: undefined })] }, all)).toEqual(['A0']);
    expect(
      of({ couple: true, people: [p1({ church: 'catholic' }), p2({ church: 'none' })] }, all),
    ).toEqual(['C0', 'C0']);
    expect(tariffCodes(all)).toContain('H2');
    expect(tariffCodes(all).some((c) => /[NY]$/.test(c))).toBe(false);
    // Whatever letter a payslip prints, the tax is the same.
    for (const c of ['b2', 'B2N', 'B2Y']) expect(normalizeCantonTariff(all, c)).toBe('B2');
    expect(() => normalizeCantonTariff(all, 'D1')).toThrow(/isn't one of them/);
  });

  it('has no church letter to ask about where the canton has one variant only', () => {
    const none = madeUpLaw({ church: { kind: 'none', source: 'made-up p. 2' } });
    expect(of({ people: [p1({ church: undefined })] }, none)).toEqual(['A0N']);
  });

  it('says what it assumes and where the rule is written', () => {
    const [t] = cantonTariffs(
      { couple: true, children: 1, custody: 'with_household', people: [p1(), p2()] },
      law,
    );
    expect(t).toMatchObject({ why: 'spouse_income', assumptions: ['children_supported'] });
    expect(t!.sources).toContain('ch-na-is-circulaire-45 p. 15 and 16 (ch. 4.2)');
    const [b] = cantonTariffs(
      {
        couple: false,
        children: 0,
        people: [p1({ incomeSources: ['salary', 'replacement_income'] })],
      },
      law,
    );
    expect(b).toMatchObject({ code: 'A0N', benefitsAtG: true });
  });
});

describe('a tariff as a payslip writes it', () => {
  const none = madeUpLaw({ church: { kind: 'none', source: 'made-up p. 2' } });

  it('becomes the official code', () => {
    expect(normalizeCantonTariff(law, ' b2n ')).toBe('B2N');
    expect(normalizeCantonTariff(law, 'H1Y')).toBe('H1Y');
    expect(normalizeCantonTariff(none, 'c0')).toBe('C0N');
  });

  it('is refused when it misses its church letter or is no tariff Taxpresso has', () => {
    expect(() => normalizeCantonTariff(law, 'B2')).toThrow(/last letter is missing: B2Y/);
    expect(() => normalizeCantonTariff(none, 'A0Y')).toThrow(/without church tax only/);
    for (const code of ['A7N', 'H0N', 'G9N', 'L0N', 'nonsense']) {
      expect(() => normalizeCantonTariff(law, code), code).toThrow();
    }
  });
});
