// The home its owners live in, in Basel-Stadt (packages/rules-ch, property/home.ts has the engine):
// what Basel-Stadt's documents say about it for the tax year 2026. Riehen and Bettingen follow the
// same rules: no document says otherwise.
//
// The tax office sets one figure, the Steuerwert, on its valuation notice (Bewertungsverfügung):
// it is the value for the wealth tax (bs-2026-form-l-liegenschaftenverzeichnis p. 1, note 2), and
// the rental value follows from it (bs-na-law-stv § 16, p. 4): 3 % for the canton and 4 % for the
// federal tax in 2026, each up to a maximum in francs (bs-2026-guide-wegleitung-b p. 28). The
// canton's rate moves with the mortgage reference rate, so each year has its own.
//
// The upkeep: for each property the actual costs, or 10 % of the rental value for a building of up
// to ten years at the start of the year, 20 % for an older one, the same rates in both columns of
// Formular L. The guide gives one choice "für jede Liegenschaft" (p. 28), so both taxes take the
// same one here, the one that gives less tax in all.
//
// Basel-Stadt levies no yearly tax on a private home: the Grundstücksteuer is for legal persons
// (bs-na-law-stg p. 41).
import {
  chf,
  homeKeys,
  roundFranc,
  Trace,
  type Cited,
  type HomeTerms,
  type OwnHomeInput,
  type OwnHomeLaw,
} from '@taxpresso/rules-ch';

const NB = '\u00a0';
const GUIDE = 'bs-2026-guide-wegleitung-b';
const FORM = 'bs-2026-form-l-liegenschaftenverzeichnis';
const LAW = 'bs-na-law-stv';

interface RentalRate {
  /** The rate, in basis points of the Steuerwert. */
  bp: number;
  /** The most a home's rental value can be, in centimes. */
  max: number;
}

/** The rental value of 2026: a rate on the Steuerwert and a maximum, for each tax. */
export const RENTAL_2026: Cited<Record<'icc' | 'ifd', RentalRate>> = {
  value: { icc: { bp: 300, max: 61_800_00 }, ifd: { bp: 400, max: 82_400_00 } },
  source: `${GUIDE} p. 28; bs-2026-communal-ansaetze-abzuege p. 2 (Eigenmietwert); ${LAW} § 16 (p. 4)`,
};

const LABEL = {
  en: 'Rental value of your home (Eigenmietwert)',
  fr: 'Valeur locative de votre logement (Eigenmietwert)',
  de: 'Eigenmietwert deines Zuhauses',
  it: 'Valore locativo della tua abitazione (Eigenmietwert)',
};

function rentalValues(home: OwnHomeInput) {
  if (!home.taxValue || home.taxValue.value <= 0) return undefined;
  const line = (tax: 'icc' | 'ifd') => {
    const tr = new Trace();
    const { bp, max } = tr.p(RENTAL_2026)[tax];
    const base = roundFranc(tr.a(home.taxValue));
    const share = roundFranc(base * bp, 10_000);
    const value = Math.min(share, max);
    const rate = bp / 100;
    return tr.line(value, LABEL, {
      en: `${rate} % of the Steuerwert ${chf(base)}, ${chf(share)}${value < share ? `, at most ${chf(max)}` : ''}: ${chf(value)}.`,
      fr: `${rate}${NB}% de la valeur (Steuerwert) ${chf(base)}, ${chf(share)}${value < share ? `, au plus ${chf(max)}` : ''}${NB}: ${chf(value)}.`,
      de: `${rate} % des Steuerwerts ${chf(base)}, ${chf(share)}${value < share ? `, höchstens ${chf(max)}` : ''}: ${chf(value)}.`,
      it: `${rate} % del valore fiscale (Steuerwert) ${chf(base)}, ${chf(share)}${value < share ? `, al massimo ${chf(max)}` : ''}: ${chf(value)}.`,
    });
  };
  return { icc: line('icc'), ifd: line('ifd') };
}

export const BS_HOME: OwnHomeLaw = {
  name: {
    en: 'the canton of Basel-Stadt',
    fr: 'le canton de Bâle-Ville',
    de: 'der Kanton Basel-Stadt',
    it: 'il Canton Basilea Città',
  },
  terms: { rental: 'Eigenmietwert', value: 'Steuerwert', upkeep: 'Liegenschaftskosten' },
  form: {
    en: 'the property form (Formular L, Liegenschaftenverzeichnis)',
    fr: 'le formulaire des immeubles (Formular L, Liegenschaftenverzeichnis)',
    de: 'im Formular L (Liegenschaftenverzeichnis)',
    it: 'nel modulo degli immobili (Formular L, Liegenschaftenverzeichnis)',
  },
  letter: {
    en: 'the tax office’s valuation notice (Bewertungsverfügung)',
    fr: 'l’avis d’estimation de l’administration fiscale (Bewertungsverfügung)',
    de: 'die Bewertungsverfügung der Steuerverwaltung',
    it: 'la decisione di stima dell’amministrazione fiscale (Bewertungsverfügung)',
  },
  sources: {
    rental: RENTAL_2026.source,
    value: `${FORM} p. 1 (2)); ${GUIDE} p. 41 (821)`,
    upkeep: `${GUIDE} p. 28 and 29; ${LAW} § 37 (p. 10)`,
  },
  flat: {
    value: { years: 10, young: 1000, old: 2000 },
    source: `${GUIDE} p. 28 (Pauschalabzug); ${LAW} § 37 (p. 10)`,
  },
  oneChoice: true,
  federalValue: false,
  rentalValues,
  valuationHolds: true,
  notes: [
    {
      en: 'Taxpresso doesn’t count the federal deduction for rooms you no longer use because you need less space (Unternutzung). You claim it with your return.',
      fr: 'Taxpresso ne compte pas la déduction fédérale pour les pièces que vous n’utilisez plus, faute de besoin (Unternutzung). Elle se demande avec la déclaration.',
      de: 'Den Abzug der Bundessteuer für Räume, die du nicht mehr brauchst (Unternutzung), zählt Taxpresso nicht. Du machst ihn mit der Steuererklärung geltend.',
      it: 'Taxpresso non conta la deduzione federale per i locali che non usi più perché ti serve meno spazio (Unternutzung). Si chiede con la dichiarazione.',
    },
  ],
};

const TERMS: HomeTerms = {
  'property.tax_value': ['Steuerwert gemäss Bewertungsverfügung', `${FORM} p. 1 (821)`],
  'property.rental_value': ['Eigenmietwert', `${FORM} p. 2 (440)`],
  'property.upkeep': ['Liegenschaftskosten, effektiv', `${FORM} p. 2 (460)`],
  'plan.property_value': ['Steuerwert', `${FORM} p. 1`],
  'plan.property_rental_value': ['Eigenmietwert', `${FORM} p. 2`],
  'plan.mortgage_balance': ['Privatschulden', `${GUIDE} p. 42 (870)`],
  'plan.mortgage_interest': ['Schuldzinsen', `${GUIDE} p. 32 (550)`],
};

/** The home's ledger keys, with the terms of Basel-Stadt's Formular L. */
export const BS_HOME_KEYS = homeKeys(TERMS, false);
