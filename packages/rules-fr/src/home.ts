// The home its owners live in, in Fribourg (packages/rules-ch, property/home.ts has the engine): what
// Fribourg's documents say about it for the tax year 2026.
//
// Both values, the valeur locative and the valeur fiscale, are on the avis de taxation
// (fr-na-guide-estimation-immeubles p. 3) and hold until something changes: "Ces valeurs restent en
// principe actuelles" (fr-2025-guide-instructions-generales p. 19). A new owner, or one who has
// transformed the home, sends a questionnaire and has none yet (p. 20): outside the simple case.
//
// One value serves both taxes: there is no federal return, and the guide's list of differences names
// only the reduction for an under-used home (p. 47). The upkeep, chosen every year and for each
// property: the actual costs, or a flat 10 % of the rental value for a building at most ten years
// old at the start of the tax year, 20 % for an older one
// (fr-na-deductions-ordonnance-immeubles-631-421 art. 8, p. 5). The 2025 guide gives 10 % to homes
// "construits après le 31 décembre 2015" (p. 28), a year later than the ordinance: a building that
// turns ten in the year follows the ordinance here, and the result says it.
//
// The communal contribution immobilière, at most 3 per mille of the valeur fiscale at the end of the
// year before, owed by who owns the home on 1 January (fr-na-law-lico art. 13, p. 4), counts with the
// actual costs (ordinance art. 5 al. 1 let. a ch. 3, p. 4: "les taxes immobilières représentant des
// impôts réels").
import {
  homeKeys,
  perMilleTax,
  type HomeTerms,
  type OwnHomeInput,
  type OwnHomeLaw,
} from '@taxpresso/rules-ch';
import { PROPERTY_TAX_2026 } from './2026/property-tax.js';
import { communeByRef } from './communes.js';

const NB = '\u00a0';
const GUIDE = 'fr-2025-guide-instructions-generales';
const ORDINANCE = 'fr-na-deductions-ordonnance-immeubles-631-421';
const ESTIMATE = 'fr-na-guide-estimation-immeubles';
const UPKEEP = `${ORDINANCE} art. 8 (p. 5); ${GUIDE} p. 28 (code 4.310)`;

/** The commune's contribution immobilière for the year, on the valeur fiscale. */
function propertyTax(home: OwnHomeInput, taxYear: number, commune: string | number) {
  const place = communeByRef(taxYear, commune);
  const rate = place && PROPERTY_TAX_2026.value[String(place.bfs)];
  return perMilleTax({
    home,
    rate,
    per: 100_000,
    shown: ((rate ?? 0) / 100).toFixed(2),
    sources: [PROPERTY_TAX_2026.source, 'fr-na-law-lico art. 13 (p. 4)'],
    label: {
      en: 'Communal property tax (contribution immobilière), billed apart',
      fr: 'Contribution immobilière communale, facturée à part',
      de: 'Liegenschaftssteuer der Gemeinde (contribution immobilière), separat in Rechnung gestellt',
      it: 'Imposta immobiliare comunale (contribution immobilière), fatturata a parte',
    },
    place: place?.name ?? '',
    value: 'valeur fiscale',
    owed: {
      en: 'owed by whoever owned the home on 1 January, on its value at the end of the year before',
      fr: 'due par le propriétaire au 1er janvier, sur la valeur à la fin de l’année précédente',
      de: 'geschuldet von der Person, der das Zuhause am 1. Januar gehörte, auf seinem Wert am Ende des Vorjahres',
      it: 'dovuta da chi era proprietario dell’abitazione al 1° gennaio, sul suo valore alla fine dell’anno precedente',
    },
  });
}

/** A building that turns ten in the year: the ordinance and the guide draw the line differently. */
export const FR_TURNS_TEN = {
  en: 'Your home turned ten this year. Fribourg’s ordinance gives it a flat upkeep deduction of 10 %; the date in its guide, moved on by a year, would give 20 %. Taxpresso follows the ordinance, so your tax may come out a little lower.',
  fr: `Votre logement a eu dix ans cette année. L’ordonnance fribourgeoise lui donne un forfait d’entretien de 10${NB}%${NB}; la date de ses instructions, décalée d’un an, donnerait 20${NB}%. Taxpresso suit l’ordonnance${NB}: votre impôt peut être un peu plus bas.`,
  de: 'Dein Zuhause ist dieses Jahr zehn Jahre alt geworden. Die Freiburger Verordnung gibt ihm einen Pauschalabzug von 10 %; das Datum in der Wegleitung, um ein Jahr verschoben, ergäbe 20 %. Taxpresso folgt der Verordnung, deine Steuer kann also etwas tiefer ausfallen.',
  it: 'La tua abitazione ha compiuto dieci anni quest’anno. L’ordinanza friburghese le dà una deduzione forfettaria del 10 %; la data della guida, spostata di un anno, darebbe il 20 %. Taxpresso segue l’ordinanza, quindi la tua imposta può risultare un po’ più bassa.',
};

export const FR_HOME: OwnHomeLaw = {
  name: {
    en: 'the canton of Fribourg',
    fr: 'le canton de Fribourg',
    de: 'der Kanton Freiburg',
    it: 'il Canton Friburgo',
  },
  terms: { rental: 'valeur locative', value: 'valeur fiscale', upkeep: 'frais d’entretien' },
  form: {
    en: 'the property annex (annexe 04, état des immeubles)',
    fr: 'l’annexe 04 (état des immeubles)',
    de: 'in der Beilage 04 (état des immeubles)',
    it: 'nell’allegato 04 (état des immeubles)',
  },
  letter: {
    en: 'your last tax assessment (avis de taxation)',
    fr: 'votre dernier avis de taxation',
    de: 'deine letzte Veranlagungsanzeige (avis de taxation)',
    it: 'la tua ultima decisione di tassazione (avis de taxation)',
  },
  sources: {
    rental: `${GUIDE} p. 19 (code 3.310); ${ESTIMATE} p. 3`,
    value: `${GUIDE} p. 19 (code 3.310); ${ESTIMATE} p. 3`,
    upkeep: UPKEEP,
  },
  flat: { value: { years: 10, young: 1000, old: 2000 }, source: UPKEEP },
  oneChoice: true,
  federalValue: false,
  propertyTax,
  propertyTaxDeducted: { source: `${ORDINANCE} art. 5 al. 1 let. a ch. 3 (p. 4)` },
  valuationHolds: true,
  notes: [
    {
      en: 'Taxpresso doesn’t count the federal reduction for a home that is lastingly under-used (sous-utilisation). You ask for it with reasons, in a letter with your return.',
      fr: 'Taxpresso ne compte pas la réduction de l’impôt fédéral pour un logement durablement sous-utilisé. Elle se demande par une requête motivée, jointe à la déclaration.',
      de: 'Die Reduktion der Bundessteuer für ein Zuhause, das du dauerhaft nicht mehr ganz nutzt (sous-utilisation), zählt Taxpresso nicht. Du verlangst sie mit einem begründeten Gesuch zur Steuererklärung.',
      it: 'Taxpresso non conta la riduzione dell’imposta federale per un’abitazione durevolmente sottoutilizzata (sous-utilisation). Si chiede con una domanda motivata allegata alla dichiarazione.',
    },
  ],
  unverified: (home, taxYear) =>
    home.built !== undefined && taxYear - home.built === 10 ? [FR_TURNS_TEN] : [],
};

const TERMS: HomeTerms = {
  'property.tax_value': ['Valeur fiscale', `${GUIDE} p. 19 (code 3.310)`],
  'property.rental_value': ['Valeur locative', `${GUIDE} p. 19 (code 3.310)`],
  'property.upkeep': ['Frais d’entretien effectifs', `${GUIDE} p. 28 (code 4.310)`],
  'plan.property_value': ['Valeur fiscale', `${GUIDE} p. 19 (code 3.310)`],
  'plan.property_rental_value': ['Valeur locative', `${GUIDE} p. 19 (code 3.310)`],
  'plan.mortgage_balance': ['Dettes privées', `${GUIDE} p. 27 (code 4.210)`],
  'plan.mortgage_interest': [
    'Intérêts passifs privés',
    `${GUIDE} p. 27 (code 4.210); fr-2025-law-licd-consolidee art. 34 al. 1 let. a (p. 22)`,
  ],
};

/** The home's ledger keys, with the terms of Fribourg's return. */
export const FR_HOME_KEYS = homeKeys(TERMS, false);
