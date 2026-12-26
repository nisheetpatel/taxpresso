// The home its owners live in, end to end in every canton whose rules compute it: a couple walks
// through the server's tools the way Claude does (./scenarios/runner.ts), the questions on their
// home, its papers read and confirmed, then get_status, compute_tax, get_form_values and
// list_optimizations. Marta and Jonas Beispiel, made up, on a temporary folder.
import { describe, expect, it } from 'vitest';
import { CANTONS } from '../src/cantons.js';
import type { CantonCode, Paper, Person } from './scenarios/people.js';
import { walk } from './scenarios/runner.js';

interface Case {
  commune: string;
  /** Questions only this canton asks. */
  answers?: Person['answers'];
  /** And only of a tenant. */
  tenant?: Person['answers'];
  /** What the values letter gives, by ledger key. */
  letter: Record<string, string>;
  /** The home's lines on the form: the code, and the amount in whole francs. */
  form: [string, string][];
  /** The federal tax is a floor, for a figure the documents don't give yet (OwnHomeLaw.federalOpen). */
  floor?: boolean;
  /** The rental value on the form, before its upkeep, in the text of compute_tax. */
  tax: RegExp[];
}

const CASES: Partial<Record<CantonCode, Case>> = {
  ZH: {
    commune: 'Winterthur',
    letter: { 'property.tax_value': "820'000", 'property.rental_value': "19'500" },
    // 20 % flat: 3,900; the invoices, 6,000, count instead.
    form: [
      ['188', '13500'],
      ['421', '820000'],
      ['5741', '6000'],
    ],
    tax: [/The home they own and live in/],
  },
  VD: {
    commune: 'Lausanne',
    answers: { home_surface: 110, home_renovated: 'no' },
    tenant: { rent: "24'000" },
    letter: { 'property.tax_value': "780'000" },
    // 110 m², 1994, a flat in Lausanne: 18,352 x 0.97 = 17,801; x 1.02 = 18,157; x 0.9 = 16,341;
    // x 1.32 = 21,570; 65 %: 14,021. The invoices, 6,000, with the property tax,
    // 1.5 per mille of 780,000 = 1,170, are above 30 % of it.
    form: [
      ['500', '14021'],
      ['540', '7170'],
      ['500', '780000'],
    ],
    tax: [/The home they own and live in/],
  },
  BE: {
    commune: 'Thun',
    answers: { 'church:p1': 'none', 'church:p2': 'none' },
    letter: {
      'property.tax_value': "540'000",
      'property.rental_value': "16'800",
      'property.rental_value_federal': "21'000",
    },
    // Thun's property tax: 1.2 per mille of 540,000, 648, beside the invoices, 6,000.
    form: [
      ['7.0', '540000'],
      ['7.1', '16800'],
      ['7.1', '21000'],
      ['7.2', '6000'],
      ['7.2', '648'],
    ],
    tax: [/The home they own and live in/, /property tax, CHF 648\.00/],
  },
  AG: {
    commune: 'Baden',
    answers: { 'church:p1': 'none', 'church:p2': 'none' },
    letter: { 'property.tax_value': "710'000", 'property.rental_value': "17'400" },
    // 20 % flat: 3,480; the invoices, 6,000, count instead.
    form: [
      ['6.1', '17400'],
      ['6.5', '6000'],
      ['21', '710000'],
    ],
    floor: true,
    tax: [/The home they own and live in/, /surcharge for each year/],
  },
  SG: {
    commune: 'Rapperswil-Jona',
    answers: { 'church:p1': 'none', 'church:p2': 'none' },
    letter: { 'property.tax_value': "880'000", 'property.rental_value': "26'000" },
    // 26,000 less 30 % = 18,200. The Grundsteuer, 0.3 per mille: 264, beside the invoices, 6,000.
    form: [
      ['f7-eigenmietwert', '26000'],
      ['f7-abzug30', '7800'],
      ['712', '18200'],
      ['f7-grundsteuer', '264'],
      ['710', '880000'],
    ],
    tax: [/The home they own and live in/],
  },
  LU: {
    commune: 'Kriens',
    answers: { 'church:p1': 'none', 'church:p2': 'none', home_valued: '2010' },
    letter: { 'property.tax_value': "640'000", 'property.rental_value': "18'000" },
    // Built in 1998, valued in 2010, group 2: 106.3 %, 19,134, less 5,740 = 13,394. The invoices,
    // 6,000, are above the flat 20 %, 2,679. 75 % of 640,000.
    form: [
      ['A1', '19134'],
      ['A10', '5740'],
      ['B2', '6000'],
      ['190', '7394'],
      ['420', '480000'],
    ],
    tax: [/The home they own and live in/],
  },
  BL: {
    commune: 'Liestal',
    answers: { 'church:p1': 'none', 'church:p2': 'none' },
    letter: {
      'property.land_value': "150'000",
      'property.tax_value': "350'000",
      'property.rental_value': "22'000",
      'property.rental_value_federal': "26'400",
    },
    // Over ten years old: 25 % of 22,000, 5,500; 20 % of 26,400, 5,280; the invoices, 6,000, are more.
    form: [
      ['400', '22000'],
      ['400', '26400'],
      ['415', '6000'],
      ['831', '150000'],
      ['841', '350000'],
    ],
    tax: [/The home they own and live in/],
  },
  BS: {
    commune: 'Riehen',
    answers: { 'church:p1': 'no', 'church:p2': 'no', 'work_rate:p1': 100, 'work_rate:p2': 100 },
    letter: { 'property.tax_value': "800'000" },
    // 3 % and 4 % of 800,000; 20 % of them, 4,800 and 6,400; the invoices, 6,000: one choice, the
    // costs, 1,200 more for the canton and 400 less for the federal tax.
    form: [
      ['821', '800000'],
      ['440', '24000'],
      ['440', '32000'],
      ['460', '6000'],
      ['479', '18000'],
      ['479', '26000'],
    ],
    tax: [/Taxpresso works its rental value out by the canton’s own rules/],
  },
  ZG: {
    commune: 'Baar',
    answers: {
      'church:p1': 'none',
      'church:p2': 'none',
      'citizen_of:p1': 'none',
      'citizen_of:p2': 'none',
    },
    // The guide's sample home (zg-2025-guide-wegleitung p. 17 and 19): 24,000 less 20 % is 19,200.
    letter: { 'property.tax_value': "600'000", 'property.rental_value': "24'000" },
    form: [
      ['610', '600000'],
      ['Mietwert', '24000'],
      ['Unterhalt', '6000'],
      ['181', '18000'],
    ],
    tenant: { rent: "24'000" },
    tax: [/The home they own and live in/],
  },
  VS: {
    commune: 'Martigny',
    answers: {},
    letter: { 'property.tax_value': "500'000", 'property.rental_value': "14'400" },
    // Built in 1994: 20 % of 14,400 is 2,880; the invoices, 6,000, with the commune's impôt foncier, 1
    // per mille of 500,000 = 500, are more.
    form: [
      ['1110', '7900'],
      ['2920', '500000'],
    ],
    tax: [/The home they own and live in/, /property tax, CHF 500/],
  },
  FR: {
    commune: 'Romont (FR)',
    answers: {},
    // 20 % of 24,276 is 4,855; the invoices, 6,000, with the contribution immobilière, 3 per mille of
    // 498,000 = 1,494.
    letter: { 'property.tax_value': "498'000", 'property.rental_value': "24'276" },
    form: [
      ['3.310', '24276'],
      ['3.310', '498000'],
      ['4.310', '7494'],
    ],
    tax: [/The home they own and live in/, /The yearly property tax, CHF 1.494/],
  },
  NE: {
    commune: 'La Chaux-de-Fonds',
    answers: {},
    // The rental value follows from the estimation cadastrale, as the guide's example has it (p. 28):
    // 600,000 gives 20,800; 20 % of it is 4,160; the invoices, 6,000, count instead: 14,800 net.
    letter: { 'property.tax_value': "600'000", 'property.rental_value': "20'800" },
    form: [
      ['5', '20800'],
      ['5', '6000'],
      ['4.1', '14800'],
      ['4.1', '600000'],
    ],
    tax: [/The home they own and live in/],
  },
  TI: {
    commune: 'LUGANO',
    answers: {},
    letter: { 'property.tax_value': "260'000", 'property.rental_value': "13'041" },
    // 90 % of 13,041 is 11,737; the invoices, 6,000, with the imposta immobiliare, 1 per mille: 260.
    form: [
      ['5.1', '11737'],
      ['5.5', '6260'],
      ['5.6', '5477'],
      ['30', '260000'],
    ],
    tax: [
      /The home they own and live in/,
      /The yearly property tax, CHF 260/,
      /90 % of the income/,
    ],
  },
  TG: {
    commune: 'Weinfelden',
    answers: { 'church:p1': 'none', 'church:p2': 'none' },
    letter: { 'property.tax_value': "720'000", 'property.rental_value': "24'000" },
    // 24,000 less 40 % for the canton. The invoices, 6,000, with the Liegenschaftensteuer, 0.5 per
    // mille of 720,000 = 360. Thurgau's form map has no line numbers: the lines by their terms.
    form: [
      ['Eigenmietwert', '14400'],
      ['Verwaltungskosten für Liegenschaften', '6360'],
      ['Liegenschaften', '720000'],
    ],
    tax: [/The home they own and live in/, /The yearly property tax, CHF 360/],
  },
  JU: {
    commune: 'Delémont',
    answers: { 'church:p1': 'none', 'church:p2': 'none' },
    letter: { 'property.tax_value': "480'000", 'property.rental_value': "14'400" },
    // 20 % of 14,400 is 2,880; the invoices, 6,000, with the taxe immobilière, 1.5 per mille of
    // 480,000 = 720, are more. Line 300 is what is left: 14,400 - 6,720.
    form: [
      ['300', '7680'],
      ['530', '9800'],
      ['700', '480000'],
      ['800', '560000'],
    ],
    tax: [/The home they own and live in/, /The yearly property tax, CHF 720/],
  },
  // The lines have the law's terms and no number: the form couldn't be had.
  SO: {
    commune: 'Olten',
    answers: { 'church:p1': 'none', 'church:p2': 'none' },
    letter: { 'property.tax_value': "180'000", 'property.rental_value': "13'200" },
    // Built in 1994: a flat 20 % of 13,200 is 2,640; the invoices, 6,000, are more.
    form: [
      ['Mietwert der eigenen Wohnung', '13200'],
      ['Unterhaltskosten der Liegenschaft', '6000'],
      ['Private Schuldzinsen', '9800'],
      ['Grundstücke und Gebäude', '180000'],
    ],
    tax: [/The home they own and live in/],
  },
};

const ENTRIES = Object.values(CANTONS).filter((c) => c.rules.home);

const papers = (letter: Record<string, string>, home: boolean): Paper[] => [
  {
    kind: 'salary_certificate',
    person: 'p1',
    values: {
      'salary.base': "105'000",
      'salary.gross': "105'000",
      'salary.social_contributions': "6'720",
      'salary.lpp_ordinary': "6'500",
    },
  },
  {
    kind: 'salary_certificate',
    person: 'p2',
    values: {
      'salary.base': "50'000",
      'salary.gross': "50'000",
      'salary.social_contributions': "3'200",
      'salary.lpp_ordinary': "2'100",
    },
  },
  ...(home
    ? ([
        { kind: 'property_values', person: 'household', values: letter },
        {
          kind: 'property_upkeep_invoices',
          person: 'household',
          values: { 'property.upkeep': "6'000" },
        },
        {
          kind: 'mortgage_statement',
          person: 'household',
          values: { 'debt.balance': "560'000", 'debt.interest': "9'800" },
        },
      ] satisfies Paper[])
    : []),
];

const couple = (code: CantonCode, c: Case, more: Partial<Person> = {}): Person => ({
  id: `${code.toLowerCase()}-owners`,
  story: 'Marta and Jonas Beispiel, both employed, own the flat they live in, with a mortgage.',
  canton: code,
  answers: {
    civil_status: 'married',
    children: 0,
    commune: c.commune,
    'income_sources:p1': ['salary'],
    'income_sources:p2': ['salary'],
    'pillar3a:p1': false,
    commute: 'walk',
    meal_days: 0,
    banks: 0,
    special: ['real_estate'],
    swiss_property: 'own_flat',
    swiss_property_owner: 'both',
    swiss_property_built: 1994,
    swiss_property_special: [],
    swiss_property_loan: true,
    ...c.answers,
  },
  rough: [
    { key: 'plan.gross_salary', person: 'p1', value: 105_000 },
    { key: 'plan.gross_salary', person: 'p2', value: 50_000 },
  ],
  papers: papers(c.letter, true),
  neverAsk: ['rent'],
  ...more,
});

interface Tax {
  computed: boolean;
  total: number;
  notSupported: string[];
}

it('has a case for every canton whose rules compute it', () => {
  expect(ENTRIES.map((c) => c.code).sort()).toEqual(Object.keys(CASES).sort());
});

for (const { code } of ENTRIES) {
  const c = CASES[code as CantonCode]!;
  describe(`${code}: owners through the tools`, () => {
    it('asks about the home, computes both taxes, fills the form and plans with it', async () => {
      const w = await walk(couple(code, c));
      const asked = w.asked.map((a) => a.id);
      expect(asked).toEqual(
        expect.arrayContaining([
          'swiss_property',
          'swiss_property_owner',
          'swiss_property_built',
          'swiss_property_special',
          'swiss_property_loan',
        ]),
      );
      // An owner pays no rent: it isn't asked.
      expect(asked).not.toContain('rent');
      expect(w.saved.filter((s) => s.error).map((s) => s.reply)).toEqual([]);
      // Every document of the home is asked for, and in.
      expect(w.notSupported).toEqual([]);
      const tax = w.structured.tax as unknown as Tax;
      expect(tax.computed, w.tax).toBe(true);
      expect(tax.notSupported).toEqual([]);
      if (c.floor) expect(w.tax).toMatch(/Not final: .*the federal tax is at least what is shown/);
      else expect(w.tax).not.toMatch(/at least/);
      for (const re of c.tax) expect(w.tax).toMatch(re);
      expect(w.status).not.toMatch(/Letter with|isn’t known yet/);
      const form = w.formSections.join('\n');
      for (const [line, amount] of c.form) {
        expect(form, line).toMatch(
          new RegExp(`(^|[^\\d.])${line.replace('.', '\\.')}\\b.*${amount}`, 'm'),
        );
      }
      expect(w.finalCheck).not.toMatch(/undefined|NaN/);

      // The same people as tenants: their pillar 3a saves another amount, at another rate.
      const tenants = await walk(
        couple(code, c, {
          answers: { ...couple(code, c).answers, special: [], ...c.tenant },
          papers: papers(c.letter, false),
        }),
      );
      const saving = (x: typeof w) =>
        (x.structured.optimizations.pillar3a as { saving?: { totalCentimes: number } }).saving
          ?.totalCentimes;
      expect(saving(w)).toBeGreaterThan(0);
      expect(saving(w)).not.toBe(saving(tenants));
      expect(tax.total).not.toBe((tenants.structured.tax as unknown as Tax).total);
    }, 60_000);

    it('takes rough figures as estimates, and computes nothing outside the simple case', async () => {
      const law = CANTONS[code].rules.home!;
      const base = couple(code, c);
      const rough = await walk({
        ...base,
        papers: papers(c.letter, false),
        rough: [
          ...base.rough!,
          { key: 'plan.property_value', value: 700_000 },
          ...(law.rentalValues ? [] : [{ key: 'plan.property_rental_value', value: 18_000 }]),
          ...(!law.rentalValues && law.federalValue
            ? [{ key: 'plan.property_rental_value_federal', value: 20_000 }]
            : []),
          { key: 'plan.mortgage_balance', value: 500_000 },
          { key: 'plan.mortgage_interest', value: 8_000 },
        ],
      });
      expect(rough.saved.filter((s) => s.error).map((s) => s.reply)).toEqual([]);
      expect((rough.structured.tax as unknown as Tax).computed).toBe(true);
      expect(rough.tax).toMatch(/estimate/i);

      const partLet = await walk({
        ...base,
        answers: { ...base.answers, swiss_property_special: ['part_let'] },
      });
      expect((partLet.structured.tax as unknown as Tax).total ?? null).toBeNull();
      expect(partLet.tax).toMatch(/A home partly let/);
      expect(partLet.notSupported.join(' ')).toMatch(/partly let/);
    }, 60_000);
  });
}

// Ticino's sheet, St. Gallen's notice and Thurgau's valuation print a figure the canton takes a share of: the assistant
// must not save the lower one of the last return, or the share would come off twice.
for (const code of ['TI', 'SG', 'TG'] as const) {
  it(`${code}: says which figure is the one to save as the rental value`, async () => {
    const c = CASES[code]!;
    const w = await walk({ ...couple(code, c), papers: papers(c.letter, false) });
    expect(w.tax).toContain('plan.property_rental_value');
    expect(w.tax).toContain('not the lower one of their last return');
    expect(w.tax).toContain(CANTONS[code].rules.home!.rentalShare!.of.en);
  }, 60_000);
}
