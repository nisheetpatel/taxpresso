// The lines of the Neuchâtel return the engine computes, with the official French term and its gloss.
// The numbers (chiffres) are those the guide explains and shows on its copy of the form
// (ne-2025-guide-instructions-generales-pp p. 16 and 19; "p." is the page of the PDF, the one printed).
// The return of 2026 and its guide are not published yet; the canton's 2026 table of deductions
// keeps the same numbers (ne-2026-guide-depart-deces-pp p. 4). Where one line of the form adds up
// parts that an annex lists (6.4's travel, meals and other costs, letters A to C of annex 2; 6.1's
// 2nd pillar and pillar 3a; 4.1's rental value less its upkeep, annex 5; 3.1's income less its
// costs, annex 1), each part has its own code here, the line's number and a word, and the filing
// package puts them together again. The federal tax has no lines of its own on the form: the tax
// office adapts the amounts (p. 12). 7.1 in the federal column is the deduction for spouses.
import { printed, type Text } from '@taxpresso/rules-ch';

const GUIDE = 'ne-2025-guide-instructions-generales-pp';

export interface Rubric {
  label: Text;
  source: string;
}

const r = (line: string, fr: string, en: string, page: string): Rubric => ({
  label: printed(fr, 'fr', en, fr),
  source: `${GUIDE} p. ${page} (chiffre ${line})`,
});

/** In the order of the form. */
export const RUBRICS = {
  // Income (revenu): chiffres 1 to 5.
  '1.11': r('1.11', 'Activité dépendante principale', 'Main employment, net salary', '16'),
  '1.12': r('1.12', 'Activité dépendante accessoire', 'Side job, net salary', '16'),
  '1.13': r(
    '1.13',
    'Indemnités non comprises dans le certificat de salaire',
    'Allowances not on the salary certificate',
    '17',
  ),
  '1.21': r('1.21', 'Activité indépendante principale, colonne A', 'Self-employment', '17'),
  '1.22': r('1.22', 'Activité indépendante principale, colonne B', 'Self-employment', '17'),
  '1.24': r('1.24', 'Activité indépendante accessoire', 'Self-employment beside a job', '18'),
  '1.41': r(
    '1.41',
    'Allocations pour perte de gain: chômage, APG, maternité',
    'Unemployment, military and maternity benefits',
    '18',
  ),
  '1.42': r(
    '1.42',
    'Indemnités journalières maladie, accident, AI',
    'Daily allowances for sickness, accident and disability',
    '18',
  ),
  '2.1': r('2.1', 'Rentes AVS et AI', 'AVS/AI pensions', '19'),
  '2.2': r('2.2', 'Rentes du 2ème pilier', 'Pension fund pensions', '19'),
  '2.4': r('2.4', 'Autres rentes et pensions', 'Other pensions', '20'),
  '2.5': r(
    '2.5',
    'Pensions alimentaires et contributions d’entretien reçues',
    'Alimony and child support received',
    '20',
  ),
  '3.1': r(
    '3.1',
    'Titres et autres placements privés, rendement (annexe 1)',
    'Income from accounts and securities',
    '21 to 25',
  ),
  '3.1-frais': r(
    '3.1',
    'Frais d’administration de titres (annexe 1)',
    'Costs of keeping securities',
    '25',
  ),
  // The home its owners live in: its rental value and its upkeep, one net amount on the form.
  '4.1': r(
    '4.1',
    'Immeubles neuchâtelois, valeur locative (annexe 5)',
    'Rental value of your home',
    '28 and 29',
  ),
  '4.1-entretien': r(
    '4.1',
    'Immeubles neuchâtelois, frais d’entretien (annexe 5)',
    'Upkeep of your home',
    '30 to 32',
  ),
  '5.1': r('5.1', 'Autres revenus', 'Other income', '34'),
  // Costs and general deductions, down to the net income (6.16).
  '6.1-lpp': r(
    '6.1',
    'Rachats de prévoyance professionnelle, 2ème pilier (annexe 2)',
    'Pension fund buy-ins paid directly',
    '35',
  ),
  '6.1-3a': r('6.1', 'Prévoyance individuelle liée, 3ème pilier A (annexe 2)', 'Pillar 3a', '35'),
  '6.2': r('6.2', 'Intérêts passifs (annexe 2)', 'Private debt interest', '36'),
  '6.4-trajet': r(
    '6.4',
    'Frais de déplacements professionnels (annexe 2, lettre A)',
    'Travel to work',
    '37',
  ),
  '6.4-repas': r(
    '6.4',
    'Repas pris hors du domicile (annexe 2, lettre B)',
    'Lunch away from home',
    '37 and 38',
  ),
  '6.4-autres': r(
    '6.4',
    'Autres frais professionnels (annexe 2, lettre C)',
    'Other professional costs',
    '39',
  ),
  '6.5': r(
    '6.5',
    'Frais pour activité dépendante accessoire',
    'Professional costs of a side job',
    '40',
  ),
  '6.6': r('6.6', 'Report de perte', 'Losses of earlier years', '40'),
  '6.8': r(
    '6.8',
    'Primes d’assurances-vie, maladie, accident et intérêts des capitaux d’épargne (annexe 2)',
    'Insurance premiums and interest on savings',
    '41',
  ),
  '6.9': r(
    '6.9',
    'Déduction sur l’un des revenus du travail des conjoints',
    'Both spouses work',
    '42',
  ),
  '6.10': r(
    '6.10',
    'Pensions alimentaires et contributions d’entretien versées',
    'Alimony and child support paid',
    '42',
  ),
  '6.12': r(
    '6.12',
    'Versements aux partis politiques (annexe 4)',
    'Payments to political parties',
    '43',
  ),
  '6.13': r('6.13', 'Frais de garde (annexe 9)', 'Childcare', '44'),
  '6.14': r(
    '6.14',
    'Frais de formation et de perfectionnement (annexe 9)',
    'Professional training',
    '45',
  ),
  // From the net income (6.16) to the taxable income (11).
  '6.17': r(
    '6.17',
    'Frais médicaux (annexe 3)',
    'Medical, pharmaceutical and dental costs',
    '45 and 46',
  ),
  '6.18': r('6.18', 'Versements bénévoles, dons (annexe 4)', 'Donations', '46'),
  '7.1': r(
    '7.1',
    'Déduction pour contribuables et familles à revenus modestes',
    'Modest income deduction',
    '47',
  ),
  '7.2': r('7.2', 'Déduction pour enfants à charge', 'Child deduction', '47'),
} as const satisfies Record<string, Rubric>;

/** Wealth (fortune) lines: assets and debts at their value on 31 December. */
export const WEALTH_RUBRICS = {
  '1.21': r('1.21', 'Fortune commerciale, colonne A', 'Net business assets', '17'),
  '1.22': r('1.22', 'Fortune commerciale, colonne B', 'Net business assets', '17'),
  '1.24': r(
    '1.24',
    'Fortune commerciale, activité accessoire',
    'Net business assets, side business',
    '18',
  ),
  '3.1': r(
    '3.1',
    'Titres et autres placements privés (annexe 1)',
    'Accounts and securities',
    '21 to 25',
  ),
  '3.2': r('3.2', 'Numéraire, métaux précieux', 'Cash, gold and other precious metals', '26'),
  '4.1': r(
    '4.1',
    'Immeubles neuchâtelois, estimation cadastrale (annexe 5)',
    'Your home’s cadastral value',
    '28',
  ),
  '5.2': r('5.2', 'Assurances sur la vie (annexe 2)', 'Life insurance, surrender value', '34'),
  '5.3': r('5.3', 'Auto, moto, etc.', 'Cars, motorbikes and the like', '34'),
  '5.4': r('5.4', 'Autres biens', 'Collections, works of art, jewellery and other assets', '34'),
  '6.2': r('6.2', 'Dettes (annexe 2)', 'Private debts', '36'),
} as const satisfies Record<string, Rubric>;

/**
 * Lines of the federal tax whose words differ from the return's: 7.1 is the deduction for married
 * couples there (2,800 francs, no deduction for a modest income: guide p. 47).
 */
export const FEDERAL_RUBRICS = {
  '7.1': r(
    '7.1',
    'Déduction pour contribuables mariés (IFD)',
    'Married couple deduction, federal tax',
    '47',
  ),
} as const satisfies Record<string, Rubric>;

export type RubricCode = keyof typeof RUBRICS;
export type FederalCode = keyof typeof FEDERAL_RUBRICS;
export type WealthCode = keyof typeof WEALTH_RUBRICS;

export function rubric(code: string): Rubric | undefined {
  return (RUBRICS as Record<string, Rubric>)[code];
}

export function wealthRubric(code: string): Rubric | undefined {
  return (WEALTH_RUBRICS as Record<string, Rubric>)[code];
}

/** Any line's label and source: the income lines, then the wealth lines. */
export function anyRubric(code: string): Rubric | undefined {
  return rubric(code) ?? wealthRubric(code);
}

/** A code without the word that tells the parts of one line apart: "6.4-repas" -> "6.4". */
export const lineNumber = (code: string) => code.split('-')[0]!;

const ORDER = new Map(Object.keys(RUBRICS).map((code, i) => [code, i]));
const WEALTH_ORDER = new Map(Object.keys(WEALTH_RUBRICS).map((code, i) => [code, i]));

/** Items in the order of the form (the sort is stable: person 1 before person 2). */
export const byForm = (a: { code: string }, b: { code: string }) =>
  (ORDER.get(a.code) ?? 0) - (ORDER.get(b.code) ?? 0);
export const byWealthForm = (a: { code: string }, b: { code: string }) =>
  (WEALTH_ORDER.get(a.code) ?? 0) - (WEALTH_ORDER.get(b.code) ?? 0);

/** Income lines (chiffres 1 to 5): the total of the income (5.5). */
export const INCOME = new Set<string>([
  '1.11',
  '1.12',
  '1.13',
  '1.21',
  '1.22',
  '1.24',
  '1.41',
  '1.42',
  '2.1',
  '2.2',
  '2.4',
  '2.5',
  '3.1',
  '3.1-frais',
  '4.1',
  '4.1-entretien',
  '5.1',
]);
/** Costs and general deductions (6.1 to 6.14), down to the net income (6.16). */
export const DEDUCTIONS = new Set<string>([
  '6.1-lpp',
  '6.1-3a',
  '6.2',
  '6.4-trajet',
  '6.4-repas',
  '6.4-autres',
  '6.5',
  '6.6',
  '6.8',
  '6.9',
  '6.10',
  '6.12',
  '6.13',
  '6.14',
]);
/** Medical costs and donations, on the net income (6.16), down to 6.19. */
export const COSTS = new Set<string>(['6.17', '6.18']);
/** Social deductions (7.1 to 7.4), down to the taxable income (11). */
export const SOCIAL = new Set<string>(['7.1', '7.2']);
/** Wealth: assets, then debts. */
export const ASSETS = new Set<string>([
  '1.21',
  '1.22',
  '1.24',
  '3.1',
  '3.2',
  '4.1',
  '5.2',
  '5.3',
  '5.4',
]);
export const DEBTS = new Set<string>(['6.2']);
