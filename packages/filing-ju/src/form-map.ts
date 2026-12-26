// The Jura return (Déclaration des personnes physiques) page by page: page 2 the income (codes 100 to
// 490), page 3 the deductions down to the taxable income (500 to 690), page 4 the wealth (700 to 894)
// and the lump sums (905), each line in the order and with the words of the return
// (docs/sources/ju/manifest.json, ju-2025-form-di). Page 1, who you are, is for the user.
//
// The spouse has a column of their own on page 2 and lines of their own on page 3, with the
// taxpayer's code and a C (500C): the same key here, person B. A code the return closes to the spouse
// with dashes (300, 310, 340, 380, 390) is one line for the household.
//
// Not in the sources library (docs/sources/ju/NOTES.md, Gaps), so not laid out: forms 4 (property),
// 5A (securities), 7 (professional costs), 8 (debts), 9 (medical and disability costs) and 11
// (training), whose totals these lines are. JuraTax works them out from its own pages.
//
// Tax year 2026: the codes and labels are the 2025 return's, until the 2026 one is published;
// flagged provisional. The amounts printed beside some labels in 2025 (maxima, flat amounts) are left
// out: the engine has those of 2026.
import {
  lumpSumRubric,
  type FormColumn,
  type FormMap,
  type FormPage,
  type FormRubric,
  type LumpSumPlace,
} from '@taxpresso/filing-ge';
import { label, type Text } from '@taxpresso/rules-ch';

export const JU_PAGE_IDS = ['P2', 'P3', 'P4'] as const;
export type JuPageId = (typeof JU_PAGE_IDS)[number];

type Rubric = FormRubric<JuPageId>;
type Options = Partial<Pick<Rubric, 'nature' | 'role' | 'supported'>> & {
  /** The household's line: the return closes it to the spouse, or has only one. */
  one?: true;
};

const FORM = 'ju-2025-form-di';
const ONE: readonly FormColumn[] = ['amount'];
const PDF: Record<JuPageId, number> = { P2: 2, P3: 3, P4: 4 };
/** French typography: a no-break space before a colon and a percent sign. */
const frTypo = (s: string) => s.replace(/ ([:;%])/g, '\u00a0$1');

const OUT = { supported: false };
const COMPUTED = { role: 'computed' as const };
const TOTAL = { role: 'total' as const };

/** A line maker for one section of one page. */
function on(page: JuPageId, section: string, defaults: Options = {}) {
  return (code: string, printed: string, en: string, fr: string, more: Options = {}): Rubric[] => {
    const o = { ...defaults, ...more };
    const line = (person: Rubric['person'], shown: string): Rubric => {
      const gloss = label(en, fr);
      return {
        key: code,
        code: shown,
        page,
        section,
        person,
        label: frTypo(printed),
        gloss: { ...gloss, fr: frTypo(fr) },
        nature: o.nature ?? 'deduction',
        role: o.role ?? 'input',
        format: 'money',
        columns: ONE,
        supported: o.supported ?? true,
        source: `${FORM} p. ${PDF[page]} (code ${shown})`,
      };
    };
    return o.one ? [line('household', code)] : [line('A', code), line('B', `${code}C`)];
  };
}

// ---- Page 2: the income ----------------------------------------------------------------------------

function income(): Rubric[] {
  const i = { nature: 'income' as const };
  const job = on('P2', 'travail', i);
  const self = on('P2', 'independante', i);
  const pension = on('P2', 'rentes', i);
  const wealth = on('P2', 'fortune', { ...i, one: true });
  const both = on('P2', 'fortune', i);
  const other = on('P2', 'autres', i);
  return [
    job(
      '100',
      'Salaire net (sans rachat 2e pilier), y compris allocations familiales',
      'Net salary with the family allowances, before the pension fund buy-ins of box 10.2',
      'Salaire net avec les allocations familiales, avant les rachats de caisse de pension du chiffre 10.2',
    ),
    job(
      '105',
      'Revenu en nature, part privée aux frais généraux',
      'Benefits in kind not on the salary certificate',
      'Prestations en nature hors certificat de salaire',
      OUT,
    ),
    job('110', 'Gain accessoire net', 'Side job, net salary', 'Activité accessoire, salaire net'),
    job(
      '120',
      'Indemnités journalières AI',
      'AI daily allowances',
      'Indemnités journalières de l’AI',
    ),
    job(
      '130',
      'Jetons de présence, honoraires d’administrateur-trice',
      'Board member fees',
      'Tantièmes d’administrateur',
      OUT,
    ),
    self(
      '140',
      'Résultat de l’activité indépendante',
      'Your business’s net result, from its accounts; a loss is below zero',
      'Le résultat net de votre activité, selon ses comptes ; une perte est au-dessous de zéro',
    ),
    self(
      '150',
      'Résultat de l’activité agricole et forestière',
      'Farming',
      'Activité agricole',
      OUT,
    ),
    self(
      '160',
      'Résultat de société simple, en nom collectif ou en commandite',
      'A share in a general or limited partnership',
      'Part à une société en nom collectif ou en commandite',
      OUT,
    ),
    self(
      '170',
      'Résultat de l’activité accessoire indépendante',
      'The net result of a business beside a job; a loss is below zero',
      'Le résultat net d’une activité indépendante accessoire ; une perte est au-dessous de zéro',
    ),
    self(
      '180',
      'Pertes commerciales non absorbées',
      'Losses of earlier years not deducted yet',
      'Pertes des années antérieures pas encore déduites',
      { nature: 'deduction' },
    ),
    self(
      '182',
      'Cotisations personnelles AVS / AI / APG',
      'Your own AVS/AI/APG contributions, if they aren’t in the accounts',
      'Vos cotisations AVS/AI/APG personnelles, si elles ne sont pas dans les comptes',
      { nature: 'deduction' },
    ),
    self(
      '184',
      'Rendement de titres compris dans le compte de pertes et profits',
      'Income from securities in the accounts',
      'Rendement de titres compris dans les comptes',
      { nature: 'deduction', ...OUT },
    ),
    self(
      '186',
      'Cotisations personnelles à un 2e pilier (50 %)',
      'Half of your own pension fund contributions, if the accounts have all of them',
      'La moitié de vos cotisations personnelles au 2e pilier, si les comptes les ont en entier',
      OUT,
    ),
    self(
      '188',
      'Gain de liquidation compris dans résultat d’activité',
      'Gain from closing the business, in the accounts',
      'Gain de liquidation compris dans les comptes',
      { nature: 'deduction', ...OUT },
    ),
    self(
      '190',
      'Allocations familiales pour indépendants-es / agriculteurs-trices',
      'Family allowances of the self-employed',
      'Allocations familiales des indépendants',
    ),
    pension(
      '200',
      'Rente AVS, yc rente de-s l’enfant-s',
      'AVS pension, the children’s included (Taxpresso puts an AI pension here too: move it to 210)',
      'Rente AVS, celle des enfants comprise (Taxpresso y met aussi une rente AI : reportez-la au 210)',
    ),
    pension(
      '210',
      'Rente AI, yc compléments',
      'AI pension and its supplements',
      'Rente AI et ses compléments',
      OUT,
    ),
    pension(
      '220',
      'Pensions, rentes découlant de la prévoyance prof.',
      'Pension fund pensions',
      'Rentes de la caisse de pension',
    ),
    pension(
      '230',
      'Indemnités de l’assurance-chômage',
      'Unemployment benefits',
      'Indemnités de l’assurance-chômage',
    ),
    pension(
      '240',
      'Autres rentes et prestations',
      'Other pensions and daily allowances',
      'Autres rentes et prestations',
    ),
    pension(
      '250',
      'Pensions alimentaires reçues, part de l’adulte',
      'Alimony received',
      'Pension alimentaire reçue, part de l’adulte',
    ),
    pension(
      '260',
      'Pensions alimentaires reçues, part de-s l’enfant-s',
      'Child support received',
      'Pension alimentaire reçue, part des enfants',
    ),
    wealth(
      '300',
      'Rendement net de la fortune immobilière privée (form. 4)',
      'Your home, rental value less upkeep',
      'Votre logement : valeur locative moins les frais',
    ),
    wealth(
      '310',
      'Excédent de dépenses de la fortune immobilière privée (form. 4)',
      'Your home, upkeep above the rental value',
      'Votre logement : frais au-delà de la valeur locative',
      { nature: 'deduction' },
    ),
    both(
      '320',
      'Rendement net de la fortune immobilière commerciale (form. 4)',
      'Business property',
      'Immeubles commerciaux',
      OUT,
    ),
    both(
      '330',
      'Excédent de dépenses de la fortune immobilière commerciale (form. 4)',
      'Business property',
      'Immeubles commerciaux',
      { nature: 'deduction', ...OUT },
    ),
    wealth(
      '340',
      'Rendement de titres ou d’autres placements de capitaux (form. 5A)',
      'Income from accounts and securities',
      'Rendement des comptes et titres',
    ),
    both(
      '350',
      'Rendement de titres ou d’autres placements dans l’entreprise (form. 5A)',
      'Income from securities of the business',
      'Rendement des titres de l’entreprise',
      OUT,
    ),
    both('360', 'Droit d’habitation', 'Right of residence', 'Droit d’habitation', OUT),
    both(
      '370',
      'Rentes viagères, entretien viager, etc.',
      'Life annuities',
      'Rentes viagères',
      OUT,
    ),
    wealth(
      '380',
      'Revenu net de successions non partagées, de copropriétés et d’autres masses de biens (form. 6)',
      'A share of an undivided estate',
      'Part à une succession non partagée',
      OUT,
    ),
    wealth(
      '390',
      'Excédent de dépenses (successions non partagées, copropriétés ; form. 6)',
      'A share of an undivided estate',
      'Part à une succession non partagée',
      { nature: 'deduction', ...OUT },
    ),
    other(
      '400',
      'Autres revenus (genre)',
      'Other income, its kind stated',
      'Autres revenus, nature précisée',
    ),
    other(
      '480',
      'Totaux (codes 100 à 400, resp. 100C à 400C)',
      'The income of each column added up',
      'Les revenus de chaque colonne additionnés',
      TOTAL,
    ),
    on('P2', 'autres', { ...i, one: true, ...TOTAL })(
      '490',
      'Revenu total (codes 480 + 480C)',
      'Total income',
      'Revenu total',
    ),
  ].flat();
}

// ---- Page 3: the deductions, down to the taxable income ----------------------------------------------

function deductions(): Rubric[] {
  const costs = on('P3', 'objectives');
  const cost = on('P3', 'objectives', { one: true });
  const save = on('P3', 'assurances');
  const ins = on('P3', 'assurances', { one: true });
  const other = on('P3', 'autres', { one: true });
  const net = on('P3', 'nets', { one: true });
  const own = on('P3', 'personnelles', { one: true, ...COMPUTED });
  return [
    costs(
      '500',
      'Frais d’obtention du revenu salarié (form. 7)',
      'Professional costs, the total of form 7: the flat amount or the actual costs',
      'Frais professionnels, le total de la formule 7 : forfait ou frais effectifs',
    ),
    cost(
      '505',
      'Déduction en cas d’activité professionnelle des deux conjoints',
      'Both spouses work',
      'Les deux conjoints travaillent',
      COMPUTED,
    ),
    save(
      '510',
      'Cotisations AVS / AI / LPP des personnes non actives',
      'AVS/AI contributions paid without gainful activity',
      'Cotisations AVS/AI sans activité lucrative',
      OUT,
    ),
    save(
      '515',
      'Rachat d’années d’assurances (2e pilier) / 50 % des cotisations au 2e pilier (indépendant-e)',
      'Pension fund buy-ins, those of box 10.2 included',
      'Rachats de caisse de pension, ceux du chiffre 10.2 compris',
    ),
    save(
      '520',
      'Contributions de prévoyance individuelle liée (pilier 3a)',
      'Pillar 3a (attach the attestation)',
      'Pilier 3a (joindre l’attestation)',
    ),
    ins(
      '5250',
      'Primes pour assurances-maladie et accidents (montant brut)',
      'Health and accident insurance premiums, before any subsidy',
      'Primes d’assurance-maladie et accidents, avant toute réduction',
    ),
    ins(
      '5252',
      './. réduction des primes attribuée par l’établissement cantonal des assurances sociales',
      'Premium subsidy received',
      'Réduction des primes reçue',
    ),
    ins(
      '5254',
      'Primes pour assurances sur la vie et de rente',
      'Life and annuity insurance premiums',
      'Primes d’assurances sur la vie et de rente',
    ),
    ins(
      '5256',
      'Intérêts de capitaux d’épargne',
      'Interest on savings',
      'Intérêts de capitaux d’épargne',
    ),
    ins(
      '5259',
      'Total des primes et des intérêts',
      'Premiums and interest, total',
      'Total des primes et intérêts',
      TOTAL,
    ),
    ins(
      '525',
      'Total déductible (code 5259 / plafonné selon maximum)',
      'What counts of 5259, at most your household’s maximum',
      'Ce qui compte du 5259, au plus le maximum de votre ménage',
      COMPUTED,
    ),
    other(
      '530',
      'Intérêts passifs (form. 8) : intérêts privés',
      'Interest on private debts',
      'Intérêts des dettes privées',
    ),
    other(
      '535',
      'Intérêts passifs (form. 8) : intérêts commerciaux / agricoles',
      'Interest on business debts: already in your accounts',
      'Intérêts des dettes commerciales : déjà dans vos comptes',
      OUT,
    ),
    other(
      '540',
      'Pensions alimentaires versées, part de l’adulte',
      'Alimony paid',
      'Pension alimentaire versée, part de l’adulte',
    ),
    other(
      '545',
      'Pensions alimentaires versées, part de-s l’enfant-s',
      'Child support paid',
      'Pension alimentaire versée, part des enfants',
    ),
    other(
      '548',
      'Cotisations et versements en faveur d’un parti politique',
      'Payments to political parties, at most the limit',
      'Versements aux partis politiques, au plus la limite',
    ),
    other(
      '549',
      'Frais de formation, de perfectionnement et de reconversion professionnels (form. 11)',
      'Professional training, at most the limit',
      'Formation et perfectionnement, au plus la limite',
    ),
    other(
      '550',
      'Frais liés au handicap (form. 9)',
      'Disability costs',
      'Frais liés à un handicap',
      OUT,
    ),
    other(
      '555',
      'Frais de garde',
      'Childcare, per child under 14 up to the limit',
      'Frais de garde, par enfant de moins de 14 ans jusqu’à la limite',
    ),
    net(
      '560',
      'Revenu net I (code 490 ./. déductions des codes 500 à 555)',
      'Net income I: the total income less these deductions',
      'Revenu net I : le revenu total moins ces déductions',
      { ...TOTAL, nature: 'income' },
    ),
    net('570', 'Frais de maladie (form. 9)', 'Medical costs paid', 'Frais de maladie payés'),
    net(
      '575',
      './. 5 % du revenu net I',
      'Less 5 % of the net income I',
      'Moins 5 % du revenu net I',
      COMPUTED,
    ),
    net(
      '580',
      'Solde déductible (codes 570 - 575)',
      'The medical costs that count',
      'Les frais de maladie qui comptent',
      COMPUTED,
    ),
    net('585', 'Dons', 'Donations, at most the limit', 'Dons, au plus la limite'),
    net(
      '590',
      'Revenu net II (revenu net I ./. déductions des codes 580 et 585)',
      'Net income II: less the medical costs and donations',
      'Revenu net II : moins les frais de maladie et les dons',
      { ...TOTAL, nature: 'income' },
    ),
    own(
      '600',
      'Ménage indépendant, sans enfant à charge, avec droit d’accueil de son (ses) enfant(s) mineur(s)',
      'Own household, children who visit',
      'Ménage indépendant, avec droit d’accueil des enfants mineurs',
    ),
    own(
      '610',
      'Déduction en cas d’activité prof. exercée par une personne seule avec enfant à charge',
      'Working single parent',
      'Activité professionnelle d’une personne seule avec enfant à charge',
    ),
    own('620', 'Enfants à charge', 'Child deduction', 'Déduction pour enfants à charge'),
    own(
      '630',
      'Supplément pour les enfants qui reçoivent leur instruction au-dehors',
      'A child in training who lives away from home',
      'Enfant en formation qui loge hors du domicile',
      OUT,
    ),
    own('640', 'Secours', 'A person in need you support', 'Personne nécessiteuse à charge', OUT),
    own(
      '660',
      'Apprenti-e et étudiant-e (à faire valoir par lui / elle-même)',
      'A taxpayer in training',
      'Contribuable en formation',
      OUT,
    ),
    own(
      '670',
      'Personnes âgées ou infirmes',
      'Deduction for AVS/AI pensioners',
      'Déduction pour personnes âgées ou infirmes',
    ),
    own(
      '680',
      'Couples mariés ou partenariat enregistré (ménage commun)',
      'Married couple deduction',
      'Déduction pour couples mariés',
    ),
    own(
      '690',
      'Revenu imposable (code 590 ./. déductions des codes 600 à 680)',
      'Taxable income',
      'Revenu imposable',
      { ...TOTAL, nature: 'income' },
    ),
  ].flat();
}

// ---- Page 4: the wealth and the lump sums ------------------------------------------------------------

function wealth(): Rubric[] {
  const asset = on('P4', 'actif', { one: true, nature: 'wealth' });
  const debt = on('P4', 'passif', { one: true, nature: 'wealth' });
  const end = on('P4', 'imposable', { one: true, nature: 'wealth', ...COMPUTED });
  const estate = [
    'A share of an undivided estate',
    'Part à une succession non partagée',
    OUT,
  ] as const;
  return [
    asset(
      '700',
      'Biens fonciers (valeurs officielles) : dans la commune de domicile',
      'Your home’s official value',
      'La valeur officielle de votre logement',
    ),
    asset(
      '702',
      'Biens fonciers (valeurs officielles) : dans d’autres communes jurassiennes',
      'Property in other communes of the canton',
      'Immeubles dans d’autres communes du canton',
      OUT,
    ),
    asset('708', 'Immeubles commerciaux', 'Business property', 'Immeubles commerciaux', OUT),
    asset(
      '710',
      'Immeubles agricoles (exploitant-e-s)',
      'Farm property',
      'Immeubles agricoles',
      OUT,
    ),
    asset('720', 'Bétail', 'Farming', 'Activité agricole', OUT),
    asset('725', 'Matériel d’exploitation agricole', 'Farming', 'Activité agricole', OUT),
    asset(
      '730',
      'Matériel d’exploitation non agricole',
      'Equipment of the business: Taxpresso puts all its assets on 735',
      'Matériel de l’entreprise : Taxpresso met tous ses actifs au 735',
      OUT,
    ),
    asset(
      '735',
      'Autres actifs commerciaux',
      'The assets of your business, from its balance sheet',
      'Les actifs de votre activité, selon son bilan',
    ),
    asset(
      '740',
      'Titres et autres placements de capitaux (form. 5A)',
      'Accounts and securities, value on 31 December',
      'Comptes et titres, valeur au 31 décembre',
    ),
    asset(
      '745',
      'Titres et autres placements engagés dans l’entreprise',
      'Securities of the business',
      'Titres de l’entreprise',
      OUT,
    ),
    asset(
      '750',
      'Fortune placée dans des sociétés en nom collectif ou en commandite ou dans d’autres sociétés sans personnalité juridique',
      'A share in a general or limited partnership',
      'Part à une société en nom collectif ou en commandite',
      OUT,
    ),
    asset(
      '755',
      'Fortune nette à des successions non partagées ainsi qu’à des copropriétés et autres masses de biens (form. 6)',
      ...estate,
    ),
    asset(
      '760',
      'Véhicules privés (valeur résiduelle)',
      'Cars and other vehicles',
      'Véhicules privés',
    ),
    asset(
      '770',
      'Assurances sur la vie avec valeur de rachat, assurances de capitaux et de rentes',
      'Life insurance, surrender value',
      'Assurances sur la vie, valeur de rachat',
    ),
    asset(
      '780',
      'Autre fortune (numéraire, or, collections, autre)',
      'Cash, gold, collections and other assets',
      'Espèces, or, collections et autres biens',
    ),
    asset('790', 'Total de l’actif (codes 700 à 780)', 'Total assets', 'Total de l’actif', TOTAL),
    debt(
      '800',
      'Dettes hypothécaires et autres dettes privées (form. 8)',
      'Private debts on 31 December',
      'Dettes privées au 31 décembre',
    ),
    debt(
      '810',
      'Dettes hypothécaires et autres dettes commerciales / agricoles (form. 8)',
      'The debts of your business on 31 December',
      'Les dettes de votre activité au 31 décembre',
    ),
    debt(
      '820',
      'Excédent de dettes à des successions non partagées ainsi qu’à des copropriétés et autres masses de biens (form. 6)',
      ...estate,
    ),
    end(
      '840',
      'Fortune nette (code 790 ./. codes 800 à 820)',
      'Net wealth: the assets less the debts',
      'Fortune nette : les actifs moins les dettes',
      TOTAL,
    ),
    end(
      '860',
      'Déduction générale',
      'General deduction on wealth',
      'Déduction générale sur la fortune',
    ),
    end(
      '870',
      'En plus pour chaque enfant au sens du code 620',
      'Deduction on wealth per child',
      'Déduction par enfant sur la fortune',
    ),
    end(
      '890',
      'Fortune imposable (code 840 ./. déductions des codes 860 à 870)',
      'Taxable wealth',
      'Fortune imposable',
      TOTAL,
    ),
    end(
      '892',
      'Fortune immobilière dans d’autres cantons',
      'Property in other cantons',
      'Immeubles dans d’autres cantons',
      { role: 'input', ...OUT },
    ),
    end('894', 'Fortune immobilière à l’étranger', 'Property abroad', 'Immeubles à l’étranger', {
      role: 'input',
      ...OUT,
    }),
    (['A', 'B'] as const).map((person) => {
      const code = person === 'A' ? '905' : '905C';
      return lumpSumRubric<JuPageId>({
        key: '905',
        code,
        page: 'P4',
        section: 'capital',
        person,
        label: 'Prestations en capital touchées',
        what: 'total',
        source: `${FORM} p. 4 (code ${code})`,
      });
    }),
    on('P4', 'capital', { nature: 'info', ...OUT })(
      '915',
      'Investissement dans des nouvelles entreprises innovantes',
      'Investment in new, innovative companies',
      'Investissement dans des entreprises innovantes nouvelles',
    ),
  ].flat();
}

// ---- Pages -----------------------------------------------------------------------------------------

const section = (id: string, title: string, en: string, fr: string) => ({
  id,
  title,
  gloss: label(en, fr),
});

const page = (
  id: JuPageId,
  title: string,
  gloss: Text,
  sections: FormPage<JuPageId>['sections'],
): FormPage<JuPageId> => ({
  id,
  title: `${title} 2026`,
  gloss,
  pdfPage: PDF[id],
  supported: true,
  sections,
  source: `${FORM} p. ${PDF[id]}`,
});

const PAGES: FormPage<JuPageId>[] = [
  page('P2', 'Page 2: Revenu réalisé durant l’année', label('Income', 'Revenus'), [
    section('travail', '1. Revenu du travail', 'Salaried work', 'Activité salariée'),
    section(
      'independante',
      '1. Revenu de l’activité indépendante',
      'Self-employment',
      'Activité indépendante',
    ),
    section(
      'rentes',
      '2. Rentes, pensions et autres indemnités',
      'Pensions and allowances',
      'Rentes et indemnités',
    ),
    section('fortune', '3. Revenu de la fortune', 'Income from wealth', 'Revenu de la fortune'),
    section('autres', '4. Autres revenus', 'Other income', 'Autres revenus'),
  ]),
  page('P3', 'Page 3: Déductions', label('Deductions', 'Déductions'), [
    section('objectives', '5. Frais professionnels', 'Professional costs', 'Frais professionnels'),
    section(
      'assurances',
      '5. Primes et cotisations d’assurances',
      'Insurance and pension savings',
      'Assurances et prévoyance',
    ),
    section('autres', '5. Autres déductions', 'Other deductions', 'Autres déductions'),
    section(
      'nets',
      '5. Revenu net I et revenu net II',
      'Net income, medical costs and donations',
      'Revenu net, frais de maladie et dons',
    ),
    section(
      'personnelles',
      '6. Déductions personnelles',
      'Personal deductions and taxable income',
      'Déductions personnelles et revenu imposable',
    ),
  ]),
  page(
    'P4',
    'Page 4: Fortune en Suisse et à l’étranger au 31 décembre',
    label('Wealth on 31 December', 'Fortune au 31 décembre'),
    [
      section('actif', '7. Actif', 'Assets', 'Actifs'),
      section('passif', '8. Passif', 'Debts', 'Dettes'),
      section('imposable', 'Fortune nette et imposable', 'Taxable wealth', 'Fortune imposable'),
      section(
        'capital',
        'Prestations en capital touchées',
        'Lump sums, taxed apart',
        'Prestations en capital, imposées à part',
      ),
    ],
  ),
];

/** Shown with tax year 2026: its codes come from the 2025 return. */
export const JU_FORM_NOTE: Text = {
  en: 'The codes and labels are those of the 2025 Jura return (ju-2025-form-di): the 2026 return and JuraTax 2026 are not published yet, so check each code when you get them in 2027.',
  fr: frTypo(
    'Les codes et libellés sont ceux de la déclaration jurassienne 2025 (ju-2025-form-di) : la déclaration et JuraTax 2026 ne sont pas encore publiés, vérifiez donc chaque code quand vous les recevrez en 2027.',
  ),
  de: 'Die Codes und Bezeichnungen sind die der jurassischen Steuererklärung 2025 (ju-2025-form-di): Die Steuererklärung und JuraTax 2026 sind noch nicht veröffentlicht, prüfe also jeden Code, wenn du sie 2027 erhältst.',
  it: 'I codici e le denominazioni sono quelli della dichiarazione giurassiana 2025 (ju-2025-form-di): la dichiarazione e JuraTax 2026 non sono ancora pubblicati, quindi controlla ogni codice quando li riceverai nel 2027.',
};

export const FORM_JU_2026: FormMap<JuPageId> = {
  taxYear: 2026,
  formYear: 2025,
  provisional: true,
  note: JU_FORM_NOTE,
  pages: PAGES,
  rubrics: [...income(), ...deductions(), ...wealth()],
};

export function juraFormMap(taxYear: number): FormMap<JuPageId> {
  if (taxYear === 2026) return FORM_JU_2026;
  throw new Error(`No Jura form map for ${taxYear}.`);
}

/** A lump sum from the 2nd pillar or pillar 3a: the line of whoever received it (905, 905C). */
export const JU_LUMP_SUMS = (): readonly LumpSumPlace[] => [{ code: '905' }];
