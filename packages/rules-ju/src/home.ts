// The home its owners live in, in Jura (packages/rules-ch, property/home.ts has the engine): what
// Jura's documents say about it for the tax year 2026.
//
// The rental value (valeur locative) and the valeur officielle are set by the commune's estimate and
// hold until a general revision or an update (ju-2026-law-li art. 43 to 43e); the return's form 4
// takes the first, line 700 the second (ju-2025-guide-general p. 23 and 39). One value serves both
// taxes: the guide's only federal difference is the reduction for an under-used home (p. 23).
//
// The upkeep, chosen every year and for each property: the actual costs, or a flat 10 % of the rental
// value for a building at most ten years old at the start of the tax year, 20 % for an older one
// (ju-na-ordonnance-entretien-immeubles art. 2, p. 1 and 2). The 2025 guide counts the ten years at
// the end of the tax year (p. 51): a building that turns ten in the year follows the ordinance here,
// and the result says it.
//
// The commune's taxe immobilière, 0.5 to 1.8 per mille of the valeur officielle, no debt deducted
// (LI art. 112 to 115, p. 64), is one of the costs the flat amount covers and counts with the actual
// ones only (ordinance art. 1 al. 1, p. 1; guide p. 14, ch. 7).
import {
  homeKeys,
  perMilleTax,
  type HomeTerms,
  type OwnHomeInput,
  type OwnHomeLaw,
} from '@taxpresso/rules-ch';
import { communeByRef, communesFor } from './communes.js';

const NB = '\u00a0';
const GUIDE = 'ju-2025-guide-general';
const LAW = 'ju-2026-law-li';
const ORDINANCE = 'ju-na-ordonnance-entretien-immeubles';
const UPKEEP = `${ORDINANCE} art. 2 (p. 1 and 2); ${GUIDE} p. 51`;

/** The commune's taxe immobilière for the year, on the valeur officielle. */
function propertyTax(home: OwnHomeInput, taxYear: number, commune: string | number) {
  const place = communeByRef(taxYear, commune);
  const rate = place?.propertyTax;
  return perMilleTax({
    home,
    rate,
    per: 100_000,
    shown: ((rate ?? 0) / 100).toFixed(2),
    sources: [communesFor(taxYear).source, `${LAW} art. 112 to 115 (p. 64)`],
    label: {
      en: 'Communal property tax (taxe immobilière), billed apart',
      fr: 'Taxe immobilière communale, facturée à part',
      de: 'Liegenschaftssteuer der Gemeinde (taxe immobilière), separat in Rechnung gestellt',
      it: 'Imposta immobiliare comunale (taxe immobilière), fatturata a parte',
    },
    place: place?.name ?? '',
    value: 'valeur officielle',
    owed: {
      en: 'on its official value, no debt deducted',
      fr: 'sur sa valeur officielle, sans déduction des dettes',
      de: 'auf seinem amtlichen Wert, ohne Abzug von Schulden',
      it: 'sul suo valore ufficiale, senza deduzione dei debiti',
    },
  });
}

/** A building that turns ten in the year: the ordinance and the guide draw the line differently. */
export const JU_TURNS_TEN = {
  en: 'Your home turned ten this year. Jura’s ordinance counts its age at the start of the year and gives it a flat upkeep deduction of 10 %; the guide counts it at the end, which would give 20 %. Taxpresso follows the ordinance, so your tax may come out a little lower.',
  fr: `Votre logement a eu dix ans cette année. L’ordonnance jurassienne compte son âge au début de l’année et lui donne un forfait d’entretien de 10${NB}%${NB}; le guide le compte à la fin, ce qui donnerait 20${NB}%. Taxpresso suit l’ordonnance${NB}: votre impôt peut être un peu plus bas.`,
  de: 'Dein Zuhause ist dieses Jahr zehn Jahre alt geworden. Die jurassische Verordnung zählt sein Alter am Anfang des Jahres und gibt ihm einen Pauschalabzug von 10 %; die Wegleitung zählt es am Ende, was 20 % ergäbe. Taxpresso folgt der Verordnung, deine Steuer kann also etwas tiefer ausfallen.',
  it: 'La tua abitazione ha compiuto dieci anni quest’anno. L’ordinanza giurassiana ne conta l’età all’inizio dell’anno e le dà una deduzione forfettaria del 10 %; la guida la conta alla fine, il che darebbe il 20 %. Taxpresso segue l’ordinanza, quindi la tua imposta può risultare un po’ più bassa.',
};

export const JU_HOME: OwnHomeLaw = {
  name: {
    en: 'the canton of Jura',
    fr: 'le canton du Jura',
    de: 'der Kanton Jura',
    it: 'il Canton Giura',
  },
  terms: { rental: 'valeur locative', value: 'valeur officielle', upkeep: 'frais d’entretien' },
  form: {
    en: 'the property form (formule 4)',
    fr: 'la formule 4',
    de: 'im Formular 4 (formule 4)',
    it: 'nel modulo 4 (formule 4)',
  },
  letter: {
    en: 'the decision on your home’s official value (valeur officielle)',
    fr: 'la décision sur la valeur officielle de votre logement',
    de: 'der Entscheid über den amtlichen Wert deines Zuhauses (valeur officielle)',
    it: 'la decisione sul valore ufficiale della tua abitazione (valeur officielle)',
  },
  sources: {
    rental: `${GUIDE} p. 23 and 51 (codes 300 to 330)`,
    value: `${GUIDE} p. 39 (codes 700 to 710); ${LAW} art. 43 (p. 29)`,
    upkeep: UPKEEP,
  },
  flat: { value: { years: 10, young: 1000, old: 2000 }, source: UPKEEP },
  oneChoice: true,
  federalValue: false,
  propertyTax,
  propertyTaxDeducted: { source: `${ORDINANCE} art. 1 al. 1 (p. 1); ${GUIDE} p. 14 (ch. 7)` },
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
    home.built !== undefined && taxYear - home.built === 10 ? [JU_TURNS_TEN] : [],
};

const TERMS: HomeTerms = {
  'property.tax_value': ['Valeur officielle', `${GUIDE} p. 39 (codes 700 to 710)`],
  'property.rental_value': ['Valeur locative', `${GUIDE} p. 23 (codes 300 to 330)`],
  'property.upkeep': ['Frais d’entretien effectifs', `${GUIDE} p. 51`],
  'plan.property_value': ['Valeur officielle', `${GUIDE} p. 39 (codes 700 to 710)`],
  'plan.property_rental_value': ['Valeur locative', `${GUIDE} p. 23 (codes 300 to 330)`],
  'plan.mortgage_balance': ['Dettes privées', `${GUIDE} p. 41 (code 800)`],
  'plan.mortgage_interest': [
    'Intérêts passifs privés',
    `${GUIDE} p. 32 (code 530); ${LAW} art. 32 al. 1 let. a (p. 21)`,
  ],
};

/** The home's ledger keys, with the terms of Jura's return. */
export const JU_HOME_KEYS = homeKeys(TERMS, false);
