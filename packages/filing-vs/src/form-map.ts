// The Valais return (Déclaration, personnes physiques: impôts cantonal, communal, impôt fédéral
// direct) and the annexes that feed it, in the order you fill them in: annexe 1 (rentes et pensions,
// allocations pour perte de gains), behind 600, 610 and 720; annexe 2 (état et rendements des
// immeubles), behind 1110; annexe 3 (état des titres), behind 1210, 1800 and
// 3200; annexe 4 (état des dettes), behind 1720, 3600 and 3800; annexe 5 (salaires et frais
// professionnels), one part per person, behind 310, 1910 and 1920; then page 2 (income), page 3
// (deductions) and page 4 (wealth). Every line with its code and its French label as printed; the
// gloss says what it is in plain words.
//
// Source (docs/sources/vs/manifest.json): the 2025 return itself, with its annexes
// (vs-2025-form-personnes-physiques; "p." is the PDF page, the page the form prints). No 2026 return
// is published yet (docs/sources/vs/NOTES.md, Gaps): tax year 2026 uses the 2025 one, flagged
// provisional. Taxpresso starts in Valais with 2026, so there is no map for 2025.
//
// Columns: pages 2 and 3 have one amount for the cantonal, the communal and the federal tax ("Le
// détail de l'impôt fédéral est établi par l'autorité fiscale", p. 3, 6.); page 2 prints a column for
// each person, each with codes of its own (310 for contribuable 1, 310a for contribuable 2); page 4
// is the wealth on 31 December.
//
// Labels: without the number annexe 5 prints before a line, which is its code here (1. to 6.), and
// without the amounts some of them print (annexe 5's "Fr. 15.-", 2520's "max. Fr. 6'290.-"):
// those are the engine's, each cited there (packages/rules-vs), and the 2026 amounts differ.
//
// Not mapped: page 1 (personal details, children), the questions of page 4's section 10. What
// Taxpresso doesn't prepare (partnerships, farming, board fees, property but the home its owners live
// in, lottery winnings, dependants, students' costs, disability costs, property or wealth outside the
// canton) is listed, marked unsupported.
import { lumpSumRubric, lumpSumSection, type LumpSumPlace } from '@taxpresso/filing-ge';
import type {
  FormColumn,
  FormMap,
  FormPage,
  FormPerson,
  FormRubric,
  Gloss,
} from '@taxpresso/filing-ge';
import { label, type Text } from '@taxpresso/rules-ch';

/** Annexes 1 to 5 (annexe 5 for each person), then the return's pages 2, 3 and 4. */
export const VS_PAGE_IDS = ['A1', 'A2', 'A3', 'A4', 'A5-1', 'A5-2', 'P2', 'P3', 'P4'] as const;
export type VsPageId = (typeof VS_PAGE_IDS)[number];

const FORM = 'vs-2025-form-personnes-physiques';

/** Taxpresso's keys for the lines of the annexes, which carry no code of their own. */
export const VS_FORM_KEYS = {
  rental: 'A2-locative',
  upkeepFlat: 'A2-forfait',
  upkeepActual: 'A2-effectifs',
  propertyNet: 'A2-valais',
  securitiesValue: 'A3-fortune',
  securitiesIncome: 'A3-rendements',
  securitiesCosts: 'A3-frais',
  privateDebts: 'A4-privees',
  privateInterest: 'A4-interets',
  businessDebts: 'A4-commerciales',
} as const;

type Options = Partial<
  Pick<FormRubric<VsPageId>, 'code' | 'person' | 'nature' | 'role' | 'columns' | 'supported'>
>;

/** French typography: a no-break space before a colon and a percent sign. */
const frTypo = (s: string) => s.replace(/ ?: /g, ' : ').replace(/ %/g, ' %');
const g = (en: string, fr: string): Gloss => ({ ...label(en, fr), fr: frTypo(fr) });

const AMOUNT: readonly FormColumn[] = ['icc_ifd'];
const WEALTH: readonly FormColumn[] = ['wealth'];
const OUT = { supported: false };
const TOTAL = { role: 'total' as const };
const REPORT = { role: 'report' as const };
const COMPUTED = { role: 'computed' as const };

/** A line maker for one section of one page, with that section's defaults. */
function on(page: VsPageId, at: number, section: string, defaults: Options) {
  return (
    key: string,
    printed: string,
    en: string,
    fr: string,
    options: Options = {},
  ): FormRubric<VsPageId> => {
    const o = { ...defaults, ...options };
    const code = o.code ?? (/^\d/.test(key) ? key : undefined);
    return {
      key,
      ...(code !== undefined ? { code } : {}),
      page,
      section,
      person: o.person ?? 'household',
      label: printed,
      gloss: g(en, fr),
      nature: o.nature ?? 'deduction',
      role: o.role ?? 'input',
      format: 'money',
      columns: o.columns ?? AMOUNT,
      supported: o.supported ?? true,
      source: `${FORM} p. ${at}${code !== undefined && /^\d{3}/.test(code) ? ` (code ${code})` : ''}`,
    };
  };
}

// ---- Annexes 1 to 4 ---------------------------------------------------------------------------------

function annexes(): FormRubric<VsPageId>[] {
  const pensions = on('A1', 5, 'rentes', { nature: 'income', ...TOTAL });
  const daily = on('A1', 5, 'perte', { nature: 'income', ...TOTAL });
  const property = on('A2', 6, 'rendement', { nature: 'income' });
  const titles = on('A3', 9, 'titres', { nature: 'income', ...TOTAL });
  const debts = on('A4', 10, 'privees', { ...TOTAL });
  const K = VS_FORM_KEYS;
  const A: Options = { person: 'A' };
  const B: Options = { person: 'B' };
  return [
    pensions(
      'A1-610',
      'Total des rentes du contribuable à reporter sous code 610',
      'Pension fund, pillar 3a and other pensions, total (to code 610)',
      'Rentes du 2e pilier, du pilier 3a et autres rentes, total (au code 610)',
      A,
    ),
    pensions(
      'A1-610a',
      'Total des rentes du conjoint à reporter sous code 610a',
      'Pension fund, pillar 3a and other pensions, total (to code 610a)',
      'Rentes du 2e pilier, du pilier 3a et autres rentes, total (au code 610a)',
      B,
    ),
    daily(
      'A1-720',
      'Total des allocations pour perte de gains du contribuable 1 à reporter sous code 720',
      'Daily allowances and loss-of-earnings benefits, total (to code 720)',
      'Indemnités journalières et pour perte de gain, total (au code 720)',
      A,
    ),
    daily(
      'A1-720a',
      'Total des allocations pour perte de gains du contribuable 2 à reporter sous code 720a',
      'Daily allowances and loss-of-earnings benefits, total (to code 720a)',
      'Indemnités journalières et pour perte de gain, total (au code 720a)',
      B,
    ),
    property(
      K.rental,
      'Valeur locative des immeubles utilisés à titre privé',
      'The rental value of your home',
      'La valeur locative de votre logement',
    ),
    property(
      K.upkeepFlat,
      'Frais d’entretien forfaitaires',
      'Upkeep of your home, the flat deduction',
      'Entretien de votre logement, au forfait',
      { nature: 'deduction', ...COMPUTED },
    ),
    property(
      K.upkeepActual,
      'Frais d’entretien effectifs',
      'Upkeep of your home, the actual costs, listed on the back',
      'Entretien de votre logement, les frais effectifs, listés au verso',
      { nature: 'deduction' },
    ),
    property(
      K.propertyNet,
      'Total des rendements d’immeubles en Valais (à reporter sous code 1110)',
      'Net income from property (to code 1110)',
      'Revenu net des immeubles (au code 1110)',
      { ...TOTAL },
    ),
    titles(
      K.securitiesValue,
      'Totaux à reporter, fortune sous code 3200',
      'Value on 31 December of the accounts and securities, total (to code 3200)',
      'Valeur au 31 décembre des comptes et titres, total (au code 3200)',
      { nature: 'wealth', columns: WEALTH },
    ),
    titles(
      K.securitiesIncome,
      'Totaux à reporter, rendements sous code 1210',
      'Gross income of the accounts and securities, total (to code 1210)',
      'Rendement brut des comptes et titres, total (au code 1210)',
    ),
    titles(
      K.securitiesCosts,
      'Total frais d’administration des titres (à reporter sous code 1800)',
      'Costs of keeping securities, total (to code 1800)',
      'Frais de gestion des titres, total (au code 1800)',
      { nature: 'deduction' },
    ),
    debts(
      K.privateDebts,
      'Total des dettes privées à reporter sous code 3800',
      'Private debts on 31 December, total (to code 3800)',
      'Dettes privées au 31 décembre, total (au code 3800)',
      { nature: 'wealth', columns: WEALTH },
    ),
    debts(
      K.privateInterest,
      'Total des intérêts passifs à reporter sous code 1720',
      'Interest on private debts, total (to code 1720)',
      'Intérêts des dettes privées, total (au code 1720)',
    ),
    on('A4', 10, 'commerciales', { nature: 'wealth', columns: WEALTH, ...TOTAL })(
      K.businessDebts,
      'Total des dettes commerciales à reporter sous code 3600',
      'The debts of your business on 31 December, total (to code 3600)',
      'Les dettes de votre activité au 31 décembre, total (au code 3600)',
    ),
  ];
}

// ---- Annexe 5: Salaires et frais professionnels, contribuable 1 (A) then contribuable 2 (B) ----------

function annexe5(person: 'A' | 'B'): FormRubric<VsPageId>[] {
  const a = person === 'A';
  const line = on(a ? 'A5-1' : 'A5-2', 11, 'frais', { person });
  const n = a ? '1910' : '1920';
  return [
    on(a ? 'A5-1' : 'A5-2', 11, 'salaires', { person, nature: 'income', ...TOTAL })(
      a ? 'A5-310' : 'A5-310a',
      `Total des salaires à reporter sous code ${a ? '310' : '310a'}`,
      `Net salaries, total (to code ${a ? '310' : '310a'})`,
      `Salaires nets, total (au code ${a ? '310' : '310a'})`,
    ),
    line(
      `${n}.1`,
      'Frais de déplacement jusqu’au lieu de travail',
      'Travel to work',
      'Trajet domicile-travail',
      { code: '1.' },
    ),
    line(
      `${n}.2`,
      'Repas pris hors du domicile',
      'Lunch away from home',
      'Repas hors du domicile',
      {
        code: '2.',
      },
    ),
    line(`${n}.3`, 'Travail par équipe', 'Shift work', 'Travail par équipes', {
      code: '3.',
      ...OUT,
    }),
    line(
      `${n}.4`,
      'Séjour hors du domicile',
      'Staying near work during the week',
      'Séjour près du travail pendant la semaine',
      { code: '4.', ...OUT },
    ),
    line(
      `${n}.5`,
      'Autres dépenses professionnelles',
      'Other professional costs: the flat amount or the actual costs',
      'Autres frais professionnels : le forfait ou les frais effectifs',
      { code: '5.' },
    ),
    line(`${n}.6`, 'Divers (à préciser)', 'Other costs, stated', 'Autres frais, à préciser', {
      code: '6.',
      ...OUT,
    }),
    line(
      `A5-${n}`,
      `Total des frais effectifs à reporter sous code ${n}`,
      `Professional costs, total (to code ${n})`,
      `Frais professionnels, total (au code ${n})`,
      { ...TOTAL },
    ),
  ];
}

// ---- Page 2: the income -----------------------------------------------------------------------------

function income(): FormRubric<VsPageId>[] {
  /** The same line for both people, contribuable 2's code with an "a". */
  const both = (section: string, defaults: Options = {}) => {
    const line = on('P2', 2, section, { nature: 'income', ...defaults });
    return (code: string, printed: string, en: string, fr: string, options: Options = {}) => [
      line(code, printed, en, fr, { ...options, person: 'A' }),
      line(`${code}a`, printed, en, fr, { ...options, person: 'B' }),
    ];
  };
  const self = both('independante');
  const partner = both('societe', OUT);
  const farm = both('agricole', OUT);
  const job = both('salariee');
  const side = both('accessoires');
  const pension = both('rentes');
  const other = on('P2', 2, 'autres', { nature: 'income' });
  const loss: Options = { nature: 'deduction' };
  return [
    ...self(
      '100',
      'Résultat de l’activité indépendante',
      'Your business’s net result, from its accounts; a loss is below zero',
      'Le résultat net de votre activité, selon ses comptes ; une perte est au-dessous de zéro',
    ),
    ...self(
      '110',
      'Pertes commerciales non absorbées',
      'Business losses of earlier years',
      'Pertes commerciales des années précédentes',
      loss,
    ),
    ...self(
      '120',
      'Cotisations personnelles AVS',
      'Your own AVS/AI/APG contributions for the business year',
      'Vos propres cotisations AVS/AI/APG de l’exercice',
      loss,
    ),
    ...self(
      '130',
      'Rendement des titres compris dans le compte de pertes et profits',
      'Income from securities held in your business',
      'Rendement des titres de votre activité',
      { ...loss, ...OUT },
    ),
    ...self(
      '140',
      'Revenu de l’activité indépendante',
      'Income from your business: 100 less 110 to 130',
      'Revenu de votre activité : 100 moins 110 à 130',
      TOTAL,
    ),
    ...partner(
      '150',
      'Revenu provenant de société simple, en nom collectif ou en commandite',
      'A share in a general or limited partnership',
      'Part à une société en nom collectif ou en commandite',
    ),
    ...farm('210', 'Résultat de l’activité agricole et forestière', 'Farming', 'Activité agricole'),
    ...farm(
      '220',
      'Allocations familiales et de naissance (activité indépendante / agriculture)',
      'Family allowances paid by the fund',
      'Allocations familiales versées par la caisse',
      { supported: true },
    ),
    ...job(
      '310',
      'Salaire net y compris les allocations familiales et allocations de naissance (annexe 5)',
      'Main employment, net salary, from annex 5 (salary certificate, box 11)',
      'Activité salariée principale, salaire net, de l’annexe 5 (certificat de salaire, chiffre 11)',
      REPORT,
    ),
    ...job(
      '320',
      'Revenu en nature, part privée aux frais généraux, chômage, allocation familiale, naissance',
      'Unemployment benefits',
      'Indemnités de chômage',
    ),
    ...side(
      '410',
      'Gains accessoires, indépendants',
      'A side business’s earnings',
      'Gains accessoires d’une activité indépendante',
      OUT,
    ),
    ...side(
      '420',
      'Gains accessoires, dépendants : gains nets, forfait 20 %',
      'Side job, net salary less its flat costs',
      'Activité salariée accessoire, salaire net moins le forfait',
    ),
    ...side(
      '500',
      'Revenu d’administration de personnes morales',
      'Board member fees',
      'Tantièmes d’administrateur',
      OUT,
    ),
    ...pension(
      '600',
      'Rentes AVS et AI (sans prestations complémentaires)',
      'AVS/AI pensions',
      'Rentes AVS/AI',
    ),
    ...pension(
      '610',
      'Rentes, pensions, revenus de contrats d’entretien viager et autres rentes',
      'Pension fund, pillar 3a and other pensions, from annex 1',
      'Rentes du 2e pilier, du pilier 3a et autres rentes, de l’annexe 1',
      REPORT,
    ),
    ...pension(
      '720',
      'Allocations pour perte de gains (assurance militaire, APG, indemnités journalières)',
      'Daily allowances and loss-of-earnings benefits, from annex 1',
      'Indemnités journalières et pour perte de gain, de l’annexe 1',
      REPORT,
    ),
    ...pension(
      '721',
      'Prestations non comprises ci-dessus',
      'Other benefits',
      'Autres prestations',
      OUT,
    ),
    ...pension(
      '800',
      'Total des revenus de l’activité lucrative/rentes',
      'Income from work and pensions, total',
      'Revenus du travail et rentes, total',
      TOTAL,
    ),
    other(
      '1110',
      'Revenu de la fortune immobilière, immeubles en Valais (annexe 2)',
      'Net income from property, from annex 2',
      'Revenu net des immeubles, de l’annexe 2',
      REPORT,
    ),
    other(
      '1120',
      'Immeubles sis dans un canton confédéré',
      'Property in another canton',
      'Immeubles dans un autre canton',
      OUT,
    ),
    other('1130', 'Immeubles sis à l’étranger', 'Property abroad', 'Immeubles à l’étranger', OUT),
    other(
      '1210',
      'Revenu de la fortune mobilière, titres ou avoirs privés (annexe 3)',
      'Income from accounts and securities, from annex 3',
      'Rendement des comptes et titres, de l’annexe 3',
      REPORT,
    ),
    other(
      '1220',
      'Titres ou avoirs commerciaux',
      'Income from securities held in your business',
      'Rendement des titres de votre activité',
      OUT,
    ),
    other('1230', 'Gains de loterie', 'Lottery winnings', 'Gains de loterie', OUT),
    other(
      '1300',
      'Revenu provenant de successions non partagées ou autres masses de biens',
      'A share of an undivided estate',
      'Part à une succession non partagée',
      OUT,
    ),
    other(
      '1410',
      'Pensions alimentaires pour l’ex-conjoint(e)',
      'Alimony received',
      'Pension alimentaire reçue',
    ),
    other(
      '1420',
      'Pensions alimentaires pour les enfants',
      'Child support received',
      'Pensions alimentaires reçues pour les enfants',
    ),
    other(
      '1500',
      'Autres revenus (à préciser)',
      'Other income, its kind stated',
      'Autres revenus, nature précisée',
    ),
    other(
      '1600',
      'Total des revenus (codes 800 + 800a + 1110 à 1500)',
      'Total income',
      'Total des revenus',
      TOTAL,
    ),
  ];
}

// ---- Page 3: the deductions --------------------------------------------------------------------------

function deductions(): FormRubric<VsPageId>[] {
  const d = on('P3', 3, 'deductions', {});
  const p = on('P3', 3, 'personnelles', {});
  const A: Options = { person: 'A' };
  const B: Options = { person: 'B' };
  return [
    d(
      '1710',
      'Intérêts passifs attribués à des dettes agricoles (annexe 4)',
      'Interest on farm debts',
      'Intérêts des dettes agricoles',
      OUT,
    ),
    d(
      '1720',
      'Intérêts passifs privés (annexe 4)',
      'Private debt interest, from annex 4',
      'Intérêts des dettes privées, de l’annexe 4',
      REPORT,
    ),
    d(
      '1800',
      'Frais d’administration des titres (annexe 3)',
      'Costs of keeping securities, from annex 3',
      'Frais de gestion des titres, de l’annexe 3',
      REPORT,
    ),
    d(
      '1910',
      'Dépenses professionnelles des salariés (annexe 5), contribuable 1',
      'Professional costs, from annex 5',
      'Frais professionnels, de l’annexe 5',
      { ...REPORT, ...A },
    ),
    d(
      '1920',
      'Dépenses professionnelles des salariés (annexe 5), contribuable 2',
      'Professional costs, from annex 5',
      'Frais professionnels, de l’annexe 5',
      { ...REPORT, ...B },
    ),
    d(
      '2000',
      'Autres déductions (y compris les cotisations AVS non déduites, à préciser)',
      'Other deductions, stated',
      'Autres déductions, à préciser',
      OUT,
    ),
    d(
      '2100',
      '2e pilier, caisse de pension, et en particulier le rachat des années d’assurance',
      'Pension fund buy-ins paid directly (not those of box 10.2)',
      'Rachats de caisse de pension payés directement (pas ceux du chiffre 10.2)',
    ),
    d(
      '2210',
      'Prévoyance individuelle liée (pilier 3a), contribuable 1',
      'Pillar 3a (attach the attestation)',
      'Pilier 3a (joindre l’attestation)',
      A,
    ),
    d(
      '2220',
      'Prévoyance individuelle liée (pilier 3a), contribuable 2',
      'Pillar 3a (attach the attestation)',
      'Pilier 3a (joindre l’attestation)',
      B,
    ),
    d(
      '2300',
      'Total des déductions (codes 1710 à 2220)',
      'Total deductions',
      'Total des déductions',
      TOTAL,
    ),
    d('2400', 'Revenu net (codes 1600 moins 2300)', 'Net income', 'Revenu net', TOTAL),
    p('2510', 'Enfants à charge', 'Child deduction', 'Déduction pour enfants', COMPUTED),
    p(
      '2511',
      'Personnes à charge et personnes nécessiteuses',
      'Another person you support',
      'Autre personne à charge',
      OUT,
    ),
    p(
      '2512',
      'Frais de garde des enfants jusqu’à 14 ans par des tiers',
      'Childcare by others',
      'Garde des enfants par des tiers',
    ),
    p(
      '2512a',
      'Frais de garde de ses propres enfants jusqu’à 14 ans',
      'Looking after your own children',
      'Garde de vos propres enfants',
    ),
    p(
      '2513',
      'Frais d’internat ou de famille d’accueil (étudiant du degré secondaire)',
      'Boarding costs of a pupil or student',
      'Frais d’internat ou de logement d’un élève ou étudiant',
      OUT,
    ),
    p(
      '2514',
      'Frais de logement pour étudiant du degré tertiaire',
      'Boarding costs of a pupil or student',
      'Frais d’internat ou de logement d’un élève ou étudiant',
      OUT,
    ),
    p(
      '2515',
      'Aidants bénévoles d’une personne âgée ou handicapée',
      'Home care',
      'Soins à domicile',
      OUT,
    ),
    p(
      '2520',
      'Sur l’un des revenus du travail des conjoints',
      'Both spouses work',
      'Activité des deux conjoints',
      COMPUTED,
    ),
    p(
      '2530',
      'Pour pensions, rentes et autres (annexe 1)',
      'Older pensions taxed in part',
      'Anciennes rentes imposées en partie',
      OUT,
    ),
    p(
      '2531',
      'Pensions alimentaires versées, rentes et charges durables et revenus non soumis au canton',
      'Alimony and child support paid',
      'Pensions alimentaires versées',
    ),
    p(
      '2560',
      'Primes d’assurance vie, maladie et accidents ; intérêts de capitaux d’épargne (annexe 5)',
      'Insurance premiums and savings interest',
      'Primes d’assurance et intérêts d’épargne',
      COMPUTED,
    ),
    p(
      '2565a',
      'Frais de maladie et de guérison (annexe 5)',
      'Illness and accident costs',
      'Frais de maladie et d’accident',
      { code: '2565 a', ...COMPUTED },
    ),
    p(
      '2565b',
      'Frais liés à un handicap (annexe 5)',
      'Disability costs',
      'Frais liés à un handicap',
      { code: '2565 b', ...OUT },
    ),
    p(
      '2566',
      'Retraités qui maintiennent l’exercice d’une activité lucrative',
      'Working after the reference age',
      'Activité lucrative après l’âge de référence',
      COMPUTED,
    ),
    p(
      '2570a',
      'Prestations bénévoles versées à des personnes morales (annexe 5)',
      'Donations',
      'Dons',
      { code: '2570 a' },
    ),
    p(
      '2570b',
      'Dons en faveur d’un parti politique (annexe 5)',
      'Payments to political parties',
      'Versements aux partis politiques',
      { code: '2570 b' },
    ),
    p(
      '2580',
      'Sur le revenu des apprentis et des étudiants',
      'A taxpayer in training',
      'Contribuable en formation',
      OUT,
    ),
    p(
      '2581',
      'Frais de formation et de perfectionnement',
      'Professional training',
      'Formation continue',
    ),
    p(
      '2590',
      'Revenu déterminant hors du canton (non soumis en Valais)',
      'Income taxed outside Valais',
      'Revenu imposé hors du Valais',
      OUT,
    ),
    p(
      '2600',
      'Revenu net imposable (code 2400 moins codes 2510 à 2590)',
      'Net taxable income: 2400 less 2510 to 2590',
      'Revenu net imposable : 2400 moins 2510 à 2590',
      TOTAL,
    ),
    ...(
      [
        ['1010', 'A', 'Contribuable 1'],
        ['1020', 'B', 'Contribuable 2'],
      ] as const
    ).map(([code, person, who]) =>
      lumpSumRubric<VsPageId>({
        key: code,
        code,
        page: 'P3',
        section: 'capital',
        label: `${who} : 2e pilier (prév. prof.), 3e pilier (A)`,
        what: 'total',
        person: person as FormPerson,
        date: 'Date du paiement',
        source: `${FORM} p. 3 (code ${code})`,
      }),
    ),
  ];
}

// ---- Page 4: the wealth ------------------------------------------------------------------------------

function wealth(): FormRubric<VsPageId>[] {
  const a = on('P4', 4, 'actifs', { nature: 'wealth', columns: WEALTH });
  const l = on('P4', 4, 'passifs', { nature: 'wealth', columns: WEALTH });
  return [
    a(
      '2910',
      'Immeubles d’exploitation (codes 2910 à 2913)',
      'Business property',
      'Immeubles commerciaux',
      OUT,
    ),
    a(
      '2920',
      'Bâtiments privés sur la commune de domicile',
      'Your home’s value',
      'Valeur de votre logement',
    ),
    a(
      '2921',
      'Biens-fonds privés et bâtiments privés sur d’autres communes (codes 2921 à 2923)',
      'Other private property',
      'Autres immeubles privés',
      OUT,
    ),
    a('3010', 'Bétail', 'Livestock', 'Bétail', OUT),
    a('3020', 'Matériel d’exploitation du contribuable', 'Business assets', 'Actifs commerciaux'),
    a(
      '3100',
      'Fortune placée dans des sociétés en nom collectif, en commandite ou simples',
      'A share in a general or limited partnership',
      'Part à une société en nom collectif ou en commandite',
      OUT,
    ),
    a(
      '3200',
      'Titres et autres placements de capitaux (annexe 3)',
      'Accounts and securities, from annex 3',
      'Comptes et titres, de l’annexe 3',
      REPORT,
    ),
    a(
      '3300',
      'Autre fortune, participation à des hoiries',
      'Cash, gold, vehicles, boats and other valuables',
      'Espèces, or, véhicules, bateaux et autres objets de valeur',
    ),
    a(
      '3400',
      'Assurances sur la vie et assurances de rentes ayant une valeur de rachat',
      'Life insurance, surrender value',
      'Assurance-vie, valeur de rachat',
    ),
    a('3500', 'Total des actifs (codes 2910 à 3400)', 'Total assets', 'Total des actifs', TOTAL),
    l('3600', 'Dettes commerciales (annexe 4)', 'Business debts', 'Dettes commerciales', REPORT),
    l('3700', 'Dettes agricoles (annexe 4)', 'Farm debts', 'Dettes agricoles', OUT),
    l(
      '3800',
      'Dettes privées (annexe 4)',
      'Private debts, from annex 4',
      'Dettes privées, de l’annexe 4',
      REPORT,
    ),
    l('3900', 'Déduction forfaitaire', 'Wealth allowance', 'Franchise sur la fortune', COMPUTED),
    l(
      '4000',
      'Total des dettes et de la déduction forfaitaire (codes 3600 à 3900)',
      'Debts and the wealth allowance, total',
      'Dettes et franchise sur la fortune, total',
      TOTAL,
    ),
    l(
      '4100',
      'Fortune nette imposable (codes 3500 moins 4000)',
      'Net taxable wealth: 3500 less 4000',
      'Fortune nette imposable : 3500 moins 4000',
      TOTAL,
    ),
    l(
      '4200',
      'Fortune dans un autre canton ou à l’étranger (codes 4200 et 4300)',
      'Wealth outside Valais',
      'Fortune hors du Valais',
      OUT,
    ),
  ];
}

// ---- Pages -------------------------------------------------------------------------------------------

const section = (id: string, title: string, en: string, fr: string) => ({
  id,
  title,
  gloss: g(en, fr),
});

function pages(): FormPage<VsPageId>[] {
  const page = (
    id: VsPageId,
    title: string,
    pdfPage: number,
    gloss: Gloss,
    sections: ReturnType<typeof section>[],
    person?: FormPerson,
  ): FormPage<VsPageId> => ({
    id,
    title,
    gloss,
    ...(person ? { person } : {}),
    pdfPage,
    supported: true,
    sections,
    source: `${FORM} p. ${pdfPage}`,
  });
  const annexe5Sections = () => [
    section('salaires', 'Salaires nets', 'Net salaries', 'Salaires nets'),
    section('frais', 'Frais professionnels', 'Professional costs', 'Frais professionnels'),
  ];
  return [
    page(
      'A1',
      'Annexe 1, Rentes et pensions',
      5,
      g('Pensions and daily allowances', 'Rentes et indemnités journalières'),
      [
        section('rentes', 'Rentes et pensions', 'Pensions', 'Rentes et pensions'),
        section(
          'perte',
          'Allocations pour perte de gains',
          'Loss-of-earnings allowances',
          'Indemnités pour perte de gain',
        ),
      ],
    ),
    page(
      'A2',
      'Annexe 2, Etat et rendements des immeubles',
      6,
      g(
        'The home you own and live in (to codes 1110 and 2920)',
        'Le logement dont vous êtes propriétaire et que vous habitez (aux codes 1110 et 2920)',
      ),
      [
        section(
          'rendement',
          'Rendement des immeubles',
          'Income from property',
          'Rendement des immeubles',
        ),
      ],
    ),
    page(
      'A3',
      'Annexe 3, Etat des titres et autres placements de capitaux',
      9,
      g(
        'The securities list: the accounts and securities, their income and value (to codes 1210 and 3200)',
        'L’état des titres : comptes et titres, rendement et valeur (aux codes 1210 et 3200)',
      ),
      [section('titres', 'Totaux', 'Totals', 'Totaux')],
    ),
    page(
      'A4',
      'Annexe 4, Etat des dettes au 31 décembre',
      10,
      g(
        'The debts and their interest (to codes 3800, 1720 and 3600)',
        'Les dettes et leurs intérêts (aux codes 3800, 1720 et 3600)',
      ),
      [
        section('privees', 'Dettes privées', 'Private debts', 'Dettes privées'),
        section('commerciales', 'Dettes commerciales', 'Business debts', 'Dettes commerciales'),
      ],
    ),
    page(
      'A5-1',
      'Annexe 5, Salaires et frais professionnels, contribuable 1',
      11,
      g(
        'Salaries and professional costs, person 1',
        'Salaires et frais professionnels, personne 1',
      ),
      annexe5Sections(),
      'A',
    ),
    page(
      'A5-2',
      'Annexe 5, Salaires et frais professionnels, contribuable 2',
      11,
      g(
        'Salaries and professional costs, person 2',
        'Salaires et frais professionnels, personne 2',
      ),
      annexe5Sections(),
      'B',
    ),
    page('P2', 'Déclaration, page 2', 2, g('Income', 'Revenus'), [
      section(
        'independante',
        'Revenu de l’activité indépendante',
        'Self-employment',
        'Activité indépendante',
      ),
      section(
        'societe',
        'Revenu provenant de société simple, en nom collectif ou en commandite',
        'A share in a general or limited partnership',
        'Part à une société en nom collectif ou en commandite',
      ),
      section(
        'agricole',
        'Revenu de l’activité agricole et forestière, allocations familiales',
        'Farming, and family allowances of the self-employed',
        'Agriculture, et allocations familiales des indépendants',
      ),
      section('salariee', 'Revenu de l’activité salariée', 'Salaried work', 'Activité salariée'),
      section('accessoires', 'Gains accessoires', 'Side jobs', 'Activités accessoires'),
      section(
        'rentes',
        '2. Rentes, pensions et autres indemnités',
        'Pensions and daily allowances',
        'Rentes et indemnités journalières',
      ),
      section('autres', '3. Autres revenus', 'Other income', 'Autres revenus'),
    ]),
    page('P3', 'Déclaration, page 3', 3, g('Deductions', 'Déductions'), [
      section('deductions', '4. Déductions', 'Deductions', 'Déductions'),
      section(
        'personnelles',
        '5. Impôts cantonal et communal, déductions personnelles',
        'Personal deductions of the cantonal and communal tax',
        'Déductions personnelles de l’impôt cantonal et communal',
      ),
      lumpSumSection('capital', '7. Prestations en capital touchées'),
    ]),
    page('P4', 'Déclaration, page 4', 4, g('Wealth on 31 December', 'Fortune au 31 décembre'), [
      section('actifs', '8. Actifs', 'Assets', 'Actifs'),
      section('passifs', '9. Passifs', 'Debts and the wealth allowance', 'Dettes et franchise'),
    ]),
  ];
}

const rubrics = (): FormRubric<VsPageId>[] => [
  ...annexes(),
  ...annexe5('A'),
  ...annexe5('B'),
  ...income(),
  ...deductions(),
  ...wealth(),
];

/** Shown with tax year 2026: its codes come from the 2025 return. */
export const VS_FORM_NOTE: Text = {
  en: 'The codes and labels come from the 2025 Valais return (vs-2025-form-personnes-physiques): the 2026 one and VSTax 2026 are not published yet. Check each code in VSTax 2026 or on the return you get in 2027.',
  fr: 'Les codes et libellés viennent de la déclaration valaisanne 2025 (vs-2025-form-personnes-physiques) : celle de 2026 et VSTax 2026 ne sont pas encore publiés. Vérifiez chaque code dans VSTax 2026 ou sur la déclaration que vous recevrez en 2027.',
  de: 'Die Codes und Bezeichnungen stammen aus der Walliser Steuererklärung 2025 (vs-2025-form-personnes-physiques): Jene für 2026 und VSTax 2026 sind noch nicht veröffentlicht. Prüfe jeden Code in VSTax 2026 oder auf der Steuererklärung, die du 2027 erhältst.',
  it: 'I codici e le denominazioni provengono dalla dichiarazione vallesana 2025 (vs-2025-form-personnes-physiques): quella del 2026 e VSTax 2026 non sono ancora pubblicati. Controlla ogni codice in VSTax 2026 o sulla dichiarazione che riceverai nel 2027.',
};

/** Tax year 2026 on the 2025 return, until the 2026 one is published; flagged provisional. */
export const FORM_VS_2026: FormMap<VsPageId> = {
  taxYear: 2026,
  formYear: 2025,
  provisional: true,
  note: VS_FORM_NOTE,
  pages: pages(),
  rubrics: rubrics(),
};

export function valaisFormMap(taxYear: number): FormMap<VsPageId> {
  if (taxYear === 2026) return FORM_VS_2026;
  throw new Error(`No Valais form map for ${taxYear}.`);
}

/** Where a lump sum from the 2nd pillar or pillar 3a goes: section 7 of page 3, a line per person. */
export const VS_LUMP_SUMS = (item: { person: string }): readonly LumpSumPlace[] => [
  { code: item.person === 'p2' ? '1020' : '1010' },
];
