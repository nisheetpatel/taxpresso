// The home its owners live in, in Neuchâtel (packages/rules-ch, property/home.ts has the engine):
// what Neuchâtel's documents say about it for the tax year 2026.
//
// One figure decides both values: the estimation cadastrale. It is the value for the wealth tax
// (LCdir art. 50), and the rental value (valeur locative) is worked out from it, slice by slice, from
// 3.50 % down to 0.80 % (RELCdir art. 12; the same scale in the canton's 2026 guide). Taxpresso
// computes it, so it never asks for it. The guide's example: 600,000 gives 20,800.
//
// The upkeep, chosen every year and for each property (RELCdir art. 15): the actual costs, or a flat
// 10 % of the rental value, at most CHF 7,200, for a building at most ten years old at the end of the
// tax year, 20 %, at most CHF 12,000, for an older one (art. 14). The federal tax has no maximum
// (ne-2026-guide-depart-deces-pp p. 4, 4.1) and reads the building's age at the start of the year.
// Annex 5 takes one choice per property, so both taxes take the same one here.
//
// The canton's own property tax (impôt foncier) is only for homes held as an investment (LCdir
// art. 112a), so none is counted.
import {
  chf,
  homeKeys,
  percent,
  roundFranc,
  Trace,
  type Cited,
  type HomeTerms,
  type OwnHomeInput,
  type OwnHomeLaw,
  type TextLang,
} from '@taxpresso/rules-ch';

const NB = '\u00a0';
const GUIDE = 'ne-2025-guide-instructions-generales-pp';
const LEAFLET = 'ne-2026-guide-depart-deces-pp';
const LAW = 'ne-na-law-lcdir';
const RULES = 'ne-na-law-relcdir';

/** The rental value's scale: [up to, in centimes of the estimation cadastrale; basis points]. */
export const RENTAL_SLICES: Cited<readonly (readonly [upTo: number, bp: number])[]> = {
  value: [
    [50_000_000, 350],
    [100_000_000, 330],
    [150_000_000, 270],
    [200_000_000, 180],
    [Number.POSITIVE_INFINITY, 80],
  ],
  source: `${RULES} art. 12 al. 2 (p. 3); ${LEAFLET} p. 3 (Valeur locative privée)`,
};

/** The rental value of a home from its estimation cadastrale, to the franc. */
export function rentalValueOf(estimation: number): number {
  let from = 0;
  let sum = 0;
  for (const [upTo, bp] of RENTAL_SLICES.value) {
    if (estimation <= from) break;
    sum += (Math.min(estimation, upTo) - from) * bp;
    from = upTo;
  }
  return roundFranc(sum, 10_000);
}

const LABEL = {
  en: 'Rental value of your home (valeur locative)',
  fr: 'Valeur locative de votre logement',
  de: 'Eigenmietwert deines Zuhauses (valeur locative)',
  it: 'Valore locativo della tua abitazione (valeur locative)',
};

function rentalValues(home: OwnHomeInput) {
  if (!home.taxValue || home.taxValue.value <= 0) return undefined;
  const line = () => {
    const tr = new Trace();
    const slices = tr.p(RENTAL_SLICES);
    const base = roundFranc(tr.a(home.taxValue));
    const value = rentalValueOf(base);
    const rows = slices.map(([upTo, bp], i) => ({ from: i ? slices[i - 1]![0] : 0, upTo, bp }));
    const parts = (lang: TextLang) =>
      rows
        .filter((r) => base > r.from)
        .map((r) => `${chf(Math.min(base, r.upTo) - r.from)} x ${percent(r.bp, lang)}`)
        .join(' + ');
    return tr.line(value, LABEL, {
      en: `From the estimation cadastrale ${chf(base)}, slice by slice: ${parts('en')} = ${chf(value)}.`,
      fr: `Selon l’estimation cadastrale ${chf(base)}, par tranches${NB}: ${parts('fr')} = ${chf(value)}.`,
      de: `Aus der Katasterschätzung (estimation cadastrale) ${chf(base)}, Stufe für Stufe: ${parts('de')} = ${chf(value)}.`,
      it: `Dalla stima catastale (estimation cadastrale) ${chf(base)}, scaglione per scaglione: ${parts('it')} = ${chf(value)}.`,
    });
  };
  return { icc: line(), ifd: line() };
}

/** A building that turned ten in the year: the canton and the federal tax read its age on two days. */
export const NE_TURNS_TEN = {
  en: `Your home turned ten this year. For the canton its age counts at the end of the year, so its flat upkeep deduction is 20 %; for the federal tax it counts at the start, so it is 10 %. The tax office can confirm it.`,
  fr: `Votre logement a eu dix ans cette année. Pour le canton, l’âge se compte à la fin de l’année${NB}: le forfait d’entretien est de 20${NB}%${NB}; pour l’impôt fédéral, il se compte au début${NB}: 10${NB}%. Le Service des contributions peut le confirmer.`,
  de: 'Dein Zuhause ist dieses Jahr zehn Jahre alt geworden. Beim Kanton zählt das Alter am Ende des Jahres, die Pauschale für den Unterhalt beträgt also 20 %; bei der Bundessteuer zählt es am Anfang, also 10 %. Das Steueramt kann es bestätigen.',
  it: 'La tua abitazione ha compiuto dieci anni quest’anno. Per il Cantone conta l’età alla fine dell’anno, quindi il forfait di manutenzione è del 20 %; per l’imposta federale conta quella all’inizio, quindi è del 10 %. L’ufficio di tassazione può confermarlo.',
};

const UPKEEP = `${RULES} art. 14 (p. 4); ${LEAFLET} p. 4 (4.1); ${GUIDE} p. 30`;

export const NE_HOME: OwnHomeLaw = {
  name: {
    en: 'the canton of Neuchâtel',
    fr: 'le canton de Neuchâtel',
    de: 'der Kanton Neuenburg',
    it: 'il Canton Neuchâtel',
  },
  terms: { rental: 'valeur locative', value: 'estimation cadastrale', upkeep: 'frais d’entretien' },
  form: {
    en: 'annex 5 (annexe 5, immeuble)',
    fr: 'l’annexe 5 (immeuble)',
    de: 'im Anhang 5 (annexe 5, immeuble)',
    it: 'nell’allegato 5 (annexe 5, immeuble)',
  },
  letter: {
    en: 'your last tax assessment or the letter with your home’s estimation cadastrale',
    fr: 'votre dernière taxation ou la lettre qui donne l’estimation cadastrale de votre logement',
    de: 'deine letzte Veranlagung oder der Brief mit der estimation cadastrale deines Zuhauses',
    it: 'la tua ultima tassazione o la lettera con l’estimation cadastrale della tua abitazione',
  },
  sources: {
    rental: `${RENTAL_SLICES.source}; ${LAW} art. 24 al. 1 let. b (p. 14)`,
    value: `${LAW} art. 50 (p. 32); ${GUIDE} p. 28 and 29 (chiffre 4.1)`,
    upkeep: UPKEEP,
  },
  flat: {
    value: {
      years: 10,
      young: 1000,
      old: 2000,
      endOfYear: true,
      max: { young: 720_000, old: 1_200_000 },
    },
    source: UPKEEP,
  },
  oneChoice: true,
  federalValue: false,
  rentalValues,
  valuationHolds: true,
  unverified: (home, taxYear) =>
    home.built !== undefined && taxYear - home.built === 10 ? [NE_TURNS_TEN] : [],
  notes: [
    {
      en: 'Your home’s rental value is worked out from its estimation cadastrale, with the canton’s own scale. In special cases the tax office sets it itself.',
      fr: 'La valeur locative de votre logement est calculée à partir de son estimation cadastrale, avec le barème du canton. Dans des cas particuliers, le Service des contributions la fixe lui-même.',
      de: 'Der Eigenmietwert deines Zuhauses ist aus seiner estimation cadastrale berechnet, mit der Skala des Kantons. In besonderen Fällen legt ihn das Steueramt selbst fest.',
      it: 'Il valore locativo della tua abitazione è calcolato dalla sua estimation cadastrale, con la scala del Cantone. In casi particolari lo fissa l’ufficio di tassazione.',
    },
    {
      en: 'Actual upkeep has limits Taxpresso doesn’t check: garden upkeep counts up to 5 % of the estimation cadastrale x 3.5 %, at most CHF 2,000, and works to save energy in the first five years after you bought count at half.',
      fr: `Les frais d’entretien effectifs ont des limites que Taxpresso ne vérifie pas${NB}: l’entretien du jardin compte jusqu’à 5${NB}% de l’estimation cadastrale x 3,5${NB}%, au plus CHF 2’000, et les travaux pour économiser l’énergie comptent pour moitié les cinq premières années après l’achat.`,
      de: 'Für die tatsächlichen Unterhaltskosten gelten Grenzen, die Taxpresso nicht prüft: Der Gartenunterhalt zählt bis 5 % der estimation cadastrale x 3,5 %, höchstens CHF 2,000, und Arbeiten zum Energiesparen zählen in den ersten fünf Jahren nach dem Kauf zur Hälfte.',
      it: 'Le spese di manutenzione effettive hanno limiti che Taxpresso non verifica: la manutenzione del giardino conta fino al 5 % dell’estimation cadastrale x 3,5 %, al massimo CHF 2,000, e i lavori per risparmiare energia contano per metà nei primi cinque anni dopo l’acquisto.',
    },
  ],
};

const TERMS: HomeTerms = {
  'property.tax_value': ['Estimation cadastrale', `${GUIDE} p. 28 (annexe 5)`],
  'property.rental_value': ['Valeur locative privée', `${GUIDE} p. 28 (annexe 5)`],
  'property.upkeep': ['Frais d’entretien effectifs', `${GUIDE} p. 28 (annexe 5)`],
  'plan.property_value': ['Estimation cadastrale', `${GUIDE} p. 28 (annexe 5)`],
  'plan.property_rental_value': ['Valeur locative privée', `${GUIDE} p. 28 (annexe 5)`],
  'plan.mortgage_balance': ['Dettes', `${GUIDE} p. 36 (chiffre 6.2)`],
  'plan.mortgage_interest': [
    'Intérêts passifs',
    `${GUIDE} p. 36 (chiffre 6.2); ${LAW} art. 36 al. 1 let. a (p. 19)`,
  ],
};

/** The home's ledger keys, with the terms of Neuchâtel's annex 5. */
export const NE_HOME_KEYS = homeKeys(TERMS, false);
