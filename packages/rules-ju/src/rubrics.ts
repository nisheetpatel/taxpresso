// The lines of the Jura return the engine computes, with the official French term and its gloss
// (ju-2025-form-di; the guide explains them code by code, ju-2025-guide-general, "p." the PDF page,
// one more than the printed one). The spouse's column has the same code with a C (500C): the engine
// keeps the plain code and the person. Lines 300, 340 and 500 are totals of forms 4, 5A and 7, whose
// parts the line's explanation gives; forms 4 and 7 are not in the sources library
// (docs/sources/ju/NOTES.md, Gaps).
import { printed, type Text } from '@taxpresso/rules-ch';

const GUIDE = 'ju-2025-guide-general';

export interface Rubric {
  label: Text;
  source: string;
}

const r = (code: string, fr: string, en: string, page: string): Rubric => ({
  label: printed(fr, 'fr', en, fr),
  source: `${GUIDE} p. ${page} (code ${code})`,
});

export const RUBRICS = {
  // Income (revenu).
  '100': r('100', 'Activité salariée principale', 'Main employment, net salary', '19'),
  '110': r('110', 'Activité salariée accessoire', 'Side job, net salary', '20'),
  '120': r('120', 'Indemnités journalières de l’AI', 'AI daily allowances', '20'),
  '140': r('140', 'Activité indépendante principale', 'Self-employment', '20'),
  '170': r('170', 'Activité indépendante accessoire', 'Self-employment beside a job', '20'),
  '180': r('180', 'Pertes des exercices antérieurs', 'Losses of earlier years', '20'),
  '182': r('182', 'Cotisations AVS/AI/APG personnelles', 'Your own AVS/AI/APG contributions', '20'),
  '190': r(
    '190',
    'Allocations familiales des indépendants',
    'Family allowances of the self-employed',
    '20',
  ),
  '200': r('200', 'Rentes AVS et AI', 'AVS/AI pensions', '21'),
  '220': r(
    '220',
    'Pensions et rentes de la prévoyance professionnelle',
    'Pension fund pensions',
    '21',
  ),
  '230': r('230', 'Indemnités de l’assurance-chômage', 'Unemployment benefits', '22'),
  '240': r('240', 'Autres rentes et prestations', 'Other pensions and daily allowances', '22'),
  '250': r('250', 'Pension alimentaire reçue, part de l’adulte', 'Alimony received', '22'),
  '260': r('260', 'Pension alimentaire reçue, part des enfants', 'Child support received', '22'),
  // The home its owners live in (form 4, ./home.ts): its rental value less its costs, on 310 when the
  // costs are higher.
  '300': r(
    '300',
    'Rendement immobilier privé (formule 4)',
    'Your home, rental value less upkeep',
    '23 and 51',
  ),
  '310': r(
    '310',
    'Excédent de dépenses immobilières privées (formule 4)',
    'Your home, upkeep above the rental value',
    '23 and 51',
  ),
  '340': r(
    '340',
    'Rendement de titres et d’autres placements de capitaux (formule 5A)',
    'Income from accounts and securities',
    '23 and 26',
  ),
  '400': r('400', 'Autres revenus', 'Other income', '27'),
  // Form 7: the flat amount, or the actual costs.
  '500': r('500', 'Frais professionnels (formule 7)', 'Professional costs', '28, 29 and 54'),
  '505': r('505', 'Activité professionnelle des deux conjoints', 'Both spouses work', '29'),
  '515': r(
    '515',
    'Rachat d’années d’assurance (2e pilier)',
    'Pension fund buy-ins paid directly',
    '29 and 30',
  ),
  '520': r('520', 'Prévoyance individuelle liée (pilier 3a)', 'Pillar 3a', '30'),
  '525': r(
    '525',
    'Primes d’assurances et intérêts de capitaux d’épargne',
    'Insurance premiums and interest on savings',
    '30 and 31',
  ),
  '530': r('530', 'Intérêts passifs privés', 'Private debt interest', '32'),
  '540': r('540', 'Pension alimentaire versée, part de l’adulte', 'Alimony paid', '32'),
  '545': r('545', 'Pension alimentaire versée, part des enfants', 'Child support paid', '32'),
  '548': r('548', 'Versements à un parti politique', 'Payments to political parties', '32 and 33'),
  '549': r(
    '549',
    'Frais de formation, de perfectionnement et de reconversion professionnels',
    'Professional training',
    '33',
  ),
  '555': r('555', 'Frais de garde', 'Childcare', '33'),
  // From the net income I (560) to the net income II (590).
  '580': r('580', 'Frais de maladie', 'Medical, pharmaceutical and dental costs', '33'),
  '585': r('585', 'Dons', 'Donations', '34'),
  // The personal deductions, down to the taxable income (690).
  '600': r(
    '600',
    'Ménage indépendant, avec droit d’accueil des enfants mineurs',
    'Own household, children who visit',
    '35',
  ),
  '610': r(
    '610',
    'Activité professionnelle d’une personne seule avec enfant à charge',
    'Working single parent',
    '28',
  ),
  '620': r('620', 'Enfants à charge', 'Child deduction', '35'),
  '670': r(
    '670',
    'Déduction pour personnes âgées ou infirmes',
    'Deduction for AVS/AI pensioners',
    '36 to 38',
  ),
  '680': r('680', 'Couples mariés', 'Married couple deduction', '38'),
} as const satisfies Record<string, Rubric>;

/** The parts of 525 and 580 the return asks for one by one: typed, never added up again. */
export const DETAIL_RUBRICS = {
  '5250': r(
    '5250',
    'Primes pour assurances-maladie et accidents',
    'Health and accident insurance premiums, before any subsidy',
    '30',
  ),
  '5252': r('5252', 'Réduction des primes', 'Premium subsidy received', '30'),
  '5254': r(
    '5254',
    'Primes pour assurances sur la vie et de rente',
    'Life and annuity insurance premiums',
    '31',
  ),
  '5256': r('5256', 'Intérêts de capitaux d’épargne', 'Interest on savings', '31'),
  '5259': r('5259', 'Total des primes et intérêts', 'Premiums and interest, total', '31'),
  '570': r('570', 'Frais de maladie payés', 'Medical costs paid', '33'),
  '575': r('575', '5 % du revenu net I', '5 % of the net income I', '33'),
} as const satisfies Record<string, Rubric>;

export type DetailCode = keyof typeof DETAIL_RUBRICS;

/** Wealth (fortune) lines: assets and debts on 31 December, then the deductions on wealth. */
export const WEALTH_RUBRICS = {
  '700': r('700', 'Biens fonciers, valeur officielle', 'Your home’s value', '39'),
  '735': r('735', 'Autres actifs commerciaux', 'Business assets', '40'),
  '740': r(
    '740',
    'Titres et autres placements de capitaux (formule 5A)',
    'Accounts and securities',
    '40',
  ),
  '760': r('760', 'Véhicules privés', 'Cars and other vehicles', '40'),
  '770': r(
    '770',
    'Assurances sur la vie avec valeur de rachat',
    'Life insurance, surrender value',
    '40',
  ),
  '780': r('780', 'Autre fortune', 'Cash, gold, collections and other assets', '40'),
  '800': r('800', 'Dettes privées', 'Private debts', '41'),
  '810': r('810', 'Dettes commerciales', 'Business debts', '41'),
  '860': r('860', 'Déduction générale sur la fortune', 'General deduction on wealth', '41'),
  '870': r('870', 'Déduction par enfant sur la fortune', 'Deduction on wealth per child', '41'),
} as const satisfies Record<string, Rubric>;

export type RubricCode = keyof typeof RUBRICS;
export type WealthCode = keyof typeof WEALTH_RUBRICS;

export function rubric(code: string): Rubric | undefined {
  return (RUBRICS as Record<string, Rubric>)[code];
}

export function wealthRubric(code: string): Rubric | undefined {
  return (WEALTH_RUBRICS as Record<string, Rubric>)[code];
}

export const anyRubric = (code: string): Rubric | undefined => rubric(code) ?? wealthRubric(code);

const codes = (from: number, to: number) =>
  new Set<string>(Object.keys(RUBRICS).filter((c) => Number(c) >= from && Number(c) <= to));
/** 100 to 400: the total income (490). */
export const INCOME = codes(100, 400);
/** 500 to 555: down to the net income I (560). */
export const DEDUCTIONS = codes(500, 555);
/** 580 and 585: down to the net income II (590). */
export const COSTS = codes(580, 585);
/** 600 to 680: down to the taxable income (690). */
export const PERSONAL = codes(600, 680);
/** 700 to 780, 800 and 810, 860 and 870. */
export const ASSETS = new Set<string>(['700', '735', '740', '760', '770', '780']);
export const DEBTS = new Set<string>(['800', '810']);
export const WEALTH_DEDUCTIONS = new Set<string>(['860', '870']);
