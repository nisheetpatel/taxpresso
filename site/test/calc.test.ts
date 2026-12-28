import { describe, expect, it } from 'vitest';
import { EXAMPLE } from '../src/three-a-example.ts';
import { askedEverywhere } from '../calc/ask-engine.ts';
import { chf, grouped } from '../calc/francs.ts';
import { BY_AGE, payoutEverywhere, payoutTax, spread, YEARS } from '../calc/payout-engine.ts';
import {
  answer,
  CODES,
  communes,
  everywhere,
  mainCommune,
  pair,
  pairEverywhere,
  taxIn,
} from '../calc/engine.ts';
import { CANTONS } from '../src/cantons.ts';
import { PLACES, townOf } from '../src/communes-example.ts';
import { COUPLE } from '../src/married-example.ts';
import { PAYOUT } from '../src/payout-example.ts';
import { bundle } from '../calc/build.mjs';
import { GLASS, levels } from '../src/posters.ts';

describe('the pillar 3a page: sums', () => {
  it('offers every canton that works, each with its main town among its communes', () => {
    expect(CODES).toHaveLength(CANTONS.length);
    for (const c of CODES)
      expect(
        communes(c).map((x) => x.slug),
        c,
      ).toContain(mainCommune(c));
  });

  it('gives a tax and a saving for ordinary households in every canton', () => {
    const homes = [
      { salaries: [100_000], children: 0 },
      { salaries: [60_000], children: 2 },
      { salaries: [90_000, 0], children: 1 },
      { salaries: [120_000, 70_000], children: 3 },
      { salaries: [250_000], children: 0 },
    ];
    const missing: string[] = [];
    for (const canton of CODES)
      for (const home of homes) {
        const a = answer({ canton, ...home });
        if (!a || a.saving < 0 || a.saving >= a.room || a.tax < a.saving)
          missing.push(
            `${canton} ${home.salaries.join('+')} ${home.children}: ${JSON.stringify(a)}`,
          );
      }
    expect(missing).toEqual([]);
  });

  it('counts one limit per person who earns', () => {
    const one = answer({ canton: 'GE', salaries: [100_000], children: 0 })!;
    expect(one.room).toBe(7258);
    expect(answer({ canton: 'GE', salaries: [100_000, 0], children: 0 })!.room).toBe(7258);
    expect(answer({ canton: 'GE', salaries: [100_000, 80_000], children: 0 })!.room).toBe(14_516);
  });

  it('compares the cantons, least tax first, and keeps the chosen commune', () => {
    const rows = everywhere({ canton: 'ZG', salaries: [100_000], children: 0 });
    expect(rows).toHaveLength(CODES.length);
    expect(rows.map((r) => r.tax)).toEqual(rows.map((r) => r.tax).toSorted((a, b) => a - b));
    expect(rows[0]!.canton).toBe('ZG');
  });

  it('leaves out the cantons where the law leaves a point open, instead of guessing', () => {
    // Aargau just above a step of its deduction for low incomes; Vaud near its legal maximum.
    expect(answer({ canton: 'AG', salaries: [35_000], children: 0 })).toBeUndefined();
    const rows = everywhere({ canton: 'GE', salaries: [500_000], children: 0 });
    expect(rows.map((r) => r.canton)).not.toContain('VD');
    expect(rows).toHaveLength(CODES.length - 1);
  });

  it('never asks more tax for less salary, nor saves more than is paid in', () => {
    const wrong: string[] = [];
    for (const canton of CODES) {
      let before = 0;
      for (let salary = 20_000; salary <= 300_000; salary += 5000) {
        const a = answer({ canton, salaries: [salary], children: 0 });
        if (!a) continue;
        if (a.tax < before || a.saving < 0 || a.saving > a.room / 2)
          wrong.push(`${canton} ${salary}: ${JSON.stringify(a)}`);
        before = a.tax;
      }
    }
    expect(wrong).toEqual([]);
  });

  it('matches the example written in the page', () => {
    const rows = everywhere({ canton: 'GE', salaries: [EXAMPLE.salary], children: 0 });
    expect(rows.map(({ canton, tax, saving }) => ({ canton, tax, saving }))).toEqual(EXAMPLE.rows);
    expect(rows.every((r) => r.room === EXAMPLE.room)).toBe(true);
  });

  it('writes francs one way', () => {
    expect([0, 999, 7258, 100_000, 1_234_567].map(grouped)).toEqual([
      '0',
      '999',
      '7\u2019258',
      '100\u2019000',
      '1\u2019234\u2019567',
    ]);
    expect(chf(2266)).toBe('CHF\u00a02\u2019266');
  });
});

describe('the couples page: sums', () => {
  it('matches the example written in the page', () => {
    const rows = pairEverywhere({ canton: 'GE', salaries: COUPLE.salaries });
    expect(rows.map(({ canton, more }) => ({ canton, more }))).toEqual(COUPLE.rows);
    const geneva = pair({ canton: 'GE', salaries: COUPLE.salaries })!;
    expect(geneva).toEqual({ apart: COUPLE.apart, married: COUPLE.married, more: 1087 });
    expect(pair({ canton: 'GE', salaries: [100_000, 100_000] })!.more).toBe(COUPLE.equal);
    expect(pair({ canton: 'GE', salaries: [100_000, 0] })!.more).toBe(COUPLE.one);
  });

  it('gives the same tax whichever salary comes first', () => {
    for (const canton of CODES) {
      const [a, b] = [
        pair({ canton, salaries: [90_000, 60_000] })!,
        pair({ canton, salaries: [60_000, 90_000] })!,
      ];
      expect([b.married, b.more], canton).toEqual([a.married, a.more]);
      expect(b.apart, canton).toEqual([a.apart[1], a.apart[0]]);
    }
  });

  it('takes tax off a single salary in every canton, and adds some to two good equal ones', () => {
    for (const canton of CODES) {
      expect(pair({ canton, salaries: [100_000, 0] })!.more, canton).toBeLessThan(0);
      expect(pair({ canton, salaries: [100_000, 100_000] })!.more, canton).toBeGreaterThan(0);
    }
  });

  it('counts no deduction for living alone for two people who share a home', () => {
    // Bern: Abzug für Alleinstehende, only without a partner or flatmates in the household.
    const alone = answer({ canton: 'BE', salaries: [100_000], children: 0 })!.tax;
    expect(pair({ canton: 'BE', salaries: [100_000, 0] })!.apart[0]).toBeGreaterThan(alone);
  });

  it('gives no answer where the law leaves a point open for one of the three taxes', () => {
    expect(pair({ canton: 'VD', salaries: [500_000, 0] })).toBeUndefined();
    expect(
      pairEverywhere({ canton: 'GE', salaries: [500_000, 0] }).map((r) => r.canton),
    ).not.toContain('VD');
  });

  it('fills both glasses to one scale', () => {
    const at = levels({ you: 16_197, partner: 11_153, married: 28_481 });
    expect(at.both).toBe(GLASS.full);
    expect(at.apart / at.both).toBeCloseTo(27_350 / 28_481, 2);
    expect(levels({ you: 0, partner: 0, married: 0 })).toEqual({
      you: 0,
      partner: 0,
      both: 0,
      apart: 0,
    });
  });
});

describe('every commune of the cantons that work', () => {
  it('gives the figures the communes page starts from', () => {
    const all = CODES.flatMap((canton) =>
      communes(canton).map((c) => ({ canton, name: c.name, tax: taxIn(canton, c.slug, 100_000)! })),
    );
    const count = (some: typeof all) => new Set(some.map((p) => p.canton + townOf(p.name))).size;
    expect(count(all)).toBe(PLACES.count);
    for (const you of Object.values(PLACES.you)) {
      const { tax } = all.find((p) => p.canton === you.canton && p.name === you.name)!;
      expect(you).toMatchObject({
        tax,
        less: count(all.filter((p) => p.tax < tax)),
        more: count(all.filter((p) => p.tax > tax)),
      });
    }
    const rows = CODES.map((canton) => {
      const own = all.filter((p) => p.canton === canton).toSorted((a, b) => a.tax - b.tax);
      const of = ({ name, tax }: (typeof all)[number]) => ({ name, tax });
      return { canton, low: of(own[0]!), high: of(own.at(-1)!) };
    });
    expect(PLACES.rows).toEqual(rows.toSorted((a, b) => a.low.tax - b.low.tax));
  });

  it('has a figure, those whose parts have rates of their own too', () => {
    const missing = CODES.flatMap((canton) =>
      communes(canton)
        .filter((c) => !answer({ canton, commune: c.slug, salaries: [100_000], children: 0 }))
        .map((c) => `${canton} ${c.name}`),
    );
    expect(missing).toEqual([]);
    const tax = (canton: 'ZH' | 'VD', name: string) => {
      const c = communes(canton).find((x) => x.name.startsWith(name))!;
      return answer({ canton, commune: c.slug, salaries: [100_000], children: 0 })!.tax;
    };
    // Uster: 112 % in one part, 110 % in the other. Le Brassus adds its own rate to Le Chenit's.
    expect(tax('ZH', 'Uster, Teil 1')).toBeGreaterThan(tax('ZH', 'Uster, Teil 2'));
    expect(tax('VD', 'Le Chenit, Le Brassus')).toBeGreaterThan(tax('VD', 'Le Chenit'));
  });
});

describe('the payout page: sums', () => {
  const once = { canton: 'GE', amount: PAYOUT.amount, married: false } as const;

  it('gives the example the engine’s own figures', () => {
    expect(YEARS.map((n) => spread(once, n)?.tax)).toEqual(PAYOUT.years);
    expect(payoutEverywhere(once)).toEqual(PAYOUT.rows);
    const all = CODES.flatMap((canton) =>
      communes(canton).map(({ slug, name }) => ({
        canton,
        name,
        tax: payoutTax({ ...once, canton, commune: slug })!.tax,
      })),
    ).sort((a, b) => a.tax - b.tax);
    expect(new Set(all.map((p) => p.canton + p.name.split(',')[0])).size).toBe(PAYOUT.count);
    expect(all[0]).toEqual(PAYOUT.low);
    expect(all.at(-1)).toEqual(PAYOUT.high);
  });

  it('never taxes it more in parts than at once, from a small sum to a large one', () => {
    const odd: string[] = [];
    for (const canton of CODES)
      for (const amount of [40_000, 120_000, 350_000, 900_000, 2_500_000])
        for (const married of [false, true]) {
          const taxes = YEARS.map((n) => spread({ canton, amount, married }, n)?.tax ?? NaN);
          // Small parts can be free (Geneva, Fribourg under CHF 10'000); a few francs of rounding.
          if (!(taxes[0]! > 0 && taxes.every((t, i) => t >= 0 && t <= taxes[0]! + 2 * i)))
            odd.push(`${canton} ${amount} ${married}: ${taxes.join(' ')}`);
        }
    expect(odd).toEqual([]);
  });

  it('asks age and sex where the rate goes by them, and nowhere else', () => {
    for (const canton of CODES) {
      const at = (age: number, woman: boolean) =>
        payoutTax({ canton, amount: 400_000, married: false, age, woman })!.tax;
      expect(at(60, false) === at(65, false), canton).toBe(!BY_AGE.includes(canton));
      expect(at(65, true) === at(65, false), canton).toBe(!BY_AGE.includes(canton));
    }
  });

  it('says when the law leaves a small federal tax open', () => {
    expect(payoutTax({ ...once, amount: 25_000 })!.small).toBe(true);
    expect(payoutTax(once)!.small).toBe(false);
  });
});

describe('what the browser loads', () => {
  // What a phone loads for one page, before compression.
  const most = {
    'engine.ts': 1_600_000,
    'payout-engine.ts': 1_650_000,
    'ask-engine.ts': 2_850_000,
  };
  const load = async (entry: keyof typeof most) => {
    const code = await bundle(entry);
    expect(code.length, entry).toBeLessThan(most[entry]);
    return (await import(
      `data:text/javascript;base64,${Buffer.from(code).toString('base64')}`
    )) as unknown;
  };

  it('gives the engine’s own figures, in every canton', async () => {
    const page = (await load('engine.ts')) as typeof import('../calc/engine.ts');
    const couple = { canton: 'ZH', salaries: [100_000, 70_000], children: 2 } as const;
    expect(page.everywhere(couple)).toEqual(everywhere(couple));
    const two = { canton: 'BE', salaries: [100_000, 80_000] } as const;
    expect(page.pairEverywhere(two)).toEqual(pairEverywhere(two));
    for (const c of CODES) expect(page.communes(c), c).toEqual(communes(c));
  });

  it('gives the same tax on a lump sum', async () => {
    const page = (await load('payout-engine.ts')) as typeof import('../calc/payout-engine.ts');
    for (const married of [false, true])
      expect(page.payoutEverywhere({ canton: 'BE', amount: 300_000, married })).toEqual(
        payoutEverywhere({ canton: 'BE', amount: 300_000, married }),
      );
  });

  it('gives the same tables for tax at source', async () => {
    const page = (await load('ask-engine.ts')) as typeof import('../calc/ask-engine.ts');
    for (const salaries of [[90_000], [90_000, 0], [70_000, 60_000]] as const)
      expect(page.askedEverywhere({ canton: 'GE', salaries })).toEqual(
        askedEverywhere({ canton: 'GE', salaries }),
      );
  });
});
