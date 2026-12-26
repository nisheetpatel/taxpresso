// The home its owners live in, in Zurich (packages/rules-ch, property/home.ts has the engine): what
// Zurich's documents say about it for the tax year 2026.
//
// The commune valued every home anew for 2026 and sends its owner the "Liegenschaftenneubewertung
// 2026", with the wealth value and the rental value: both are copied from it, and it is filed with
// the return (zh-2026-guide-unterjaehrig p. 8, 27, 29 and 30). One rental value for both taxes:
// Zurich is not on the ESTV's list of cantons with two (ch-na-valeur-locative-cantons-differents).
//
// The upkeep: flat, 20 % of the rental value whatever the building's age, or the actual costs,
// chosen every year for each property (zh-na-deductions-merkblatt-liegenschaftsunterhalt-zstb-30-3
// Rz 49 to 54, p. 9). The property list (StA Form. 350, p. 2) takes one of the two, for both taxes.
// The federal ordinance halves the flat rate for a building at most ten years old
// (ch-na-ordonnance-frais-immeubles art. 5 al. 2, p. 3); no Zurich document says so. The federal tax
// follows the ordinance here, and the result says it: the canton's one figure may give a little less.
//
// No yearly property tax: the communes' Grundsteuern are the tax on gains from a sale only
// (zh-2026-law-steuergesetz-631-1-stand-2026 § 205, p. 75).
import {
  federalFlatOpen,
  homeKeys,
  olderThan,
  type HomeTerms,
  type OwnHomeLaw,
} from '@taxpresso/rules-ch';

const NB = '\u00a0';
const GUIDE = 'zh-2026-guide-unterjaehrig';
const LAW = 'zh-2026-law-steuergesetz-631-1-stand-2026';
const FORM = 'zh-2025-form-liegenschaftenverzeichnis-350';
const UPKEEP = 'zh-na-deductions-merkblatt-liegenschaftsunterhalt-zstb-30-3 Rz 49 to 54 (p. 9)';

export const ZH_HOME: OwnHomeLaw = {
  name: {
    en: 'the canton of Zurich',
    fr: 'le canton de Zurich',
    de: 'der Kanton Zürich',
    it: 'il Canton Zurigo',
  },
  terms: { rental: 'Eigenmietwert', value: 'Verkehrswert', upkeep: 'Unterhaltskosten' },
  form: {
    en: 'the property list (Liegenschaftenverzeichnis)',
    fr: 'l’état des immeubles (Liegenschaftenverzeichnis)',
    de: 'im Liegenschaftenverzeichnis',
    it: 'nell’elenco degli immobili (Liegenschaftenverzeichnis)',
  },
  letter: {
    en: 'your commune’s new valuation (Liegenschaftenneubewertung 2026)',
    fr: 'la nouvelle estimation de votre commune (Liegenschaftenneubewertung 2026)',
    de: 'die Liegenschaftenneubewertung 2026 deiner Gemeinde',
    it: 'la nuova stima del tuo Comune (Liegenschaftenneubewertung 2026)',
  },
  sources: {
    rental: `${GUIDE} p. 8 and 30; ${FORM} p. 2`,
    value: `${GUIDE} p. 27 and 29; ${FORM} p. 1`,
    upkeep: UPKEEP,
  },
  flat: { value: { years: 0, young: 2000, old: 2000 }, source: UPKEEP },
  oneChoice: true,
  federalValue: false,
  notes: [
    // The values are new, the rental values of older homes are not
    // (zh-2026-law-uebergangsregelung-eigenmietwert-631-321, p. 1).
    {
      en: 'Your home’s value for the wealth tax is the one your commune set for 2026: last year’s no longer counts. A home built before 2026 keeps the rental value (Eigenmietwert) it had.',
      fr: `La valeur de votre logement pour l’impôt sur la fortune est celle que votre commune a fixée pour 2026${NB}: celle de l’an dernier ne compte plus. Un logement construit avant 2026 garde sa valeur locative (Eigenmietwert).`,
      de: 'Der Vermögenssteuerwert deines Zuhauses ist der, den deine Gemeinde für 2026 festgesetzt hat: Der letztjährige gilt nicht mehr. Ein vor 2026 gebautes Zuhause behält seinen bisherigen Eigenmietwert.',
      it: 'Il valore della tua abitazione per l’imposta sulla sostanza è quello che il tuo Comune ha fissato per il 2026: quello dell’anno scorso non conta più. Un’abitazione costruita prima del 2026 mantiene il suo valore locativo (Eigenmietwert).',
    },
    {
      en: 'Taxpresso doesn’t count two reductions of the rental value: for rooms that are really empty (Unternutzung), and, on request and for the cantonal tax only, for hardship (Härtefalleinschlag). If one may fit you, ask your commune’s tax office.',
      fr: `Taxpresso ne compte pas deux réductions de la valeur locative${NB}: pour des pièces réellement vides (Unternutzung) et, sur demande et pour l’impôt cantonal seulement, pour cas de rigueur (Härtefalleinschlag). Si l’une peut vous concerner, demandez à l’office d’impôt de votre commune.`,
      de: 'Zwei Abzüge vom Eigenmietwert zählt Taxpresso nicht: für Räume, die wirklich leer stehen (Unternutzung), und, auf Antrag und nur für die Staatssteuer, für Härtefälle (Härtefalleinschlag). Wenn einer für dich infrage kommt, frag das Steueramt deiner Gemeinde.',
      it: 'Taxpresso non conta due riduzioni del valore locativo: per locali davvero vuoti (Unternutzung) e, su richiesta e solo per l’imposta cantonale, per casi di rigore (Härtefalleinschlag). Se una può riguardarti, chiedi all’ufficio imposte del tuo Comune.',
    },
  ],
  unverified: (home, taxYear) =>
    home.built !== undefined && !olderThan(home.built, 10, taxYear) ? [ZH_FEDERAL_FLAT] : [],
};

/** Zurich's form and leaflet: 20 % for every building; the federal ordinance: 10 % for a new one. */
export const ZH_FEDERAL_FLAT = federalFlatOpen({
  en: 'Zurich’s',
  fr: 'zurichois',
  de: 'Zürcher',
  it: 'zurighese',
});

const TERMS: HomeTerms = {
  'property.tax_value': ['Verkehrswert (Steuerwert)', `${GUIDE} p. 29; ${FORM} p. 1 (5541)`],
  'property.rental_value': ['Eigenmietwert', `${GUIDE} p. 30; ${FORM} p. 2 (5701)`],
  'property.upkeep': ['Unterhalts- und Verwaltungskosten, effektiv', `${FORM} p. 2 (5741)`],
  'plan.property_value': ['Verkehrswert', `${GUIDE} p. 29`],
  'plan.property_rental_value': ['Eigenmietwert', `${GUIDE} p. 30`],
  'plan.mortgage_balance': ['Schulden', `${GUIDE} p. 27`],
  'plan.mortgage_interest': ['Schuldzinsen', `${GUIDE} p. 13; ${LAW} § 31 Abs. 1 lit. a (p. 17)`],
};

/** The home's ledger keys, with the terms of Zurich's property list. */
export const ZH_HOME_KEYS = homeKeys(TERMS, false);

/** The lines of the property list (StA Form. 350) for the one home: p. 1, and p. 2. */
export const LIEGENSCHAFTEN = {
  value: '5541',
  valueTotal: '3951',
  rental: '5701',
  total: '5721',
  flat: '5731',
  actual: '5741',
  net: '5751',
  netTotal: '3953',
} as const;
