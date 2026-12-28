// The lines of a Solothurn return the engine computes, with the official German term and its gloss.
// Neither the form nor its guide could be had (so.ch did not answer; docs/sources/so/NOTES.md), so
// these are not the form's numbers: a code is a German keyword, the lines stand in the order of the
// law, and each term is the one the law or an ordinance uses for that income, deduction or asset,
// with its article and page. The filing step says so to the user (packages/filing-so).
//
// The federal tax (./ifd.ts) puts each federal deduction on the line of the same concept, and the
// married couple deduction, which the canton doesn't have, on a line of its own (FEDERAL_RUBRICS).
import { label, printed, type Text } from '@taxpresso/rules-ch';

const LAW = 'so-2026-law-steuergesetz';
const VV = 'so-2026-law-vollzugsverordnung';
const NR13 = 'so-2026-law-steuerverordnung-13-berufskosten';

export interface Rubric {
  label: Text;
  source: string;
}

/** A line of the canton's tax: the law's term, what it is in plain words, and both as one label. */
export interface OwnRubric extends Rubric {
  term: string;
  gloss: Text;
}

const r = (de: string, en: string, fr: string, source: string): OwnRubric => ({
  term: de,
  gloss: label(en, fr),
  label: printed(de, 'de', en, fr),
  source,
});

export const RUBRICS = {
  // Einkünfte (StG §§ 21 to 32).
  lohn: r(
    'Unselbständige Erwerbstätigkeit',
    'Employment, net salary',
    'Activité salariée, salaire net',
    `${LAW} § 22 (p. 9)`,
  ),
  nebenerwerb: r(
    'Unselbständiger Nebenerwerb',
    'Side job, net salary',
    'Activité accessoire, salaire net',
    `${LAW} § 22 (p. 9); ${NR13} § 7 Abs. 3 (p. 4)`,
  ),
  selbstaendig: r(
    'Selbständige Erwerbstätigkeit',
    'Self-employment, net result',
    'Activité indépendante, résultat net',
    `${LAW} § 23 (p. 9 and 10)`,
  ),
  familienzulagen: r(
    'Familienzulagen',
    'Family allowances paid directly',
    'Allocations familiales versées directement',
    `${LAW} § 21 (p. 9)`,
  ),
  'rente-ahv': r(
    'Renten der AHV und IV',
    'AHV/IV pensions',
    'Rentes AVS/AI',
    `${LAW} § 29 Abs. 1 (p. 15)`,
  ),
  'rente-bvg': r(
    'Renten der beruflichen Vorsorge',
    'Pension fund pensions',
    'Rentes de la prévoyance professionnelle',
    `${LAW} § 30 (p. 15 and 16)`,
  ),
  'rente-andere': r(
    'Übrige Renten',
    'Other pensions, taxable part',
    'Autres rentes, part imposable',
    `${LAW} § 29 Abs. 1 and 2 (p. 15)`,
  ),
  'ersatz-alv': r(
    'Leistungen der Arbeitslosenversicherung',
    'Unemployment benefits',
    'Indemnités de chômage',
    `${LAW} § 31 Bst. a (p. 16)`,
  ),
  'ersatz-taggeld': r(
    'Taggelder und Erwerbsersatz',
    'Daily allowances and loss-of-earnings benefits',
    'Indemnités journalières et allocations pour perte de gain',
    `${LAW} § 31 Bst. a (p. 16)`,
  ),
  wertschriften: r(
    'Erträge aus beweglichem Vermögen',
    'Income from securities and accounts',
    'Rendement des titres et avoirs',
    `${LAW} § 26 (p. 12 and 13)`,
  ),
  'alimente-erhalten': r(
    'Unterhaltsbeiträge des geschiedenen oder getrennten Ehegatten',
    'Alimony received',
    'Pension alimentaire reçue',
    `${LAW} § 31 Bst. f (p. 16)`,
  ),
  'kinderalimente-erhalten': r(
    'Unterhaltsbeiträge für Kinder unter elterlicher Sorge',
    'Child support received',
    'Contributions d’entretien reçues pour les enfants',
    `${LAW} § 31 Bst. f (p. 16)`,
  ),
  uebrige: r(
    'Übrige Einkünfte',
    'Other taxable income',
    'Autres revenus imposables',
    `${LAW} § 31 (p. 16)`,
  ),
  mietwert: r(
    'Mietwert der eigenen Wohnung',
    'Rental value of your home',
    'Valeur locative de votre logement',
    `${LAW} § 27 Abs. 1 Bst. b and § 28 (p. 14)`,
  ),
  // Abzüge (§§ 33 to 41).
  fahrkosten: r(
    'Fahrkosten zwischen Wohn- und Arbeitsstätte',
    'Travel to work',
    'Frais de déplacement',
    `${NR13} § 3 (p. 2)`,
  ),
  verpflegung: r(
    'Mehrkosten für auswärtige Verpflegung',
    'Meals away from home',
    'Repas pris à l’extérieur',
    `${NR13} § 4 (p. 3)`,
  ),
  berufskosten: r(
    'Übrige Berufskosten',
    'Other professional costs',
    'Autres frais professionnels',
    `${NR13} § 6 (p. 4)`,
  ),
  'nebenerwerb-kosten': r(
    'Unkosten bei Nebenerwerb',
    'Side job costs',
    'Frais de l’activité accessoire',
    `${NR13} § 7 (p. 4)`,
  ),
  verluste: r(
    'Verluste aus früheren Geschäftsjahren',
    'Business losses of earlier years',
    'Pertes commerciales des années précédentes',
    `${LAW} § 37 (p. 20)`,
  ),
  vermoegensverwaltung: r(
    'Kosten der Verwaltung des beweglichen Vermögens durch Dritte',
    'Costs of managing securities',
    'Frais de gestion de fortune',
    `${LAW} § 39 Abs. 1 (p. 20)`,
  ),
  'liegenschaft-unterhalt': r(
    'Unterhaltskosten der Liegenschaft',
    'Upkeep of your home',
    'Frais d’entretien de votre logement',
    `${LAW} § 39 Abs. 3 and 4 (p. 20)`,
  ),
  schuldzinsen: r(
    'Private Schuldzinsen',
    'Private debt interest',
    'Intérêts des dettes privées',
    `${LAW} § 41 Abs. 1 Bst. a (p. 21)`,
  ),
  zweitverdienst: r(
    'Abzug bei Erwerbstätigkeit beider Ehegatten',
    'Both spouses earn',
    'Double revenu',
    `${LAW} § 41 Abs. 1 Bst. c (p. 21)`,
  ),
  kinderbetreuung: r(
    'Kosten für die Drittbetreuung von Kindern',
    'Childcare',
    'Frais de garde des enfants',
    `${LAW} § 41 Abs. 1 Bst. d (p. 21)`,
  ),
  'alimente-bezahlt': r(
    'Unterhaltsbeiträge an den geschiedenen oder getrennten Ehegatten',
    'Alimony paid',
    'Pension alimentaire versée',
    `${LAW} § 41 Abs. 1 Bst. f (p. 21)`,
  ),
  'kinderalimente-bezahlt': r(
    'Unterhaltsbeiträge an den andern Elternteil für Kinder',
    'Child support paid',
    'Contributions d’entretien versées pour les enfants',
    `${LAW} § 41 Abs. 1 Bst. f (p. 21)`,
  ),
  'bvg-einkauf': r(
    'Einkauf in die berufliche Vorsorge',
    'Pension fund buy-ins',
    'Rachats de prévoyance professionnelle',
    `${LAW} § 41 Abs. 1 Bst. h (p. 21)`,
  ),
  saeule3a: r(
    'Beiträge an die gebundene Selbstvorsorge (Säule 3a)',
    'Pillar 3a',
    'Pilier 3a',
    `${LAW} § 41 Abs. 1 Bst. i (p. 21)`,
  ),
  parteien: r(
    'Mitgliederbeiträge und Zuwendungen an politische Parteien',
    'Political parties',
    'Partis politiques',
    `${LAW} § 41 Abs. 1 Bst. n (p. 22)`,
  ),
  weiterbildung: r(
    'Kosten der berufsorientierten Aus- und Weiterbildung',
    'Professional training',
    'Formation professionnelle',
    `${LAW} § 41 Abs. 1 Bst. p (p. 22)`,
  ),
  versicherung: r(
    'Versicherungsprämien und Zinsen von Sparkapitalien',
    'Insurance premiums and savings interest',
    'Primes d’assurance et intérêts d’épargne',
    `${LAW} § 41 Abs. 2 and 3 (p. 22)`,
  ),
  krankheit: r(
    'Krankheits- und Unfallkosten',
    'Medical and accident costs',
    'Frais de maladie et d’accident',
    `${LAW} § 41 Abs. 1 Bst. k (p. 21)`,
  ),
  spenden: r(
    'Freiwillige Leistungen an gemeinnützige Institutionen',
    'Donations',
    'Dons',
    `${LAW} § 41 Abs. 1 Bst. l (p. 22)`,
  ),
  // Sozialabzüge (§ 43).
  kinderabzug: r(
    'Sozialabzug für Kinder',
    'Child deduction',
    'Déduction pour enfants',
    `${LAW} § 43 Abs. 1 Bst. a (p. 23)`,
  ),
  rentnerabzug: r(
    'Sozialabzug bei ungenügendem Reineinkommen',
    'Deduction for pensioners with a low income',
    'Déduction pour rentiers à revenu modeste',
    `${LAW} § 43 Abs. 1 Bst. f (p. 24); ${VV} § 25 (p. 6)`,
  ),
  // Vermögen (§§ 60 to 71).
  'wertschriften-vermoegen': r(
    'Wertpapiere und Guthaben',
    'Securities and accounts',
    'Titres et avoirs',
    `${LAW} § 67 (p. 32 and 33)`,
  ),
  bargeld: r(
    'Bargeld und Edelmetalle',
    'Cash and precious metals',
    'Espèces et métaux précieux',
    `${LAW} § 61 (p. 31)`,
  ),
  lebensversicherung: r(
    'Kapital- und Rentenversicherungen, Rückkaufswert',
    'Life and annuity insurance, surrender value',
    'Assurances vie et de rente, valeur de rachat',
    `${LAW} § 69 Abs. 1 (p. 33)`,
  ),
  fahrzeuge: r('Fahrzeuge', 'Vehicles', 'Véhicules', `${VV} § 33 Abs. 4 (p. 8)`),
  'uebriges-vermoegen': r(
    'Übrige bewegliche Aktiven',
    'Other assets',
    'Autres éléments de fortune',
    `${LAW} § 61 (p. 31)`,
  ),
  liegenschaft: r(
    'Grundstücke und Gebäude (Katasterwert)',
    'Your home, value for the wealth tax',
    'Votre logement, valeur pour l’impôt sur la fortune',
    `${LAW} § 62 Abs. 1 (p. 31)`,
  ),
  geschaeftsvermoegen: r(
    'Geschäftsvermögen, Eigenkapital',
    'Business wealth, equity',
    'Fortune commerciale, fonds propres',
    `${LAW} § 77 Abs. 2 (p. 35)`,
  ),
  schulden: r('Schulden', 'Debts', 'Dettes', `${LAW} § 70 (p. 33)`),
  freibetrag: r(
    'Sozialabzug vom Vermögen',
    'Deduction from wealth',
    'Déduction sur la fortune',
    `${LAW} § 71 Abs. 1 Bst. a and b (p. 33)`,
  ),
  'freibetrag-kinder': r(
    'Sozialabzug vom Vermögen für Kinder',
    'Deduction from wealth for children',
    'Déduction sur la fortune pour enfants',
    `${LAW} § 71 Abs. 1 Bst. c (p. 34)`,
  ),
} as const satisfies Record<string, OwnRubric>;

export type RubricCode = keyof typeof RUBRICS;

/** The lines in the order of the return: the law's. */
export const RUBRIC_ORDER = Object.keys(RUBRICS) as readonly RubricCode[];

/** Lines of the federal tax only (./ifd.ts): the married couple deduction (LIFD art. 35). */
export const FEDERAL_RUBRICS = {
  'bund-ehepaar': {
    label: {
      en: 'Married couple deduction, federal tax (Abzug für Verheiratete, direkte Bundessteuer)',
      fr: 'Déduction pour couple marié, impôt fédéral (Abzug für Verheiratete, direkte Bundessteuer)',
      it: 'Deduzione per coniugi, imposta federale (Abzug für Verheiratete, direkte Bundessteuer)',
      de: 'Abzug für Verheiratete (direkte Bundessteuer)',
    },
    source: 'ch-2026-ifd-instructions-personnes-physiques p. 9 (chiffre 23)',
  },
} as const satisfies Record<string, Rubric>;

export type FederalRubricCode = keyof typeof FEDERAL_RUBRICS;

export function rubric(code: string): Rubric | undefined {
  return (
    (RUBRICS as Record<string, Rubric>)[code] ?? (FEDERAL_RUBRICS as Record<string, Rubric>)[code]
  );
}

const group = (...codes: readonly RubricCode[]) => new Set<string>(codes);

/** Total der Einkünfte. */
export const INCOME = group(
  'lohn',
  'nebenerwerb',
  'selbstaendig',
  'familienzulagen',
  'rente-ahv',
  'rente-bvg',
  'rente-andere',
  'ersatz-alv',
  'ersatz-taggeld',
  'wertschriften',
  'alimente-erhalten',
  'kinderalimente-erhalten',
  'uebrige',
  'mietwert',
);
/** The deductions of §§ 33 to 41: from the Einkünfte to the Reineinkommen. */
export const DEDUCTIONS = group(
  'fahrkosten',
  'verpflegung',
  'berufskosten',
  'nebenerwerb-kosten',
  'verluste',
  'vermoegensverwaltung',
  'liegenschaft-unterhalt',
  'schuldzinsen',
  'zweitverdienst',
  'kinderbetreuung',
  'alimente-bezahlt',
  'kinderalimente-bezahlt',
  'bvg-einkauf',
  'saeule3a',
  'parteien',
  'weiterbildung',
  'versicherung',
  'krankheit',
  'spenden',
);
/** Sozialabzüge (§ 43): from the Reineinkommen to the taxable income. */
export const SOCIAL = group('kinderabzug', 'rentnerabzug');
/** The federal tax's social deductions (./ifd.ts): the children and married couples. */
export const FEDERAL_SOCIAL = new Set<string>(['kinderabzug', 'bund-ehepaar']);
/** Aktiven, Passiven and the deductions of § 71. */
export const ASSETS = group(
  'wertschriften-vermoegen',
  'bargeld',
  'lebensversicherung',
  'fahrzeuge',
  'uebriges-vermoegen',
  'liegenschaft',
  'geschaeftsvermoegen',
);
export const DEBTS = group('schulden');
export const WEALTH_FREE = group('freibetrag', 'freibetrag-kinder');
