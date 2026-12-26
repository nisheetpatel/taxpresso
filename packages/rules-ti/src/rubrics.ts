// The lines (cifre) of the Ticino return the engine reads or computes, with the official Italian
// term and its gloss. The numbers are those of the main return, Modulo 1 (page 2 income, page 3
// deductions and the computation of the taxable income, page 4 wealth). No Italian PDF of Modulo 1
// is published: the canton's German translation (ti-2025-form-modulo-1-de) gives the lines and their
// numbers, the 2025 instructions (ti-2025-guide-istruzioni-pf-pdf) the Italian terms, line by line.
// Some lines have a row for each spouse under one number (1.1, 3.1 to 3.5); others have a number
// for each (9.1 and 9.2, 11.1 and 11.2, 15.3 and 15.4). The 2026 return is not published yet
// (docs/sources/ti/NOTES.md, Gaps): its amounts go on the 2025 lines.
//
// The return has no federal column: the authority derives the federal tax from it (./ifd.ts). The
// professional costs of Modulo 4 (ti-2025-form-modulo-4, the taxpayer on its front, the spouse on
// its back with the codes 50 higher) carry the field number printed at the right of each line: the
// cantonal parts of 9.1 and 9.2 (MODULO4) and the federal amounts on the same lines. One federal
// deduction has no line of its own: the married couple deduction, which the canton's table of
// deductions lists among the other deductions (FEDERAL_RUBRICS).
import { printed, type Text } from '@taxpresso/rules-ch';

const FORM = 'ti-2025-form-modulo-1-de';
const GUIDE = 'ti-2025-guide-istruzioni-pf-pdf';

export interface Rubric {
  label: Text;
  source: string;
}

/** The official Italian term as a label: its first letter in capitals. */
const cap = (it: string) => `${it[0]!.toUpperCase()}${it.slice(1)}`;

/** A line's label: the gloss with the Italian term, and the Italian term alone in Italian. */
const label = (it: string, en: string, fr: string): Text => ({
  ...printed(it, 'it', en, fr),
  it: cap(it),
});

const r = (it: string, en: string, fr: string, page: 2 | 3 | 4, guide: number): Rubric => ({
  label: label(it, en, fr),
  source: `${FORM} p. ${page} (form page ${page}); ${GUIDE} p. ${guide}`,
});

export const RUBRICS = {
  // Income (redditi), form page 2.
  '1.1': r(
    'attività dipendente principale, salario netto',
    'Main employment, net salary',
    'Activité salariée principale, salaire net',
    2,
    13,
  ),
  '1.2': r(
    'attività dipendente accessoria',
    'Side job, net salary',
    'Activité salariée accessoire, salaire net',
    2,
    13,
  ),
  // Self-employment (./business.ts): the box on the left of line 2 for the losses, which the form
  // doesn't number, then the result.
  '2': r(
    'perdite degli esercizi precedenti non compensate',
    'Business losses of earlier years, the box beside line 2',
    'Pertes commerciales des années précédentes, case à côté de la ligne 2',
    2,
    15,
  ),
  '2.1': r('attività indipendente principale', 'Self-employment', 'Activité indépendante', 2, 14),
  '2.2': r(
    'attività indipendente accessoria',
    'Self-employment beside a job',
    'Activité indépendante accessoire',
    2,
    14,
  ),
  '3.1': r(
    'pensioni della previdenza professionale e individuale vincolata',
    'Pension fund and pillar 3a pensions',
    'Rentes de la prévoyance professionnelle et du pilier 3a',
    2,
    16,
  ),
  '3.2': r('rendite AVS e AI', 'AVS and AI pensions', 'Rentes AVS et AI', 2, 16),
  '3.3': r(
    'rendite vitalizie e altre rendite',
    'Life annuities and other pensions',
    'Rentes viagères et autres rentes',
    2,
    16,
  ),
  '3.4': r(
    'indennità per perdita di guadagno',
    'Unemployment and other loss-of-earnings allowances',
    'Indemnités de chômage et autres pertes de gain',
    2,
    16,
  ),
  '3.5': r(
    'indennità giornaliere dell’assicurazione malattia e infortuni',
    'Sickness and accident daily allowances',
    'Indemnités journalières maladie et accident',
    2,
    16,
  ),
  '3.6': r('alimenti', 'Alimony and child support received', 'Pensions alimentaires reçues', 2, 16),
  '4.1': r(
    'redditi da titoli e capitali',
    'Income from accounts and securities',
    'Rendement des avoirs et titres',
    2,
    17,
  ),
  // The home its owners live in (./home.ts): its rental value, and its costs taken off it.
  '5.1': r(
    'valore locativo dell’abitazione primaria',
    'Rental value of your home',
    'Valeur locative de votre logement',
    2,
    18,
  ),
  '5.5': r(
    'spese di gestione e manutenzione di immobili',
    'Upkeep of your home',
    'Frais d’entretien de votre logement',
    2,
    19,
  ),
  '6.3': r('ogni altro reddito imponibile', 'Other taxable income', 'Autres revenus', 2, 21),
  // Deductions (deduzioni), form page 3.
  '9.1': r(
    'spese professionali dei dipendenti, contribuente',
    'Professional costs, taxpayer',
    'Frais professionnels, contribuable',
    3,
    23,
  ),
  '9.2': r(
    'spese professionali dei dipendenti, coniuge',
    'Professional costs, spouse',
    'Frais professionnels, conjoint',
    3,
    23,
  ),
  '10.3': r(
    'previdenza professionale, riscatti di anni di assicurazione',
    'Pension fund buy-ins and pillar 3a catch-up',
    'Rachats de prévoyance et rachat 3a',
    3,
    25,
  ),
  '11.1': r(
    'previdenza individuale vincolata, contribuente',
    'Pillar 3a, taxpayer',
    'Pilier 3a, contribuable',
    3,
    25,
  ),
  '11.2': r(
    'previdenza individuale vincolata, coniuge',
    'Pillar 3a, spouse',
    'Pilier 3a, conjoint',
    3,
    25,
  ),
  '12': r(
    'oneri assicurativi e interessi di capitali a risparmio',
    'Insurance premiums and savings interest',
    'Primes d’assurance et intérêts d’épargne',
    3,
    26,
  ),
  '13.1': r(
    'spese di amministrazione dei titoli',
    'Costs of keeping securities',
    'Frais de gestion des titres',
    3,
    26,
  ),
  '13.2': r(
    'interessi passivi privati',
    'Private debt interest',
    'Intérêts des dettes privées',
    3,
    27,
  ),
  '14.1': r(
    'alimenti versati al coniuge divorziato o separato',
    'Alimony paid',
    'Pension alimentaire versée',
    3,
    28,
  ),
  '14.2': r(
    'alimenti per i figli minorenni',
    'Child support paid',
    'Contributions d’entretien versées pour les enfants',
    3,
    28,
  ),
  '15.2': r(
    'versamenti a partiti politici',
    'Payments to political parties',
    'Versements aux partis politiques',
    3,
    29,
  ),
  '15.3': r(
    'spese di formazione e formazione continua professionali, contribuente',
    'Professional training, taxpayer',
    'Formation continue, contribuable',
    3,
    29,
  ),
  '15.4': r(
    'spese di formazione e formazione continua professionali, coniuge',
    'Professional training, spouse',
    'Formation continue, conjoint',
    3,
    29,
  ),
  '15.5': r(
    'deduzione per attività lucrativa di entrambi i coniugi',
    'Both spouses work',
    'Activité des deux conjoints',
    3,
    29,
  ),
  '20': r(
    'deduzione cure prestate da terzi a figli di età inferiore ai 14 anni',
    'Childcare',
    'Frais de garde des enfants',
    3,
    29,
  ),
  '22.1': r(
    'spese per malattia e infortunio',
    'Illness and accident costs',
    'Frais de maladie et d’accident',
    3,
    30,
  ),
  '24': r('liberalità a enti di pubblica utilità', 'Donations', 'Dons', 3, 30),
  '25.1': r(
    'deduzione per ogni figlio a carico',
    'Child deduction',
    'Déduction pour enfant',
    3,
    30,
  ),
  '27': r(
    'quota esente per beneficiari AVS-AI',
    'Exemption for AVS and AI pensioners',
    'Montant exonéré des bénéficiaires AVS et AI',
    3,
    32,
  ),
} as const satisfies Record<string, Rubric>;

/** Wealth (sostanza) lines, form page 4: assets, debts and social deductions on 31 December. */
export const WEALTH_RUBRICS = {
  '29.1': r('titoli e crediti', 'Accounts and securities', 'Avoirs et titres', 4, 33),
  '29.2': r(
    'denaro contante, oro e altri metalli preziosi',
    'Cash, gold and other precious metals',
    'Numéraire, or et autres métaux précieux',
    4,
    34,
  ),
  '29.3': r(
    'assicurazioni sulla vita e di rendita vitalizia, valore di riscatto',
    'Life insurance, surrender value',
    'Assurances sur la vie, valeur de rachat',
    4,
    34,
  ),
  '29.4': r('veicoli a motore', 'Motor vehicles', 'Véhicules à moteur', 4, 34),
  '29.5': r(
    'altri elementi della sostanza mobiliare',
    'Other movable assets',
    'Autres éléments de fortune mobilière',
    4,
    34,
  ),
  '30': r('sostanza immobiliare', 'Your home’s value', 'Valeur de votre logement', 4, 34),
  '31.2': r('sostanza aziendale, attivi mobiliari', 'Business assets', 'Actifs commerciaux', 4, 36),
  '33.1': r('debiti privati', 'Private debts', 'Dettes privées', 4, 36),
  '33.2': r('debiti aziendali', 'Business debts', 'Dettes commerciales', 4, 36),
  '35.1': r(
    'deduzione sociale per i coniugi',
    'Social deduction for spouses',
    'Déduction sociale des époux',
    4,
    36,
  ),
  '35.2': r(
    'deduzione sociale per ogni figlio minorenne',
    'Social deduction per minor child',
    'Déduction sociale par enfant mineur',
    4,
    36,
  ),
} as const satisfies Record<string, Rubric>;

const M4 = 'ti-2025-form-modulo-4';

/**
 * Modulo 4, Spese professionali, one line maker per person: the taxpayer's on the front (p. 1), the
 * spouse's on the back (p. 2), whose field numbers are 50 higher.
 */
function m4(code: number, cifra: string, it: string, en: string, fr: string, guide: number) {
  const one = (n: 0 | 1): [string, Rubric] => [
    String(code + n * 50),
    {
      label: {
        ...label(
          `${cifra} ${it}`,
          `${en}, ${n ? 'spouse' : 'taxpayer'}`,
          `${fr}, ${n ? 'conjoint' : 'contribuable'}`,
        ),
        it: `${cifra} ${cap(it)}`,
      },
      source: `${M4} p. ${n + 1} (cifra ${cifra}, ${code + n * 50}); ${GUIDE} p. ${guide}`,
    },
  ];
  return [one(0), one(1)];
}

/**
 * Modulo 4's lines Taxpresso fills: travel by public transport (2.1), by car or motorbike (2.2), by
 * bike or moped (2.3), meals (3.1), the flat amount for other costs (5.1) or the actual costs (5.2),
 * a side job's flat amount (6.1), and the total (7), which goes to 9.1 or 9.2 of the return.
 */
export const MODULO4 = Object.fromEntries([
  ...m4(
    400,
    '2.1',
    'abbonamento del mezzo pubblico di trasporto',
    'Public transport to work',
    'Transports publics',
    23,
  ),
  ...m4(402, '2.2', 'veicolo privato', 'Car or motorbike to work', 'Voiture ou moto', 23),
  ...m4(
    404,
    '2.3',
    'bicicletta, ciclomotore o motoleggera',
    'Bike or moped to work',
    'Vélo ou cyclomoteur',
    23,
  ),
  ...m4(
    408,
    '3.1',
    'pasto principale fuori casa',
    'Meals away from home',
    'Repas hors du domicile',
    24,
  ),
  ...m4(
    420,
    '5.1',
    'altre spese professionali, forfait',
    'Other professional costs, flat amount',
    'Autres frais professionnels, forfait',
    24,
  ),
  ...m4(
    422,
    '5.2',
    'altre spese professionali, spese effettive',
    'Other professional costs, actual costs',
    'Autres frais professionnels, frais effectifs',
    24,
  ),
  ...m4(
    432,
    '6.1',
    'attività accessoria dipendente, forfait',
    'Side job, flat amount',
    'Activité accessoire, forfait',
    25,
  ),
  ...m4(
    438,
    '7',
    'totale delle spese professionali',
    'Total professional costs',
    'Total des frais professionnels',
    23,
  ),
]) as Readonly<Record<string, Rubric>>;

/** Modulo 4's lines of each person, by what they are: the person's own field numbers. */
export const MODULO4_CODES = {
  transit: { p1: '400', p2: '450' },
  vehicle: { p1: '402', p2: '452' },
  bike: { p1: '404', p2: '454' },
  meals: { p1: '408', p2: '458' },
  otherFlat: { p1: '420', p2: '470' },
  otherActual: { p1: '422', p2: '472' },
  sideFlat: { p1: '432', p2: '482' },
  total: { p1: '438', p2: '488' },
} as const satisfies Record<string, { p1: string; p2: string }>;

/**
 * The federal deduction that has no line of its own: the married couple deduction, which the
 * canton's table of deductions lists among the other deductions (15), for the federal tax only
 * ("Dal reddito dei coniugi/partner registrati", ti-2025-deductions-table p. 1).
 */
export const FEDERAL_RUBRICS = {
  coniugi: {
    label: {
      en: 'Married couple deduction, federal tax only (dal reddito dei coniugi/partner registrati)',
      fr: 'Déduction pour couple marié, impôt fédéral seulement (dal reddito dei coniugi/partner registrati)',
      de: 'Abzug für Ehepaare, nur Bundessteuer (dal reddito dei coniugi/partner registrati)',
      it: 'Deduzione dal reddito dei coniugi/partner registrati, solo imposta federale diretta',
    },
    source:
      'ti-2025-deductions-table p. 1 (15, Dal reddito dei coniugi/partner registrati, imposta federale); ch-2026-ifd-instructions-personnes-physiques p. 9 (Chiffre 23)',
  },
} as const satisfies Record<string, Rubric>;

export type RubricCode = keyof typeof RUBRICS;
export type WealthCode = keyof typeof WEALTH_RUBRICS;

export function rubric(code: string): Rubric | undefined {
  return (RUBRICS as Record<string, Rubric>)[code];
}

/** A line of the federal tax: the return's, Modulo 4's, or the federal-only one. */
export function federalRubric(code: string): Rubric | undefined {
  return (FEDERAL_RUBRICS as Record<string, Rubric>)[code] ?? MODULO4[code] ?? rubric(code);
}

export function wealthRubric(code: string): Rubric | undefined {
  return (WEALTH_RUBRICS as Record<string, Rubric>)[code];
}

/** The person's own number of a line printed once per person. */
export const PERSON_CODES = {
  professional: { p1: '9.1', p2: '9.2' },
  pillar3a: { p1: '11.1', p2: '11.2' },
  training: { p1: '15.3', p2: '15.4' },
} as const satisfies Record<string, { p1: RubricCode; p2: RubricCode }>;

/** Income lines (1 to 7): their total is 8. */
export const INCOME = new Set<string>([
  '1.1',
  '1.2',
  '2',
  '2.1',
  '2.2',
  '3.1',
  '3.2',
  '3.3',
  '3.4',
  '3.5',
  '3.6',
  '4.1',
  '5.1',
  '5.5',
  '6.3',
]);
/** Deductions 9 to 15.5: their total is 16, and 19 = 8 - 16. */
export const DEDUCTIONS = new Set<string>([
  '9.1',
  '9.2',
  '10.3',
  '11.1',
  '11.2',
  '12',
  '13.1',
  '13.2',
  '14.1',
  '14.2',
  '15.2',
  '15.3',
  '15.4',
  '15.5',
]);
/** 20: from 19 to the net income II (21). */
export const CHILDCARE = new Set<string>(['20']);
/** 22.1: from 21 to the net income III (23). */
export const MEDICAL = new Set<string>(['22.1']);
/** 24 and the social deductions 25: from 23 to the net income IV (26). */
export const SOCIAL = new Set<string>(['24', '25.1']);
/** 27: from 26 to the taxable income (28). */
export const EXEMPTION = new Set<string>(['27']);
/** Wealth: assets (32), debts (34), social deductions (36). */
export const ASSETS = new Set<string>(['29.1', '29.2', '29.3', '29.4', '29.5', '30', '31.2']);
export const DEBTS = new Set<string>(['33.1', '33.2']);
export const WEALTH_SOCIAL = new Set<string>(['35.1', '35.2']);

/** Modulo 4's lines but its totals: a person's professional costs, line by line. */
export const MODULO4_LINES = new Set<string>(
  Object.keys(MODULO4).filter((c) => c !== '438' && c !== '488'),
);
/**
 * The federal deductions 9 to 15.5 (their total is 16): the return's, with Modulo 4's lines in
 * place of 9.1 and 9.2, and the married couple deduction (15).
 */
export const FEDERAL_DEDUCTIONS = new Set<string>([
  ...[...DEDUCTIONS].filter((c) => c !== '9.1' && c !== '9.2'),
  ...MODULO4_LINES,
  'coniugi',
]);
