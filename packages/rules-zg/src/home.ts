// The home its owners live in, in Zug (packages/rules-ch, property/home.ts has the engine): what
// Zug's documents say about it for the tax year 2026.
//
// No office sends the values: the owner declares them. For a home at their place of residence where
// nothing that adds value was done in the year, the figures declared or assessed the year before are
// taken over (zg-2025-guide-wegleitung p. 29 for the rental value, p. 43 for the tax value). So the
// questions ask for last year's Eigenmietwert and Steuerwert; a home bought or improved in the year,
// for which the guide has a scheme, is outside the simple case.
//
// One rental value serves both taxes: the property form has one column for it
// (zg-2025-form-liegenschaftenverzeichnis-lvz p. 2). Its upkeep: 10 % of it for a building up to ten
// years old on the first day of the tax year, 20 % for an older one, or the actual costs, chosen
// every year (zg-na-deductions-steuerbuch-pauschalabzug-liegenschaft; guide p. 30). The federal
// ordinance has the same rates. Debt interest: up to the gross income from assets plus 50,000
// (zg-2026-law-steuergesetz § 30 Abs. 1 Bst. a, p. 22). No document names a yearly property tax.
import { homeKeys, type HomeTerms, type OwnHomeLaw } from '@taxpresso/rules-ch';

const NB = '\u00a0';
const GUIDE = 'zg-2025-guide-wegleitung';
const LAW = 'zg-2026-law-steuergesetz';
const FORM = 'zg-2025-form-liegenschaftenverzeichnis-lvz';
const UPKEEP = `zg-na-deductions-steuerbuch-pauschalabzug-liegenschaft; ${GUIDE} p. 30`;

export const ZG_HOME: OwnHomeLaw = {
  name: {
    en: 'the canton of Zug',
    fr: 'le canton de Zoug',
    de: 'der Kanton Zug',
    it: 'il Canton Zugo',
  },
  terms: { rental: 'Eigenmietwert', value: 'Steuerwert', upkeep: 'Unterhaltskosten' },
  form: {
    en: 'the property form (Liegenschaftenverzeichnis, LV)',
    fr: 'l’état des immeubles (Liegenschaftenverzeichnis, LV)',
    de: 'im Liegenschaftenverzeichnis (LV)',
    it: 'nell’elenco degli immobili (Liegenschaftenverzeichnis, LV)',
  },
  letter: {
    en: 'last year’s tax return or assessment (Liegenschaftenverzeichnis)',
    fr: 'votre dernière déclaration ou taxation (Liegenschaftenverzeichnis)',
    de: 'deine letzte Steuererklärung oder Veranlagung (Liegenschaftenverzeichnis)',
    it: 'la tua ultima dichiarazione o tassazione (Liegenschaftenverzeichnis)',
  },
  sources: {
    rental: `${GUIDE} p. 29 (Code 181); ${LAW} § 20 (p. 15)`,
    value: `${GUIDE} p. 43 (Code 610)`,
    upkeep: UPKEEP,
  },
  flat: { value: { years: 10, young: 1000, old: 2000 }, source: UPKEEP },
  oneChoice: true,
  federalValue: false,
  valuationHolds: true,
  notes: [
    {
      en: 'Zug has a lower rental value for a home of five rooms or more with rooms you no longer use at all, now that you need less space (Unternutzungsabzug). Its documents give no formula, so Taxpresso doesn’t count it: ask the tax office if it may apply to you.',
      fr: `Zoug réduit la valeur locative d’un logement d’au moins cinq pièces dont vous n’utilisez plus du tout certaines, parce que vos besoins ont diminué (Unternutzungsabzug). Ses documents ne donnent pas de formule, Taxpresso ne la compte donc pas${NB}: demandez à l’administration fiscale si elle peut vous concerner.`,
      de: 'Zug senkt den Eigenmietwert einer Wohnung ab fünf Zimmern, wenn du einzelne Zimmer gar nicht mehr nutzt, weil du weniger Platz brauchst (Unternutzungsabzug). Die Unterlagen nennen keine Formel, darum zählt Taxpresso ihn nicht: Frag die Steuerverwaltung, ob er für dich in Frage kommt.',
      it: 'Zugo riduce il valore locativo di un’abitazione di almeno cinque locali se alcuni non li usi più del tutto, perché ti serve meno spazio (Unternutzungsabzug). I documenti non danno una formula, quindi Taxpresso non la conta: chiedi all’amministrazione delle imposte se può riguardarti.',
    },
  ],
};

const TERMS: HomeTerms = {
  'property.tax_value': ['Steuerwert', `${GUIDE} p. 43 (Code 610); ${FORM} p. 2`],
  'property.rental_value': ['Eigenmietwert', `${GUIDE} p. 29 (Code 181); ${FORM} p. 2`],
  'property.upkeep': ['Effektive Unterhaltskosten', `${GUIDE} p. 30; ${FORM} p. 2`],
  'plan.property_value': ['Steuerwert', `${GUIDE} p. 43 (Code 610)`],
  'plan.property_rental_value': ['Eigenmietwert', `${GUIDE} p. 29 (Code 181)`],
  'plan.mortgage_balance': ['Hypothekarschulden', `${GUIDE} p. 45 (Code 640)`],
  'plan.mortgage_interest': [
    'Hypothekarzinsen',
    `${GUIDE} p. 34 (Code 205); ${LAW} § 30 Abs. 1 Bst. a (p. 22)`,
  ],
};

/** The home's ledger keys, with the terms of Zug's Liegenschaftenverzeichnis. */
export const ZG_HOME_KEYS = homeKeys(TERMS, false);
