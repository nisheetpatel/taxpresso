// Self-employment, the simple case, in every canton whose rules read it (rules-ch, business/): what
// must hold whatever the canton's law, then a person walked through the server's tools the way the
// assistant does (./scenarios/runner.ts). The figures worked out by hand from each canton's
// documents are in its own package (packages/rules-<c>/test/business.test.ts). Synthetic people
// only: Mira Beispiel and her partner Jonas.
import { describe, expect, it } from 'vitest';
import {
  BUSINESS_OUTSIDE,
  BUSINESS_REFUSED,
  BUSINESS_SAID,
  type BusinessInput,
  type HouseholdInput,
  type TaxResult,
} from '@taxpresso/rules-ch';
import { CANTONS } from '../src/cantons.js';
import { householdOf } from './home-households.js';
import type { CantonCode, Paper, Person } from './scenarios/people.js';
import { walk } from './scenarios/runner.js';

const amt = (francs: number) => ({ value: Math.round(francs * 100) });
const ENTRIES = Object.values(CANTONS).filter((c) => c.rules.business && c.plan);
const CODES = [
  'ZH',
  'BE',
  'VD',
  'BS',
  'BL',
  'ZG',
  'LU',
  'SG',
  'FR',
  'TI',
  'AG',
  'JU',
  'NE',
  'VS',
  'SO',
  'TG',
];

it('is computed in the cantons whose documents settle it', () => {
  expect(ENTRIES.map((c) => c.code).sort()).toEqual([...CODES].sort());
});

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

const STUDIO: BusinessInput = {
  turnover: amt(118_400),
  otherIncome: amt(350),
  costsGoods: amt(9_120),
  costsOther: amt(27_630),
  depreciation: amt(2_400),
  interest: amt(600),
  avsYear: amt(7_010),
  avsEarlier: amt(480),
  currentAssets: amt(24_300),
  fixedAssets: amt(9_900),
  liabilities: amt(12_700),
};

/**
 * Taxes some cantons' documents don't settle, with a business or without: Vaud's legal maximum and
 * the 2026 cap on the children's parts, Basel-Stadt's reductions of the wealth tax (StG § 51, § 52), and Valais's cut of the taxes on wealth
 * against the income (its guide p. 48).
 */
const NEVER_COMPUTED: Partial<Record<string, RegExp>> = {
  VD: /legal maximum|\(code 820\) not computed/,
  BS: /StG § 5[12]\)/,
  TI: /higher than your salary|which income counts|60 %/,
  VS: /^Your taxes on wealth may be cut/,
};

for (const c of ENTRIES) {
  const law = c.rules.business!;
  const compute = (input: HouseholdInput): TaxResult => c.plan!.computeReturn(input);
  const households = householdOf(c);
  // Aargau's maximum burden counts the church tax: it is computed once the church is answered.
  const answered = (h: HouseholdInput): HouseholdInput =>
    c.code === 'AG'
      ? { ...h, cantonal: { ...(h.cantonal as object), church: { p1: 'none', p2: 'none' } } }
      : h;
  const single = answered(households.single);
  const family = answered(households.family);
  /** The household with its last person self-employed, instead of or beside the salary. */
  const own = (
    h: HouseholdInput,
    business: BusinessInput,
    o: { salary?: boolean; pillar3a?: number } = {},
  ): HouseholdInput => ({
    ...h,
    people: h.people.map((p, i) => {
      if (i !== h.people.length - 1) return p;
      const { employments } = p;
      return {
        id: p.id,
        ...(o.salary && employments ? { employments } : {}),
        ...(o.pillar3a ? { pillar3a: amt(o.pillar3a) } : {}),
        business,
      };
    }),
  });

  describe(`${c.code}: a business of one's own`, () => {
    for (const [name, h] of [
      ['single', single],
      ['family', family],
    ] as const) {
      it(`${name}: whole centimes, never below zero, whatever the result, the losses and the wealth`, () => {
        for (const turnover of [0, 30_000, 41_237, 90_000, 400_000]) {
          for (const losses of [0, 25_000, 700_000]) {
            for (const assets of [0, 60_000, 1_900_000]) {
              for (const salary of [true, false]) {
                const r = compute(
                  own(
                    h,
                    {
                      ...STUDIO,
                      turnover: amt(turnover),
                      ...(losses
                        ? { priorLosses: { cantonal: amt(losses), federal: amt(losses + 1_000) } }
                        : {}),
                      currentAssets: amt(assets),
                    },
                    { salary, pillar3a: 9_000 },
                  ),
                );
                const at = `${turnover} ${losses} ${assets} ${salary}`;
                const known = NEVER_COMPUTED[c.code];
                if (known && !r.icc) {
                  expect(r.unsupported.map((x) => x.en).join(), at).toMatch(known);
                  continue;
                }
                expect(r.unsupported, at).toEqual([]);
                expect(r.total, at).toBeGreaterThanOrEqual(0);
                for (const a of amounts(r)) expect(Number.isInteger(a), `${at}: ${a}`).toBe(true);
                expect(r.icc!.taxableIncome.amount, at).toBeGreaterThanOrEqual(0);
                expect(r.ifd!.taxableIncome.amount, at).toBeGreaterThanOrEqual(0);
                expect(r.icc!.taxes.total.amount + r.ifd!.tax.amount, at).toBe(r.total);
              }
            }
          }
        }
      });

      it(`${name}: more turnover never lowers a tax; a cost, a contribution or a loss never raises one`, () => {
        const at = (more: Partial<BusinessInput>) => compute(own(h, { ...STUDIO, ...more }));
        const base = at({});
        expect(base.total!).toBeGreaterThan(0);
        expect(at({ turnover: amt(140_000) }).total!).toBeGreaterThan(base.total!);
        for (const less of [
          { costsOther: amt(40_000) },
          { avsYear: amt(12_000) },
          { priorLosses: { cantonal: amt(20_000), federal: amt(20_000) } },
        ]) {
          const r = at(less);
          expect(r.icc!.taxableIncome.amount).toBeLessThan(base.icc!.taxableIncome.amount);
          expect(r.ifd!.taxableIncome.amount).toBeLessThan(base.ifd!.taxableIncome.amount);
          expect(r.total!).toBeLessThan(base.total!);
        }
      });

      it(`${name}: the business’s wealth counts once, its debts off`, () => {
        const wealth = (more: Partial<BusinessInput>) =>
          compute(own(h, { ...STUDIO, ...more })).icc!.wealth;
        // Fribourg's tax-free amount (7.110) shrinks as the wealth grows: left out here.
        const free = c.code === 'FR' ? '7.110' : undefined;
        const netOf = (w: ReturnType<typeof wealth>) =>
          w.items.filter((i) => i.code !== free).reduce((s, i) => s + i.amount, 0) / 100;
        const none = netOf(
          wealth({ currentAssets: amt(0), fixedAssets: amt(0), liabilities: amt(0) }),
        );
        expect(netOf(wealth({})) - none).toBe(24_300 + 9_900 - 12_700);
        expect(netOf(wealth({ liabilities: amt(50_000) })) - none).toBe(24_300 + 9_900 - 50_000);
      });
    }

    it('takes 20 % of the income after the own contributions for the pillar 3a, without a pension fund', () => {
      const paid = compute(own(single, STUDIO, { pillar3a: 36_000 }));
      const given = (tax: 'icc' | 'ifd') => {
        const at = (r: TaxResult) => r[tax]!.items.reduce((s, i) => s + i.amount, 0);
        const without = compute(own(single, STUDIO));
        return at(without) - at(paid);
      };
      // 118,750 - 39,750 - 7,490 = 71,510: 20 % is 14,302.
      for (const tax of ['icc', 'ifd'] as const) {
        const cut = (paid.limits ?? []).filter(
          (l) => l.rule === 'pillar3a' && (l.tax === tax || l.tax === 'both'),
        );
        expect(cut.length, tax).toBeGreaterThan(0);
      }
      const p3a = (tax: 'icc' | 'ifd') =>
        paid[tax]!.items.filter((i) => /3a|3e pilier/i.test(i.label.en + i.label.fr));
      for (const tax of ['icc', 'ifd'] as const) {
        // Lucerne's federal sheet starts from the return's net income, the pillar 3a already off.
        const inside = c.code === 'LU' && tax === 'ifd';
        expect(
          p3a(tax).map((i) => i.amount),
          tax,
        ).toEqual(inside ? [] : [-1_430_200]);
        expect(given(tax)).toBeGreaterThanOrEqual(1_430_200 - 200_000);
      }
    });

    it('deducts no pillar 3a in a year of loss, and still counts the loss', () => {
      const loss = own(family, { ...STUDIO, turnover: amt(20_000) }, { pillar3a: 3_000 });
      const r = compute(loss);
      const out = compute({
        ...family,
        people: family.people.map((p, i) => (i ? { id: p.id } : p)),
      });
      expect(r.icc!.taxableIncome.amount).toBeLessThan(out.icc!.taxableIncome.amount);
      expect(r.notCounted.map((t) => t.en).join(' ')).toMatch(/loss.*no 3a payment|3a/);
    });

    it('is an estimate on a rough profit, and is told apart from accounts that are in', () => {
      const rough = own(single, {});
      rough.people[0]!.selfEmploymentProfit = { ...amt(70_000), status: 'estimate' };
      const r = compute(rough);
      expect(r.total!).toBeGreaterThan(0);
      expect(r.estimates.length).toBeGreaterThan(0);
      const none = compute(own(single, { avsYear: amt(3_000) }));
      expect(none.notCounted).toContainEqual(BUSINESS_SAID.noAccounts);
    });

    it('computes nothing outside the simple case, and says why', () => {
      for (const [h, why] of [
        ...['partnership', 'vat', 'own_pension', 'spouse_works', 'farm', 'taxed_at_source'].map(
          (v) => [own(single, { refused: [BUSINESS_OUTSIDE[v]!] }), BUSINESS_OUTSIDE[v]!] as const,
        ),
        // Jura, Neuchâtel and Valais start with 2026: no year before it to refuse.
        ...(c.rules.taxYears.includes(2025)
          ? [[{ ...own(single, STUDIO), taxYear: 2025 }, BUSINESS_REFUSED.year] as const]
          : []),
      ]) {
        const r = compute(h);
        expect([r.icc, r.ifd, r.total]).toEqual([null, null, null]);
        expect(r.unsupported[0]).toEqual(why);
      }
    });

    it('says how it was counted in four languages, without an em-dash, citing its documents', () => {
      const r = compute(own(family, STUDIO, { salary: true, pillar3a: 4_000 }));
      for (const t of [
        law.name,
        ...(law.notes ?? []),
        ...(law.lossesOpen ? [law.lossesOpen] : []),
      ]) {
        for (const lang of ['en', 'fr', 'de', 'it'] as const) {
          expect(t[lang], `${lang}: ${t.en}`).toBeTruthy();
          expect(t[lang]).not.toMatch(/[\u2014]/);
        }
      }
      for (const note of law.notes ?? []) expect(r.assumptions).toContainEqual(note);
      const codes = Object.values(law.lines.side ?? law.lines.main);
      const line = r.icc!.items.find((i) => codes.includes(i.code))!;
      expect(line.sources.join(' ')).toMatch(new RegExp(`${c.code.toLowerCase()}-`));
    });
  });
}

interface Case {
  commune: string;
  /** Questions only this canton asks. */
  answers?: Person['answers'];
  /** The business's lines on the form: the code, and the amount in whole francs. */
  form: [string, string][];
}

// Mira is self-employed, Jonas has a job. Her accounts: 92,000 less 21,000, 71,000; her own
// contributions 6,000; earlier losses of 5,000 for both taxes; assets 40,000, debts 15,000; family
// allowances of 3,000 from the fund. Pillar 3a: 8,000 of the 20 % she can pay in.
const CASES: Partial<Record<CantonCode, Case>> = {
  ZH: {
    commune: 'Winterthur',
    answers: { 'church:p1': 'none', 'church:p2': 'none' },
    form: [
      ['121', '66000'],
      ['143', '3000'],
      ['280', '6000'],
      ['261', '8000'],
      ['430', '25000'],
    ],
  },
  BE: {
    commune: 'Thun',
    answers: { 'church:p1': 'none', 'church:p2': 'none' },
    form: [
      ['9', '65000'],
      ['9', '5000'],
      ['2.23', '3000'],
      ['1.1', '8000'],
      ['9', '25000'],
    ],
  },
  VD: {
    commune: 'Yverdon-les-Bains',
    answers: { rent: 0 },
    form: [
      ['180', '65000'],
      ['186', '5000'],
      ['195', '3000'],
      ['310', '8000'],
      ['465', '40000'],
      ['615', '15000'],
    ],
  },
  BS: {
    commune: 'Basel',
    answers: { church: false, reference_age: false },
    form: [
      ['155', '65000'],
      ['650', '5000'],
      ['280', '3000'],
      ['625', '8000'],
      ['840', '40000'],
      ['872', '15000'],
    ],
  },
  BL: {
    commune: 'Liestal',
    answers: { 'church:p1': 'none', 'church:p2': 'none' },
    form: [
      ['155', '65000'],
      ['670', '5000'],
      ['380', '3000'],
      ['615', '8000'],
      ['869', '40000'],
      ['892', '15000'],
    ],
  },
  ZG: {
    commune: 'Zug',
    answers: { rent: 26_000 },
    form: [
      ['116', '65000'],
      ['258', '5000'],
      ['156', '3000'],
      ['221', '8000'],
      ['621', '40000'],
      ['643', '15000'],
    ],
  },
  LU: {
    commune: 'Luzern',
    answers: { 'church:p1': 'none', 'church:p2': 'none' },
    form: [
      ['111', '65000'],
      ['290', '5000'],
      ['145', '3000'],
      ['261', '8000'],
      ['431', '40000'],
      ['462', '15000'],
    ],
  },
  SG: {
    commune: 'St. Gallen',
    answers: { 'church:p1': 'none', 'church:p2': 'none' },
    form: [
      ['114', '65000'],
      ['222', '5000'],
      ['142', '3000'],
      ['210', '8000'],
      ['316', '40000'],
      ['506', '15000'],
    ],
  },
  FR: {
    commune: 'Fribourg',
    answers: { 'church:p1': 'none', 'church:p2': 'none' },
    form: [
      ['1.210', '60000'],
      ['1.130', '3000'],
      ['4.130', '8000'],
      ['3.570', '40000'],
      ['4.220', '15000'],
    ],
  },
  TI: {
    commune: 'BELLINZONA',
    answers: { 'work_rate:p1': 100, full_year: 'yes' },
    form: [
      ['2.1', '65000'],
      ['2', '5000'],
      ['6.3', '3000'],
      ['11.2', '8000'],
      ['31.2', '40000'],
      ['33.2', '15000'],
    ],
  },
  NE: {
    commune: 'Neuchâtel',
    answers: {},
    // Mira is column B: the profit and the equity (40,000 - 15,000) on 1.22, the losses on 6.6.
    form: [
      ['1.22', '65000'],
      ['1.22', '25000'],
      ['6.6', '5000'],
      ['1.13', '3000'],
      ['6.1', '8000'],
    ],
  },
  VS: {
    commune: 'Martigny',
    answers: {},
    // 92,000 less 21,000 = 71,000; the year's AVS contributions, 6,000, apart.
    form: [
      ['100a', '71000'],
      ['120a', '6000'],
      ['220a', '3000'],
      ['3020', '40000'],
      ['3600', '15000'],
    ],
  },
  AG: {
    commune: 'Baden',
    answers: { 'church:p1': 'none', 'church:p2': 'none' },
    form: [
      ['2.1', '65000'],
      ['2.3', '3000'],
      ['13.2', '8000'],
      ['15.6', '5000'],
      ['22.2', '40000'],
      ['34', '15000'],
    ],
  },
  TG: {
    commune: 'Kreuzlingen',
    answers: { 'church:p1': 'none', 'church:p2': 'none' },
    // Thurgau's form map has no line numbers: the lines by their terms.
    form: [
      ['selbständiger Erwerbstätigkeit', '65000'],
      ['Verluste aus den sieben', '5000'],
      ['Familienzulagen', '3000'],
      ['Säule 3a', '8000'],
      ['Geschäftsvermögen', '40000'],
      ['Geschäftsschulden', '15000'],
    ],
  },
  // The return has its own lines for the contributions (182) and the losses (180).
  JU: {
    commune: 'Porrentruy',
    answers: { 'church:p1': 'none', 'church:p2': 'none' },
    form: [
      ['140C', '71000'],
      ['180C', '5000'],
      ['182C', '6000'],
      ['190C', '3000'],
      ['520C', '8000'],
      ['735', '40000'],
      ['810', '15000'],
    ],
  },
  SO: {
    commune: 'Grenchen',
    answers: { 'church:p1': 'none', 'church:p2': 'none' },
    form: [
      ['Selbständige Erwerbstätigkeit', '65000'],
      ['Verluste aus früheren Geschäftsjahren', '5000'],
      ['Familienzulagen', '3000'],
      ['Beiträge an die gebundene Selbstvorsorge', '8000'],
      ['Geschäftsvermögen, Eigenkapital', '25000'],
    ],
  },
};

const PAPERS: Paper[] = [
  {
    kind: 'salary_certificate',
    person: 'p1',
    values: {
      'salary.base': "88'000",
      'salary.gross': "88'000",
      'salary.social_contributions': "5'632",
      'salary.lpp_ordinary': "5'100",
    },
  },
  {
    kind: 'business_accounts',
    person: 'p2',
    values: {
      'business.name': 'Beispiel Keramik',
      'business.turnover': "92'000",
      'business.costs_other': "21'000",
      'business.current_assets': "40'000",
      'business.liabilities': "15'000",
    },
  },
  {
    kind: 'avs_contributions',
    person: 'p2',
    values: { 'avs.contributions_year': "6'000", 'avs.family_allowances': "3'000" },
  },
  { kind: 'pillar3a_attestation', person: 'p2', values: { 'pillar3a.paid': "8'000" } },
];

const couple = (code: CantonCode, more: Partial<Person> = {}): Person => ({
  id: `${code.toLowerCase()}-business`,
  story: 'Jonas Beispiel has a job; Mira Beispiel runs a pottery in her own name, no pension fund.',
  canton: code,
  answers: {
    civil_status: 'married',
    children: 0,
    commune: CASES[code]!.commune,
    'income_sources:p1': ['salary'],
    'income_sources:p2': ['self_employment'],
    'business_form:p2': 'sole_proprietor',
    'business_year:p2': 'calendar',
    'business_place:p2': 'home_commune',
    'business_special:p2': [],
    'business_losses:p2': true,
    'business_losses_icc:p2': 5_000,
    'business_losses_ifd:p2': 5_000,
    'pillar3a:p1': false,
    'pillar3a:p2': true,
    commute: 'walk',
    meal_days: 0,
    banks: 0,
    ...CASES[code]!.answers,
  },
  rough: [
    { key: 'plan.gross_salary', person: 'p1', value: 88_000 },
    { key: 'plan.business_profit', person: 'p2', value: 60_000 },
  ],
  papers: PAPERS,
  ...more,
});

interface Tax {
  computed: boolean;
  total: number | null;
  notSupported: string[];
}

it('walks through the tools in every canton whose rules read a business', () => {
  expect(Object.keys(CASES).sort()).toEqual([...CODES].sort());
});

for (const code of Object.keys(CASES) as CantonCode[]) {
  describe(`${code}: a business through the tools`, () => {
    it('asks about it, computes both taxes, fills the form and plans the pillar 3a', async () => {
      const w = await walk(couple(code));
      const asked = w.asked.map((a) => a.id);
      expect(asked).toEqual(
        expect.arrayContaining([
          ...['business_form:p2', 'business_year:p2', 'business_place:p2', 'business_special:p2'],
          ...['business_losses:p2', 'business_losses_icc:p2', 'business_losses_ifd:p2'],
        ]),
      );
      expect(asked).not.toContain('business_form:p1');
      expect(w.saved.filter((s) => s.error).map((s) => s.reply)).toEqual([]);
      expect(w.notSupported).toEqual([]);
      const tax = w.structured.tax as unknown as Tax;
      expect(tax.computed, w.tax).toBe(true);
      expect(tax.notSupported).toEqual([]);
      expect(w.tax).toMatch(/business/i);
      const form = w.formSections.join('\n');
      for (const [line, amount] of CASES[code]!.form) {
        expect(form, `${line} ${amount}`).toMatch(
          new RegExp(`(^|[^\\d.])${line.replace('.', '\\.')}\\b.*${amount}`, 'm'),
        );
      }
      expect(w.finalCheck).not.toMatch(/undefined|NaN/);
      // 20 % of 71,000 - 6,000 without a pension fund; 5,000 less in the canton that takes the
      // earlier losses off first (SelfEmploymentLaw.lossesLower3a).
      const people = (w.structured.optimizations.pillar3a as { people: { capCentimes: number }[] })
        .people;
      const cap = CANTONS[code as keyof typeof CANTONS].rules.business!.lossesLower3a
        ? 1_200_000
        : 1_300_000;
      expect(people.map((p) => p.capCentimes)).toContain(cap);
    }, 60_000);

    it('takes a rough profit as an estimate, and computes nothing outside the simple case', async () => {
      const base = couple(code);
      const rough = await walk({ ...base, papers: PAPERS.slice(0, 1) });
      expect(rough.saved.filter((s) => s.error).map((s) => s.reply)).toEqual([]);
      expect((rough.structured.tax as unknown as Tax).computed).toBe(true);
      expect(rough.tax).toMatch(/estimate/i);

      const vat = await walk({
        ...base,
        answers: { ...base.answers, 'business_special:p2': ['vat'] },
      });
      expect((vat.structured.tax as unknown as Tax).total ?? null).toBeNull();
      expect(vat.tax).toMatch(/VAT/);
      expect(vat.notSupported.join(' ')).toMatch(/VAT/);
    }, 60_000);
  });
}
