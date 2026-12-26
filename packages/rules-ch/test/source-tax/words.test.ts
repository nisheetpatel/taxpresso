// The compulsory cases in words: each canton's own amounts, "or more" or "more than" as it writes
// them, and no amount where it publishes none.
import { describe, expect, it } from 'vitest';
import { sourceTaxReasons } from '../../src/index.js';
import { madeUpLaw } from './law.fixture.js';

const place = { en: 'Zurich', fr: 'Zurich', de: 'Zürich', it: 'Zurigo' };
const nb = (s: string) => s.replace(/[  ]/g, ' ');

describe('the compulsory cases in words', () => {
  it('say the amounts, for a person and a couple', () => {
    const r = sourceTaxReasons(madeUpLaw(), place);
    expect(r.gross.en).toBe(
      'Gross pay taxed at source of CHF 120,000 or more in the year, for one person',
    );
    expect(r.other_income.en).toMatch(/^Other income not taxed at source of CHF 3,000 or more /);
    expect(r.taxable_wealth.en).toBe(
      'Taxable wealth of CHF 80,000 or more on 31 December (CHF 160,000 or more for a couple)',
    );
    expect(nb(r.taxable_wealth.de)).toBe(
      'Steuerbares Vermögen am 31. Dezember von CHF 80’000 oder mehr (CHF 160’000 oder mehr für ein Paar)',
    );
    expect(r.previous_tou.en).toContain('(NOV)');
  });

  it('keep "more than" where the canton writes it, and any amount where any counts', () => {
    const r = sourceTaxReasons(
      madeUpLaw({
        otherIncome: { kind: 'any', source: 'made-up' },
        wealth: {
          kind: 'above',
          centimes: 9_000_000,
          coupleCentimes: 18_000_000,
          singleParentAsCouple: true,
          source: 'made-up',
        },
      }),
      place,
    );
    expect(r.other_income.en).toContain('of any amount');
    expect(r.taxable_wealth.en).toBe(
      'Taxable wealth of more than CHF 90,000 on 31 December (more than CHF 180,000 for a couple or a single parent)',
    );
  });

  it('say that the canton publishes no amount', () => {
    const r = sourceTaxReasons(
      madeUpLaw({
        otherIncome: { kind: 'not_published', source: 'made-up' },
        wealth: { kind: 'not_published', source: 'made-up' },
      }),
      place,
    );
    expect(r.other_income.en).toContain('Zurich publishes no amount');
    expect(r.taxable_wealth.fr).toContain('ne publie pas de montant');
  });

  it('are in the four languages, without a dash or an unknown amount', () => {
    for (const kind of ['at_least', 'above'] as const) {
      const r = sourceTaxReasons(
        madeUpLaw({ otherIncome: { kind, centimes: 170_000, source: 'made-up' } }),
        place,
      );
      for (const words of Object.values(r)) {
        for (const lang of ['en', 'fr', 'de', 'it'] as const) {
          expect(words[lang], lang).toBeTruthy();
          expect(words[lang]).not.toMatch(/—|undefined|NaN/);
        }
      }
    }
  });

  it('doesn’t call the wealth taxable where the canton doesn’t say it is', () => {
    const wealth = { kind: 'above', centimes: 20_000_000, basis: 'not_said' } as const;
    const r = sourceTaxReasons(
      madeUpLaw({ wealth: { ...wealth, source: 'made-up p. 3' } }),
      place,
    ).taxable_wealth;
    expect(r.en).toBe('Wealth of more than CHF 200,000 on 31 December');
    expect(r.fr).toMatch(/^Une fortune au 31 décembre, plus de CHF\s200\s000$/);
    expect(r.de).toBe('Vermögen am 31. Dezember von mehr als CHF 200’000');
    expect(r.it).toBe('Sostanza al 31 dicembre, più di CHF 200’000');
  });

  it('name a home of one’s own, and a widow’s and an orphan’s pension', () => {
    const { other_income: r } = sourceTaxReasons(madeUpLaw(), place);
    expect(r.en).toMatch(/the rental value of a home you own.*a widow’s or orphan’s pension/);
    expect(r.fr).toMatch(/la valeur locative de votre propre logement.*rente de veuve/);
    expect(r.de).toMatch(/Eigenmietwert.*Witwen-, Witwer- oder Waisenrente/);
    expect(r.it).toMatch(/valore locativo della casa di proprietà.*rendita per vedovi o orfani/);
  });

  it('say apart that self-employment counts whatever it earns, where the canton does', () => {
    const law = madeUpLaw({ selfEmployment: { value: 'any', source: 'made-up' } });
    const { other_income: r } = sourceTaxReasons(law, place);
    expect(r.en).toMatch(/of CHF 3,000 or more .*Self-employment counts whatever it earns\.$/);
    // Not in the list under the amount too.
    expect(r.en.match(/self-employment/gi)).toHaveLength(1);
    expect(r.de.match(/selbständig/gi)).toHaveLength(1);
  });

  it('say what is left after debts, where the amount is the tax-free one', () => {
    const wealth = {
      kind: 'above',
      centimes: 13_000_000,
      coupleCentimes: 26_000_000,
      basis: 'net',
      source: 'made-up',
    } as const;
    const r = sourceTaxReasons(madeUpLaw({ wealth }), place).taxable_wealth;
    expect(r.en).toBe(
      'Net wealth (what you own less your debts) of more than CHF 130,000 on 31 December (more than CHF 260,000 for a couple). That amount is free of wealth tax: anything above it counts.',
    );
    expect(nb(r.fr)).toMatch(/^Une fortune nette \(ce que vous possédez moins vos dettes\)/);
    expect(r.de).toMatch(/^Reinvermögen \(was du besitzt, weniger deine Schulden\)/);
    expect(r.it).toMatch(/^Sostanza netta \(ciò che possiedi meno i debiti\)/);
    for (const text of Object.values(r)) expect(text).not.toMatch(/taxable|imposable|imponibile/i);
  });

  it('say who is back at source after a separation or a lost permit', () => {
    const r = sourceTaxReasons(madeUpLaw(), place).back_to_source;
    expect(r.en).toMatch(/^You were taxed ordinarily before, .*separation, a divorce/);
    for (const lang of ['fr', 'de', 'it'] as const) expect(r[lang]).toBeTruthy();
  });
});
