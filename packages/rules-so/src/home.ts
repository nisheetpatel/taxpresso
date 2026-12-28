// The home its owners live in, in Solothurn (packages/rules-ch, property/home.ts has the engine):
// what Solothurn's documents say about it for the tax year 2026.
//
// Its value for the wealth tax is the Katasterwert (StG § 62 Abs. 1). The rental value (Mietwert) is
// set by the Steuerverordnung Nr. 15: for a home whose Katasterschätzung, garages included, is at most
// CHF 240,000, 8.80 to 10.63 % of it by the group of the commune (§ 1 and 2); above, a valuation of
// its own by its rooms (§ 5); and in both cases the tax office brings it to between 60 and 90 % of
// what a home like it would rent for (§ 9 Abs. 1bis). So Taxpresso takes the value of the owner's
// papers, and doesn't work it out: the percentages have been the same since 1999 (change table, p. 12).
//
// The federal tax takes the same value plus 25 % for a home valued at CHF 240,000 or less, and the
// same value above (ch-na-valeur-locative-cantons-differents p. 3; so-2026-estv-eigenmietwert p. 3
// says that the two differ up to 240,000 and not above).
//
// The upkeep, chosen every year and for each property (StG § 39 Abs. 4): the actual costs, or a flat
// 10 % of the rental value for a building under ten years old at the end of the tax year, 20 % for an
// older one (Steuerverordnung Nr. 16 § 11). The federal tax reads the age at the start of the year.
// Each tax has its own flat amount, as its rental value differs; the return's form couldn't be read,
// so whether it takes one choice for both isn't known: Taxpresso makes one, so that no return can
// need two (docs/sources/so/NOTES.md).
//
// No yearly property tax for private people: the law names none (StG § 1).
import { homeKeys, type HomeTerms, type OwnHomeLaw } from '@taxpresso/rules-ch';

const NB = '\u00a0';
const LAW = 'so-2026-law-steuergesetz';
const NR15 = 'so-2026-law-steuerverordnung-15-mietwert';
const NR16 = 'so-na-law-steuerverordnung-16-liegenschaftskosten';
const UPKEEP = `${LAW} § 39 Abs. 3 and 4 (p. 20); ${NR16} § 11 (p. 5)`;

/** A building that turned ten in the year: the canton and the federal tax read its age on two days. */
export const SO_TURNS_TEN = {
  en: 'Your home turned ten this year. For the canton its age counts at the end of the year, so its flat upkeep deduction is 20 %; for the federal tax it counts at the start, so it is 10 %. The tax office can confirm it.',
  fr: `Votre logement a eu dix ans cette année. Pour le canton, l’âge se compte à la fin de l’année${NB}: le forfait d’entretien est de 20${NB}%${NB}; pour l’impôt fédéral, il se compte au début${NB}: 10${NB}%. L’administration fiscale peut le confirmer.`,
  de: 'Dein Zuhause ist dieses Jahr zehn Jahre alt geworden. Beim Kanton zählt das Alter am Ende des Jahres, der Pauschalabzug für den Unterhalt beträgt also 20 %; bei der direkten Bundessteuer zählt es am Anfang, also 10 %. Das Steueramt kann es bestätigen.',
  it: 'La tua abitazione ha compiuto dieci anni quest’anno. Per il Cantone conta l’età alla fine dell’anno, quindi il forfait di manutenzione è del 20 %; per l’imposta federale conta quella all’inizio, quindi è del 10 %. L’ufficio delle imposte può confermarlo.',
};

export const SO_HOME: OwnHomeLaw = {
  name: {
    en: 'the canton of Solothurn',
    fr: 'le canton de Soleure',
    de: 'der Kanton Solothurn',
    it: 'il Canton Soletta',
  },
  terms: { rental: 'Mietwert', value: 'Katasterwert', upkeep: 'Unterhaltskosten' },
  form: {
    en: 'the property part of the return (Liegenschaften)',
    fr: 'la partie immeubles de la déclaration (Liegenschaften)',
    de: 'im Teil Liegenschaften der Steuererklärung',
    it: 'nella parte immobili della dichiarazione (Liegenschaften)',
  },
  letter: {
    en: 'your last tax assessment or the notice with your home’s Katasterwert',
    fr: 'votre dernière taxation ou la décision qui donne le Katasterwert de votre logement',
    de: 'deine letzte Veranlagung oder die Verfügung mit dem Katasterwert deines Zuhauses',
    it: 'la tua ultima tassazione o la decisione con il Katasterwert della tua abitazione',
  },
  sources: {
    rental: `${LAW} § 27 Abs. 1 Bst. b and § 28 (p. 14); ${NR15} §§ 1 to 9 (p. 1 to 4)`,
    rentalFederal: 'so-2026-estv-eigenmietwert p. 3',
    value: `${LAW} § 62 Abs. 1 (p. 31)`,
    upkeep: UPKEEP,
  },
  flat: { value: { years: 10, young: 1000, old: 2000, endOfYear: true }, source: UPKEEP },
  oneChoice: true,
  federalValue: false,
  federalSurcharge: {
    value: { bp: 2500, upTo: 24_000_000 },
    source: 'ch-na-valeur-locative-cantons-differents p. 3 (Kanton Solothurn)',
  },
  valuationHolds: true,
  unverified: (home, taxYear) =>
    home.built !== undefined && taxYear - home.built === 10 ? [SO_TURNS_TEN] : [],
  notes: [
    {
      en: 'The tax office keeps your home’s rental value between 60 and 90 % of what a home like yours would rent for (StVO 15 § 9). If yours is above that, ask for it to be lowered.',
      fr: `L’administration garde la valeur locative de votre logement entre 60 et 90${NB}% de ce que coûterait la location d’un logement semblable (StVO 15 § 9). Si la vôtre est plus haute, demandez qu’on la baisse.`,
      de: 'Das Steueramt hält den Mietwert deines Zuhauses zwischen 60 und 90 % dessen, was die Miete einer gleichartigen Wohnung kosten würde (StVO 15 § 9). Liegt deiner darüber, verlang, dass er gesenkt wird.',
      it: 'L’ufficio delle imposte tiene il valore locativo della tua abitazione tra il 60 e il 90 % di quanto costerebbe l’affitto di un’abitazione simile (StVO 15 § 9). Se il tuo è più alto, chiedi che sia ridotto.',
    },
  ],
};

const TERMS: HomeTerms = {
  'property.tax_value': ['Katasterwert', `${LAW} § 62 (p. 31)`],
  'property.rental_value': ['Mietwert der eigenen Wohnung', `${LAW} § 28 (p. 14)`],
  'property.upkeep': ['Unterhaltskosten, tatsächliche Kosten', UPKEEP],
  'plan.property_value': ['Katasterwert', `${LAW} § 62 (p. 31)`],
  'plan.property_rental_value': ['Mietwert der eigenen Wohnung', `${LAW} § 28 (p. 14)`],
  'plan.mortgage_balance': ['Schulden', `${LAW} § 70 (p. 33)`],
  'plan.mortgage_interest': ['Private Schuldzinsen', `${LAW} § 41 Abs. 1 Bst. a (p. 21)`],
};

/** The home's ledger keys, with the terms of Solothurn's law. */
export const SO_HOME_KEYS = homeKeys(TERMS, false);
