// A lump sum from the 2nd pillar or pillar 3a in the cantons other than Geneva, through the
// server's tools the way the assistant uses them (./scenarios/runner.ts): what is asked, the tax
// said apart from the income tax, the form's lines and the final check. The figures of every engine
// against the federal calculator are in ./capital-golden.test.ts, Geneva's walk in
// ./pension-capital.test.ts. Synthetic people only: Jonas and Mira Beispiel.
import { readFileSync } from 'node:fs';
import type { Text } from '@taxpresso/rules-ch';
import { describe, expect, it } from 'vitest';
import { CANTONS } from '../src/cantons.js';
import type { Paper, Person } from './scenarios/people.js';
import { walk, type Walk } from './scenarios/runner.js';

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
] as const;
type Code = (typeof CODES)[number];

it('is taxed in every canton', () => {
  const read = Object.values(CANTONS).filter((c) => c.rules.lumpSum);
  expect(read.map((c) => c.code).sort()).toEqual([...CODES].sort());
});

it('says its form line, its law and its refusals in four languages, without an em-dash', () => {
  for (const code of CODES) {
    const law = CANTONS[code].rules.lumpSum!;
    expect(law.source, code).toMatch(new RegExp(`^${code.toLowerCase()}-`));
    const texts = Object.values(law.within).filter(
      (x): x is Text => typeof x === 'object' && 'en' in x,
    );
    for (const text of texts) {
      for (const lang of ['en', 'fr', 'de', 'it'] as const) {
        expect(text[lang], `${code} ${lang}`).toBeTruthy();
        expect(text[lang], `${code} ${lang}`).not.toMatch(/[\u2013\u2014]/);
      }
    }
  }
});

const PLACES: Record<Code, { commune: string; bfs: number; answers?: Person['answers'] }> = {
  ZH: { commune: 'Winterthur', bfs: 230 },
  BE: { commune: 'Bern', bfs: 351 },
  VD: { commune: 'Lausanne', bfs: 5586, answers: { rent: 0 } },
  BS: { commune: 'Basel', bfs: 2701, answers: { church: false } },
  BL: { commune: 'Liestal', bfs: 2829 },
  ZG: { commune: 'Zug', bfs: 1711, answers: { rent: 26_000 } },
  LU: { commune: 'Luzern', bfs: 1061 },
  SG: { commune: 'St. Gallen', bfs: 3203 },
  FR: { commune: 'Fribourg', bfs: 2196 },
  TI: {
    commune: 'BELLINZONA',
    bfs: 5002,
    answers: {
      'work_rate:p1': 100,
      full_year: 'yes',
      'capital_age:p2': 65,
      'capital_column:p2': 'women',
    },
  },
  AG: { commune: 'Baden', bfs: 4021 },
  JU: { commune: 'Porrentruy', bfs: 6800, answers: { 'work_rate:p1': 100 } },
  NE: { commune: 'Neuchâtel', bfs: 6458 },
  VS: {
    commune: 'Sion',
    bfs: 6266,
    answers: {
      'church:p1': 'none',
      'church:p2': 'none',
      'capital_age:p2': 65,
      'capital_column:p2': 'men',
    },
  },
  SO: { commune: 'Olten', bfs: 2581, answers: { 'so.church:p1': 'none', 'so.church:p2': 'none' } },
  TG: { commune: 'Frauenfeld', bfs: 4566 },
};

/** The lump sums' lines on each return: what it prints, and what goes there. */
const FORM: Record<Code, [label: string, value: string][]> = {
  ZH: [['510 Kapitalleistungen', '250000']],
  BE: [
    [
      '1.1 Kapitalleistungen, die bisher noch nicht besteuert wurden oder die steuerfrei sind',
      'tick the box',
    ],
  ],
  VD: [
    ['2e pilier (Caisse de pension)', 'tick the box'],
    ['3e pilier A (Prévoyance individuelle liée)', 'tick the box'],
    ['Montant total des prestations', '250000'],
  ],
  BS: [['Kapitalleistungen aus Vorsorge, Person 2', '250000']],
  BL: [['967 Kapitalleistungen aus Vorsorge, Person 2', '250000']],
  ZG: [['Gesamtbetrag', '250000']],
  LU: [
    ['Kapitalleistungen aus Vorsorge, Betrag', '190000; Auszahlungsdatum: 31.03.2026'],
    ['Kapitalleistungen aus Vorsorge, Betrag', '60000; Auszahlungsdatum: 15.05.2026'],
  ],
  SG: [
    ['40.1 aus gebundener Vorsorge Säule 3a', '60000'],
    ['40.2 aus Einrichtungen der beruflichen Vorsorge (2. Säule)', '190000'],
    ['950 41. Total Kapitalleistungen aus Vorsorge', '250000'],
  ],
  FR: [['E - E - Prestations en capital', '250000']],
  TI: [
    [
      'Importo della prestazione in capitale (Betrag)',
      '190000; Data del versamento (Auszahlungsdatum): 31.03.2026',
    ],
    [
      'Importo della prestazione in capitale (Betrag)',
      '60000; Data del versamento (Auszahlungsdatum): 15.05.2026',
    ],
    ['Totale delle prestazioni in capitale (Total)', '250000'],
  ],
  AG: [['Kapitalzahlungen aus Vorsorge und Versicherung', '250000']],
  JU: [['905C Prestations en capital touchées', '250000']],
  NE: [
    ['3 Prestations en capital (caisses de pensions, 3ème pilier A, etc.)', '190000'],
    ['3 Prestations en capital (caisses de pensions, 3ème pilier A, etc.)', '60000'],
  ],
  VS: [['1020 Contribuable 2 : 2e pilier (prév. prof.), 3e pilier (A)', '250000']],
  // One line for each payment; Solothurn's form couldn't be had, so no line has a number.
  SO: [
    ['Kapitalleistungen aus Vorsorge', '190000'],
    ['Kapitalleistungen aus Vorsorge', '60000'],
  ],
  TG: [
    ['Kapitalleistungen aus Vorsorge', '190000; Datum der Auszahlung: 31.03.2026'],
    ['Kapitalleistungen aus Vorsorge', '60000; Datum der Auszahlung: 15.05.2026'],
  ],
};

/** The lines about lump sums in get_form_values' text: "- 510 Label (gloss) [column]: 250000. …". */
const formLines = (w: Walk) =>
  w.formSections
    .join('\n')
    .split('\n')
    .filter((l) => /taxed apart from your income\)|not taxed yet: tick it/.test(l));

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
    kind: 'lpp_capital_attestation',
    person: 'p2',
    values: {
      'capital.amount': "190'000",
      'capital.date': '31.03.2026',
      'capital.reason': 'retirement',
    },
  },
  {
    kind: 'pillar3a_capital_attestation',
    person: 'p2',
    values: {
      'capital.amount': "60'000",
      'capital.date': '15.05.2026',
      'capital.reason': 'retirement',
    },
  },
];

const couple = (code: Code, more: Partial<Person> = {}): Person => ({
  id: `${code.toLowerCase()}-lump-sum`,
  story:
    'Jonas Beispiel has a job; Mira Beispiel stopped working and took out her pension fund and her pillar 3a.',
  canton: code,
  answers: {
    civil_status: 'married',
    children: 0,
    commune: PLACES[code].commune,
    'income_sources:p1': ['salary'],
    'income_sources:p2': [],
    special: ['pension_capital'],
    'pension_capital:p1': [],
    'pension_capital:p2': ['pillar2', 'pillar3a'],
    pillar3a: false,
    commute: 'walk',
    meal_days: 0,
    banks: 0,
    ...PLACES[code].answers,
  },
  rough: [{ key: 'plan.gross_salary', person: 'p1', value: 88_000 }],
  papers: PAPERS,
  ...more,
});

interface Tax {
  computed: boolean;
  total: number | null;
  notSupported: string[];
  unsupported: string[];
  capital?: {
    amount: number;
    items: { code: string; person: string; amount: number }[];
    icc: number | null;
    ifd: number | null;
    total: number | null;
  };
}
const taxOf = (w: Walk) => w.structured.tax as unknown as Tax;

/** What the federal calculator says of CHF 250,000 to a married person: canton, commune, federal. */
function recorded(code: Code) {
  const { cases } = JSON.parse(
    readFileSync(
      new URL(`../../test/golden/estv/capital-${code.toLowerCase()}-2026.json`, import.meta.url),
      'utf8',
    ),
  ) as { cases: { household: string; amount: number; estv: Record<string, number[]> }[] };
  const found = cases.find((c) => c.household === 'married' && c.amount === 250_000)!;
  const [canton, commune, , federal] = found.estv[String(PLACES[code].bfs)]!;
  return { icc: canton! + commune!, ifd: federal! };
}

for (const code of CODES) {
  describe(`${code}: a lump sum through the tools`, () => {
    it('asks who received it, taxes it apart and fills the form', async () => {
      const w = await walk(couple(code));
      const asked = w.asked.map((a) => a.id);
      expect(asked).toEqual(expect.arrayContaining(['pension_capital:p1', 'pension_capital:p2']));
      expect(w.saved.filter((s) => s.error).map((s) => s.reply)).toEqual([]);
      expect(w.notSupported).toEqual([]);

      const tax = taxOf(w);
      expect(tax.computed, w.tax).toBe(true);
      expect(tax.notSupported).toEqual([]);
      const { icc, ifd } = recorded(code);
      expect(tax.capital!.amount).toBe(25_000_000);
      expect(tax.capital!.items.map((i) => i.amount)).toEqual([19_000_000, 6_000_000]);
      // Valais's rate, up to 0.0007 % of the lump sum per tax: ./capital-golden.test.ts says why.
      expect(Math.abs(tax.capital!.icc! / 100 - icc)).toBeLessThanOrEqual(code === 'VS' ? 4 : 2);
      expect(Math.abs(tax.capital!.ifd! / 100 - ifd)).toBeLessThanOrEqual(1);
      expect(tax.capital!.total).toBe(tax.capital!.icc! + tax.capital!.ifd!);
      expect(w.tax).toMatch(/A tax of its own, apart from the tax on income/);
      expect(w.tax).toContain(CANTONS[code].rules.lumpSum!.form.term);

      // The income tax is what it is without the lump sums.
      const without = await walk(
        couple(code, {
          answers: { ...couple(code).answers, special: [] },
          papers: PAPERS.slice(0, 1),
        }),
      );
      expect(tax.total).toBe(taxOf(without).total);
      expect(taxOf(without).capital).toBeUndefined();

      const lines = formLines(w);
      expect(lines.length, lines.join('\n')).toBe(FORM[code].length);
      FORM[code].forEach(([label, value], i) => {
        expect(lines[i]).toContain(`${label} (`);
        expect(lines[i]).toContain(`: ${value}. `);
      });
      // The final check says it once, with the return's own words and the canton's own law.
      expect(w.finalCheck).toContain(CANTONS[code].rules.lumpSum!.form.term);
      expect(w.finalCheck).toMatch(/taxed apart from the rest of your income/);
      expect(w.finalCheck).not.toMatch(/undefined|NaN|98\.12/);
      const checked = w.finalCheck
        .split('\n')
        .filter((l) => /^- (?:Pension capital, taxed apart|Buy-ins)/.test(l));
      expect(checked).toHaveLength(2);
      expect(w.status).toMatch(/the tax on pension capital, apart from it: CHF/);
      const said = [w.tax, ...checked, ...lines].join('\n');
      expect(said).not.toMatch(/Geneva|\bAFC\b|\bge-(?:na|\d{4})-/);
      // Every document cited has its link.
      expect(checked.join('\n')).not.toMatch(/\[[^\]]*\bp\. \d+(?: \([^)]*\))?(?:;|\])/);
    }, 60_000);

    it('computes no tax on it for someone who left Switzerland with it, and says why', async () => {
      const [salary, fund] = PAPERS;
      const w = await walk(
        couple(code, {
          answers: { ...couple(code).answers, 'pension_capital:p2': ['pillar2'] },
          papers: [salary!, { ...fund!, values: { ...fund!.values, 'capital.reason': 'leaving' } }],
        }),
      );
      const tax = taxOf(w);
      expect(tax.capital!.total).toBeNull();
      expect(tax.unsupported.join(' ')).toMatch(/leaving Switzerland/);
      expect(tax.total, 'the income tax stays').toBeGreaterThan(0);
    }, 60_000);
  });
}
