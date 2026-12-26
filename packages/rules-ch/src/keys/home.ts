// Keys for the home its owners live in, in every canton but Geneva (which has its own, with its
// property let: packages/rules-ge, 2026/property-keys.ts). The answers (the profile), the values
// read from its documents (one per document: the instance is the document id), and the household's
// own rough figures until those are in. The names are Geneva's where they mean the same thing, so
// a ledger reads alike in every canton; each canton gives its form's terms (`homeKeys`).
//
// The rules they serve are ../property/home.ts's: the rental value and the value for the wealth tax
// are the canton's or the commune's own (ch-na-law-lifd art. 21 al. 2, p. 17), the upkeep is flat or
// actual (art. 32 al. 2 and 4, p. 24; ch-na-ordonnance-frais-immeubles art. 5, p. 2 and 3).
import type { DocumentKind, KeyDef, KeyRegistry } from '@taxpresso/ledger';

const LAW = 'ch-na-law-lifd';
const FLAT = 'ch-na-ordonnance-frais-immeubles art. 5 (p. 2 and 3)';
/** Up to CHF 100 million, in centimes. A sanity bound, not a tax constant. */
const MAX = 100_000_000_00;

const money = (label: KeyDef['label'], source: string, perDocument: boolean): KeyDef => ({
  type: 'money',
  min: 0,
  max: MAX,
  perPerson: false,
  ...(perDocument ? { multiple: true } : {}),
  label,
  source,
});

/** What the questions ask about the home (data/ch/2026/questions.yaml, swiss_property...). */
export const KEYS_HOME_2026 = {
  'profile.swiss_property': {
    type: 'enum',
    values: ['own_house', 'own_flat', 'let', 'other_canton', 'several', 'abroad', 'other'],
    perPerson: false,
    label: { en: 'Your home', fr: 'Votre logement', de: 'Dein Zuhause', it: 'La tua abitazione' },
    source: `${LAW} art. 21 al. 1 let. b (p. 17)`,
  },
  'profile.swiss_property_owner': {
    type: 'enum',
    values: ['p1', 'p2', 'both', 'others'],
    perPerson: false,
    label: {
      en: 'Whose the home is',
      fr: 'À qui appartient le logement',
      de: 'Wem das Zuhause gehört',
      it: 'A chi appartiene l’abitazione',
    },
    source: `${LAW} art. 21 al. 1 let. b (p. 17)`,
  },
  'profile.swiss_property_built': {
    type: 'integer',
    min: 1000,
    max: 2026,
    perPerson: false,
    label: {
      en: 'The year your home was built',
      fr: 'L’année de construction de votre logement',
      de: 'Das Baujahr deines Zuhauses',
      it: 'L’anno di costruzione della tua abitazione',
    },
    source: FLAT,
  },
  'profile.swiss_property_special': {
    type: 'enum_list',
    values: ['moved', 'part_let', 'business', 'works', 'carried', 'usufruct', 'leasehold'],
    perPerson: false,
    label: {
      en: 'What Taxpresso can’t prepare yet about your home',
      fr: 'Ce que Taxpresso ne sait pas encore préparer pour votre logement',
      de: 'Was Taxpresso zu deinem Zuhause noch nicht vorbereiten kann',
      it: 'Che cosa Taxpresso non può ancora preparare sulla tua abitazione',
    },
    source: `${LAW} art. 21 and 32 (p. 17 and 24)`,
  },
  'profile.swiss_property_loan': {
    type: 'boolean',
    perPerson: false,
    label: {
      en: 'A mortgage on your home',
      fr: 'Une hypothèque sur votre logement',
      de: 'Eine Hypothek auf deinem Zuhause',
      it: 'Un’ipoteca sulla tua abitazione',
    },
    source: `${LAW} art. 33 al. 1 let. a (p. 25)`,
  },
  // Until its documents are in: what the user says, in francs, flagged as an estimate (SPEC.md
  // section 9). Never filed.
  'plan.property_value': money(
    {
      en: 'Your home’s value for the wealth tax, roughly, as your last tax assessment shows it',
      fr: 'Valeur approximative de votre logement pour l’impôt sur la fortune, selon votre dernière taxation',
      de: 'Vermögenssteuerwert deines Zuhauses, ungefähr, laut deiner letzten Veranlagung',
      it: 'Valore della tua abitazione per l’imposta sulla sostanza, all’incirca, secondo l’ultima tassazione',
    },
    `${LAW} art. 21 (p. 17)`,
    false,
  ),
  'plan.property_rental_value': money(
    {
      en: 'Your home’s rental value, roughly, as your last tax assessment shows it',
      fr: 'Valeur locative approximative de votre logement, selon votre dernière taxation',
      de: 'Eigenmietwert deines Zuhauses, ungefähr, laut deiner letzten Veranlagung',
      it: 'Valore locativo della tua abitazione, all’incirca, secondo l’ultima tassazione',
    },
    `${LAW} art. 21 al. 2 (p. 17)`,
    false,
  ),
  'plan.property_rental_value_federal': money(
    {
      en: 'Your home’s rental value for the federal tax, roughly, when your canton gives another one',
      fr: 'Valeur locative approximative de votre logement pour l’impôt fédéral, si votre canton en donne une autre',
      de: 'Eigenmietwert deines Zuhauses für die Bundessteuer, ungefähr, wenn dein Kanton einen anderen angibt',
      it: 'Valore locativo della tua abitazione per l’imposta federale, all’incirca, se il tuo Cantone ne indica un altro',
    },
    `${LAW} art. 21 al. 2 (p. 17)`,
    false,
  ),
  'plan.mortgage_balance': money(
    {
      en: 'What you owe on your mortgage, roughly, on 31 December',
      fr: 'Votre dette hypothécaire approximative au 31 décembre',
      de: 'Was du am 31. Dezember auf der Hypothek ungefähr schuldest',
      it: 'Quanto devi all’incirca sull’ipoteca al 31 dicembre',
    },
    `${LAW} art. 33 al. 1 let. a (p. 25)`,
    false,
  ),
  'plan.mortgage_interest': money(
    {
      en: 'Mortgage interest paid this year, roughly',
      fr: 'Intérêts hypothécaires payés cette année, environ',
      de: 'Dieses Jahr bezahlte Hypothekarzinsen, ungefähr',
      it: 'Interessi ipotecari pagati quest’anno, all’incirca',
    },
    `${LAW} art. 33 al. 1 let. a (p. 25)`,
    false,
  ),
  'property.tax_value': money(
    {
      en: 'Value of the home for the wealth tax, for the year, as printed',
      fr: 'Valeur du logement pour l’impôt sur la fortune, pour l’année, telle qu’imprimée',
      de: 'Vermögenssteuerwert des Zuhauses für das Jahr, wie gedruckt',
      it: 'Valore dell’abitazione per l’imposta sulla sostanza, per l’anno, come stampato',
    },
    `${LAW} art. 21 (p. 17)`,
    true,
  ),
  'property.land_value': money(
    {
      en: 'Value of the land for the wealth tax, when it is printed apart from the building’s',
      fr: 'Valeur du terrain pour l’impôt sur la fortune, si elle est imprimée à part de celle du bâtiment',
      de: 'Vermögenssteuerwert des Bodens, wenn er getrennt vom Gebäude gedruckt ist',
      it: 'Valore del terreno per l’imposta sulla sostanza, se è stampato a parte da quello dell’edificio',
    },
    `${LAW} art. 21 (p. 17)`,
    true,
  ),
  'property.rental_value': money(
    {
      en: 'Rental value of the home for the year, as printed, before upkeep',
      fr: 'Valeur locative du logement pour l’année, telle qu’imprimée, avant entretien',
      de: 'Eigenmietwert des Zuhauses für das Jahr, wie gedruckt, vor dem Unterhalt',
      it: 'Valore locativo dell’abitazione per l’anno, come stampato, prima della manutenzione',
    },
    `${LAW} art. 21 al. 2 (p. 17)`,
    true,
  ),
  'property.rental_value_federal': money(
    {
      en: 'Rental value of the home for the federal tax, when another one is printed',
      fr: 'Valeur locative du logement pour l’impôt fédéral, si une autre est imprimée',
      de: 'Eigenmietwert des Zuhauses für die direkte Bundessteuer, wenn ein anderer gedruckt ist',
      it: 'Valore locativo dell’abitazione per l’imposta federale diretta, se ne è stampato un altro',
    },
    `${LAW} art. 21 al. 2 (p. 17); ch-na-valeur-locative-cantons-differents p. 1 to 3`,
    true,
  ),
  'property.upkeep': money(
    {
      en: 'Deductible upkeep in the year: repairs that keep the home’s value, energy-saving work, building insurance, the renovation fund and common parts of a flat (not heating, hot water, works that add value or subsidised costs)',
      fr: 'Frais d’entretien déductibles de l’année : réparations qui maintiennent la valeur, économies d’énergie, assurance du bâtiment, fonds de rénovation et parties communes d’un appartement (sans chauffage, eau chaude, travaux à plus-value ni frais subventionnés)',
      de: 'Abziehbarer Unterhalt im Jahr: werterhaltende Reparaturen, Energiesparmassnahmen, Gebäudeversicherung, Erneuerungsfonds und gemeinschaftliche Teile einer Eigentumswohnung (ohne Heizung, Warmwasser, wertvermehrende Arbeiten oder subventionierte Kosten)',
      it: 'Manutenzione deducibile nell’anno: riparazioni che conservano il valore, lavori di risparmio energetico, assicurazione dello stabile, fondo di rinnovamento e parti comuni di un appartamento (senza riscaldamento, acqua calda, lavori che aumentano il valore o costi sussidiati)',
    },
    `${LAW} art. 32 al. 2 (p. 24); ch-2026-ifd-instructions-personnes-physiques p. 5 and 6`,
    true,
  ),
} as const satisfies KeyRegistry;

export type HomeKey = keyof typeof KEYS_HOME_2026;

/**
 * Which values each kind of document of the home gives. The mortgage statement gives the debt and
 * the interest like any loan statement.
 */
export const HOME_FIELDS_2026 = {
  property_values: [
    'property.land_value',
    'property.tax_value',
    'property.rental_value',
    'property.rental_value_federal',
  ],
  property_upkeep_invoices: ['property.upkeep'],
  ppe_charges_statement: ['property.upkeep'],
  mortgage_statement: ['debt.interest', 'debt.balance'],
} as const satisfies Partial<Record<DocumentKind, readonly string[]>>;

/** A canton's own terms for the keys of the home: the official word of its form, with its page. */
export type HomeTerms = Partial<Record<HomeKey, readonly [official: string, source: string]>>;

/** The keys only some cantons have: a federal rental value of its own, the land's value apart. */
const has = (key: string, federal: boolean, land: boolean) =>
  (federal || !key.endsWith('_federal')) && (land || key !== 'property.land_value');

/**
 * The home's keys for a canton, with its form's terms. `federal`: the canton gives a rental value
 * of its own for the federal tax; `land`: it gives the land's value apart from the building's.
 * Without them, those keys are left out.
 */
export function homeKeys(terms: HomeTerms, federal: boolean, land = false): KeyRegistry {
  return Object.fromEntries(
    Object.entries(KEYS_HOME_2026)
      .filter(([k]) => has(k, federal, land))
      .map(([k, def]) => {
        const term = terms[k as HomeKey];
        return [k, term ? { ...def, official: term[0], source: term[1] } : def];
      }),
  );
}

/** The values the home's documents give in a canton, for the same two differences. */
export function homeFields(
  federal: boolean,
  land = false,
): Partial<Record<DocumentKind, readonly string[]>> {
  return {
    ...HOME_FIELDS_2026,
    property_values: HOME_FIELDS_2026.property_values.filter((k) => has(k, federal, land)),
  };
}
