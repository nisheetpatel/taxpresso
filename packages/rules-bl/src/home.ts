// The home its owners live in, in Basel-Landschaft (packages/rules-ch, property/home.ts has the
// engine): what Basel-Landschaft's documents say about it for the tax year 2026.
//
// The canton sends every owner a letter a year, "Liegenschaftswerte im Kanton Basel-Landschaft", with
// every figure of the return: the rental value for the canton's tax and the one for the federal tax
// (1.2 times the first), and the values of the land and of the building for the wealth tax
// (bl-2026-wegleitung p. 20 and 44; bl-na-steuergesetz-331 § 27ter Abs. 10, p. 19).
//
// The upkeep, for each tax apart ("muss nicht das gleiche Abzugssystem gewählt werden",
// bl-2026-wegleitung p. 22): the actual costs, or a flat rate on that tax's rental value, 20 % for a
// building of up to ten years and 25 % for an older one, 10 % and 20 % for the federal tax. The form
// draws the line for both at "Erstellung vor 1.1.2017" (bl-2026-steuererklaerung-form p. 2), so the
// canton counts the age at the end of the year; the federal ordinance counts it at the start
// (ch-na-ordonnance-frais-immeubles art. 5 al. 2, p. 3). For a home finished in 2016 the two differ:
// each tax follows its own text, and the result says it.
//
// Basel-Landschaft levies no yearly tax on a private home.
import { homeKeys, type HomeTerms, type OwnHomeLaw } from '@taxpresso/rules-ch';

const NB = '\u00a0';
const GUIDE = 'bl-2026-wegleitung';
const LAW = 'bl-na-steuergesetz-331';
const FORM = 'bl-2026-steuererklaerung-form';

/** The building turns ten during the year: the form's one tick and the federal ordinance differ. */
export const BL_TURNS_TEN = {
  en: 'Your home turns ten this year. Your form counts it as more than ten years old for both taxes, while the federal rules look at the start of the year. Taxpresso takes the flat 10 % for the federal tax, so this tax may come out a little lower.',
  fr: `Votre logement a dix ans cette année. Votre formulaire le compte comme ayant plus de dix ans pour les deux impôts, alors que les règles fédérales regardent le début de l’année. Taxpresso prend le forfait de 10${NB}% pour l’impôt fédéral, qui peut donc être un peu plus bas.`,
  de: 'Dein Zuhause wird dieses Jahr zehn Jahre alt. Dein Formular zählt es für beide Steuern als über zehnjährig, die Regeln des Bundes schauen auf den Jahresanfang. Taxpresso nimmt für die Bundessteuer die Pauschale von 10 %; sie kann also etwas tiefer ausfallen.',
  it: 'La tua abitazione compie dieci anni quest’anno. Il tuo modulo la conta come più vecchia di dieci anni per le due imposte, mentre le regole federali guardano l’inizio dell’anno. Taxpresso prende il forfait del 10 % per l’imposta federale, che può quindi risultare un po’ più bassa.',
} as const;

export const BL_HOME: OwnHomeLaw = {
  name: {
    en: 'the canton of Basel-Landschaft',
    fr: 'le canton de Bâle-Campagne',
    de: 'der Kanton Basel-Landschaft',
    it: 'il Canton Basilea Campagna',
  },
  terms: {
    rental: 'Eigenmietwert',
    value: 'Bodenwert und Gebäudewert',
    upkeep: 'Liegenschaftsunterhalt',
  },
  form: {
    en: 'the return itself (Steuererklärung, 400, 415, 831 and 841)',
    fr: 'la déclaration elle-même (Steuererklärung, 400, 415, 831 et 841)',
    de: 'in der Steuererklärung selbst (400, 415, 831 und 841)',
    it: 'nella dichiarazione stessa (Steuererklärung, 400, 415, 831 e 841)',
  },
  letter: {
    en: 'the canton’s letter with your home’s values (Liegenschaftswerte im Kanton Basel-Landschaft)',
    fr: 'la lettre du canton avec les valeurs de votre logement (Liegenschaftswerte im Kanton Basel-Landschaft)',
    de: 'das Informationsschreiben des Kantons (Liegenschaftswerte im Kanton Basel-Landschaft)',
    it: 'la lettera del Cantone con i valori della tua abitazione (Liegenschaftswerte im Kanton Basel-Landschaft)',
  },
  sources: {
    rental: `${GUIDE} p. 20 (400, Staatssteuer); ${LAW} § 27ter (p. 18 and 19)`,
    rentalFederal: `${GUIDE} p. 20 (400, Bundessteuer)`,
    value: `${GUIDE} p. 44 (831/841)`,
    upkeep: `${GUIDE} p. 22 (415); ${LAW} § 29 Abs. 2 (p. 24)`,
  },
  flat: {
    value: { years: 10, young: 2000, old: 2500, endOfYear: true },
    source: `${GUIDE} p. 22 (pauschaler Abzug, Staatssteuer); ${FORM} p. 2 (Erstellung vor 1.1.2017)`,
  },
  federalValue: true,
  landApart: true,
  unverified: (home, taxYear) =>
    home.built !== undefined && taxYear - home.built === 10 ? [BL_TURNS_TEN] : [],
  notes: [
    {
      en: 'Taxpresso doesn’t count a lower rental value for rooms you no longer use at all (Unternutzungsabzug). You claim it with proof.',
      fr: 'Taxpresso ne compte pas la réduction de la valeur locative pour des pièces que vous n’utilisez plus du tout (Unternutzungsabzug). Elle se demande avec une preuve.',
      de: 'Einen tieferen Eigenmietwert für Räume, die du gar nicht mehr nutzt (Unternutzungsabzug), zählt Taxpresso nicht. Du machst ihn mit einem Nachweis geltend.',
      it: 'Taxpresso non conta un valore locativo più basso per locali che non usi più del tutto (Unternutzungsabzug). Si chiede con una prova.',
    },
  ],
};

const TERMS: HomeTerms = {
  'property.land_value': ['Bodenwert', `${GUIDE} p. 44 (831); ${FORM} p. 4`],
  'property.tax_value': ['Gebäudewert', `${GUIDE} p. 44 (841); ${FORM} p. 4`],
  'property.rental_value': ['Eigenmietwert, Staatssteuer', `${GUIDE} p. 20 (400)`],
  'property.rental_value_federal': ['Eigenmietwert, Bundessteuer', `${GUIDE} p. 20 (400)`],
  'property.upkeep': ['Liegenschaftsunterhalt, effektiv', `${GUIDE} p. 22 (415)`],
  'plan.property_value': ['Bodenwert und Gebäudewert zusammen', `${GUIDE} p. 44`],
  'plan.property_rental_value': ['Eigenmietwert, Staatssteuer', `${GUIDE} p. 20`],
  'plan.property_rental_value_federal': ['Eigenmietwert, Bundessteuer', `${GUIDE} p. 20`],
  'plan.mortgage_balance': ['Private Hypotheken', `${GUIDE} p. 45 (890)`],
  'plan.mortgage_interest': ['Private Hypothekarzinsen', `${GUIDE} p. 29 (550)`],
};

/** The home's ledger keys, with the terms of Basel-Landschaft's return. */
export const BL_HOME_KEYS = homeKeys(TERMS, true, true);
