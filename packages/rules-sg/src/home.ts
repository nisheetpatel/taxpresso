// The home its owners live in, in St. Gallen (packages/rules-ch, property/home.ts has the engine):
// what St. Gallen's documents say about it for the tax year 2026.
//
// Both values are on the owner's current valuation notice, which the commune's tax office sends: the
// Mietwert and the Verkehrswert (sg-2025-guide-wegleitung p. 44). The home the owner lives in all
// year at their place of residence counts with 30 % less rental value (sg-2026-law-steuergesetz Art.
// 34 Abs. 3, p. 17); the form takes the full figure and the 30 % (sg-2025-form-liegenschaften p. 1).
// The reduced value serves both taxes: the canton's sheet of differences from the federal tax names
// none for a home (sg-2025-guide-merkblatt-dbst p. 1), and St. Gallen is not on the ESTV's list of
// cantons with two rental values (ch-na-valeur-locative-cantons-differents).
//
// The upkeep: flat, 20 % of the reduced value whatever the building's age, or the actual costs,
// chosen every year (sg-na-law-steuerverordnung Art. 29, p. 9; guide p. 45), once for both taxes
// (Formular 7). The federal ordinance halves the flat rate for a building at most ten years old
// (ch-na-ordonnance-frais-immeubles art. 5 al. 2, p. 3) and no document of the canton says what
// happens then: the federal tax follows the ordinance, as in Zurich, and the result says it.
//
// The commune's Grundsteuer, 0.2 to 0.8 per mille of the tax value at the end of the year before,
// owed by who owns the home on 1 January (sg-2026-law-steuergesetz Art. 237 to 240, p. 91), counts
// with the actual costs (guide p. 46), not on top of the flat rate.
import {
  federalFlatOpen,
  homeKeys,
  olderThan,
  perMilleTax,
  type HomeTerms,
  type OwnHomeInput,
  type OwnHomeLaw,
} from '@taxpresso/rules-ch';
import { PROPERTY_TAX_2026 } from './2026/property-tax.js';
import { communeByName } from './communes.js';

const NB = '\u00a0';
const GUIDE = 'sg-2025-guide-wegleitung';
const LAW = 'sg-2026-law-steuergesetz';
const FORM = 'sg-2025-form-liegenschaften';
const UPKEEP = `sg-na-law-steuerverordnung Art. 29 (p. 9); ${GUIDE} p. 45`;

/** The commune's Grundsteuer for the year, on the notice's value. */
function propertyTax(home: OwnHomeInput, taxYear: number, commune: string | number) {
  const name = communeByName(taxYear, String(commune))?.name;
  const rate = name === undefined ? undefined : PROPERTY_TAX_2026.value[name];
  return perMilleTax({
    home,
    rate,
    per: 10_000,
    shown: ((rate ?? 0) / 10).toFixed(1),
    sources: [PROPERTY_TAX_2026.source, `${LAW} Art. 237 to 240 (p. 91)`],
    label: {
      en: 'Communal property tax (Grundsteuer), billed apart',
      fr: 'Impôt foncier communal (Grundsteuer), facturé à part',
      de: 'Grundsteuer der Gemeinde, separat in Rechnung gestellt',
      it: 'Imposta immobiliare comunale (Grundsteuer), fatturata a parte',
    },
    place: name ?? '',
    value: 'Verkehrswert',
    owed: {
      en: 'owed by whoever owned the home on 1 January, on its value at the end of the year before',
      fr: 'dû par le propriétaire au 1er janvier, sur la valeur à la fin de l’année précédente',
      de: 'geschuldet von der Person, der das Zuhause am 1. Januar gehörte, auf seinem Wert am Ende des Vorjahres',
      it: 'dovuta da chi era proprietario dell’abitazione al 1° gennaio, sul suo valore alla fine dell’anno precedente',
    },
  });
}

/** St. Gallen's form: 20 % for every building; the federal ordinance: 10 % for a new one. */
export const SG_FEDERAL_FLAT = federalFlatOpen({
  en: 'St. Gallen’s',
  fr: 'saint-gallois',
  de: 'St. Galler',
  it: 'sangallese',
});

export const SG_HOME: OwnHomeLaw = {
  name: {
    en: 'the canton of St. Gallen',
    fr: 'le canton de Saint-Gall',
    de: 'der Kanton St. Gallen',
    it: 'il Canton San Gallo',
  },
  terms: {
    rental: 'Eigenmietwert',
    value: 'Verkehrswert',
    upkeep: 'Unterhalts- und Verwaltungskosten',
  },
  form: {
    en: 'the property form (Formular 7, Liegenschaften)',
    fr: 'le formulaire des immeubles (Formular 7, Liegenschaften)',
    de: 'im Formular 7 (Liegenschaften)',
    it: 'nel modulo degli immobili (Formular 7, Liegenschaften)',
  },
  letter: {
    en: 'your current valuation notice (Verkehrswertschätzung)',
    fr: 'votre estimation en vigueur (Verkehrswertschätzung)',
    de: 'deine aktuelle Verkehrswertschätzung',
    it: 'la tua stima in vigore (Verkehrswertschätzung)',
  },
  sources: {
    rental: `${GUIDE} p. 44 (B. a.); ${LAW} Art. 34 (p. 17)`,
    value: `${GUIDE} p. 44 (A.); ${LAW} Art. 57 (p. 28)`,
    upkeep: UPKEEP,
  },
  rentalShare: {
    value: 7000,
    source: `${LAW} Art. 34 Abs. 3 (p. 17); ${GUIDE} p. 44; ${FORM} p. 1 (abzüglich 30%)`,
    of: {
      en: 'the full rental value (Mietwert) of your valuation notice',
      fr: 'de la valeur locative entière (Mietwert) de votre estimation',
      de: 'des vollen Mietwerts deiner Schätzungsanzeige',
      it: 'del valore locativo intero (Mietwert) della tua decisione di stima',
    },
  },
  flat: { value: { years: 0, young: 2000, old: 2000 }, source: UPKEEP },
  oneChoice: true,
  federalValue: false,
  propertyTax,
  propertyTaxDeducted: {
    source: `${GUIDE} p. 46 (4); sg-na-law-steuerverordnung Art. 28 Abs. 1 lit. b (p. 9)`,
  },
  valuationHolds: true,
  notes: [
    {
      en: 'Taxpresso doesn’t count two reductions of the rental value: for rooms that are really empty (Unternutzungsabzug), which you claim on Formular 7 with proof, and for people of AHV age whose rental value is above 30 % of their gross income (Härtefallabzug), which the tax office makes by itself.',
      fr: `Taxpresso ne compte pas deux réductions de la valeur locative${NB}: pour des pièces réellement vides (Unternutzungsabzug), à demander sur le formulaire 7 avec une preuve, et pour les personnes à l’âge de l’AVS dont la valeur locative dépasse 30${NB}% de leur revenu brut (Härtefallabzug), que l’office d’impôt fait de lui-même.`,
      de: 'Zwei Abzüge vom Eigenmietwert zählt Taxpresso nicht: für Räume, die wirklich leer stehen (Unternutzungsabzug), den du im Formular 7 mit einem Nachweis geltend machst, und für Personen im AHV-Alter, deren Eigenmietwert über 30 % der Bruttoeinkünfte liegt (Härtefallabzug), den das Steueramt von sich aus macht.',
      it: 'Taxpresso non conta due riduzioni del valore locativo: per locali davvero vuoti (Unternutzungsabzug), da chiedere nel Formular 7 con una prova, e per le persone in età AVS il cui valore locativo supera il 30 % del reddito lordo (Härtefallabzug), che l’ufficio imposte fa da solo.',
    },
  ],
  unverified: (home, taxYear) =>
    home.built !== undefined && !olderThan(home.built, 10, taxYear) ? [SG_FEDERAL_FLAT] : [],
};

const TERMS: HomeTerms = {
  'property.tax_value': ['Verkehrswert (Steuerwert)', `${GUIDE} p. 44; ${FORM} p. 1`],
  'property.rental_value': ['Mietwert, before the 30 %', `${GUIDE} p. 44; ${FORM} p. 1`],
  'property.upkeep': ['Tatsächliche Unterhalts- und Verwaltungskosten', `${FORM} p. 2`],
  'plan.property_value': ['Verkehrswert', `${GUIDE} p. 44`],
  'plan.property_rental_value': ['Mietwert', `${GUIDE} p. 44`],
  'plan.mortgage_balance': ['Schulden', `${GUIDE} p. 34`],
  'plan.mortgage_interest': ['Schuldzinsen', `${GUIDE} p. 25; ${LAW} Art. 45 (p. 23)`],
};

/** The home's ledger keys, with the terms of St. Gallen's Formular 7. */
export const SG_HOME_KEYS = homeKeys(TERMS, false);
