// The Neuchâtel return (déclaration d'impôt des personnes physiques), line by line: page 2 of the
// form with its lines 1.11 to 11, each with the code printed beside it (120 to 1220), as the guide
// shows them filled in (ne-2025-guide-instructions-generales-pp p. 16 and 19). Lines 1 and 2 have a
// column for each person ("Contribuable colonne A", "Contribuable colonne B") and the business's
// wealth; from line 3 on, one amount of income for the household and one of wealth. Then the
// questions of the form's last page (Informations complémentaires, p. 14: 2 for alimony, 3 for lump
// sums). The annexes whose totals carry to page 2 come first, as the guide fills them first: annex 1
// (titres, to 3.1; p. 21 to 25), annex 2 (professional costs, life insurance, pension savings, debts:
// to 5.2, 6.1, 6.2, 6.4; p. 34 to 41) and annex 5 (the home its owners live in, to 4.1; p. 28).
//
// Source (docs/sources/ne/manifest.json): the 2025 guide, which reproduces page 2 and the annexes.
// The printed return itself is not in the sources library, nor is the guide of 2026
// (docs/sources/ne/NOTES.md, Gaps), so the map is flagged provisional. Every value is typed in
// Clic&Tax (the canton's program, installed on the computer) or on the paper return.
//
// Not mapped as values: the details of annexes 3 (medical costs), 4 (parties and donations), 6 (the
// self-employed) and 9 (childcare and training), whose totals are on page 2; the federal tax (the
// return has no federal part: the tax office works it out, guide p. 12).
import { lumpSumRubric, type LumpSumPlace } from '@taxpresso/filing-ge';
import type {
  FormColumn,
  FormMap,
  FormPage,
  FormPart,
  FormRubric,
  Gloss,
} from '@taxpresso/filing-ge';
import { label, type Text } from '@taxpresso/rules-ch';

export const NE_PAGE_IDS = ['A1', 'A2', 'A5', 'P2', 'IC', 'A3', 'A4', 'A6', 'A9'] as const;
export type NePageId = (typeof NE_PAGE_IDS)[number];

type Options = Partial<Pick<FormRubric<NePageId>, 'code' | 'nature' | 'role' | 'columns'>> & {
  parts?: readonly FormPart[];
  page?: string;
  supported?: boolean;
};

/** French typography: a no-break space before a colon, a semicolon and a percent sign. */
const frTypo = (s: string) => s.replace(/ ?: /g, '\u00a0: ').replace(/ ([%;])/g, '\u00a0$1');

const g = (en: string, fr: string): Gloss => ({ ...label(en, fr), fr: frTypo(fr) });

const GUIDE = 'ne-2025-guide-instructions-generales-pp';

const WEALTH: readonly FormColumn[] = ['wealth'];
const BOTH: readonly FormColumn[] = ['icc', 'wealth'];
/** A line with an amount for each person: column A and column B. */
const PEOPLE = { parts: ['A', 'B'] as const satisfies readonly FormPart[] };
const OUT = { supported: false };
const TOTAL = { role: 'total' as const };
const REPORT = { role: 'report' as const };
const COMPUTED = { role: 'computed' as const };

/** Where the guide shows and explains each page. */
const EXPLAINED: Record<NePageId, string> = {
  A1: `${GUIDE} p. 21 to 25 (annexe 1)`,
  A2: `${GUIDE} p. 34 to 41 (annexe 2)`,
  A5: `${GUIDE} p. 28 to 32 (annexe 5)`,
  P2: `${GUIDE} p. 16 and 19 (page 2 de la déclaration)`,
  IC: `${GUIDE} p. 14 (Informations complémentaires)`,
  A3: `${GUIDE} p. 45 (annexe 3)`,
  A4: `${GUIDE} p. 46 (annexe 4)`,
  A6: `${GUIDE} p. 17 (annexe 6)`,
  A9: `${GUIDE} p. 44 and 45 (annexe 9)`,
};

/** A line maker for one section of one page, with that section's defaults. */
function on(page: NePageId, section: string, defaults: Options = {}) {
  return (key: string, label: string, en: string, fr: string, options: Options = {}) => {
    const o = { ...defaults, ...options };
    const rubric: FormRubric<NePageId> = {
      key,
      code: o.code ?? key,
      page,
      section,
      person: 'household',
      label,
      gloss: g(en, fr),
      nature: o.nature ?? 'deduction',
      role: o.role ?? 'input',
      format: 'money',
      columns: o.columns ?? ['icc'],
      ...(o.parts ? { parts: o.parts } : {}),
      supported: o.supported ?? true,
      source: o.page ? `${GUIDE} p. ${o.page}` : EXPLAINED[page],
    };
    return rubric;
  };
}

// ---- The annexes that carry to page 2 -----------------------------------------------------------

function annexes(): FormRubric<NePageId>[] {
  const titres = on('A1', 'totaux', { nature: 'income', code: '1', page: '21 to 25' });
  const costs = on('A2', 'professionnel', { code: '2', ...PEOPLE, page: '37 to 39' });
  const savings = on('A2', 'prevoyance', { code: '2', ...PEOPLE, page: '35' });
  const debts = on('A2', 'dettes', { code: '2', ...TOTAL, page: '36' });
  const home = on('A5', 'immeuble', { nature: 'income', code: '5', page: '28' });
  return [
    titres(
      'A1-R',
      'Rendements bruts',
      'Gross income of the accounts and securities',
      'Rendements bruts des comptes et des titres',
    ),
    titres(
      'A1-C',
      'Déduction des frais d’administration de titres',
      'Costs of keeping your securities, taken off their income',
      'Frais d’administration des titres, déduits du rendement',
      { nature: 'deduction' },
    ),
    titres(
      'A1-T',
      'Total II à reporter sous chiffre 3.1 de la déclaration',
      'Total of the securities list: income and value on 31 December (to line 3.1)',
      'Total de l’état des titres : rendement et valeur au 31 décembre (au chiffre 3.1)',
      { ...TOTAL, columns: BOTH },
    ),
    costs(
      'A2-A',
      'A. Frais de déplacements',
      'Travel to work',
      'Frais de déplacement entre le domicile et le travail',
    ),
    costs(
      'A2-B',
      'B. Repas pris hors du domicile',
      'Lunch away from home',
      'Repas hors du domicile',
    ),
    costs(
      'A2-C',
      'C. Autres frais professionnels',
      'Other professional costs: the 3 % flat or the actual costs',
      'Autres frais professionnels : forfait de 3 % ou frais effectifs',
    ),
    on('A2', 'assurances-vie', { code: '2', ...TOTAL, nature: 'wealth', page: '34' })(
      'A2-V',
      'Valeurs fiscales des assurances sur la vie, total à reporter sous chiffre 5.2',
      'Life insurance: the surrender values, total (to line 5.2)',
      'Assurances sur la vie : valeurs de rachat, total (au chiffre 5.2)',
      { columns: WEALTH },
    ),
    savings(
      'A2-LPP',
      'Prévoyance professionnelle (2ème pilier)',
      'Pension fund buy-ins you paid yourself',
      'Rachats de prévoyance professionnelle payés directement',
    ),
    savings(
      'A2-3A',
      'Prévoyance individuelle liée (3ème pilier A)',
      'Pillar 3a',
      'Prévoyance individuelle liée (pilier 3a)',
    ),
    debts(
      'A2-I',
      'Intérêts échus, total à reporter sous la colonne revenu du chiffre 6.2',
      'Interest on your debts, total (to line 6.2, income)',
      'Intérêts de vos dettes, total (au chiffre 6.2, revenu)',
    ),
    debts(
      'A2-D',
      'Montant de la dette au 31.12, total à reporter sous la colonne fortune du chiffre 6.2',
      'Debts on 31 December, total (to line 6.2, wealth)',
      'Dettes au 31 décembre, total (au chiffre 6.2, fortune)',
      { nature: 'wealth', columns: WEALTH },
    ),
    home(
      'A5-F',
      'Estimation cadastrale du canton de Neuchâtel à reporter au chiffre 4.1',
      'Your home’s cadastral value (to line 4.1, wealth)',
      'Estimation cadastrale de votre logement (au chiffre 4.1, fortune)',
      { nature: 'wealth', columns: WEALTH },
    ),
    home(
      'A5-R',
      'Valeur locative privée',
      'Rental value of the home you live in',
      'Valeur locative du logement que vous habitez',
      { page: '28 and 29' },
    ),
    home(
      'A5-E',
      'Frais d’entretien forfaitaires ou effectifs',
      'Upkeep of your home: the flat amount or the actual costs, whichever is higher',
      'Frais d’entretien de votre logement : le forfait ou les frais effectifs, le plus élevé',
      { nature: 'deduction', page: '30 to 32' },
    ),
    home(
      'A5-N',
      'Revenu net ou excédent de dépenses de l’immeuble neuchâtelois',
      'Rental value less upkeep (to line 4.1); below zero when the upkeep is higher',
      'Valeur locative moins entretien (au chiffre 4.1) ; au-dessous de zéro si l’entretien est plus élevé',
      TOTAL,
    ),
  ];
}

// ---- Page 2: income -------------------------------------------------------------------------------

function income(): FormRubric<NePageId>[] {
  const work = on('P2', '1', { nature: 'income', ...PEOPLE });
  const pension = on('P2', '2', { nature: 'income', ...PEOPLE });
  const capital = on('P2', '3', { nature: 'income', columns: BOTH });
  const property = on('P2', '4', { nature: 'income', columns: BOTH });
  const rest = on('P2', '5', { nature: 'wealth', columns: WEALTH, page: '34' });
  return [
    work(
      '1.11',
      'Revenu d’une activité dépendante principale (salaire net selon certificat de salaire)',
      'Main employment: the net salary (salary certificate, box 11)',
      'Activité dépendante principale : le salaire net (certificat de salaire, chiffre 11)',
      { page: '16 (code 120)' },
    ),
    work(
      '1.12',
      'Revenu d’une activité dépendante accessoire (salaire net selon certificat de salaire)',
      'Side job: its net salary',
      'Activité accessoire : son salaire net',
      { page: '16 (code 140)' },
    ),
    work(
      '1.13',
      'Indemnités non comprises dans le certificat de salaire',
      'Allowances not on the salary certificate (family allowances paid by a fund, for instance)',
      'Indemnités hors certificat de salaire (allocations familiales versées par une caisse, par exemple)',
      { page: '17 (code 160)' },
    ),
    work(
      '1.21',
      'Activité indépendante principale, contribuable colonne A',
      'Your business’s net result, column A, from annex 6, and its net assets; a loss is below zero',
      'Résultat net de votre activité indépendante, colonne A, de l’annexe 6, et sa fortune ; une perte est au-dessous de zéro',
      { columns: BOTH, page: '17 (code 180)' },
    ),
    work(
      '1.22',
      'Activité indépendante principale, contribuable colonne B',
      'The business’s net result, column B, from annex 6, and its net assets; a loss is below zero',
      'Résultat net de l’activité indépendante, colonne B, de l’annexe 6, et sa fortune ; une perte est au-dessous de zéro',
      { columns: BOTH, page: '17 (code 200)' },
    ),
    work(
      '1.23',
      'Activité indépendante principale hors du canton',
      'A business in another canton',
      'Activité indépendante dans un autre canton',
      { ...OUT, columns: BOTH, page: '17 (code 220)' },
    ),
    work(
      '1.24',
      'Activité indépendante accessoire',
      'The net result of a business beside a job, from annex 6, and its net assets; a loss is below zero',
      'Résultat net d’une activité indépendante accessoire, de l’annexe 6, et sa fortune ; une perte est au-dessous de zéro',
      { columns: BOTH, page: '18 (code 240)' },
    ),
    work(
      '1.31',
      'Administrateur·trice de sociétés (honoraires, tantièmes, jetons de présence, etc.)',
      'Board member fees',
      'Tantièmes d’administrateur',
      { ...OUT, page: '18 (code 260)' },
    ),
    work(
      '1.32',
      'Sociétés : simple / en nom collectif / en commandite',
      'A share in a partnership',
      'Part à une société de personnes',
      { ...OUT, columns: BOTH, page: '18 (code 280)' },
    ),
    work(
      '1.33',
      'Divers (brevets, licences, droits d’auteur, etc.)',
      'Patents, licences, royalties and the like',
      'Brevets, licences, droits d’auteur, etc.',
      { ...OUT, page: '18 (code 300)' },
    ),
    work(
      '1.41',
      'Assurance-chômage (AC), service militaire, protection civile (APG) et allocations de maternité',
      'Unemployment, military service and maternity benefits not on a salary certificate',
      'Indemnités de chômage, de service militaire et de maternité hors certificat de salaire',
      { page: '18 (code 320)' },
    ),
    work(
      '1.42',
      'Maladie et accidents, assurance invalidité (indemnités journalières)',
      'Daily allowances for sickness, accident and disability not on a salary certificate',
      'Indemnités journalières de maladie, d’accident et d’invalidité hors certificat de salaire',
      { page: '18 (code 340)' },
    ),
    pension('2.1', '1er Pilier : AVS/AI', 'AVS/AI pensions', 'Rentes AVS et AI', {
      page: '19 (code 380)',
    }),
    pension(
      '2.2',
      '2ème Pilier : prévoyance professionnelle et assurance militaire',
      'Pension fund pensions',
      'Rentes de la caisse de pension',
      { page: '19 (code 400)' },
    ),
    pension(
      '2.3',
      '3ème Pilier A : prévoyance individuelle liée',
      'Pillar 3a pensions',
      'Rentes du pilier 3a',
      { ...OUT, page: '20 (code 420)' },
    ),
    pension(
      '2.4',
      '3ème Pilier B : autres rentes et pensions',
      'Other pensions (for a life annuity, its taxable share)',
      'Autres rentes (pour une rente viagère, sa part imposable)',
      { page: '20 (code 440)' },
    ),
    pension(
      '2.5',
      'Pensions alimentaires pour le/la contribuable et ses enfants (report du chiffre 2 au verso)',
      'Alimony and child support received (details under 2 of the last page)',
      'Pensions alimentaires reçues (le détail au chiffre 2 de la dernière page)',
      { page: '20 (code 460)' },
    ),
    pension(
      '2.6',
      'Total des revenus de l’activité, rentes et pensions (chiffres 1.11 à 2.5)',
      'Total of lines 1.11 to 2.5, each person’s column',
      'Total des chiffres 1.11 à 2.5, colonne par colonne',
      { ...TOTAL, page: '16 and 20 (code 480)' },
    ),
    on('P2', '2', { nature: 'income' })(
      '2.7',
      'Total des revenus de l’activité, rentes et pensions, contribuable colonne B (report du chiffre 2.6)',
      'Column B’s total, carried under column A',
      'Total de la colonne B, reporté sous la colonne A',
      { ...REPORT, page: '16 and 20 (code 500)' },
    ),
    capital(
      '3.1',
      'Placements privés y compris compte salaire, CCP, fonds de rénovation PPE, gains dans les loteries, etc.',
      'Accounts and securities: their net income and their value on 31 December, from annex 1',
      'Comptes et titres : rendement net et valeur au 31 décembre, de l’annexe 1',
      { ...REPORT, page: '21 (code 520)' },
    ),
    capital(
      '3.2',
      'Numéraire, billets de banque, pierres et métaux précieux',
      'Cash, gold and other precious metals',
      'Espèces, or et autres métaux précieux',
      { nature: 'wealth', columns: WEALTH, page: '26 (code 540)' },
    ),
    capital(
      '3.3',
      'Divers (part à une succession non partagée, etc.)',
      'A share of an undivided estate',
      'Part à une succession non partagée',
      { ...OUT, page: '26 (code 560)' },
    ),
    property(
      '4.1',
      'Immeubles neuchâtelois',
      'Your home: its rental value less its upkeep, and its cadastral value, from annex 5',
      'Votre logement : valeur locative moins entretien, et estimation cadastrale, de l’annexe 5',
      { ...REPORT, page: '28 (code 580)' },
    ),
    property(
      '4.2',
      'Immeubles hors canton et à l’étranger',
      'Property in another canton or abroad',
      'Immeubles dans un autre canton ou à l’étranger',
      { ...OUT, page: '33 (code 600)' },
    ),
    on('P2', '5', { nature: 'income' })(
      '5.1',
      'Autres revenus (droit d’habitation gratuit, sous-location, etc.)',
      'Other income, its kind stated',
      'Autres revenus, nature précisée',
      { page: '34 (code 620)' },
    ),
    rest(
      '5.2',
      'Assurances sur la vie, valeurs de rachat (y compris excédents)',
      'Life and annuity insurance: the surrender value',
      'Assurances-vie et de rentes : la valeur de rachat',
      { ...REPORT, page: '34 (code 640)' },
    ),
    rest(
      '5.3',
      'Auto, moto, etc.',
      'Cars, motorbikes and the like, in whole CHF 1,000; a leased one is not declared',
      'Voitures, motos, etc., au millier de francs inférieur ; un véhicule en leasing ne se déclare pas',
      { page: '34 (code 680)' },
    ),
    rest(
      '5.4',
      'Autres biens (bateaux, œuvres d’art, collections, etc.)',
      'Boats, works of art, collections and other assets',
      'Bateaux, œuvres d’art, collections et autres biens',
      { page: '34 (code 700)' },
    ),
    on('P2', '5', { nature: 'income', columns: BOTH })(
      '5.5',
      'Total du revenu (chiffres 2.6 à 5.1) et de la fortune (chiffres 1.21 à 5.4)',
      'Total income (lines 2.6 to 5.1) and total wealth (lines 1.21 to 5.4)',
      'Total du revenu (chiffres 2.6 à 5.1) et de la fortune (chiffres 1.21 à 5.4)',
      { ...TOTAL, page: '16 (code 720)' },
    ),
  ];
}

// ---- Page 2: deductions, down to the taxable income --------------------------------------------------

function deductions(): FormRubric<NePageId>[] {
  const d = on('P2', '6');
  const social = on('P2', '7', { ...COMPUTED, page: '47' });
  const both = on('P2', '6', { ...TOTAL, nature: 'income', columns: BOTH });
  return [
    d(
      '6.1',
      'Cotisations à la prévoyance professionnelle (2ème pilier) et à la prévoyance individuelle liée (3ème pilier A)',
      'Pillar 3a and pension fund buy-ins, both persons together, from annex 2',
      'Pilier 3a et rachats de caisse de pension, les deux personnes ensemble, de l’annexe 2',
      { ...REPORT, page: '35 (code 740)' },
    ),
    d(
      '6.2',
      'Intérêts passifs, dettes',
      'Interest on your debts and the debts on 31 December, from annex 2',
      'Intérêts passifs et dettes au 31 décembre, de l’annexe 2',
      { ...REPORT, columns: BOTH, page: '36 (code 760)' },
    ),
    d(
      '6.3',
      'Rentes viagères et charges durables',
      'Annuities paid and lasting charges',
      'Rentes viagères versées et charges durables',
      { ...OUT, page: '36 (code 780)' },
    ),
    d(
      '6.4',
      'Dépenses professionnelles liées au revenu d’une activité dépendante principale',
      'Professional costs of the main jobs, both persons together, from annex 2',
      'Dépenses professionnelles des activités principales, les deux personnes ensemble, de l’annexe 2',
      { ...REPORT, page: '37 to 39 (code 820)' },
    ),
    d(
      '6.5',
      'Frais pour activité dépendante accessoire (20 %, minimum Fr. 800, maximum Fr. 2400)',
      'Side job costs: the 20 % flat',
      'Frais de l’activité accessoire : forfait de 20 %',
      { ...COMPUTED, page: '40 (code 840)' },
    ),
    d(
      '6.6',
      'Report de perte de l’activité indépendante des exercices antérieurs',
      'Losses of your business’s earlier years, not yet deducted',
      'Pertes des années antérieures de votre activité indépendante, pas encore déduites',
      { page: '40 (code 850)' },
    ),
    d(
      '6.7',
      'Cotisations AVS / AI / APG / AC versées par des assurés·es sans activité lucrative',
      'AVS contributions of someone who doesn’t work',
      'Cotisations AVS d’une personne sans activité lucrative',
      { ...OUT, page: '40 (code 870)' },
    ),
    d(
      '6.8',
      'Primes d’assurance-vie, maladie, accident et intérêts des capitaux d’épargne',
      'Insurance premiums and interest on savings, up to the maximum (annex 2)',
      'Primes d’assurance et intérêts d’épargne, jusqu’au maximum (annexe 2)',
      { ...COMPUTED, page: '41 (code 875)' },
    ),
    d(
      '6.9',
      'Déduction sur l’un des revenus du travail des conjoints·es',
      'Both spouses work',
      'Les deux conjoints travaillent',
      { ...COMPUTED, page: '42 (code 885)' },
    ),
    d(
      '6.10',
      'Pensions alimentaires versées à l’ex-conjoint·e et/ou pour les enfants mineurs (report du chiffre 2 au verso)',
      'Alimony and child support paid (details under 2 of the last page)',
      'Pensions alimentaires versées (le détail au chiffre 2 de la dernière page)',
      { page: '42 (code 890)' },
    ),
    d('6.11', 'Frais liés à un handicap', 'Disability-related costs', 'Frais liés à un handicap', {
      ...OUT,
      page: '43 (code 892)',
    }),
    d(
      '6.12',
      'Versements aux partis politiques',
      'Payments to political parties',
      'Versements aux partis politiques',
      { page: '43 (code 895)' },
    ),
    d(
      '6.13',
      'Frais de garde (pour enfants de moins de 14 ans)',
      'Childcare for children under 14 (annex 9)',
      'Frais de garde des enfants de moins de 14 ans (annexe 9)',
      { page: '44 (code 897)' },
    ),
    d(
      '6.14',
      'Frais de formation et de perfectionnement à des fins professionnelles',
      'Professional training (annex 9)',
      'Formation et perfectionnement professionnels (annexe 9)',
      { page: '45 (code 900)' },
    ),
    d(
      '6.15',
      'Total des déductions (chiffres 6.1 à 6.14)',
      'Total of the deductions, lines 6.1 to 6.14',
      'Total des déductions, chiffres 6.1 à 6.14',
      { ...TOTAL, columns: BOTH, page: '16 (code 905)' },
    ),
    both(
      '6.16',
      'Revenu et fortune nets 1 (chiffre 5.5 moins chiffre 6.15)',
      'Net income and net wealth: 5.5 less 6.15',
      'Revenu et fortune nets : 5.5 moins 6.15',
      { page: '16 (code 915)' },
    ),
    d(
      '6.17',
      'Frais médicaux',
      'Medical costs above 5 % of line 6.16 (annex 3)',
      'Frais médicaux au-delà de 5 % du chiffre 6.16 (annexe 3)',
      { ...COMPUTED, page: '45 (code 925)' },
    ),
    d(
      '6.18',
      'Versements bénévoles, dons maximum 5 % du chiffre 6.16',
      'Donations, at most 5 % of line 6.16 (annex 4)',
      'Dons, au plus 5 % du chiffre 6.16 (annexe 4)',
      { ...COMPUTED, page: '46 (code 930)' },
    ),
    both(
      '6.19',
      'Revenu et fortune nets 2 (6.16 moins 6.17 et 6.18)',
      'Net income after medical costs and donations; net wealth',
      'Revenu net après les frais médicaux et les dons ; fortune nette',
      { page: '16 (code 935)' },
    ),
    social(
      '7.1',
      'Contribuables et familles à revenus modestes',
      'Deduction for a modest income (it shrinks as the income grows)',
      'Déduction pour revenu modeste (elle diminue quand le revenu augmente)',
      { page: '47 (code 950)' },
    ),
    social('7.2', 'Enfant(s) à charge', 'Child deduction', 'Déduction pour enfants', {
      page: '47 (code 995)',
    }),
    social(
      '7.3',
      'Personne(s) nécessiteuse(s) à charge',
      'A person in need you support',
      'Personne nécessiteuse à charge',
      { ...OUT, page: '48 (code 1115)' },
    ),
    social(
      '7.4',
      'Total des déductions sociales (chiffres 7.1 à 7.3)',
      'Total of the social deductions, lines 7.1 to 7.3',
      'Total des déductions sociales, chiffres 7.1 à 7.3',
      { ...TOTAL, page: '16 (code 1140)' },
    ),
    on('P2', '8', { ...OUT, nature: 'info', columns: BOTH, page: '49 (code 1180)' })(
      '9',
      'À déduire : part non imposable des actions et parts sociales des sociétés suisses non cotées',
      'Unlisted Swiss shares: the part not taxed',
      'Titres suisses non cotés : la part non imposable',
    ),
    on('P2', '8', { ...OUT, nature: 'info', columns: BOTH, page: '49 (code 1200)' })(
      '10',
      'Part proportionnelle du revenu et de la fortune non imposables dans le canton',
      'What another canton or country taxes: the tax office works it out',
      'Ce qu’un autre canton ou pays impose : l’administration le calcule',
    ),
    on('P2', '8', { ...TOTAL, nature: 'income', columns: BOTH, page: '49 (code 1220)' })(
      '11',
      'Revenu et fortune imposables',
      'Taxable income (in whole CHF 100); taxable wealth (in whole CHF 1,000)',
      'Revenu imposable (par CHF 100 entiers) ; fortune imposable (par CHF 1’000 entiers)',
    ),
  ];
}

// ---- The last page's questions, and the annexes Taxpresso doesn't fill in -------------------------------

function rest(): FormRubric<NePageId>[] {
  const ic = on('IC', 'questions', { ...OUT, nature: 'info', columns: ['amount'], page: '14' });
  const annex = (page: 'A3' | 'A4' | 'A6' | 'A9') =>
    on(page, 'annexe', { ...OUT, nature: 'info', columns: ['amount'], code: page.slice(1) });
  return [
    ic(
      'IC-1',
      'Interruptions de travail non payées et sans indemnités',
      'Unpaid breaks from work',
      'Interruptions de travail non payées',
      { code: '1' },
    ),
    ic(
      'IC-2',
      'Pensions alimentaires touchées ou versées',
      'Alimony and child support: the other person’s name and address, and what is for whom',
      'Pensions alimentaires : nom et adresse de l’autre personne, et ce qui revient à chacun',
      { code: '2' },
    ),
    lumpSumRubric<NePageId>({
      key: 'IC-3',
      code: '3',
      page: 'IC',
      section: 'questions',
      label: 'Prestations en capital (caisses de pensions, 3ème pilier A, etc.)',
      what: 'each',
      source: `${GUIDE} p. 14 and 50`,
    }),
    annex('A3')(
      'A3',
      'Annexe 3 (frais médicaux et frais liés à un handicap)',
      'Medical costs, bill by bill (to line 6.17)',
      'Frais médicaux, facture par facture (au chiffre 6.17)',
    ),
    annex('A4')(
      'A4',
      'Annexe 4 (partis politiques et versements bénévoles)',
      'Payments to parties and donations, one by one (to lines 6.12 and 6.18)',
      'Versements aux partis et dons, un par un (aux chiffres 6.12 et 6.18)',
    ),
    annex('A6')(
      'A6',
      'Annexe 6 (activité indépendante)',
      'Self-employment, from the accounts (to lines 1.21, 1.22 and 1.24)',
      'Activité indépendante, selon les comptes (aux chiffres 1.21, 1.22 et 1.24)',
    ),
    annex('A9')(
      'A9',
      'Annexe 9 (frais de garde et de formation)',
      'Childcare per child and training, bill by bill (to lines 6.13 and 6.14)',
      'Frais de garde par enfant et formation, facture par facture (aux chiffres 6.13 et 6.14)',
    ),
  ];
}

// ---- Pages ------------------------------------------------------------------------------------------

const section = (id: string, title: string, en: string, fr: string) => ({
  id,
  title,
  gloss: g(en, fr),
});

function pages(y: number): FormPage<NePageId>[] {
  const page = (
    id: NePageId,
    title: string,
    gloss: Gloss,
    pdfPage: number,
    sections: ReturnType<typeof section>[],
    supported = true,
  ): FormPage<NePageId> => ({
    id,
    title: `${title} ${y}`,
    gloss,
    pdfPage,
    supported,
    sections,
    source: EXPLAINED[id],
  });
  const apart = (id: 'A3' | 'A4' | 'A6' | 'A9', en: string, fr: string, pdfPage: number) =>
    page(
      id,
      `Annexe ${id.slice(1)}`,
      g(en, fr),
      pdfPage,
      [section('annexe', `Annexe ${id.slice(1)}`, en, fr)],
      false,
    );
  return [
    page(
      'A1',
      'Annexe 1 «État des titres»',
      g(
        'The securities list: accounts and securities, their income and value (to line 3.1)',
        'L’état des titres : comptes et titres, rendement et valeur (au chiffre 3.1)',
      ),
      21,
      [section('totaux', 'Totaux', 'Totals', 'Totaux')],
    ),
    page(
      'A2',
      'Annexe 2',
      g(
        'Professional costs, life insurance, pension savings and debts (to lines 5.2, 6.1, 6.2 and 6.4)',
        'Dépenses professionnelles, assurances-vie, prévoyance et dettes (aux chiffres 5.2, 6.1, 6.2 et 6.4)',
      ),
      34,
      [
        section(
          'professionnel',
          'Dépenses professionnelles',
          'Professional costs',
          'Frais professionnels',
        ),
        section(
          'assurances-vie',
          'Valeurs fiscales des assurances sur la vie',
          'Life insurance',
          'Assurances sur la vie',
        ),
        section(
          'prevoyance',
          'Prévoyance professionnelle (2ème pilier) et prévoyance individuelle liée (3ème pilier A)',
          'Pension savings',
          'Prévoyance',
        ),
        section(
          'dettes',
          'État des dettes au 31 décembre',
          'Debts and their interest',
          'Intérêts et dettes',
        ),
      ],
    ),
    page(
      'A5',
      'Annexe 5',
      g(
        'The home you own and live in (to line 4.1)',
        'Le logement dont vous êtes propriétaire et que vous habitez (au chiffre 4.1)',
      ),
      28,
      [
        section(
          'immeuble',
          'Immeuble faisant partie de la fortune privée',
          'The home',
          'Le logement',
        ),
      ],
    ),
    page(
      'P2',
      'Page 2 de la déclaration',
      g(
        'Income, wealth and deductions (lines 1.11 to 11)',
        'Revenus, fortune et déductions (chiffres 1.11 à 11)',
      ),
      16,
      [
        section(
          '1',
          '1 Revenu de l’activité et fortune commerciale',
          'Income from work',
          'Revenu de l’activité',
        ),
        section('2', '2 Rentes et pensions', 'Pensions', 'Rentes et pensions'),
        section(
          '3',
          '3 Revenu et fortune provenant de titres, autres placements de capitaux et créances',
          'Accounts and securities',
          'Titres et placements',
        ),
        section('4', '4 Revenu et fortune immobiliers', 'Property', 'Immeubles'),
        section(
          '5',
          '5 Autres revenus et éléments de la fortune',
          'Other income and other assets',
          'Autres revenus et autres éléments de la fortune',
        ),
        section(
          '6',
          '6 Déductions sur le revenu et la fortune',
          'Deductions from income and wealth',
          'Déductions sur le revenu et la fortune',
        ),
        section(
          '7',
          '7 Déductions sociales sur le revenu',
          'Social deductions',
          'Déductions sociales',
        ),
        section(
          '8',
          '8 à 11 Revenu et fortune imposables',
          'Taxable income and wealth',
          'Revenu et fortune imposables',
        ),
      ],
    ),
    page(
      'IC',
      'Informations complémentaires (dernière page)',
      g(
        'The questions of the last page: alimony, lump sums',
        'Les questions de la dernière page : pensions alimentaires, prestations en capital',
      ),
      14,
      [section('questions', 'Informations complémentaires', 'The questions', 'Les questions')],
      true,
    ),
    apart('A3', 'Medical and disability-related costs', 'Frais médicaux et de handicap', 45),
    apart('A4', 'Political parties and donations', 'Partis politiques et dons', 46),
    apart('A6', 'Self-employment', 'Activité indépendante', 17),
    apart('A9', 'Childcare and training', 'Frais de garde et de formation', 44),
  ];
}

/** Shown with every year: the lines are the 2025 guide's, not the printed return's. */
export const NE_FORM_NOTE: Text = {
  en: 'The lines and labels come from the 2025 Neuchâtel guide, which shows the return line by line (ne-2025-guide-instructions-generales-pp): the 2026 guide and Clic&Tax 2026 are not published yet, and Taxpresso doesn’t have the return itself, so check each line in Clic&Tax 2026 or on the return you get in 2027.',
  fr: 'Les chiffres et libellés viennent des instructions neuchâteloises 2025, qui montrent la déclaration ligne par ligne (ne-2025-guide-instructions-generales-pp)\u00a0: les instructions et Clic&Tax 2026 ne sont pas encore publiés, et Taxpresso n’a pas la déclaration elle-même, vérifiez donc chaque chiffre dans Clic&Tax 2026 ou sur la déclaration que vous recevrez en 2027.',
  de: 'Die Ziffern und Bezeichnungen stammen aus der Neuenburger Wegleitung 2025, die die Steuererklärung Zeile für Zeile zeigt (ne-2025-guide-instructions-generales-pp): Die Wegleitung und Clic&Tax 2026 sind noch nicht veröffentlicht, und Taxpresso hat die Steuererklärung selbst nicht, prüfe also jede Zeile in Clic&Tax 2026 oder auf der Steuererklärung, die du 2027 erhältst.',
  it: 'Le cifre e le denominazioni provengono dalla guida neocastellana 2025, che mostra la dichiarazione riga per riga (ne-2025-guide-instructions-generales-pp): la guida 2026 e Clic&Tax 2026 non sono ancora pubblicati, e Taxpresso non ha la dichiarazione stessa, quindi controlla ogni riga in Clic&Tax 2026 o sulla dichiarazione che riceverai nel 2027.',
};

/** Tax year 2026: the 2025 guide's lines, until the 2026 ones are published; flagged provisional. */
export const FORM_NE_2026: FormMap<NePageId> = {
  taxYear: 2026,
  formYear: 2025,
  provisional: true,
  note: NE_FORM_NOTE,
  pages: pages(2026),
  rubrics: [...annexes(), ...income(), ...deductions(), ...rest()],
};

export function neuchatelFormMap(taxYear: number): FormMap<NePageId> {
  if (taxYear === 2026) return FORM_NE_2026;
  throw new Error(`No Neuchâtel form map for ${taxYear}.`);
}

/**
 * Where a lump sum from the 2nd pillar or pillar 3a goes on the return: question 3 of the last page,
 * which asks for each one's origin, kind and amount.
 */
export const NE_LUMP_SUMS = (): readonly LumpSumPlace[] => [
  { code: 'IC-3', person: 'household', each: true },
];
