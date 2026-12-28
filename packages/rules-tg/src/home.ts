// The home its owners live in, in Thurgau (packages/rules-ch, property/home.ts has the engine): what
// Thurgau's documents say about it for the tax year 2026.
//
// The rental value (Mietwert aus Selbstnutzung) is the market rent the canton's valuer set, indexed
// every year; the indexed value of the year is as a rule on the property tax bill of January of the
// year after (StV § 2; StP 23 Nr. 1 ch. 3.2). For the home the owner lives in at their residence it
// counts with 40 % less for the canton and the commune, and with only 20 % less for the federal tax
// (StG § 23 Abs. 3; StP 23 Nr. 1 ch. 3.4). No reduction for rooms left empty (StP 23 Nr. 4 ch. 1).
// The value for the wealth tax is the Verkehrswert of the same valuation (StG § 43; StP 43 Nr. 3).
//
// The upkeep: every year and for each property, flat or actual; flat, 10 % of the taxable rental
// value for a building up to ten years old at the end of the year, 20 % for an older one (StV § 9;
// StP 34 Nr. 1 ch. 2.1; the worked example StP 55 Nr. 4 takes 20 % of the value after the 40 %). The
// documents don't say whether the two taxes may take different choices: Taxpresso takes one.
//
// The property tax (Liegenschaftensteuer) is the canton's: 0.5 per mille of the value on 1 January,
// debts not deducted, owed for the whole year by who owned the home that day (StG §§ 123 to 125; StP
// 123 Nr. 1). It counts with the actual costs, not on top of the flat rate (StP 34 Nr. 1 ch. 1, 2.1).
import {
  homeKeys,
  perMilleTax,
  type Cited,
  type HomeTerms,
  type OwnHomeInput,
  type OwnHomeLaw,
} from '@taxpresso/rules-ch';
import { communeByBfs } from './communes.js';

const LAW = 'tg-na-law-steuergesetz';
const ORD = 'tg-na-law-steuerverordnung';
const RENTAL = 'tg-na-stp-23-1-unbewegliches-vermoegen';
const COSTS = 'tg-na-stp-34-1-liegenschaftsunterhalt';
const UPKEEP = `${LAW} § 34 Abs. 1 Ziff. 1 (p. 18) and Abs. 3 (p. 20); ${ORD} § 9 (p. 5); ${COSTS} (2.1)`;

/** The Liegenschaftensteuer, in ten thousandths of the value: 0.5 per mille. */
export const PROPERTY_TAX: Cited<number> = {
  value: 5,
  source: `${LAW} § 123 and § 124 (p. 49); tg-na-stp-123-1-liegenschaftensteuer (1., 2.)`,
};

/** The canton's Liegenschaftensteuer for the year, on the valuation's value. */
function propertyTax(home: OwnHomeInput, taxYear: number, commune: string | number) {
  return perMilleTax({
    home,
    rate: PROPERTY_TAX.value,
    per: 10_000,
    shown: '0.5',
    sources: [PROPERTY_TAX.source],
    label: {
      en: 'Property tax (Liegenschaftensteuer), billed apart',
      fr: 'Impôt foncier (Liegenschaftensteuer), facturé à part',
      de: 'Liegenschaftensteuer, separat in Rechnung gestellt',
      it: 'Imposta immobiliare (Liegenschaftensteuer), fatturata a parte',
    },
    place: communeByBfs(taxYear, commune)?.name ?? '',
    value: 'Verkehrswert',
    owed: {
      en: 'owed for the whole year by whoever owned the home on 1 January',
      fr: 'dû pour toute l’année par le propriétaire au 1er janvier',
      de: 'geschuldet für das ganze Jahr von der Person, der das Zuhause am 1. Januar gehörte',
      it: 'dovuta per tutto l’anno da chi era proprietario dell’abitazione al 1° gennaio',
    },
  });
}

export const TG_HOME: OwnHomeLaw = {
  name: {
    en: 'the canton of Thurgau',
    fr: 'le canton de Thurgovie',
    de: 'der Kanton Thurgau',
    it: 'il Canton Turgovia',
  },
  terms: {
    rental: 'Mietwert aus Selbstnutzung',
    value: 'Verkehrswert',
    upkeep: 'Liegenschaftsunterhalt',
  },
  form: {
    en: 'the return’s part on real estate (Liegenschaften)',
    fr: 'la partie de la déclaration sur les immeubles (Liegenschaften)',
    de: 'im Teil der Steuererklärung zu den Liegenschaften',
    it: 'nella parte della dichiarazione sugli immobili (Liegenschaften)',
  },
  letter: {
    en: 'your official valuation or the property tax bill (Liegenschaftensteuerrechnung)',
    fr: 'votre estimation officielle ou la facture de l’impôt foncier (Liegenschaftensteuerrechnung)',
    de: 'deine amtliche Schätzung oder die Liegenschaftensteuerrechnung',
    it: 'la tua stima ufficiale o la fattura dell’imposta immobiliare (Liegenschaftensteuerrechnung)',
  },
  sources: {
    rental: `${LAW} § 23 (p. 13 and 14); ${ORD} § 2 (p. 2 and 3); ${RENTAL} (3.)`,
    value: `${LAW} § 43 (p. 24); tg-na-stp-43-3-liegenschaften`,
    upkeep: UPKEEP,
  },
  rentalShare: {
    value: 6000,
    source: `${LAW} § 23 Abs. 3 (p. 14); ${RENTAL} (3.4)`,
    of: {
      en: 'the full rental value (Mietwert aus Selbstnutzung) of your valuation',
      fr: 'de la valeur locative entière (Mietwert aus Selbstnutzung) de votre estimation',
      de: 'des vollen Mietwerts aus Selbstnutzung deiner Schätzung',
      it: 'del valore locativo intero (Mietwert aus Selbstnutzung) della tua stima',
    },
    federal: { value: 8000, source: `${RENTAL} (3.4)` },
  },
  flat: { value: { years: 10, young: 1000, old: 2000, endOfYear: true }, source: UPKEEP },
  oneChoice: true,
  federalValue: false,
  propertyTax,
  propertyTaxDeducted: { source: `${LAW} § 34 Abs. 1 Ziff. 1 (p. 18); ${COSTS} (1., 2.1)` },
  valuationHolds: true,
  notes: [
    {
      en: 'The rental value is indexed every year. The one for your tax year is as a rule on the property tax bill (Liegenschaftensteuerrechnung) of January of the year after: take that one rather than an older valuation’s.',
      fr: 'La valeur locative est indexée chaque année. Celle de votre année fiscale figure en général sur la facture de l’impôt foncier (Liegenschaftensteuerrechnung) de janvier de l’année suivante\u00a0: prenez-la plutôt que celle d’une estimation plus ancienne.',
      de: 'Der Mietwert wird jedes Jahr indexiert. Jener für dein Steuerjahr steht in der Regel auf der Liegenschaftensteuerrechnung vom Januar des Folgejahres: Nimm diesen und nicht den einer älteren Schätzung.',
      it: 'Il valore locativo è indicizzato ogni anno. Quello del tuo anno fiscale è di regola sulla fattura dell’imposta immobiliare (Liegenschaftensteuerrechnung) di gennaio dell’anno seguente: prendi quello e non quello di una stima più vecchia.',
    },
  ],
};

const TERMS: HomeTerms = {
  'property.tax_value': ['Verkehrswert', TG_HOME.sources.value],
  'property.rental_value': ['Mietwert aus Selbstnutzung, before the 40 %', TG_HOME.sources.rental],
  'property.upkeep': ['Effektive Liegenschaftsunterhaltskosten', `${COSTS} (3.)`],
  'plan.property_value': ['Verkehrswert', TG_HOME.sources.value],
  'plan.property_rental_value': ['Mietwert aus Selbstnutzung', TG_HOME.sources.rental],
  'plan.mortgage_balance': ['Schulden', 'tg-na-stp-49-1-schulden'],
  'plan.mortgage_interest': [
    'Private Schuldzinsen',
    `${LAW} § 34 Abs. 1 Ziff. 3 (p. 18); tg-na-stp-34-7-schuldzinsen`,
  ],
};

/** The home's ledger keys, with the terms of Thurgau's documents. */
export const TG_HOME_KEYS = homeKeys(TERMS, false);
