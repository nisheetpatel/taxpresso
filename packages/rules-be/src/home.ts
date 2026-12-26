// The home its owners live in, in Bern (packages/rules-ch, property/home.ts has the engine): what
// Bern's documents say about it for the tax year 2026.
//
// Two rental values, "Mietwert Kanton" and "Mietwert Bund", both on the "Mietwertblatt" the tax
// office sends the owner (be-2025-wegleitung-np-de p. 160); the value for the wealth tax is the
// "amtlicher Wert", set by the tax office too and in force until it sets another (p. 157).
//
// The upkeep: the actual costs, or a flat 10 % of the rental value for a building at most ten years
// old at the start of the year and 20 % for an older one, one
// choice for each property, for both taxes (be-na-law-vubv Art. 5 Abs. 2 and 3, p. 5; guide p. 172). The guide counts the age on 31 December instead (p. 173): a
// building that turns ten in the year follows the ordinance here, and the result says it.
//
// The commune's yearly property tax (Liegenschaftssteuer) is deducted too: with the actual costs in
// both taxes, on top of the flat rate for the canton's tax only (be-2025-wegleitung-np-de p. 173 and
// 174). It is worked out from the commune's rate and the amtlicher Wert at the end of the year
// (be-2026-stg-de Art. 258 to 261, p. 129 and 130) and billed apart.
import { homeKeys, perMilleTax, type HomeTerms } from '@taxpresso/rules-ch';
import type { OwnHomeInput, OwnHomeLaw } from '@taxpresso/rules-ch';
import { PROPERTY_TAX_2026 } from './2026/property-tax.js';
import { communesFor } from './communes.js';

const NB = '\u00a0';
const GUIDE = 'be-2025-wegleitung-np-de';
const LAW = 'be-2026-stg-de';
const ORDINANCE = 'be-na-law-vubv Art. 5 Abs. 2 (p. 5)';

const nameOf = (taxYear: number, commune: string | number) =>
  communesFor(taxYear).value.find((c) => c.bfs === commune)?.name ?? String(commune);

/** The commune's Liegenschaftssteuer for the year, on the amtlicher Wert. */
function propertyTax(home: OwnHomeInput, taxYear: number, commune: string | number) {
  const rate = PROPERTY_TAX_2026.value[String(commune)];
  return perMilleTax({
    home,
    rate,
    per: 100_000,
    shown: ((rate ?? 0) / 100).toFixed(2),
    sources: [PROPERTY_TAX_2026.source, `${LAW} Art. 258 to 261 (p. 129 and 130)`],
    label: {
      en: 'Communal property tax (Liegenschaftssteuer), billed apart',
      fr: 'Taxe immobilière communale (Liegenschaftssteuer), facturée à part',
      de: 'Liegenschaftssteuer der Gemeinde, separat in Rechnung gestellt',
      it: 'Imposta immobiliare comunale (Liegenschaftssteuer), fatturata a parte',
    },
    place: nameOf(taxYear, commune),
    value: 'amtlicher Wert',
    owed: {
      en: 'owed by whoever owns the home on 31 December',
      fr: 'dû par le propriétaire au 31 décembre',
      de: 'geschuldet von der Person, der das Zuhause am 31. Dezember gehört',
      it: 'dovuta da chi è proprietario dell’abitazione al 31 dicembre',
    },
  });
}

/** A building that turns ten in the year: the ordinance and the guide count its age differently. */
export const BE_TURNS_TEN = {
  en: 'Your home turned ten this year. Bern’s ordinance gives it a flat upkeep deduction of 10 %, its guide one of 20 %. Taxpresso follows the ordinance, so your tax may come out a little lower.',
  fr: `Votre logement a eu dix ans cette année. L’ordonnance bernoise lui donne un forfait d’entretien de 10${NB}%, le guide un forfait de 20${NB}%. Taxpresso suit l’ordonnance${NB}: votre impôt peut donc être un peu plus bas.`,
  de: 'Dein Zuhause ist dieses Jahr zehn Jahre alt geworden. Die Berner Verordnung gibt dafür einen Pauschalabzug von 10 %, die Wegleitung einen von 20 %. Taxpresso folgt der Verordnung, deine Steuer kann also etwas tiefer ausfallen.',
  it: 'Quest’anno la tua abitazione ha compiuto dieci anni. L’ordinanza bernese prevede una deduzione forfettaria del 10 %, la guida una del 20 %. Taxpresso segue l’ordinanza: la tua imposta può quindi risultare un po’ più bassa.',
} as const;

/** Five communes: the canton's two tables of 2026 print different rates (scripts/be-communes.mjs). */
export const bePropertyTaxOpen = (name: string) => ({
  en: `The canton’s two official tables give different property tax rates (Liegenschaftssteuer) for ${name}, so Taxpresso doesn’t count that tax among your upkeep costs. Your tax may come out a little lower.`,
  fr: `Les deux tableaux officiels du canton donnent des taux différents de la taxe immobilière (Liegenschaftssteuer) pour ${name}${NB}: Taxpresso ne la compte donc pas dans vos frais d’entretien. Votre impôt peut être un peu plus bas.`,
  de: `Die beiden amtlichen Tabellen des Kantons geben für ${name} verschiedene Sätze der Liegenschaftssteuer an, darum zählt Taxpresso sie nicht zu deinen Unterhaltskosten. Deine Steuer kann etwas tiefer ausfallen.`,
  it: `Le due tabelle ufficiali del Cantone danno aliquote diverse dell’imposta immobiliare (Liegenschaftssteuer) per ${name}, quindi Taxpresso non la conta tra le tue spese di manutenzione. La tua imposta può risultare un po’ più bassa.`,
});

export const BE_HOME: OwnHomeLaw = {
  name: {
    en: 'the canton of Bern',
    fr: 'le canton de Berne',
    de: 'der Kanton Bern',
    it: 'il Canton Berna',
  },
  terms: { rental: 'Mietwert', value: 'amtlicher Wert', upkeep: 'Grundstückskosten' },
  form: {
    en: 'form 7 (Formular 7, Grundstücke im Privatvermögen)',
    fr: 'le formulaire 7 (Formular 7, Grundstücke im Privatvermögen)',
    de: 'im Formular 7 (Grundstücke im Privatvermögen)',
    it: 'nel modulo 7 (Formular 7, Grundstücke im Privatvermögen)',
  },
  letter: {
    en: 'the tax office’s sheet with both rental values (Mietwertblatt)',
    fr: 'la feuille de l’office des impôts avec les deux valeurs locatives (Mietwertblatt)',
    de: 'das Mietwertblatt der Steuerverwaltung',
    it: 'il foglio dell’ufficio imposte con i due valori locativi (Mietwertblatt)',
  },
  sources: {
    rental: `${GUIDE} p. 160; ${LAW} Art. 25 (p. 19 and 20)`,
    rentalFederal: `${GUIDE} p. 160`,
    value: `${GUIDE} p. 156 and 157; ${LAW} Art. 52 and 56 (p. 37 and 38)`,
    upkeep: `${LAW} Art. 36 (p. 26); ${ORDINANCE}; ${GUIDE} p. 172 to 174`,
  },
  flat: {
    value: { years: 10, young: 1000, old: 2000 },
    source: `${ORDINANCE}; ${GUIDE} p. 173`,
  },
  // One choice per property on the form (Formular 7, be-2025-wegleitung-np-de p. 172).
  oneChoice: true,
  federalValue: true,
  propertyTax,
  propertyTaxDeducted: { source: `${GUIDE} p. 173 and 174; ${ORDINANCE}`, flat: true },
  valuationHolds: true,
  unverified: (home, taxYear, commune) => [
    ...(home.built !== undefined && taxYear - home.built === 10 ? [BE_TURNS_TEN] : []),
    ...(PROPERTY_TAX_2026.value[String(commune)] === null
      ? [bePropertyTaxOpen(nameOf(taxYear, commune))]
      : []),
  ],
  notes: [
    // Wealth of its own, next to the amtlicher Wert (be-2025-wegleitung-np-de p. 156).
    {
      en: 'A solar installation (Photovoltaik- oder Solarthermieanlage) is declared apart from the home’s value: 20 % of what it cost counts for the wealth tax. Taxpresso doesn’t count that, so with one your wealth tax is a little higher.',
      fr: `Les panneaux solaires (Photovoltaik- und Solarthermieanlagen) se déclarent à part de la valeur du logement${NB}: 20${NB}% de leur prix d’installation comptent pour l’impôt sur la fortune. Taxpresso ne les compte pas${NB}: avec des panneaux, votre impôt sur la fortune est un peu plus élevé.`,
      de: 'Photovoltaik- und Solarthermieanlagen gibst du separat vom amtlichen Wert an: 20 % ihres Anschaffungswerts zählen für die Vermögenssteuer. Taxpresso zählt sie nicht, mit einer Anlage ist deine Vermögenssteuer also etwas höher.',
      it: 'I pannelli solari (Photovoltaik- und Solarthermieanlagen) si dichiarano a parte dal valore dell’abitazione: il 20 % del loro costo conta per l’imposta sulla sostanza. Taxpresso non lo conta: con i pannelli la tua imposta sulla sostanza è un po’ più alta.',
    },
    {
      en: 'Taxpresso doesn’t count the federal deduction for rooms you no longer use (Unternutzungsabzug). You ask for it every year in a letter with your return.',
      fr: `Taxpresso ne compte pas la déduction fédérale pour les pièces que vous n’utilisez plus (Unternutzungsabzug). Elle se demande chaque année par une lettre jointe à la déclaration.`,
      de: 'Den Abzug der Bundessteuer für Räume, die du nicht mehr brauchst (Unternutzungsabzug), zählt Taxpresso nicht. Du verlangst ihn jedes Jahr mit einem Brief zur Steuererklärung.',
      it: 'Taxpresso non conta la deduzione federale per i locali che non usi più (Unternutzungsabzug). Si chiede ogni anno con una lettera allegata alla dichiarazione.',
    },
  ],
};

const TERMS: HomeTerms = {
  'property.tax_value': ['Amtlicher Wert', `${GUIDE} p. 157`],
  'property.rental_value': ['Mietwert (Kanton)', `${GUIDE} p. 160`],
  'property.rental_value_federal': ['Mietwert (Bund)', `${GUIDE} p. 160`],
  'property.upkeep': ['Tatsächliche Grundstückskosten', `${GUIDE} p. 175`],
  'plan.property_value': ['Amtlicher Wert', `${GUIDE} p. 157`],
  'plan.property_rental_value': ['Mietwert (Kanton)', `${GUIDE} p. 160`],
  'plan.property_rental_value_federal': ['Mietwert (Bund)', `${GUIDE} p. 160`],
  'plan.mortgage_balance': ['Schulden', `${GUIDE} p. 182`],
  'plan.mortgage_interest': [
    'Schuldzinsen',
    `${GUIDE} p. 183; ${LAW} Art. 38 Abs. 1 lit. a (p. 27)`,
  ],
};

/** The home's ledger keys, with the terms of Bern's form 7. */
export const BE_HOME_KEYS = homeKeys(TERMS, true);
