// The scenario catalogue: made-up people and households of many backgrounds, as data. Each says who
// they are in a sentence, what they answer (by question id, `:p2` for a spouse or partner), the
// rough figures they give, and the questions that can't apply to them. ./runner.ts walks each one
// through the server's tools the way Claude does; ./scenarios.test.ts holds what must be true for
// all of them. Every person is fictional: no name, figure or address belongs to anyone real.
//
// To add someone: a story, the answers that make them different (./runner.ts, USUAL, answers the
// rest), and what they earn. A question nobody planned for fails the walk and names itself.

export type Value = string | number | boolean | string[];

/** What the person says first, in their own words, and what it means once the tool has refused it. */
export interface Vague {
  says: Value;
  means: Value;
}

/** The user doesn't know: Claude calls skip_question. */
export const SKIP = { skip: true } as const;

export type Answer = Value | Vague | typeof SKIP;

type Who = 'p1' | 'p2';

/** A document read by Claude and confirmed by the person, with the values printed on it. */
export interface Paper {
  kind: string;
  person: Who | 'household';
  values: Record<string, string | boolean>;
}

export type CantonCode =
  | 'GE'
  | 'ZH'
  | 'BE'
  | 'VD'
  | 'BS'
  | 'BL'
  | 'FR'
  | 'TI'
  | 'LU'
  | 'AG'
  | 'SG'
  | 'ZG'
  | 'JU'
  | 'NE'
  | 'VS'
  | 'SO'
  | 'TG'
  | 'other';

export interface Person {
  id: string;
  /** Who they are and what they would tell a friend, in a sentence or two. */
  story: string;
  canton: CantonCode;
  year?: 2025;
  answers: Record<string, Answer>;
  /** What they earn, roughly, in francs: saved with set_fact as Claude does. */
  rough?: { key: string; person?: Who; value: number | boolean | string }[];
  papers?: Paper[];
  /** Question ids (without the person) that can't apply to them. */
  neverAsk?: string[];
}

const salary = (value: number, person: Who = 'p1') => ({
  key: 'plan.gross_salary',
  person,
  value,
});
const pension = (value: number, person: Who = 'p1') => ({
  key: 'plan.pension_income',
  person,
  value,
});
const benefits = (value: number, person: Who = 'p1') => ({
  key: 'plan.replacement_income',
  person,
  value,
});

/** Nothing about a job is asked of someone who has none. */
const NO_JOB = ['employers', 'commute', 'meal_days', 'work_commune', 'lpp_buyin', 'work_rate'];
const NO_CHILD = ['children_custody', 'child_support', 'childcare', 'child_care', 'child_age'];

export const PEOPLE: Person[] = [
  // --- Geneva, 2026 -------------------------------------------------------------------------------
  {
    id: 'ge-family-two-salaries',
    story:
      'Aline and Bruno Exemple, Swiss, married, two children in a crèche in Vernier, both employed.',
    canton: 'GE',
    answers: {
      civil_status: 'married',
      children: 2,
      children_custody: 'with_household',
      childcare: 'creche_or_daycare',
      commune: 'Vernier',
      'income_sources:p1': ['salary'],
      'income_sources:p2': ['salary'],
      'work_commune:p1': 'Genève',
      'work_commune:p2': 'Vernier',
      'pillar3a:p1': true,
    },
    rough: [salary(98_000), salary(54_000, 'p2')],
  },
  {
    id: 'ge-un-official',
    story:
      'Chidi Modèle, single, works for the United Nations in Geneva with a legitimation card. The UN pays the salary and takes its own internal tax.',
    canton: 'GE',
    answers: {
      civil_status: 'single',
      children: 0,
      commune: 'Genève',
      'income_sources:p1': ['salary'],
      'work_commune:p1': 'Genève',
      'residence:p1': 'other',
      'taxed_at_source:p1': false,
    },
    rough: [salary(120_000)],
    neverAsk: NO_CHILD,
  },
  {
    id: 'ge-un-spouse',
    story:
      'Dora Beispiel is Swiss and teaches; her husband works for a UN agency with a legitimation card, exempt from Swiss tax on that salary. One child.',
    canton: 'GE',
    answers: {
      civil_status: 'married',
      children: 1,
      children_custody: 'with_household',
      childcare: 'none',
      commune: 'Chêne-Bougeries',
      'income_sources:p1': ['salary'],
      'income_sources:p2': ['salary'],
      'work_commune:p1': 'Genève',
      'work_commune:p2': 'Genève',
      'residence:p1': 'swiss',
      special: ['legitimation_card'],
    },
    rough: [salary(82_000), salary(130_000, 'p2')],
  },
  {
    id: 'be-embassy-driver',
    story:
      'Ravi Muster, single, drives for an embassy in Bern and has a legitimation card from the FDFA.',
    canton: 'BE',
    answers: {
      civil_status: 'single',
      children: 0,
      commune: 'Bern',
      'income_sources:p1': ['salary'],
      'residence:p1': 'other',
      'taxed_at_source:p1': false,
    },
    rough: [salary(64_000)],
    neverAsk: NO_CHILD,
  },
  {
    id: 'ge-b-permit-single',
    story:
      'Emil Muster, B permit, single, one employer in Lancy, taxed at source, has never filed a Swiss tax return.',
    canton: 'GE',
    answers: {
      civil_status: 'single',
      children: 0,
      commune: 'Lancy',
      'income_sources:p1': ['salary'],
      'work_commune:p1': 'Lancy',
      'residence:p1': 'permit_other',
      'employer_in_switzerland:p1': true,
      'tou:p1': 'no',
    },
    rough: [salary(85_000)],
    neverAsk: NO_CHILD,
  },
  {
    id: 'ge-b-permit-high-salary',
    story: 'Fatou Specimen, B permit, engineer in Meyrin on 150,000 a year, taxed at source.',
    canton: 'GE',
    answers: {
      civil_status: 'single',
      children: 0,
      commune: 'Meyrin',
      'income_sources:p1': ['salary'],
      'work_commune:p1': 'Meyrin',
      'residence:p1': 'permit_other',
      'employer_in_switzerland:p1': true,
      'tou:p1': 'no',
    },
    rough: [salary(150_000)],
    neverAsk: NO_CHILD,
  },
  {
    id: 'ge-arrived-in-may',
    story: 'Goran Fictif moved from Spain to Carouge on 1 May with a B permit and a new job.',
    canton: 'GE',
    answers: {
      civil_status: 'single',
      children: 0,
      commune: 'Carouge',
      moved: 'from_abroad',
      'arrival_date:p1': '1.5.2026',
      'income_sources:p1': ['salary'],
      'work_commune:p1': 'Genève',
      'residence:p1': 'permit_other',
      'employer_in_switzerland:p1': true,
      'tou:p1': 'no',
    },
    rough: [salary(70_000)],
    neverAsk: NO_CHILD,
  },
  {
    id: 'ge-leaving-in-september',
    story: 'Hana Exemple, C permit, leaves Geneva for good on 30 September for a job in Canada.',
    canton: 'GE',
    answers: {
      civil_status: 'single',
      children: 0,
      commune: 'Genève',
      moved: 'leaving_switzerland',
      'departure_date:p1': '2026-09-30',
      'income_sources:p1': ['salary'],
      'work_commune:p1': 'Genève',
      'residence:p1': 'permit_c',
    },
    rough: [salary(72_000)],
    neverAsk: NO_CHILD,
  },
  {
    id: 'ge-researcher-l-permit',
    story:
      'Ines Modèle, postdoc at the university on an L permit, arrived on 1 March, has a fellowship paid as a salary.',
    canton: 'GE',
    answers: {
      civil_status: 'single',
      children: 0,
      commune: 'Genève',
      moved: 'from_abroad',
      'arrival_date:p1': '2026-03-01',
      'income_sources:p1': ['salary'],
      'work_commune:p1': 'Genève',
      'residence:p1': 'permit_other',
      'employer_in_switzerland:p1': true,
      'tou:p1': 'no',
    },
    rough: [salary(68_000)],
    neverAsk: NO_CHILD,
  },
  {
    id: 'ge-single-mother',
    story:
      'Jana Beispiel, divorced, works 60 % in Onex, one child with her, receives child support from the father.',
    canton: 'GE',
    answers: {
      civil_status: 'divorced',
      children: 1,
      children_custody: 'with_household',
      childcare: 'creche_or_daycare',
      commune: 'Onex',
      'income_sources:p1': ['salary', 'alimony'],
      'work_commune:p1': 'Onex',
    },
    rough: [salary(48_000)],
    papers: [{ kind: 'alimony_proof', person: 'p1', values: {} }],
  },
  {
    id: 'ge-separated-shared-custody',
    story:
      'Karim Fictif separated in April, has his two children every other week and pays 1,400 a month of child support.',
    canton: 'GE',
    answers: {
      civil_status: 'separated',
      children: 2,
      children_custody: 'shared',
      child_support: 'i_pay',
      childcare: 'none',
      commune: 'Thônex',
      'income_sources:p1': ['salary'],
      'work_commune:p1': 'Genève',
      payments: ['alimony_paid'],
    },
    rough: [salary(105_000)],
  },
  {
    id: 'ge-unmarried-parents',
    story:
      'Léa Specimen lives with her partner, unmarried, with their baby in Plan-les-Ouates. Both work; each files their own return.',
    canton: 'GE',
    answers: {
      civil_status: 'single',
      children: 1,
      children_custody: 'with_household',
      childcare: 'creche_or_daycare',
      commune: 'Plan-les-Ouates',
      'income_sources:p1': ['salary'],
      'work_commune:p1': 'Genève',
    },
    rough: [salary(76_000)],
  },
  {
    id: 'ge-student-side-job',
    story:
      'Milo Muster, 21, student, earned about 9,000 in a café next to his studies. Lives with his parents.',
    canton: 'GE',
    answers: {
      civil_status: 'single',
      children: 0,
      commune: 'Bernex',
      'income_sources:p1': ['salary'],
      'work_commune:p1': 'Genève',
    },
    rough: [salary(9_000)],
    neverAsk: NO_CHILD,
  },
  {
    id: 'ge-self-employed',
    story:
      'Nora Exemple, graphic designer working for herself from home in Genève, no salary, no pension fund.',
    canton: 'GE',
    answers: {
      civil_status: 'single',
      children: 0,
      commune: 'Genève',
      'income_sources:p1': ['self_employment'],
      'business_form:p1': 'sole_proprietor',
      'business_year:p1': 'calendar',
      'business_place:p1': 'home_commune',
      'business_method:p1': 'cash',
      'business_special:p1': [],
      'business_losses:p1': false,
      'pillar3a:p1': true,
    },
    rough: [{ key: 'plan.business_profit', value: 65_000 }],
    neverAsk: [...NO_JOB, ...NO_CHILD],
  },
  {
    id: 'ge-salary-and-side-business',
    story: 'Otto Fictif, employed at 80 % and paid as a freelance photographer on the side.',
    canton: 'GE',
    answers: {
      civil_status: 'single',
      children: 0,
      commune: 'Versoix',
      'income_sources:p1': ['salary', 'self_employment'],
      'work_commune:p1': 'Versoix',
      'business_form:p1': 'sole_proprietor',
      'business_year:p1': 'started',
      'business_place:p1': 'home_commune',
      'business_method:p1': 'cash',
      'business_special:p1': [],
      'business_losses:p1': false,
    },
    rough: [salary(64_000), { key: 'plan.business_profit', value: 8_000 }],
    neverAsk: NO_CHILD,
  },
  {
    id: 'ge-retired-alone',
    story: 'Paula Modèle, 71, retired, lives on her AVS and a small pension fund pension.',
    canton: 'GE',
    answers: {
      civil_status: 'widowed',
      children: 0,
      commune: 'Vernier',
      'income_sources:p1': ['pension'],
      'residence:p1': 'swiss',
    },
    rough: [pension(41_000)],
    neverAsk: [...NO_JOB, ...NO_CHILD, 'pillar3a'],
  },
  {
    id: 'ge-owner-flat',
    story:
      'Quentin and Rosa Beispiel own the flat they live in, in Meyrin, since 2017, with a mortgage.',
    canton: 'GE',
    answers: {
      civil_status: 'married',
      children: 0,
      commune: 'Meyrin',
      'income_sources:p1': ['salary'],
      'income_sources:p2': ['salary'],
      'work_commune:p1': 'Meyrin',
      'work_commune:p2': 'Genève',
      special: ['real_estate'],
      swiss_property: 'own_flat',
      swiss_property_owner: 'both',
      swiss_property_since: 2017,
      swiss_property_old: true,
      swiss_property_special: [],
      swiss_property_loan: true,
    },
    rough: [
      salary(110_000),
      salary(70_000, 'p2'),
      { key: 'plan.property_value', value: 700_000 },
      { key: 'plan.property_rental_value', value: 19_000 },
      { key: 'plan.mortgage_balance', value: 520_000 },
      { key: 'plan.mortgage_interest', value: 9_000 },
    ],
    neverAsk: NO_CHILD,
  },
  {
    id: 'ge-holiday-home-france',
    story: 'Sami Specimen, single, owns a small holiday flat in Annecy without a loan.',
    canton: 'GE',
    answers: {
      civil_status: 'single',
      children: 0,
      commune: 'Genève',
      'income_sources:p1': ['salary'],
      'work_commune:p1': 'Genève',
      special: ['property_abroad'],
      abroad_property: 'own_use',
      abroad_property_owner: 'p1',
      abroad_property_country: 'france',
      abroad_property_old: true,
      abroad_property_loan: false,
    },
    rough: [salary(92_000), { key: 'plan.abroad_value', value: '180000 EUR' }],
    neverAsk: NO_CHILD,
  },
  {
    id: 'ge-lump-sum-at-retirement',
    story:
      'Tilda Muster, 65, stopped working in June, took part of her pension fund as a lump sum and gets AVS since July.',
    canton: 'GE',
    answers: {
      civil_status: 'single',
      children: 0,
      commune: 'Genève',
      'income_sources:p1': ['salary', 'pension'],
      'work_commune:p1': 'Genève',
      special: ['pension_capital'],
      'pension_capital:p1': ['pillar2'],
    },
    rough: [salary(45_000), pension(24_000)],
    papers: [
      {
        kind: 'lpp_capital_attestation',
        person: 'p1',
        values: {
          'capital.amount': "200'000.00",
          'capital.date': '30.06.2026',
          'capital.reason': 'retirement',
        },
      },
    ],
    neverAsk: NO_CHILD,
  },
  {
    id: 'ge-asset-rich-no-income',
    story:
      'Ulf Exemple, 52, sold his company years ago and lives off his savings: no job, no pension, 1.8 million at the bank.',
    canton: 'GE',
    answers: {
      civil_status: 'single',
      children: 0,
      commune: 'Cologny',
      'income_sources:p1': [],
      banks: 1,
    },
    papers: [
      {
        kind: 'bank_attestation',
        person: 'p1',
        values: { 'bank.balance': "1'800'000.00", 'bank.interest_gross': "12'000.00" },
      },
    ],
    neverAsk: [...NO_JOB, ...NO_CHILD, 'residence', 'taxed_at_source', 'pillar3a'],
  },
  {
    id: 'ge-works-in-lausanne',
    story: 'Vera Fictif lives in Versoix and commutes to one job in Lausanne and one in Genève.',
    canton: 'GE',
    answers: {
      civil_status: 'single',
      children: 0,
      commune: 'Versoix',
      'income_sources:p1': ['salary'],
      'employers:p1': 2,
      'work_commune:p1': 'outside_geneva',
    },
    rough: [salary(78_000)],
    neverAsk: NO_CHILD,
  },
  {
    id: 'ge-one-salary-couple',
    story:
      'Wim and Xenia Modèle, married, no children; he works, she stays at home and has no income.',
    canton: 'GE',
    answers: {
      civil_status: 'married',
      children: 0,
      commune: 'Lancy',
      'income_sources:p1': ['salary'],
      'income_sources:p2': [],
      'work_commune:p1': 'Genève',
    },
    rough: [salary(94_000)],
    neverAsk: [...NO_CHILD, 'employers:p2', 'commute:p2', 'pillar3a:p2'],
  },

  // --- Geneva, 2025 (filed late, or checked) ------------------------------------------------------
  {
    id: 'ge-2025-late-filer',
    story: 'Yann Beispiel has not filed 2025 yet. Swiss, single, one job in Carouge.',
    canton: 'GE',
    year: 2025,
    answers: {
      civil_status: 'single',
      children: 0,
      commune: 'Carouge',
      'income_sources:p1': ['salary'],
      'work_commune:p1': 'Carouge',
      'pillar3a:p1': true,
    },
    rough: [salary(88_000)],
    papers: [
      {
        kind: 'salary_certificate',
        person: 'p1',
        values: {
          'salary.gross': "88'000.00",
          'salary.social_contributions': "5'632.00",
          'salary.lpp_ordinary': "4'800.00",
          'salary.net': "77'568.00",
        },
      },
      { kind: 'pillar3a_attestation', person: 'p1', values: { 'pillar3a.paid': "7'258.00" } },
    ],
    neverAsk: NO_CHILD,
  },
  {
    id: 'ge-2025-already-in-tou',
    story:
      'Zoé and Anton Specimen, both B permits, taxed ordinarily (TOU) since 2023, one child, preparing 2025.',
    canton: 'GE',
    year: 2025,
    answers: {
      civil_status: 'married',
      children: 1,
      children_custody: 'with_household',
      childcare: 'none',
      commune: 'Meyrin',
      'income_sources:p1': ['salary'],
      'income_sources:p2': ['salary'],
      'work_commune:p1': 'Meyrin',
      'work_commune:p2': 'Genève',
      'residence:p1': 'permit_other',
      'residence:p2': 'permit_other',
      'employer_in_switzerland:p1': true,
      'employer_in_switzerland:p2': true,
      'tou:p1': 'already',
      'tou:p2': 'already',
    },
    papers: [
      {
        kind: 'salary_certificate',
        person: 'p1',
        values: {
          'salary.gross': "96'000.00",
          'salary.social_contributions': "6'144.00",
          'salary.net': "84'000.00",
          'salary.source_tax': "9'900.00",
        },
      },
      {
        kind: 'salary_certificate',
        person: 'p2',
        values: {
          'salary.gross': "52'000.00",
          'salary.social_contributions': "3'328.00",
          'salary.net': "46'500.00",
          'salary.source_tax': "3'100.00",
        },
      },
    ],
  },
  {
    id: 'ge-2025-unemployed-half-year',
    story: 'Bela Muster lost his job in June 2025 and had unemployment benefits until December.',
    canton: 'GE',
    year: 2025,
    answers: {
      civil_status: 'single',
      children: 0,
      commune: 'Genève',
      'income_sources:p1': ['salary', 'replacement_income'],
      'work_commune:p1': 'Genève',
    },
    papers: [
      {
        kind: 'salary_certificate',
        person: 'p1',
        values: {
          'salary.gross': "42'000.00",
          'salary.social_contributions': "2'688.00",
          'salary.net': "37'000.00",
        },
      },
      {
        kind: 'replacement_income_certificate',
        person: 'p1',
        values: { 'replacement.amount': "26'500.00", 'replacement.type': 'unemployment' },
      },
    ],
    neverAsk: NO_CHILD,
  },

  // --- Zurich -------------------------------------------------------------------------------------
  {
    id: 'zh-owner-house',
    story:
      'Marta and Jonas Beispiel own the house they live in, in Wädenswil, built in 1994, with a mortgage. The commune’s new valuation hasn’t come yet.',
    canton: 'ZH',
    answers: {
      civil_status: 'married',
      children: 0,
      commune: 'Wädenswil',
      'income_sources:p1': ['salary'],
      'income_sources:p2': ['salary'],
      special: ['real_estate'],
      swiss_property: 'own_house',
      swiss_property_owner: 'both',
      swiss_property_built: 1994,
      swiss_property_special: [],
      swiss_property_loan: true,
    },
    rough: [
      salary(105_000),
      salary(50_000, 'p2'),
      { key: 'plan.property_value', value: 900_000 },
      { key: 'plan.property_rental_value', value: 21_000 },
      { key: 'plan.mortgage_balance', value: 560_000 },
      { key: 'plan.mortgage_interest', value: 9_800 },
    ],
    neverAsk: NO_CHILD,
  },
  {
    id: 'zh-arrived-from-abroad',
    story:
      'Carla Exemple moved from Argentina to Zürich in April with a B permit; it is her first year in Switzerland.',
    canton: 'ZH',
    answers: {
      civil_status: 'single',
      children: 0,
      commune: 'Zürich',
      moved: 'from_abroad',
      'arrival_date:p1': '2026-04-01',
      'income_sources:p1': ['salary'],
      'residence:p1': 'permit_other',
    },
    rough: [salary(90_000)],
    neverAsk: NO_CHILD,
  },
  {
    id: 'zh-b-permit-full-year',
    story:
      'Dario Modèle, B permit, in Winterthur since 2022, one job, taxed at source all year, wants money back.',
    canton: 'ZH',
    answers: {
      civil_status: 'single',
      children: 0,
      commune: 'Winterthur',
      'income_sources:p1': ['salary'],
      'residence:p1': 'permit_other',
      'pillar3a:p1': true,
    },
    rough: [salary(95_000), { key: 'plan.pillar3a_paid', value: 3_000 }],
    neverAsk: NO_CHILD,
  },
  {
    id: 'zh-two-incomes-crypto',
    story:
      'Elif and Finn Beispiel, married, no children, two good salaries, foreign shares at an online broker and some bitcoin.',
    canton: 'ZH',
    answers: {
      civil_status: 'married',
      children: 0,
      commune: 'Zürich',
      'income_sources:p1': ['salary'],
      'income_sources:p2': ['salary'],
      'residence:p1': 'permit_c',
      'residence:p2': 'swiss',
      banks: 3,
      crypto: true,
      'pillar3a:p1': true,
      'pillar3a:p2': true,
    },
    rough: [salary(145_000), salary(118_000, 'p2')],
    papers: [
      { kind: 'crypto_statement', person: 'p1', values: { 'crypto.value_chf': "48'000.00" } },
    ],
    neverAsk: NO_CHILD,
  },
  {
    id: 'zh-student-side-job',
    story: 'Gia Fictif, 23, studies in Zürich and earned 11,000 tutoring.',
    canton: 'ZH',
    answers: {
      civil_status: 'single',
      children: 0,
      commune: 'Zürich',
      'income_sources:p1': ['salary'],
    },
    rough: [salary(11_000)],
    neverAsk: NO_CHILD,
  },
  {
    id: 'zh-apprentice',
    story:
      'Hugo Specimen, 18, apprentice electrician in Uster, Roman Catholic, files for the first time and answers in German.',
    canton: 'ZH',
    answers: {
      canton: { says: 'Zürich', means: 'ZH' },
      civil_status: { says: 'ledig', means: 'single' },
      children: { says: 'keine', means: 0 },
      commune: { says: 'Uster', means: '198-1' },
      'church:p1': { says: 'katholisch', means: 'catholic' },
      'income_sources:p1': { says: 'Lohn', means: ['salary'] },
      'residence:p1': { says: 'Schweizer', means: 'swiss' },
      'pillar3a:p1': { says: 'nein', means: false },
      'commute:p1': { says: 'mit dem Zug', means: 'public_transport' },
    },
    rough: [salary(14_500)],
    neverAsk: NO_CHILD,
  },
  {
    id: 'zh-divorced-pays-alimony',
    story:
      'Igor Muster, divorced since 2023, pays 2,500 a month for his former wife and their child, who lives with her.',
    canton: 'ZH',
    answers: {
      civil_status: 'divorced',
      children: 1,
      children_custody: 'elsewhere',
      childcare: 'none',
      commune: 'Dübendorf',
      'income_sources:p1': ['salary'],
      payments: ['alimony_paid'],
    },
    rough: [salary(128_000)],
    papers: [{ kind: 'alimony_proof', person: 'p1', values: {} }],
  },
  {
    id: 'zh-moved-from-geneva',
    story:
      'Jo Modèle moved from Genève to Zürich on 1 September for a new job; Swiss, single, two employers.',
    canton: 'ZH',
    answers: {
      civil_status: 'single',
      children: 0,
      commune: 'Zürich',
      moved: 'from_other_canton',
      'income_sources:p1': ['salary'],
      'employers:p1': 2,
    },
    rough: [salary(102_000)],
    neverAsk: NO_CHILD,
  },
  {
    id: 'zh-registered-partners',
    story:
      'Kim and Lou Beispiel, registered partners, one child in after-school care, both working part-time.',
    canton: 'ZH',
    answers: {
      civil_status: 'registered_partnership',
      children: 1,
      children_custody: 'with_household',
      childcare: 'creche_or_daycare',
      commune: 'Winterthur',
      'income_sources:p1': ['salary'],
      'income_sources:p2': ['salary'],
      'church:p1': 'reformed',
    },
    rough: [salary(62_000), salary(58_000, 'p2')],
  },
  {
    id: 'zh-retired-couple',
    story: 'Mara and Nils Fictif, both retired, AHV and pension fund, living in Uster, part 1.',
    canton: 'ZH',
    answers: {
      civil_status: 'married',
      children: 0,
      commune: { says: 'Uster', means: '198-1' },
      'income_sources:p1': ['pension'],
      'income_sources:p2': ['pension'],
      'residence:p1': 'swiss',
      'church:p1': 'reformed',
      'church:p2': 'reformed',
    },
    rough: [pension(52_000), pension(24_000, 'p2')],
    neverAsk: [...NO_JOB, ...NO_CHILD, 'pillar3a'],
  },
  {
    id: 'zh-vague-newcomer',
    story:
      'Pia Exemple answers in half sentences: she is "together with someone", works "in the city" and is not sure which permit she has.',
    canton: 'ZH',
    answers: {
      civil_status: { says: 'together with someone', means: 'single' },
      children: { says: 'none yet', means: 0 },
      commune: { says: 'the city', means: 'Zürich' },
      moved: { says: 'nope', means: 'no' },
      'church:p1': SKIP,
      'income_sources:p1': { says: 'my job', means: ['salary'] },
      'employers:p1': { says: 'one', means: 1 },
      'residence:p1': SKIP,
      'commute:p1': { says: 'tram', means: 'public_transport' },
      'commute_transit_cost:p1': { says: 'about 800', means: 800 },
      banks: { says: 'a couple', means: 2 },
    },
    rough: [salary(83_000)],
    neverAsk: NO_CHILD,
  },

  // --- Bern ---------------------------------------------------------------------------------------
  {
    id: 'be-owner-flat',
    story:
      'Rahel and Urs Muster own the flat they live in, in Köniz, built in 2019, with a mortgage. The Mietwertblatt is still to find.',
    canton: 'BE',
    answers: {
      civil_status: 'married',
      children: 0,
      commune: 'Köniz',
      'income_sources:p1': ['salary'],
      'income_sources:p2': ['salary'],
      'church:p1': 'none',
      'church:p2': 'reformed',
      special: ['real_estate'],
      swiss_property: 'own_flat',
      swiss_property_owner: 'both',
      swiss_property_built: 2019,
      swiss_property_special: [],
      swiss_property_loan: true,
    },
    rough: [
      salary(98_000),
      salary(62_000, 'p2'),
      { key: 'plan.property_value', value: 510_000 },
      { key: 'plan.property_rental_value', value: 15_000 },
      { key: 'plan.property_rental_value_federal', value: 19_000 },
      { key: 'plan.mortgage_balance', value: 480_000 },
      { key: 'plan.mortgage_interest', value: 8_100 },
    ],
    neverAsk: NO_CHILD,
  },
  {
    id: 'be-part-time-teacher',
    story: 'Rahel Specimen teaches at 70 % in Köniz, single, own flat, reformed.',
    canton: 'BE',
    answers: {
      civil_status: 'single',
      children: 0,
      own_household: true,
      commune: 'Köniz',
      'income_sources:p1': ['salary'],
      'church:p1': 'reformed',
      'pillar3a:p1': true,
    },
    rough: [salary(71_000)],
    neverAsk: NO_CHILD,
  },
  {
    id: 'be-disability-pension',
    story:
      'Sven Muster, 44, lives on a disability pension in Thun and pays about 9,000 of care and medicine himself.',
    canton: 'BE',
    answers: {
      civil_status: 'single',
      children: 0,
      own_household: true,
      commune: 'Thun',
      'income_sources:p1': ['pension'],
      'residence:p1': 'swiss',
      payments: ['medical_costs'],
    },
    rough: [pension(33_000)],
    papers: [{ kind: 'medical_invoice', person: 'p1', values: { 'medical.costs': "9'000.00" } }],
    neverAsk: [...NO_JOB, ...NO_CHILD, 'pillar3a'],
  },
  {
    id: 'be-side-business',
    story:
      'Tanja Modèle, nurse in Bern, sells ceramics at markets on the side for a few thousand francs a year.',
    canton: 'BE',
    answers: {
      civil_status: 'single',
      children: 0,
      own_household: true,
      commune: 'Bern',
      'income_sources:p1': ['salary', 'self_employment'],
      'business_form:p1': 'sole_proprietor',
      'business_year:p1': 'calendar',
      'business_place:p1': 'home_commune',
      'business_special:p1': [],
      'business_losses:p1': false,
    },
    rough: [salary(79_000), { key: 'plan.business_profit', person: 'p1', value: 4_000 }],
    neverAsk: NO_CHILD,
  },
  {
    id: 'be-family-biel-french',
    story:
      'Ugo and Vanda Beispiel, French-speaking family in Biel/Bienne with three children, one salary and a half.',
    canton: 'BE',
    answers: {
      civil_status: 'married',
      children: 3,
      children_custody: 'with_household',
      childcare: 'creche_or_daycare',
      'child_care:child1': 0,
      'child_care:child2': 6_000,
      'child_care:child3': 8_000,
      education: false,
      commune: { says: 'Bienne', means: 'Biel/Bienne' },
      'income_sources:p1': ['salary'],
      'income_sources:p2': ['salary'],
      'church:p1': 'catholic',
      'church:p2': 'none',
    },
    rough: [salary(88_000), salary(39_000, 'p2')],
  },

  // --- Vaud ---------------------------------------------------------------------------------------
  {
    id: 'vd-phd-student',
    story:
      'Wanda Fictif, doctoral assistant in Lausanne on a B permit, taxed at source, 54,000 a year.',
    canton: 'VD',
    answers: {
      civil_status: 'single',
      children: 0,
      commune: 'Lausanne',
      'income_sources:p1': ['salary'],
      'residence:p1': 'permit_other',
      rent: 13_200,
    },
    rough: [salary(54_000)],
    neverAsk: NO_CHILD,
  },
  {
    id: 'vd-four-children',
    story: 'Xavier and Yara Exemple, married, four children, one salary, renting in Yverdon.',
    canton: 'VD',
    answers: {
      civil_status: 'married',
      children: 4,
      children_custody: 'with_household',
      childcare: 'none',
      commune: { says: 'Yverdon', means: 'Yverdon-les-Bains' },
      'income_sources:p1': ['salary'],
      'income_sources:p2': [],
      rent: 21_600,
    },
    rough: [salary(86_000)],
    neverAsk: ['employers:p2', 'commute:p2', 'pillar3a:p2'],
  },
  {
    id: 'vd-widow-still-working',
    story:
      'Zita Muster, 60, widowed in 2024, works 50 % in Nyon and gets a survivor’s pension, tenant.',
    canton: 'VD',
    answers: {
      civil_status: 'widowed',
      children: 0,
      commune: 'Nyon',
      'income_sources:p1': ['salary', 'pension'],
      rent: 19_000,
    },
    rough: [salary(44_000), pension(21_000)],
    neverAsk: NO_CHILD,
  },
  {
    id: 'vd-owner',
    story:
      'Abel Specimen owns the house he lives in, in Morges, built in 1972, with a mortgage. He has no papers yet.',
    canton: 'VD',
    answers: {
      civil_status: 'single',
      children: 0,
      commune: 'Morges',
      'income_sources:p1': ['salary'],
      special: ['real_estate'],
      swiss_property: 'own_house',
      swiss_property_owner: 'p1',
      swiss_property_built: 1972,
      swiss_property_special: [],
      swiss_property_loan: true,
      home_surface: 128,
      home_type: 'detached',
      home_renovated: 'no',
    },
    rough: [
      salary(115_000),
      { key: 'plan.property_value', value: 720_000 },
      { key: 'plan.mortgage_balance', value: 430_000 },
      { key: 'plan.mortgage_interest', value: 7_200 },
    ],
    // The rent is asked of tenants only.
    neverAsk: [...NO_CHILD, 'rent'],
  },

  // --- Basel-Stadt and Basel-Landschaft -----------------------------------------------------------
  {
    id: 'bs-mixed-couple',
    story:
      'Bao (B permit) and Celia (Swiss) Beispiel, married, both in pharma in Basel; one is a church member.',
    canton: 'BS',
    answers: {
      civil_status: 'married',
      children: 0,
      commune: 'Basel',
      'church:p1': false,
      'church:p2': true,
      'income_sources:p1': ['salary'],
      'income_sources:p2': ['salary'],
      'residence:p1': 'permit_other',
      'residence:p2': 'swiss',
    },
    rough: [salary(132_000), salary(98_000, 'p2')],
    neverAsk: NO_CHILD,
  },
  {
    id: 'bs-retired-single',
    story: 'Dieter Modèle, 78, retired in Riehen, AHV and a pension, gave 3,000 to charity.',
    canton: 'BS',
    answers: {
      civil_status: 'divorced',
      'reference_age:p1': true,
      children: 0,
      commune: 'Riehen',
      'church:p1': true,
      'income_sources:p1': ['pension'],
      'residence:p1': 'swiss',
      payments: ['donations'],
    },
    rough: [pension(58_000)],
    papers: [{ kind: 'donation_receipt', person: 'p1', values: { 'donation.amount': "3'000.00" } }],
    neverAsk: [...NO_JOB, ...NO_CHILD, 'pillar3a'],
  },
  {
    id: 'bs-unmarried-parents',
    story: 'Esra Fictif lives in Basel with her partner and their daughter, not married.',
    canton: 'BS',
    answers: {
      civil_status: 'single',
      'reference_age:p1': false,
      children: 1,
      children_custody: 'with_household',
      childcare: 'creche_or_daycare',
      cohabiting: true,
      'child_age:child1': 10,
      commune: 'Basel',
      'church:p1': false,
      'income_sources:p1': ['salary'],
    },
    rough: [salary(74_000)],
  },
  {
    id: 'bl-unemployed-half-year',
    story:
      'Fabio Muster lost his job in Liestal in May and has had unemployment benefits since; married, his wife works.',
    canton: 'BL',
    answers: {
      civil_status: 'married',
      children: 0,
      commune: 'Liestal',
      'income_sources:p1': ['salary', 'replacement_income'],
      'income_sources:p2': ['salary'],
      'church:p2': 'reformed',
    },
    rough: [salary(34_000), benefits(38_000), salary(66_000, 'p2')],
    neverAsk: NO_CHILD,
  },
  {
    id: 'bl-inheritance',
    story:
      'Greta Exemple, single, inherited 60,000 from an aunt this year, otherwise a plain salary in Allschwil.',
    canton: 'BL',
    answers: {
      civil_status: 'single',
      children: 0,
      commune: 'Allschwil',
      'income_sources:p1': ['salary'],
      special: ['inheritance_or_gift'],
    },
    rough: [salary(81_000)],
    neverAsk: NO_CHILD,
  },

  // --- Fribourg -----------------------------------------------------------------------------------
  {
    id: 'fr-apprentice',
    story: 'Hanna Specimen, 17, apprentice in Bulle, lives with her parents, earned 10,000.',
    canton: 'FR',
    answers: {
      civil_status: 'single',
      children: 0,
      commune: 'Bulle',
      'income_sources:p1': ['salary'],
      'church:p1': 'catholic',
      life_insurance: 0,
      health_subsidy: 0,
    },
    rough: [salary(10_000)],
    neverAsk: NO_CHILD,
  },
  {
    id: 'fr-moved-within',
    story: 'Ivo Beispiel moved from Bulle to Fribourg in August, both in the canton.',
    canton: 'FR',
    answers: {
      civil_status: 'single',
      children: 0,
      commune: 'Fribourg',
      moved: 'within_fr',
      'income_sources:p1': ['salary'],
    },
    rough: [salary(77_000)],
    neverAsk: NO_CHILD,
  },
  {
    id: 'fr-family-subsidy',
    story:
      'Jule and Kosta Modèle, two children, modest incomes, get a health premium subsidy of 4,200.',
    canton: 'FR',
    answers: {
      civil_status: 'married',
      children: 2,
      children_custody: 'with_household',
      'child_age:child1': 15,
      'child_age:child2': 9,
      childcare: 'none',
      commune: 'Düdingen',
      'income_sources:p1': ['salary'],
      'income_sources:p2': ['salary'],
      health_subsidy: 4_200,
      life_insurance: 0,
    },
    rough: [salary(52_000), salary(18_000, 'p2')],
  },

  // --- Jura ---------------------------------------------------------------------------------------
  {
    id: 'ju-family-part-time',
    story:
      'Ayla and Loris Fictif, 4 and 15, Loris at 60 %, a day nanny for the younger, in Delémont.',
    canton: 'JU',
    answers: {
      civil_status: 'married',
      children: 2,
      children_custody: 'with_household',
      'child_age:child1': 15,
      'child_age:child2': 4,
      childcare: 'creche_or_daycare',
      'child_care:child2': 6_500,
      commune: 'Delémont',
      'church:p1': 'none',
      'church:p2': 'none',
      'income_sources:p1': ['salary'],
      'income_sources:p2': ['salary'],
      'work_rate:p1': 100,
      'work_rate:p2': 60,
    },
    rough: [salary(78_000), salary(39_000, 'p2')],
  },
  {
    id: 'ju-retired-moutier',
    story: 'Odile Exemple, 71, lives alone in Moutier on her AVS and a pension.',
    canton: 'JU',
    answers: {
      civil_status: 'widowed',
      children: 0,
      commune: 'Moutier',
      'church:p1': 'reformed',
      'income_sources:p1': ['pension'],
    },
    rough: [pension(46_000)],
    neverAsk: [...NO_JOB, ...NO_CHILD],
  },

  // --- Neuchâtel ----------------------------------------------------------------------------------
  {
    id: 'ne-family-creche',
    story: 'Lou and Sami Beispiel, 2 and 6, two salaries, a crèche for the younger, in Le Locle.',
    canton: 'NE',
    answers: {
      civil_status: 'married',
      children: 2,
      children_custody: 'with_household',
      'child_age:child1': 6,
      'child_age:child2': 2,
      childcare: 'creche_or_daycare',
      'child_care:child1': 0,
      'child_care:child2': 11_000,
      commune: 'Le Locle',
      'income_sources:p1': ['salary'],
      'income_sources:p2': ['salary'],
    },
    rough: [salary(74_000), salary(41_000, 'p2')],
  },
  {
    id: 'ne-moved-within',
    story: 'Mika Modèle moved from Boudry to Neuchâtel in May, both in the canton.',
    canton: 'NE',
    answers: {
      civil_status: 'single',
      children: 0,
      commune: 'Neuchâtel',
      moved: 'within_ne',
      'income_sources:p1': ['salary'],
    },
    rough: [salary(69_000)],
    neverAsk: NO_CHILD,
  },

  // --- Ticino -------------------------------------------------------------------------------------
  {
    id: 'ti-sick-pay',
    story:
      'Livia Fictif worked in Lugano until July, then was off sick and paid by the insurance until December.',
    canton: 'TI',
    answers: {
      civil_status: 'single',
      children: 0,
      commune: 'Lugano',
      'income_sources:p1': ['salary', 'replacement_income'],
      'work_rate:p1': 100,
      'full_year:p1': false,
      'months_worked:p1': 7,
      payments: ['medical_costs'],
    },
    rough: [salary(41_000), benefits(26_000)],
    papers: [{ kind: 'medical_invoice', person: 'p1', values: { 'medical.costs': "2'800.00" } }],
    neverAsk: NO_CHILD,
  },
  {
    id: 'ti-widowed-this-year',
    story: 'Mino Muster lost his wife in June. He is retired, she had a small pension too.',
    canton: 'TI',
    answers: {
      civil_status: 'widowed',
      status_change: true,
      children: 0,
      commune: 'Bellinzona',
      'income_sources:p1': ['pension'],
      'residence:p1': 'swiss',
    },
    rough: [pension(39_000)],
    neverAsk: [...NO_JOB, ...NO_CHILD, 'pillar3a'],
  },
  {
    id: 'ti-retired-couple',
    story: 'Nives and Orso Exemple, retired in Locarno, both with AVS, he with a pension fund.',
    canton: 'TI',
    answers: {
      civil_status: 'married',
      children: 0,
      commune: 'Locarno',
      'income_sources:p1': ['pension'],
      'income_sources:p2': ['pension'],
      'residence:p1': 'swiss',
    },
    rough: [pension(47_000), pension(22_000, 'p2')],
    neverAsk: [...NO_JOB, ...NO_CHILD, 'pillar3a'],
  },

  // --- Lucerne ------------------------------------------------------------------------------------
  {
    id: 'lu-family-two-churches',
    story:
      'Placide and Quirina Specimen, Luzern, two children, he Catholic, she Reformed, both employed.',
    canton: 'LU',
    answers: {
      civil_status: 'married',
      children: 2,
      children_custody: 'with_household',
      'child_lives_with_you:child1': true,
      'child_lives_with_you:child2': true,
      'child_under14:child1': true,
      'child_under14:child2': true,
      childcare: 'none',
      commune: 'Luzern',
      'church:p1': 'catholic',
      'church:p2': 'reformed',
      'child_church:child1': 'catholic',
      'child_church:child2': 'catholic',
      'income_sources:p1': ['salary'],
      'income_sources:p2': ['salary'],
    },
    rough: [salary(93_000), salary(41_000, 'p2')],
  },
  {
    id: 'lu-shared-custody-unsure',
    story:
      'Rune Beispiel, separated, shares custody of one child half and half without child support and does not know who earns more.',
    canton: 'LU',
    answers: {
      civil_status: 'separated',
      children: 1,
      children_custody: 'shared',
      child_support: 'none_unsure',
      family_tariff: SKIP,
      'child_lives_with_you:child1': true,
      'child_under14:child1': true,
      childcare: 'none',
      commune: 'Kriens',
      'child_church:child1': 'none',
      'income_sources:p1': ['salary'],
    },
    rough: [salary(84_000)],
  },

  // --- Aargau -------------------------------------------------------------------------------------
  {
    id: 'ag-commuter-by-car',
    story:
      'Selma Modèle lives in Baden, drives 38 km to a night-shift job no train serves, and has a second employer.',
    canton: 'AG',
    answers: {
      civil_status: 'single',
      children: 0,
      commune: 'Baden',
      'income_sources:p1': ['salary'],
      'employers:p1': 2,
      'commute:p1': 'car',
      'commute_transit_usable:p1': 'no',
      'commute_distance:p1': 38,
      'commute_drive_days:p1': 210,
      'meal_days:p1': 210,
    },
    rough: [salary(80_000)],
    neverAsk: NO_CHILD,
  },
  {
    id: 'ag-one-earner-three-children',
    story: 'Timo and Una Fictif, three children, one salary, in Aarau.',
    canton: 'AG',
    answers: {
      civil_status: 'married',
      children: 3,
      children_custody: 'with_household',
      'child_age:child1': 15,
      'child_age:child2': 11,
      'child_age:child3': 8,
      childcare: 'none',
      commune: 'Aarau',
      'income_sources:p1': ['salary'],
      'income_sources:p2': [],
    },
    rough: [salary(97_000)],
    neverAsk: ['employers:p2', 'commute:p2', 'pillar3a:p2'],
  },
  {
    id: 'ag-lump-sum',
    story: 'Valerio Muster, 64, took his pillar 3a out this year and still works in Wettingen.',
    canton: 'AG',
    answers: {
      civil_status: 'single',
      children: 0,
      commune: 'Wettingen',
      'income_sources:p1': ['salary'],
      special: ['pension_capital'],
      'pension_capital:p1': ['pillar3a'],
    },
    rough: [salary(99_000)],
    papers: [
      {
        kind: 'pillar3a_capital_attestation',
        person: 'p1',
        values: {
          'capital.amount': "115'000.00",
          'capital.date': '30.06.2026',
          'capital.reason': 'retirement',
        },
      },
    ],
    neverAsk: NO_CHILD,
  },

  // --- Valais -------------------------------------------------------------------------------------
  {
    id: 'vs-unmarried-parents',
    story:
      'Dora Fictif lives in Naters with her partner, unmarried, and their daughter of 5; she has a job and pays a crèche.',
    canton: 'VS',
    answers: {
      civil_status: 'single',
      living: 'partner',
      children: 1,
      children_custody: 'with_household',
      child_support: 'none',
      'child_age:child1': 5,
      childcare: 'creche_or_daycare',
      'child_care:child1': 7_000,
      own_childcare: false,
      commune: 'Naters',
      'income_sources:p1': ['salary'],
    },
    rough: [salary(72_000)],
  },
  {
    id: 'vs-retired-couple',
    story:
      'Emil and Flora Beispiel, retired in Savièse, both Catholic, both past the reference age, he with a pension fund.',
    canton: 'VS',
    answers: {
      civil_status: 'married',
      children: 0,
      commune: 'Savièse',
      'church:p1': 'catholic',
      'church:p2': 'catholic',
      'income_sources:p1': ['pension'],
      'income_sources:p2': ['pension'],
      'residence:p1': 'swiss',
      'avs_age:p1': true,
      'avs_age:p2': true,
    },
    rough: [pension(52_000), pension(21_000, 'p2')],
    neverAsk: [...NO_JOB, ...NO_CHILD, 'pillar3a', 'living'],
  },
  {
    id: 'vs-lump-sum-moved',
    story:
      'Gion Muster, 65, moved from Sierre to Monthey in the autumn, after he took his pension fund out.',
    canton: 'VS',
    answers: {
      civil_status: 'single',
      living: 'alone',
      children: 0,
      commune: 'Monthey',
      moved: 'within_vs',
      'income_sources:p1': ['salary'],
      special: ['pension_capital'],
      'pension_capital:p1': ['pillar2'],
      'capital_age:p1': 65,
      'capital_column:p1': 'men',
    },
    rough: [salary(68_000)],
    papers: [
      {
        kind: 'lpp_capital_attestation',
        person: 'p1',
        values: {
          'capital.amount': "240'000.00",
          'capital.date': '31.05.2026',
          'capital.reason': 'retirement',
        },
      },
    ],
    neverAsk: NO_CHILD,
  },

  // --- Solothurn ----------------------------------------------------------------------------------
  {
    id: 'so-two-churches',
    story:
      'Hanno and Ilka Muster, Olten, he Catholic, she Reformed, a Catholic boy of 9 in after-school care and a girl of 17; two jobs.',
    canton: 'SO',
    answers: {
      civil_status: 'married',
      children: 2,
      children_custody: 'with_household',
      'child_age:child1': 9,
      'child_age:child2': 17,
      childcare: 'creche_or_daycare',
      'child_care:child1': 4_200,
      commune: 'Olten',
      'church:p1': 'catholic',
      'church:p2': 'reformed',
      'child_church:child1': 'catholic',
      'income_sources:p1': ['salary'],
      'income_sources:p2': ['salary'],
    },
    rough: [salary(94_000), salary(46_000, 'p2')],
    neverAsk: ['main_upkeep', 'widowed_recent', 'child_church:child2'],
  },
  {
    id: 'so-widowed-modest-pension',
    story:
      'Klara Beispiel, 79, widowed last year, lives in Balsthal on her AHV pension and a small pension from the pension fund; Reformed.',
    canton: 'SO',
    answers: {
      civil_status: 'widowed',
      widowed_recent: true,
      children: 0,
      commune: 'Balsthal',
      'church:p1': 'reformed',
      'income_sources:p1': ['pension'],
      'residence:p1': 'swiss',
    },
    rough: [pension(31_000)],
    neverAsk: [...NO_JOB, ...NO_CHILD, 'pillar3a', 'main_upkeep'],
  },

  // --- Thurgau ------------------------------------------------------------------------------------
  {
    id: 'tg-family-shared-costs',
    story:
      'Hedi and Ivo Beispiel, Weinfelden, both working, a boy of 6 in after-school care and a girl of 16 in an apprenticeship.',
    canton: 'TG',
    answers: {
      civil_status: 'married',
      children: 2,
      children_custody: 'with_household',
      'child_age:child1': 6,
      'child_age:child2': 16,
      'child_band:child2': 'minor_training',
      childcare: 'creche_or_daycare',
      'child_care:child1': 6_000,
      commune: 'Weinfelden',
      'church:p1': 'reformed',
      'church:p2': 'none',
      'income_sources:p1': ['salary'],
      'income_sources:p2': ['salary'],
    },
    rough: [salary(92_000), salary(41_000, 'p2')],
    neverAsk: ['old_age', 'shared_children'],
  },
  {
    id: 'tg-pensioner-moved-commune',
    story:
      'Jutta Muster, 72, widowed, moved from Arbon to Kreuzlingen in the spring; she lives on her AHV and a pension.',
    canton: 'TG',
    answers: {
      civil_status: 'widowed',
      children: 0,
      commune: 'Kreuzlingen',
      moved: 'within_tg',
      'church:p1': 'catholic',
      'income_sources:p1': ['pension'],
      'residence:p1': 'swiss',
    },
    rough: [pension(46_000)],
    neverAsk: [...NO_JOB, ...NO_CHILD, 'pillar3a', 'old_age'],
  },

  // --- St. Gallen ---------------------------------------------------------------------------------
  {
    id: 'sg-jewish-community',
    story: 'Wera Exemple, single, member of the Jewish community in St. Gallen.',
    canton: 'SG',
    answers: {
      civil_status: 'single',
      children: 0,
      commune: 'St. Gallen',
      'church:p1': 'jewish',
      'income_sources:p1': ['salary'],
    },
    rough: [salary(87_000)],
    neverAsk: NO_CHILD,
  },
  {
    id: 'sg-parents-of-a-student',
    story:
      'Xeno and Yelda Specimen, Rapperswil-Jona, a 20-year-old at university and a 15-year-old at school.',
    canton: 'SG',
    answers: {
      civil_status: 'married',
      children: 2,
      children_custody: 'with_household',
      'child_age:child1': 19,
      'child_age:child2': 16,
      'child_education:child1': 7_500,
      'child_education:child2': 0,
      'child_scholarships:child1': 0,
      childcare: 'none',
      commune: { says: 'Rapperswil', means: 'Rapperswil-Jona' },
      'income_sources:p1': ['salary'],
      'income_sources:p2': ['salary'],
    },
    rough: [salary(103_000), salary(47_000, 'p2')],
  },
  {
    id: 'sg-low-income',
    story: 'Zeno Beispiel, single, worked a few months in a kitchen in Wil, 16,000 in all.',
    canton: 'SG',
    answers: {
      civil_status: 'single',
      children: 0,
      commune: { says: 'Wil', means: 'Wil' },
      'income_sources:p1': ['salary'],
    },
    rough: [salary(16_000)],
    neverAsk: NO_CHILD,
  },

  // --- Zug ----------------------------------------------------------------------------------------
  {
    id: 'zg-high-earner-crypto',
    story:
      'Ada Fictif, single, 380,000 a year at a fund in Zug, 600,000 in crypto, rents, wants to buy into her pension fund.',
    canton: 'ZG',
    answers: {
      civil_status: 'single',
      children: 0,
      commune: 'Zug',
      rent: 42_000,
      'income_sources:p1': ['salary'],
      'pillar3a:p1': true,
      crypto: true,
    },
    rough: [
      salary(380_000),
      { key: 'plan.lpp_buyin_capacity', value: 150_000 },
      { key: 'plan.lpp_buyin_amount', value: 50_000 },
    ],
    papers: [
      { kind: 'crypto_statement', person: 'p1', values: { 'crypto.value_chf': "600'000.00" } },
    ],
    neverAsk: NO_CHILD,
  },
  {
    id: 'zg-family',
    story:
      'Bodo and Cleo Muster, Baar, one child of 10, both working, Ortsbürger of Baar and of Luzern.',
    canton: 'ZG',
    answers: {
      civil_status: 'married',
      children: 1,
      children_custody: 'with_household',
      'child_age:child1': 10,
      childcare: 'none',
      commune: 'Baar',
      rent: 30_000,
      'church:p1': 'catholic',
      'citizen_of:p1': 'baar',
      'income_sources:p1': ['salary'],
      'income_sources:p2': ['salary'],
    },
    rough: [salary(125_000), salary(60_000, 'p2')],
  },
  {
    id: 'zg-c-permit-no-parish',
    story: 'Dag Specimen, C permit, Muslim, warehouse worker in Cham, sends money to his parents.',
    canton: 'ZG',
    answers: {
      civil_status: 'single',
      children: 0,
      commune: 'Cham',
      rent: 16_800,
      'income_sources:p1': ['salary'],
      'residence:p1': 'permit_c',
    },
    rough: [salary(61_000)],
    neverAsk: NO_CHILD,
  },

  // --- Outside the cantons Taxpresso prepares ------------------------------------------------------
  {
    id: 'glarus-resident',
    story: 'Enzo Modèle lives in Glarus and has a plain salary.',
    canton: 'other',
    answers: {
      civil_status: 'single',
      children: 0,
      'income_sources:p1': ['salary'],
    },
    rough: [salary(74_000)],
    neverAsk: NO_CHILD,
  },
  {
    id: 'frontalier',
    story:
      'Flora Exemple lives in Annemasse, France, and works in Genève with a G permit, taxed at source.',
    canton: 'other',
    answers: {
      civil_status: 'single',
      children: 0,
      'income_sources:p1': ['salary'],
      'residence:p1': 'permit_other',
      'taxed_at_source:p1': true,
    },
    rough: [salary(90_000)],
    neverAsk: NO_CHILD,
  },
];
