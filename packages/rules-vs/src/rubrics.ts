// The lines (codes) of the Valais return the engine reads or computes, with the official French term
// and its gloss, as the form prints them (vs-2025-form-personnes-physiques: page 2 income, page 3
// deductions, page 4 wealth, page 11 annex 5, the professional costs). The form has a column for each
// person: person 2's codes carry an "a" (310 and 310a); the deductions have a number for each (1910
// and 1920, 2210 and 2220). The 2026 form comes out early in 2027: the 2026 amounts go on the 2025
// lines, and the canton's table of 2026 amounts uses the same codes (vs-2026-deductions-forfaitaires).
//
// Two deductions have no code: the tax office works them out itself from the net taxable income, 2600
// (LF art. 32 al. 3 let. b and d). They are the pseudo-codes 2600b and 2600d here, never typed. The
// form has no federal column either: "le détail de l'impôt fédéral est établi par l'autorité fiscale"
// (p. 3, 6.), so ./ifd.ts puts the federal deductions on the same lines, and the married couple
// deduction, which has none, on a pseudo-code of its own.
import { printed, type EnginePerson, type Text } from '@taxpresso/rules-ch';

const FORM = 'vs-2025-form-personnes-physiques';
const LAW = 'vs-2026-law-loi-fiscale';

export interface Rubric {
  label: Text;
  source: string;
}

const r = (code: string, fr: string, en: string, gloss: string, page: number): Rubric => ({
  label: printed(fr, 'fr', en, gloss),
  source: `${FORM} p. ${page} (code ${code})`,
});

/** A line with a column for each person: the code, and the code with an "a" for person 2. */
const two = <C extends string>(code: C, fr: string, en: string, gloss: string) =>
  ({ [code]: r(code, fr, en, gloss, 2), [`${code}a`]: r(`${code}a`, fr, en, gloss, 2) }) as Record<
    C | `${C}a`,
    Rubric
  >;

/** A part of 1910 or 1920 on annex 5, by its number there. */
const annex = (n: string, fr: string, en: string, gloss: string): Rubric => ({
  label: printed(fr, 'fr', en, gloss),
  source: `${FORM} p. 11 (annexe 5, ${n})`,
});

export const RUBRICS = {
  // Income (page 2).
  ...two('100', 'Résultat de l’activité indépendante', 'Self-employment', 'Activité indépendante'),
  ...two(
    '110',
    'Pertes commerciales non absorbées',
    'Business losses of earlier years',
    'Pertes commerciales des années précédentes',
  ),
  ...two(
    '120',
    'Cotisations personnelles AVS',
    'Your own AVS/AI/APG contributions for the business year',
    'Vos propres cotisations AVS/AI/APG de l’exercice',
  ),
  ...two(
    '220',
    'Allocations familiales et de naissance (activité indépendante)',
    'Family allowances paid by the fund',
    'Allocations familiales versées par la caisse',
  ),
  ...two(
    '310',
    'Salaire net y compris les allocations familiales',
    'Main employment, net salary',
    'Activité salariée principale, salaire net',
  ),
  ...two('320', 'Chômage', 'Unemployment benefits', 'Indemnités de chômage'),
  ...two(
    '420',
    'Gains accessoires, dépendants',
    'Side job, net salary less its flat costs',
    'Activité salariée accessoire, salaire net moins le forfait',
  ),
  ...two('600', 'Rentes AVS et AI', 'AVS/AI pensions', 'Rentes AVS/AI'),
  ...two(
    '610',
    'Rentes, pensions, revenus de contrats d’entretien viager et autres rentes',
    'Pension fund, pillar 3a and other pensions',
    'Rentes du 2e pilier, du pilier 3a et autres rentes',
  ),
  ...two(
    '720',
    'Allocations pour perte de gains',
    'Daily allowances and loss-of-earnings benefits',
    'Indemnités journalières et pour perte de gain',
  ),
  '1110': r(
    '1110',
    'Revenu de la fortune immobilière, immeubles en Valais',
    'Net income from property',
    'Revenu net des immeubles',
    2,
  ),
  '1210': r(
    '1210',
    'Revenu de la fortune mobilière, titres ou avoirs privés',
    'Income from accounts and securities',
    'Rendement des comptes et titres',
    2,
  ),
  '1410': r(
    '1410',
    'Pensions alimentaires pour l’ex-conjoint(e)',
    'Alimony received',
    'Pension alimentaire reçue',
    2,
  ),
  '1420': r(
    '1420',
    'Pensions alimentaires pour les enfants',
    'Child support received',
    'Pensions alimentaires reçues pour les enfants',
    2,
  ),
  '1500': r('1500', 'Autres revenus', 'Other income', 'Autres revenus', 2),
  // Deductions up to the net income, 2400 (page 3).
  '1720': r(
    '1720',
    'Intérêts passifs privés',
    'Private debt interest',
    'Intérêts des dettes privées',
    3,
  ),
  '1800': r(
    '1800',
    'Frais d’administration des titres',
    'Costs of keeping securities',
    'Frais de gestion des titres',
    3,
  ),
  '1910': r(
    '1910',
    'Dépenses professionnelles des salariés, contribuable 1',
    'Professional costs, person 1',
    'Frais professionnels, personne 1',
    3,
  ),
  '1920': r(
    '1920',
    'Dépenses professionnelles des salariés, contribuable 2',
    'Professional costs, person 2',
    'Frais professionnels, personne 2',
    3,
  ),
  '2100': r(
    '2100',
    '2e pilier, rachat des années d’assurance',
    'Pension fund buy-ins',
    'Rachats de prévoyance professionnelle',
    3,
  ),
  '2210': r(
    '2210',
    'Prévoyance individuelle liée (pilier 3a), contribuable 1',
    'Pillar 3a, person 1',
    'Pilier 3a, personne 1',
    3,
  ),
  '2220': r(
    '2220',
    'Prévoyance individuelle liée (pilier 3a), contribuable 2',
    'Pillar 3a, person 2',
    'Pilier 3a, personne 2',
    3,
  ),
  // Personal deductions of the cantonal and communal taxes, up to 2600 (page 3, 5.).
  '2510': r('2510', 'Enfants à charge', 'Child deduction', 'Déduction pour enfants', 3),
  '2512': r(
    '2512',
    'Frais de garde des enfants jusqu’à 14 ans par des tiers',
    'Childcare by others',
    'Garde des enfants par des tiers',
    3,
  ),
  '2512a': r(
    '2512a',
    'Frais de garde de ses propres enfants jusqu’à 14 ans',
    'Looking after your own children',
    'Garde de vos propres enfants',
    3,
  ),
  '2520': r(
    '2520',
    'Sur l’un des revenus du travail des conjoints',
    'Both spouses work',
    'Activité des deux conjoints',
    3,
  ),
  '2531': r(
    '2531',
    'Pensions alimentaires versées',
    'Alimony and child support paid',
    'Pensions alimentaires versées',
    3,
  ),
  '2560': r(
    '2560',
    'Primes d’assurance vie, maladie et accidents ; intérêts de capitaux d’épargne',
    'Insurance premiums and savings interest',
    'Primes d’assurance et intérêts d’épargne',
    3,
  ),
  '2565a': r(
    '2565 a',
    'Frais de maladie et de guérison',
    'Illness and accident costs',
    'Frais de maladie et d’accident',
    3,
  ),
  '2566': {
    label: printed(
      'Retraités qui maintiennent l’exercice d’une activité lucrative',
      'fr',
      'Working after the reference age',
      'Activité lucrative après l’âge de référence',
    ),
    source: `vs-2026-deductions-forfaitaires p. 1 (code 2566); ${LAW} art. 31 al. 1 let. j (p. 28)`,
  },
  '2570a': r(
    '2570 a',
    'Prestations bénévoles versées à des personnes morales',
    'Donations',
    'Dons',
    3,
  ),
  '2570b': r(
    '2570 b',
    'Dons en faveur d’un parti politique',
    'Payments to political parties',
    'Versements aux partis politiques',
    3,
  ),
  '2581': r(
    '2581',
    'Frais de formation et de perfectionnement',
    'Professional training',
    'Formation continue',
    3,
  ),
  // The two deductions the tax office works out itself.
  '2600b': {
    label: printed(
      'Déduction supplémentaire pour revenu modeste',
      'fr',
      'Modest income deduction',
      'Déduction pour revenu modeste',
    ),
    source: `vs-2026-deductions-forfaitaires p. 1 (Art. 32, al. 3, lit. b); ${LAW} art. 32 al. 3 let. b (p. 30)`,
  },
  '2600d': {
    label: printed(
      'Déduction rentiers AVS vivant seuls',
      'fr',
      'AVS pensioner living alone',
      'Personne à la retraite vivant seule',
    ),
    source: `vs-2026-deductions-forfaitaires p. 1 (Art. 32 al. 3 let. d); ${LAW} art. 32 al. 3 let. d (p. 30)`,
  },
} as const satisfies Record<string, Rubric>;

export type RubricCode = keyof typeof RUBRICS;

/** Wealth (page 4). */
export const WEALTH_RUBRICS = {
  '2920': r(
    '2920',
    'Bâtiments privés sur la commune de domicile',
    'Your home’s value',
    'Valeur de votre logement',
    4,
  ),
  '3020': r(
    '3020',
    'Matériel d’exploitation du contribuable',
    'Business assets',
    'Actifs commerciaux',
    4,
  ),
  '3200': r(
    '3200',
    'Titres et autres placements de capitaux',
    'Accounts and securities',
    'Comptes et titres',
    4,
  ),
  '3300': r(
    '3300',
    'Autre fortune : véhicules privés, numéraires, or, collections',
    'Cash, gold, vehicles, boats and other valuables',
    'Espèces, or, véhicules, bateaux et autres objets de valeur',
    4,
  ),
  '3400': r(
    '3400',
    'Assurances sur la vie ayant une valeur de rachat',
    'Life insurance, surrender value',
    'Assurance-vie, valeur de rachat',
    4,
  ),
  '3600': r('3600', 'Dettes commerciales', 'Business debts', 'Dettes commerciales', 4),
  '3800': r('3800', 'Dettes privées', 'Private debts', 'Dettes privées', 4),
  '3900': r('3900', 'Déduction forfaitaire', 'Wealth allowance', 'Franchise sur la fortune', 4),
} as const satisfies Record<string, Rubric>;

export type WealthCode = keyof typeof WEALTH_RUBRICS;

/**
 * Annex 5, one for each person (A contribuable 1, B contribuable 2): the parts of 1910 or 1920. The
 * numbers are the annex's own; person 2's carry an "a" here, as their codes do on page 2.
 */
const ANNEX_LINES = {
  travel: annex(
    '1.',
    'Frais de déplacement jusqu’au lieu de travail',
    'Travel to work',
    'Trajet domicile-travail',
  ),
  meals: annex(
    '2.',
    'Repas pris hors du domicile',
    'Lunch away from home',
    'Repas hors du domicile',
  ),
  other: annex(
    '5.',
    'Autres dépenses professionnelles',
    'Other professional costs',
    'Autres frais professionnels',
  ),
} as const;

/** Each person's codes for the parts of their professional costs. */
export const ANNEX5_CODES = {
  travel: { p1: '1910.1', p2: '1920.1' },
  meals: { p1: '1910.2', p2: '1920.2' },
  other: { p1: '1910.5', p2: '1920.5' },
} as const satisfies Record<keyof typeof ANNEX_LINES, Record<EnginePerson, string>>;

export const ANNEX5: Readonly<Record<string, Rubric>> = Object.fromEntries(
  (Object.keys(ANNEX_LINES) as (keyof typeof ANNEX_LINES)[]).flatMap((k) =>
    (['p1', 'p2'] as const).map((p) => [ANNEX5_CODES[k][p], ANNEX_LINES[k]]),
  ),
);

/** The federal deduction the form has no line for. */
export const FEDERAL_RUBRICS: Readonly<Record<string, Rubric>> = {
  marie: {
    label: printed(
      'Déduction pour couple marié',
      'fr',
      'Married couple deduction',
      'Déduction pour couple marié',
    ),
    source: 'ch-na-law-lifd art. 35 al. 1 let. c; vs-2025-guide-declaration p. 42',
  },
};

/** The line of a code, the return's, annex 5's or the federal tax's own. */
export const rubric = (code: string): Rubric | undefined =>
  (RUBRICS as Record<string, Rubric>)[code] ?? ANNEX5[code] ?? FEDERAL_RUBRICS[code];
export const wealthRubric = (code: string): Rubric | undefined =>
  (WEALTH_RUBRICS as Record<string, Rubric>)[code];

/** A person's code on a line with a column for each. */
export const codeOf = <C extends string>(code: C, person: EnginePerson): C | `${C}a` =>
  person === 'p2' ? `${code}a` : code;

/** The codes that differ by person among the deductions. */
export const PERSON_CODES = {
  professional: { p1: '1910', p2: '1920' },
  pillar3a: { p1: '2210', p2: '2220' },
} as const satisfies Record<string, Record<EnginePerson, RubricCode>>;

const both = (...codes: string[]) => codes.flatMap((c) => [c, `${c}a`]);

/** Income, whose total is 1600. */
export const INCOME: ReadonlySet<string> = new Set([
  ...both('100', '110', '120', '220', '310', '320', '420', '600', '610', '720'),
  '1110',
  '1210',
  '1410',
  '1420',
  '1500',
]);
/** Deductions whose total is 2300, up to the net income 2400. */
export const DEDUCTIONS: ReadonlySet<string> = new Set([
  '1720',
  '1800',
  '1910',
  '1920',
  '2100',
  '2210',
  '2220',
]);
/** The general deductions of LF art. 29 among the personal ones: they come before the 2 % of 2565. */
export const GENERAL: ReadonlySet<string> = new Set([
  '2512',
  '2512a',
  '2520',
  '2531',
  '2560',
  '2570a',
  '2570b',
  '2581',
]);
/** The personal deductions, from the net income 2400 to the net taxable income 2600. */
export const PERSONAL: ReadonlySet<string> = new Set([...GENERAL, '2510', '2565a', '2566']);
/** The two deductions of the tax office, from 2600 to the taxable income. */
export const OFFICE: ReadonlySet<string> = new Set(['2600b', '2600d']);

export const ASSETS: ReadonlySet<string> = new Set(['2920', '3020', '3200', '3300', '3400']);
export const DEBTS: ReadonlySet<string> = new Set(['3600', '3800']);
export const WEALTH_SOCIAL: ReadonlySet<string> = new Set(['3900']);

/** The order of the lines on the return. */
const ORDER: readonly string[] = [
  ...['100', '110', '120', '220', '310', '320', '420', '600', '610', '720'].flatMap((c) => [
    c,
    `${c}a`,
  ]),
  '1110',
  '1210',
  '1410',
  '1420',
  '1500',
  '1720',
  '1800',
  '1910',
  '1910.1',
  '1910.2',
  '1910.5',
  '1920',
  '1920.1',
  '1920.2',
  '1920.5',
  '2100',
  '2210',
  '2220',
  'marie',
  '2510',
  '2512',
  '2512a',
  '2520',
  '2531',
  '2560',
  '2565a',
  '2566',
  '2570a',
  '2570b',
  '2581',
  '2600b',
  '2600d',
  '2920',
  '3020',
  '3200',
  '3300',
  '3400',
  '3600',
  '3800',
  '3900',
];
/** Sorts lines in the order of the return (stable: person 1 before person 2 on a shared code). */
export const byLine = (x: { code: string }, z: { code: string }) =>
  ORDER.indexOf(x.code) - ORDER.indexOf(z.code);
