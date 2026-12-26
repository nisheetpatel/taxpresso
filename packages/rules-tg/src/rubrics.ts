// The lines of the Thurgau return the engine reads or computes, with the official German term and
// its gloss. The 2026 guide and forms couldn't be fetched (docs/sources/tg/NOTES.md, Gaps), so no
// line carries a Ziffer here: a number that isn't read in a document is never shown. The terms are
// those of the tax law (StG) and of the tax office's practice (Thurgauer Steuerpraxis, StP), and the
// codes are this program's own names, never shown to anyone as if the form printed them.
import { printed, type Text } from '@taxpresso/rules-ch';

const LAW = 'tg-na-law-steuergesetz';
const ORD = 'tg-na-law-steuerverordnung';
const BKV = 'tg-na-law-berufskostenverordnung';

export interface Rubric {
  label: Text;
  source: string;
}

type Lines = Record<string, Rubric>;

/** A line: its code here, the official term, the gloss, and where the law and the practice name it. */
const line = (code: string, de: string, en: string, fr: string, source: string): Lines => ({
  [code]: { label: printed(de, 'de', en, fr), source },
});

/** The same line for each of the two people. */
const pair = (code: string, de: string, en: string, fr: string, source: string): Lines => ({
  ...line(`${code}-p1`, `${de}, Person 1`, `${en}, person 1`, `${fr}, personne 1`, source),
  ...line(`${code}-p2`, `${de}, Person 2`, `${en}, person 2`, `${fr}, personne 2`, source),
});

const INCOME_LINES: Lines = {
  ...pair(
    'lohn',
    'Einkünfte aus unselbständigem Haupterwerb',
    'Main employment, net salary',
    'Activité principale, salaire net',
    `${LAW} § 19 (p. 8)`,
  ),
  ...pair(
    'nebenerwerb',
    'Einkünfte aus unselbständigem Nebenerwerb',
    'Side job, net salary',
    'Activité accessoire, salaire net',
    `${LAW} § 19 (p. 8); tg-na-stp-29-18-nebenerwerb`,
  ),
  ...pair(
    'selbstaendig',
    'Einkünfte aus selbständiger Erwerbstätigkeit',
    'Self-employment',
    'Activité indépendante',
    `${LAW} § 20 (p. 9)`,
  ),
  ...pair(
    'ahv',
    'AHV/IV-Renten',
    'AHV/IV pensions',
    'Rentes AVS/AI',
    `${LAW} § 24 Abs. 1 (p. 14); tg-na-stp-24-1-ahv-iv`,
  ),
  ...pair(
    'rente',
    'Renten/Pensionen',
    'Pensions',
    'Rentes et pensions',
    `${LAW} § 24 (p. 14); tg-na-stp-24-2-berufliche-vorsorge`,
  ),
  ...pair(
    'ersatz',
    'Erwerbsausfallentschädigung',
    'Loss-of-earnings allowances',
    'Indemnités pour perte de gain',
    `${LAW} § 25 Abs. 1 Ziff. 1 (p. 14); tg-na-stp-25-1-uebrige-einkuenfte`,
  ),
  ...pair(
    'arbeitslos',
    'Arbeitslosen-Taggelder',
    'Unemployment benefits',
    'Indemnités de chômage',
    `${LAW} § 25 Abs. 1 Ziff. 1 (p. 14); tg-na-stp-25-1-uebrige-einkuenfte`,
  ),
  ...line(
    'familienzulagen',
    'Von Ausgleichskassen direkt ausbezahlte Familienzulagen',
    'Family allowances paid by the fund',
    'Allocations familiales versées par la caisse',
    `${LAW} § 19 (p. 8)`,
  ),
  ...line(
    'wertschriften',
    'Einkünfte aus Wertschriften und Guthaben',
    'Income from accounts and securities',
    'Rendement des titres et des avoirs',
    `${LAW} § 22 (p. 11); tg-na-stp-22-1-bewegliches-vermoegen`,
  ),
  ...line(
    'eigenmietwert',
    'Eigenmietwert der selbstbewohnten Liegenschaft',
    'Your home',
    'Votre logement',
    `${LAW} § 23 (p. 13 and 14); tg-na-stp-23-1-unbewegliches-vermoegen`,
  ),
  ...line(
    'alimente',
    'Unterhaltsbeiträge vom geschiedenen oder getrennten Ehegatten',
    'Alimony received',
    'Pension alimentaire reçue',
    `${LAW} § 25 Abs. 1 Ziff. 5 (p. 14); tg-na-stp-25-2-unterhaltsbeitraege`,
  ),
  ...line(
    'kinderalimente',
    'Unterhaltsbeiträge für minderjährige Kinder',
    'Child support received',
    'Contributions d’entretien reçues pour des enfants mineurs',
    `${LAW} § 25 Abs. 1 Ziff. 5 (p. 14); tg-na-stp-25-2-unterhaltsbeitraege`,
  ),
  ...line(
    'uebrige',
    'Übrige Einkünfte',
    'Other income',
    'Autres revenus',
    `${LAW} § 25 (p. 14); tg-na-stp-25-1-uebrige-einkuenfte`,
  ),
};

/** Deductions from the income: the total of the income less them is the Nettoeinkommen. */
const DEDUCTION_LINES: Lines = {
  ...pair(
    'fahrkosten',
    'Fahrkosten zwischen Wohn- und Arbeitsstätte',
    'Travel to work',
    'Frais de déplacement',
    `${LAW} § 29 Abs. 1 Ziff. 1 (p. 16); ${BKV} § 1 (p. 1)`,
  ),
  ...pair(
    'verpflegung',
    'Mehrkosten für Verpflegung',
    'Lunch away from home',
    'Repas pris hors du domicile',
    `${LAW} § 29 Abs. 1 Ziff. 2 (p. 16); ${BKV} § 2 (p. 2)`,
  ),
  ...pair(
    'verpflegung-halb',
    'Mehrkosten für Verpflegung, verbilligt',
    'Lunch away from home, reduced by the employer',
    'Repas hors du domicile, à prix réduit',
    `${LAW} § 29 Abs. 1 Ziff. 2 (p. 16); ${BKV} § 2 (p. 2)`,
  ),
  ...pair(
    'berufskosten',
    'Pauschalabzug übrige Berufskosten',
    'Other professional costs, flat amount',
    'Autres frais professionnels, forfait',
    `${LAW} § 29 (p. 16); ${BKV} § 4a (p. 3)`,
  ),
  ...pair(
    'berufskosten-effektiv',
    'Tatsächliche übrige Berufskosten',
    'Other professional costs, actual',
    'Autres frais professionnels effectifs',
    `${LAW} § 29 Abs. 2 (p. 16); tg-na-stp-29-7-uebrige-berufskosten (4.)`,
  ),
  ...pair(
    'nebenkosten',
    'Pauschalabzug Nebenerwerb',
    'Side job, flat costs',
    'Activité accessoire, forfait',
    `${BKV} § 4b (p. 3); tg-na-stp-29-18-nebenerwerb (2.3)`,
  ),
  ...line(
    'unterhalt-liegenschaft',
    'Unterhalts- und Verwaltungskosten für Liegenschaften',
    'Upkeep of your home',
    'Entretien de votre logement',
    `${LAW} § 34 Abs. 1 Ziff. 1 and Abs. 3 (p. 18 and 20); ${ORD} § 9 (p. 5)`,
  ),
  ...line(
    'schuldzinsen',
    'Private Schuldzinsen',
    'Private debt interest',
    'Intérêts des dettes privées',
    `${LAW} § 34 Abs. 1 Ziff. 3 (p. 18); tg-na-stp-34-7-schuldzinsen`,
  ),
  ...line(
    'alimente-bezahlt',
    'Unterhaltsbeiträge an den geschiedenen oder getrennten Ehegatten',
    'Alimony paid',
    'Pension alimentaire versée',
    `${LAW} § 34 Abs. 1 Ziff. 5 (p. 18); tg-na-stp-34-12-unterhaltsbeitraege`,
  ),
  ...line(
    'kinderalimente-bezahlt',
    'Unterhaltsbeiträge für minderjährige Kinder',
    'Child support paid',
    'Contributions d’entretien versées pour des enfants mineurs',
    `${LAW} § 34 Abs. 1 Ziff. 5 (p. 18); tg-na-stp-34-12-unterhaltsbeitraege`,
  ),
  ...pair(
    'saeule3a',
    'Gebundene Selbstvorsorge (Säule 3a)',
    'Pillar 3a',
    'Pilier 3a',
    `${LAW} § 34 Abs. 1 Ziff. 7 (p. 18); tg-na-stp-34-15-saeule-3a`,
  ),
  ...pair(
    'einkauf',
    'Einkauf in die berufliche Vorsorge (Säule 2)',
    'Pension fund buy-ins',
    'Rachats de caisse de pension',
    `${LAW} § 34 Abs. 1 Ziff. 6 (p. 18); tg-na-stp-34-13-saeulen-1-und-2`,
  ),
  ...line(
    'versicherung',
    'Versicherungsprämien und Zinsen von Sparkapitalien',
    'Insurance premiums and savings interest',
    'Primes d’assurance et intérêts de l’épargne',
    `${LAW} § 34 Abs. 1 Ziff. 9 (p. 18); tg-na-stp-34-19-versicherungspraemien`,
  ),
  ...line(
    'vermoegensverwaltung',
    'Kosten für die Verwaltung des Vermögens',
    'Costs of managing securities',
    'Frais de gestion des titres',
    `${LAW} § 34 Abs. 1 Ziff. 2 (p. 18); tg-na-stp-34-6-vermoegensverwaltung`,
  ),
  ...line(
    'drittbetreuung',
    'Drittbetreuungskosten',
    'Childcare by third parties',
    'Frais de garde des enfants par des tiers',
    `${LAW} § 34 Abs. 1 Ziff. 13 (p. 19); tg-na-stp-34-24-drittbetreuung`,
  ),
  ...line(
    'parteien',
    'Mitgliederbeiträge und Zuwendungen an politische Parteien',
    'Political parties',
    'Partis politiques',
    `${LAW} § 34 Abs. 1 Ziff. 14 (p. 19); tg-na-stp-34-26-parteien`,
  ),
  ...pair(
    'weiterbildung',
    'Kosten der berufsorientierten Aus- und Weiterbildung',
    'Professional training',
    'Formation et perfectionnement professionnels',
    `${LAW} § 34 Abs. 1 Ziff. 16 (p. 19); tg-na-stp-34-28-weiterbildung`,
  ),
  ...line(
    'verluste',
    'Verluste aus den sieben vorangegangenen Geschäftsjahren',
    'Business losses of earlier years',
    'Pertes commerciales des années précédentes',
    `${LAW} § 32 (p. 17); tg-na-stp-32-1-verluste`,
  ),
};

/** Deductions measured on the Nettoeinkommen: after them comes the Reineinkommen. */
const NET_DEDUCTION_LINES: Lines = {
  ...line(
    'krankheit',
    'Krankheits- und Unfallkosten',
    'Illness and accident costs',
    'Frais de maladie et d’accident',
    `${LAW} § 34 Abs. 1 Ziff. 10 (p. 19); tg-na-stp-34-20-krankheitskosten`,
  ),
  ...line(
    'zuwendungen',
    'Freiwillige Zuwendungen',
    'Donations',
    'Dons',
    `${LAW} § 34 Abs. 1 Ziff. 11 (p. 19); tg-na-stp-34-23-zuwendungen`,
  ),
};

const SOCIAL_LINES: Lines = {
  ...line(
    'kinderabzug',
    'Kinder- und Ausbildungsabzug',
    'Child deduction',
    'Déduction pour enfant',
    `${LAW} § 36 Abs. 2 Ziff. 1 (p. 20); tg-na-stp-36-2-kinderabzuege`,
  ),
  ...line(
    'altersabzug',
    'Abzug für AHV-Alter, Erwerbsunfähige oder Verwitwete',
    'Deduction from the AHV age, for people unable to work or widowed',
    'Déduction dès l’âge AVS, pour les personnes incapables de travailler ou veuves',
    `${LAW} § 36 Abs. 2 Ziff. 3 (p. 20); tg-na-stp-36-4-ahv-alter`,
  ),
};

/** Every line of the income side, in the order it is computed and shown. */
export const RUBRICS: Readonly<Lines> = {
  ...INCOME_LINES,
  ...DEDUCTION_LINES,
  ...NET_DEDUCTION_LINES,
  ...SOCIAL_LINES,
};

const ASSET_LINES: Lines = {
  ...line(
    'v-wertschriften',
    'Wertschriften und Guthaben',
    'Securities and accounts',
    'Titres et avoirs',
    `${LAW} § 43 and § 46 (p. 24); tg-na-stp-43-1-bewertung`,
  ),
  ...line(
    'v-bargeld',
    'Bargeld, Gold und andere Edelmetalle',
    'Cash, gold and precious metals',
    'Argent liquide, or et métaux précieux',
    `${LAW} § 43 (p. 24); tg-na-stp-41-1-vermoegenssteuer`,
  ),
  ...line(
    'v-versicherungen',
    'Lebens- und Rentenversicherungen',
    'Life and annuity insurance, surrender value',
    'Assurances vie et de rente, valeur de rachat',
    `${LAW} § 48 (p. 24)`,
  ),
  ...line(
    'v-fahrzeuge',
    'Motorfahrzeuge',
    'Vehicles',
    'Véhicules',
    `${LAW} § 43 (p. 24); tg-na-stp-43-1-bewertung`,
  ),
  ...line(
    'v-uebrige',
    'Übrige Vermögenswerte',
    'Other assets',
    'Autres éléments de fortune',
    `${LAW} § 43 (p. 24); tg-na-stp-43-1-bewertung`,
  ),
  ...line(
    'v-liegenschaft',
    'Liegenschaften',
    'Your home',
    'Votre logement',
    `${LAW} § 43 (p. 24); tg-na-stp-43-3-liegenschaften`,
  ),
  ...line(
    'v-geschaeft',
    'Geschäftsvermögen',
    'Business assets',
    'Actifs commerciaux',
    `${LAW} § 45 and § 47 Abs. 2 (p. 24); tg-na-stp-43-2-geschaeftsvermoegen`,
  ),
};
const DEBT_LINES: Lines = {
  ...line(
    'privatschulden',
    'Privatschulden',
    'Private debts',
    'Dettes privées',
    `${LAW} § 49 (p. 25); tg-na-stp-49-1-schulden`,
  ),
  ...line(
    'geschaeftsschulden',
    'Geschäftsschulden',
    'Business debts',
    'Dettes commerciales',
    `${LAW} § 49 (p. 25); tg-na-stp-49-1-schulden`,
  ),
};
const ALLOWANCE_LINES: Lines = {
  ...line(
    'freibetrag',
    'Steuerfreier Betrag',
    'Wealth deduction',
    'Déduction sur la fortune',
    `${LAW} § 53 Abs. 1 Ziff. 1 and 2 (p. 25); tg-na-stp-53-1-vermoegenssteuer-berechnung`,
  ),
  ...line(
    'freibetrag-kinder',
    'Steuerfreier Betrag für nicht selbständig besteuerte Kinder',
    'Wealth deduction, minor children',
    'Déduction sur la fortune, enfants mineurs',
    `${LAW} § 53 Abs. 1 Ziff. 3 (p. 25); tg-na-stp-53-1-vermoegenssteuer-berechnung`,
  ),
};

export const WEALTH_RUBRICS: Readonly<Lines> = {
  ...ASSET_LINES,
  ...DEBT_LINES,
  ...ALLOWANCE_LINES,
};

const FED = 'ch-2026-ifd-instructions-personnes-physiques';

/**
 * The lines of the federal tax the cantonal tax doesn't have: the deduction when both spouses work,
 * the child deduction of one amount, and the married couple's. The tax office derives the federal
 * tax from the same return.
 */
export const FEDERAL_RUBRICS: Readonly<Lines> = {
  ...line(
    'zweiverdiener',
    'Zweiverdienerabzug, nur direkte Bundessteuer',
    'Both spouses work',
    'Déduction pour double activité',
    'tg-na-stp-34-25-zweiverdiener; ch-2026-ifd-progression-deductions p. 2',
  ),
  ...line(
    'bund-kinder',
    'Kinderabzug, direkte Bundessteuer',
    'Child deduction',
    'Déduction pour enfant',
    `tg-na-stp-36-1-sozialabzuege (4.2.2); ${FED} p. 9 (chiffre 23)`,
  ),
  ...line(
    'bund-ehepaare',
    'Abzug für gemeinsam steuerpflichtige Personen, nur direkte Bundessteuer',
    'Married couple deduction',
    'Déduction pour couple marié',
    `tg-na-stp-36-1-sozialabzuege (4.3); ${FED} p. 9 (chiffre 23)`,
  ),
};

/** A line of the federal tax: its own where the cantonal tax has none, else the same. */
export const federalRubric = (code: string): Rubric | undefined =>
  FEDERAL_RUBRICS[code] ?? RUBRICS[code];
export const rubric = (code: string): Rubric | undefined => RUBRICS[code];
export const wealthRubric = (code: string): Rubric | undefined => WEALTH_RUBRICS[code];

/** The order of the lines, person 1 then person 2, the federal deduction for two earners in place. */
export const ORDER: readonly string[] = [
  ...Object.keys(INCOME_LINES),
  ...Object.keys(DEDUCTION_LINES),
  'zweiverdiener',
  ...Object.keys(NET_DEDUCTION_LINES),
  ...Object.keys(SOCIAL_LINES),
];
export const WEALTH_ORDER: readonly string[] = Object.keys(WEALTH_RUBRICS);

const both = (code: string) => ({ p1: `${code}-p1`, p2: `${code}-p2` });

/** The codes of the lines that have one for each person. */
export const PERSON_CODES = {
  main: both('lohn'),
  side: both('nebenerwerb'),
  business: both('selbstaendig'),
  avs: both('ahv'),
  pension: both('rente'),
  allowances: both('ersatz'),
  unemployment: both('arbeitslos'),
  travel: both('fahrkosten'),
  meals: both('verpflegung'),
  mealsHalf: both('verpflegung-halb'),
  otherFlat: both('berufskosten'),
  otherActual: both('berufskosten-effektiv'),
  sideCosts: both('nebenkosten'),
  pillar3a: both('saeule3a'),
  buyIn: both('einkauf'),
  training: both('weiterbildung'),
} as const;

/** Income lines (Einkünfte). */
export const INCOME: ReadonlySet<string> = new Set(Object.keys(INCOME_LINES));
/** Deductions: the income less them is the Nettoeinkommen. */
export const DEDUCTIONS: ReadonlySet<string> = new Set([
  ...Object.keys(DEDUCTION_LINES),
  'zweiverdiener',
]);
/** Illness costs and donations: the Nettoeinkommen less them is the Reineinkommen. */
export const NET_DEDUCTIONS: ReadonlySet<string> = new Set(Object.keys(NET_DEDUCTION_LINES));
/** Social deductions: the Reineinkommen less them is the taxable income. */
export const SOCIAL: ReadonlySet<string> = new Set(Object.keys(SOCIAL_LINES));
/** The federal social deductions. */
export const FEDERAL_SOCIAL: ReadonlySet<string> = new Set(['bund-kinder', 'bund-ehepaare']);
/** Wealth: assets, debts, then the tax-free amounts. */
export const ASSETS: ReadonlySet<string> = new Set(Object.keys(ASSET_LINES));
export const DEBTS: ReadonlySet<string> = new Set(Object.keys(DEBT_LINES));
export const ALLOWANCES: ReadonlySet<string> = new Set(Object.keys(ALLOWANCE_LINES));
