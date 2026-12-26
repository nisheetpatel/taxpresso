// The home its owners live in, in Vaud (packages/rules-ch, property/home.ts has the engine): what
// Vaud's documents say about it for the tax year 2026.
//
// No letter gives the rental value (valeur locative): the owner works it out on annex 07, from the
// regulation's tables (RVLoc, vd-2026-law-rvloc; vd-2025-guide-propriete-immobiliere p. 13 to 23).
// In the annex's order, each figure in whole francs:
//   1  the yearly rent of the surface (table 1, the surface equal or just below);
//   2  x the coefficient of the year it was built, or last renovated heavily (table 2);
//   3  x the commune's coefficient (table 3a);
//   4  x 0.9 for grouped housing (a flat, a semi-detached or terraced house), 1.0 for a detached house;
//   8  x the year's index, 132 % for 2026 (RVLoc art. 4 al. 2, p. 4);
//   9  x 90 %: the federal tax's value; 10  x 65 %: the canton's and the commune's.
// Figures 5 and 6, 10 % off for an exceptionally bad setting or no comfort, are asked of the tax
// office with a reason: not counted, and said.
//
// The guide's own examples (p. 20 to 22, 2025) round this way, but for one: 25,918 x 0.92 =
// 23,844.56 is printed 23,844. The ordinary rounding gives a franc more there.
//
// The value for the wealth tax is the estimation fiscale of the land register. The upkeep: flat, 20 %
// of the rental value for a building at most 20 years old and 30 % beyond (guide p. 9; RDFIP art. 8),
// 10 % and 20 % at ten years for the federal tax (p. 11 and 23), or the actual costs, chosen every
// year. The communal property tax (impôt foncier) is billed apart.
import {
  chf,
  homeKeys,
  perMilleTax,
  percent,
  Trace,
  type Cited,
  type HomeTerms,
  type OwnHomeInput,
  type OwnHomeLaw,
  type TextLang,
} from '@taxpresso/rules-ch';
import { PROPERTY_TAX_2026 } from './2026/property-tax.js';
import { RENTAL_COEFFICIENTS_2026 } from './2026/rental-coefficients.js';
import { communeByName } from './communes.js';

const NB = '\u00a0';
const GUIDE = 'vd-2025-guide-propriete-immobiliere';
const RVLOC = 'vd-2026-law-rvloc';
const ANNEX = 'vd-2025-annexe-07';
const LAW = 'vd-2026-law-li';

/** Table 1: the yearly rent, in francs, by the surface in m² (the row equal or just below). */
export const BASE_RENT: Cited<{
  rows: readonly (readonly [m2: number, francs: number])[];
  /** Above the last row: so much more per 10 m². */
  per10: number;
}> = {
  source: `${GUIDE} p. 13 and 14 (tableau N°1, dès la période fiscale 2004)`,
  value: {
    // prettier-ignore
    rows: [
      [10, 3094], [12, 3611], [14, 4098], [16, 4559], [18, 4994], [20, 5405], [22, 5796],
      [24, 6166], [26, 6518], [28, 6854], [30, 7175], [32, 7483], [34, 7779], [36, 8064],
      [38, 8341], [40, 8609], [42, 8872], [44, 9128], [46, 9381], [48, 9631], [50, 9655],
      [52, 9896], [54, 10137], [56, 10378], [58, 10621], [60, 10866], [62, 11113], [64, 11365],
      [66, 11620], [68, 11879], [70, 12144], [72, 12414], [74, 12690], [76, 12971], [78, 13259],
      [80, 13322], [82, 13618], [84, 13919], [86, 14228], [88, 14542], [90, 14863], [92, 15190],
      [94, 15523], [96, 15861], [98, 16205], [100, 16553], [102, 16906], [104, 17263],
      [106, 17623], [108, 17987], [110, 18352], [112, 18719], [114, 19087], [116, 19454],
      [118, 19821], [120, 21232], [122, 21613], [124, 21989], [126, 22361], [128, 22726],
      [130, 23083], [135, 23934], [140, 24707], [145, 25376], [150, 25918], [155, 26504],
      [160, 27073], [165, 27624], [170, 28158], [175, 28673], [180, 29170], [185, 29650],
      [190, 30112], [195, 30555], [200, 30981], [210, 31780], [220, 32587], [230, 33441],
      [240, 34296], [250, 35150], [260, 36005], [270, 36860], [280, 37714], [290, 38569],
      [300, 39424],
    ],
    per10: 855,
  },
};

/** Table 2: the coefficient of the building's age, in hundredths, from each year on. */
export const AGE_COEFFICIENTS: Cited<readonly (readonly [from: number, hundredths: number])[]> = {
  source: `${GUIDE} p. 15 (tableau N°2, dès la période fiscale 2004)`,
  // prettier-ignore
  value: [
    [0, 89], [1931, 90], [1943, 91], [1968, 92], [1977, 93], [1982, 94], [1986, 95], [1990, 96],
    [1993, 97], [1995, 98], [1997, 99], [2000, 100],
  ],
};

/** Grouped housing (habitat groupé), in hundredths. */
export const GROUPED: Cited<number> = {
  value: 90,
  source: `${RVLOC} art. 3 al. 2 (p. 2); ${ANNEX} p. 1 (chiffre 4)`,
};
/** The year's index of the rental value (taux d'adaptation), in hundredths. */
export const INDEX: Cited<number> = { value: 132, source: `${RVLOC} art. 4 al. 2 (p. 4)` };
/** The share taxed by the canton and the commune, in basis points. */
export const CANTON_SHARE: Cited<number> = {
  value: 6500,
  source: `${LAW} art. 25 al. 2 (p. 15); ${RVLOC} art. 1 al. 2 (p. 1)`,
};
/** The share taxed by the federal direct tax, in basis points. */
export const FEDERAL_SHARE: Cited<number> = {
  value: 9000,
  source: `${GUIDE} p. 11 and 23 (impôt fédéral direct)`,
};
const LEAST = BASE_RENT.value.rows[0]![0];

/** Table 1 for a surface, in francs; undefined below its first row. */
export function baseRent(m2: number): number | undefined {
  const { rows, per10 } = BASE_RENT.value;
  const [last, most] = rows[rows.length - 1]!;
  if (m2 > last) return most + Math.floor((m2 - last) / 10) * per10;
  return rows.filter(([from]) => from <= m2).at(-1)?.[1];
}

/** Table 2 for a year, in hundredths. */
export const ageCoefficient = (year: number): number =>
  AGE_COEFFICIENTS.value.filter(([from]) => from <= year).at(-1)![1];

/** The annex's figures 1 to 10 for a home; undefined when a table has no row for it. */
export function rentalValueFigures(x: {
  m2: number;
  year: number;
  grouped: boolean;
  /** Table 3a, in hundredths. */
  commune: number;
  /** In hundredths. */
  index: number;
}) {
  const base = baseRent(x.m2);
  if (base === undefined) return undefined;
  const age = ageCoefficient(x.year);
  const times = (francs: number, share: number, of: number) => Math.round((francs * share) / of);
  const aged = times(base, age, 100);
  const placed = times(aged, x.commune, 100);
  const typed = x.grouped ? times(placed, GROUPED.value, 100) : placed;
  const indexed = times(typed, x.index, 100);
  return {
    base,
    age,
    aged,
    placed,
    typed,
    indexed,
    ifd: times(indexed, FEDERAL_SHARE.value, 10_000),
    icc: times(indexed, CANTON_SHARE.value, 10_000),
  };
}

const LABEL = {
  en: 'Rental value of your home (valeur locative)',
  fr: 'Valeur locative de votre logement',
  de: 'Eigenmietwert deines Zuhauses (valeur locative)',
  it: 'Valore locativo della tua abitazione (valeur locative)',
};
const dec = (hundredths: number, fr = false) => {
  const s = (hundredths / 100).toFixed(2);
  return fr ? s.replace('.', ',') : s;
};

/**
 * The year that sets the building's age, for the coefficient and the flat upkeep: the end of the last
 * heavy renovation, else the building (guide p. 11, "Année de construction", and p. 22).
 */
const ageYear = (home: OwnHomeInput) =>
  Math.max(
    home.built ?? 0,
    home.facts?.renovated === 'whole' ? Number(home.facts?.renovatedYear ?? 0) : 0,
  );

/** Annex 07's own figures for a home, each as the annex takes it, and what set each coefficient. */
export interface Annex07 {
  m2: number;
  /** The year of the building, or of its last heavy renovation. */
  year: number;
  /** The commune's name, and its coefficient in hundredths. */
  commune: string;
  coefficient: number;
  grouped: boolean;
  /** In whole francs, by the annex's figure: 1, 2, 3, 4, 8, 9, 10. */
  figures: NonNullable<ReturnType<typeof rentalValueFigures>>;
}

/** Annex 07 for a home; undefined while an answer is missing or a table has no row for it. */
export function annex07(
  home: OwnHomeInput,
  taxYear: number,
  commune: string | number,
): Annex07 | undefined {
  const m2 = home.facts?.surface;
  const name = communeByName(taxYear, String(commune))?.name;
  const coefficient = name === undefined ? undefined : RENTAL_COEFFICIENTS_2026.value[name];
  if (
    typeof m2 !== 'number' ||
    home.built === undefined ||
    name === undefined ||
    coefficient === undefined
  ) {
    return undefined;
  }
  const grouped = home.kind === 'flat' || home.facts?.type === 'grouped';
  const year = ageYear(home);
  const figures = rentalValueFigures({
    m2,
    year,
    grouped,
    commune: coefficient,
    index: INDEX.value,
  });
  return figures && { m2, year, commune: name, coefficient, grouped, figures };
}

function rentalValues(home: OwnHomeInput, taxYear: number, commune: string | number) {
  const a = annex07(home, taxYear, commune);
  if (!a) return undefined;
  const { m2, year, grouped, coefficient, commune: name, figures: f } = a;
  const tr = () =>
    new Trace().src(
      `${ANNEX} p. 1 (chiffres 1 to 10)`,
      BASE_RENT.source,
      AGE_COEFFICIENTS.source,
      RENTAL_COEFFICIENTS_2026.source,
      ...(grouped ? [GROUPED.source] : []),
      INDEX.source,
    );
  const c = (francs: number) => chf(francs * 100);
  const start = {
    en: `Annex 07, figures 1 to 8: ${m2} m²`,
    fr: `Annexe 07, chiffres 1 à 8${NB}: ${m2}${NB}m²`,
    de: `Anhang 07, Ziffern 1 bis 8: ${m2} m²`,
    it: `Allegato 07, cifre da 1 a 8: ${m2} m²`,
  };
  const together = {
    en: 'grouped housing, habitat groupé',
    fr: 'habitat groupé',
    de: 'zusammengebaut, habitat groupé',
    it: 'abitazioni contigue, habitat groupé',
  };
  const steps = (lang: TextLang) => {
    const comma = lang === 'fr' || lang === 'it';
    return `${start[lang]}, ${c(f.base)} x ${dec(f.age, comma)} (${year}) = ${c(f.aged)}; x ${dec(coefficient, comma)} (${name}) = ${c(f.placed)}${
      grouped ? `; x ${dec(GROUPED.value, comma)} (${together[lang]}) = ${c(f.typed)}` : ''
    }; x ${percent(INDEX.value * 100, lang)} = ${c(f.indexed)}`;
  };
  const line = (tax: 'icc' | 'ifd') => {
    const share = tax === 'icc' ? CANTON_SHARE : FEDERAL_SHARE;
    const n = tax === 'icc' ? 10 : 9;
    return tr()
      .src(share.source)
      .line(f[tax] * 100, LABEL, {
        en: `${steps('en')}. ${percent(share.value, 'en')} of it (figure ${n}): ${c(f[tax])}.`,
        fr: `${steps('fr')}. ${percent(share.value, 'fr')} de ce montant (chiffre ${n})${NB}: ${c(f[tax])}.`,
        de: `${steps('de')}. Davon ${percent(share.value, 'de')} (Ziffer ${n}): ${c(f[tax])}.`,
        it: `${steps('it')}. Il ${percent(share.value, 'it')} di questo importo (cifra ${n}): ${c(f[tax])}.`,
      });
  };
  return { icc: line('icc'), ifd: line('ifd') };
}

/** The commune's yearly property tax; none is collected under CHF 5. */
function propertyTax(home: OwnHomeInput, taxYear: number, commune: string | number) {
  const name = communeByName(taxYear, String(commune))?.name;
  const rate = name === undefined ? undefined : PROPERTY_TAX_2026.value[name];
  return perMilleTax({
    home,
    rate,
    per: 1_000_000,
    shown: String((rate ?? 0) / 1000),
    sources: [PROPERTY_TAX_2026.source],
    label: {
      en: 'Communal property tax (impôt foncier), billed apart',
      fr: 'Impôt foncier communal, facturé à part',
      de: 'Liegenschaftssteuer der Gemeinde (impôt foncier), separat in Rechnung gestellt',
      it: 'Imposta immobiliare comunale (impôt foncier), fatturata a parte',
    },
    place: name ?? '',
    value: 'estimation fiscale',
    owed: {
      en: 'owed by whoever owned the home on 1 January',
      fr: 'dû par le propriétaire au 1er janvier',
      de: 'geschuldet von der Person, der das Zuhause am 1. Januar gehörte',
      it: 'dovuta da chi era proprietario dell’abitazione al 1° gennaio',
    },
    least: 5_00,
  });
}

const REFUSED = {
  small: {
    en: `Your home is smaller than ${LEAST} m², the first surface in Vaud’s table for the rental value (valeur locative): Taxpresso can’t work it out, so no tax is computed.`,
    fr: `Votre logement fait moins de ${LEAST}${NB}m², la première surface du tableau vaudois de la valeur locative${NB}: Taxpresso ne peut pas la calculer, aucun impôt n’est donc calculé.`,
    de: `Dein Zuhause ist kleiner als ${LEAST} m², die erste Fläche in der Waadtländer Tabelle für den Eigenmietwert (valeur locative): Taxpresso kann ihn nicht berechnen, darum wird keine Steuer berechnet.`,
    it: `La tua abitazione misura meno di ${LEAST} m², la prima superficie della tabella vodese per il valore locativo (valeur locative): Taxpresso non può calcolarlo, quindi non è calcolata alcuna imposta.`,
  },
  exceptional: {
    en: 'A manor house, a castle or a ruin (maison de maître, château, masure): Vaud’s tables don’t give its rental value, so no tax is computed.',
    fr: `Une maison de maître, un château ou une masure${NB}: les tableaux vaudois n’en donnent pas la valeur locative, aucun impôt n’est donc calculé.`,
    de: 'Ein Herrschaftshaus, ein Schloss oder ein Abbruchobjekt (maison de maître, château, masure): Die Waadtländer Tabellen geben dafür keinen Eigenmietwert, darum wird keine Steuer berechnet.',
    it: 'Una casa padronale, un castello o un rudere (maison de maître, château, masure): le tabelle vodesi non ne danno il valore locativo, quindi non è calcolata alcuna imposta.',
  },
  stages: {
    en: 'A home built or renovated heavily in stages: Vaud works out its rental value part by part, which Taxpresso can’t do yet, so no tax is computed.',
    fr: `Un logement construit ou lourdement rénové par étapes${NB}: le canton de Vaud en détermine la valeur locative partie par partie, ce que Taxpresso ne sait pas encore faire, aucun impôt n’est donc calculé.`,
    de: 'Ein Zuhause, das in Etappen gebaut oder umfassend erneuert wurde: Die Waadt bestimmt den Eigenmietwert dann Teil für Teil, das kann Taxpresso noch nicht, darum wird keine Steuer berechnet.',
    it: 'Un’abitazione costruita o ristrutturata a fondo per tappe: il Canton Vaud ne determina il valore locativo parte per parte, cosa che Taxpresso non sa ancora fare, quindi non è calcolata alcuna imposta.',
  },
} as const;

export const VD_HOME: OwnHomeLaw = {
  name: {
    en: 'the canton of Vaud',
    fr: 'le canton de Vaud',
    de: 'der Kanton Waadt',
    it: 'il Canton Vaud',
  },
  terms: { rental: 'valeur locative', value: 'estimation fiscale', upkeep: 'frais d’entretien' },
  form: {
    en: 'annex 07 (Annexe 07, Immeubles)',
    fr: 'l’annexe 07 (Immeubles)',
    de: 'im Anhang 07 (Annexe 07, Immeubles)',
    it: 'nell’allegato 07 (Annexe 07, Immeubles)',
  },
  letter: {
    en: 'the extract of the land register (extrait du Registre foncier) or your last tax assessment',
    fr: 'l’extrait du Registre foncier ou votre dernière décision de taxation',
    de: 'der Auszug aus dem Grundbuch (extrait du Registre foncier) oder deine letzte Veranlagung',
    it: 'l’estratto del registro fondiario (extrait du Registre foncier) o la tua ultima tassazione',
  },
  sources: {
    rental: `${LAW} art. 25 (p. 15); ${ANNEX} p. 1`,
    value: `${GUIDE} p. 3 and 11; ${ANNEX} p. 1`,
    upkeep: `${GUIDE} p. 9; vd-na-law-rdfip art. 8 (p. 4)`,
  },
  flat: {
    value: { years: 20, young: 2000, old: 3000 },
    source: `${GUIDE} p. 9 (frais forfaitaires); vd-na-law-rdfip art. 8 al. 2 (p. 4)`,
  },
  federalValue: false,
  rentalValues,
  propertyTax,
  propertyTaxDeducted: { source: `${GUIDE} p. 8 (frais d’exploitation, impôt foncier)` },
  valuationHolds: true,
  answers: {
    surface: 'vd.home_surface',
    type: 'vd.home_type',
    renovated: 'vd.home_renovated',
    renovatedYear: 'vd.home_renovated_year',
  },
  needs: ({ kind, facts }) => [
    'surface',
    ...(kind === 'house' ? ['type'] : []),
    'renovated',
    ...(facts?.renovated === 'whole' ? ['renovatedYear'] : []),
  ],
  refuse: (home) => [
    ...(home.facts?.type === 'exceptional' ? [REFUSED.exceptional] : []),
    ...(home.facts?.renovated === 'stages' ? [REFUSED.stages] : []),
    ...(typeof home.facts?.surface === 'number' && home.facts.surface < LEAST
      ? [REFUSED.small]
      : []),
  ],
  ageFrom: (home) => ageYear(home) || undefined,
  unverified: (home) => (home.facts?.renovated === 'whole' ? [VD_RENOVATED_UPKEEP] : []),
  notes: [
    {
      en: 'Your home’s rental value is worked out from Vaud’s own tables, as annex 07 does. Vaud takes 10 % off for a home without comfort and 10 % for exceptionally bad surroundings, if you give the reason: Taxpresso doesn’t count them.',
      fr: `La valeur locative de votre logement est calculée avec les tableaux du canton, comme dans l’annexe 07. Le canton déduit 10${NB}% pour un logement sans confort et 10${NB}% pour un environnement exceptionnellement défavorable, si vous en donnez le motif${NB}: Taxpresso ne les compte pas.`,
      de: 'Der Eigenmietwert deines Zuhauses ist mit den Tabellen des Kantons berechnet, wie im Anhang 07. Der Kanton zieht 10 % ab für eine Wohnung ohne Komfort und 10 % für eine ausserordentlich ungünstige Umgebung, wenn du den Grund angibst: Taxpresso zählt sie nicht.',
      it: 'Il valore locativo della tua abitazione è calcolato con le tabelle del Cantone, come nell’allegato 07. Il Cantone deduce il 10 % per un’abitazione senza comfort e il 10 % per un ambiente eccezionalmente sfavorevole, se ne indichi il motivo: Taxpresso non li conta.',
    },
  ],
};

/**
 * The flat upkeep's age after a heavy renovation: the guide sets the building's year by the end of the
 * works (p. 11) and shows it for the rental value (p. 22); the lines on the flat rate say only "l'âge
 * du bâtiment".
 */
export const VD_RENOVATED_UPKEEP = {
  en: 'Your home was renovated heavily: Taxpresso counts the building’s age from the end of the works, for the flat upkeep deduction too. The guide sets the year of construction that way, and shows it for the rental value only.',
  fr: `Votre logement a connu une rénovation lourde${NB}: Taxpresso compte l’âge du bâtiment depuis la fin des travaux, aussi pour le forfait d’entretien. Le guide fixe ainsi l’année de construction, et ne le montre que pour la valeur locative.`,
  de: 'Dein Zuhause wurde umfassend erneuert: Taxpresso zählt das Alter des Gebäudes ab dem Ende der Arbeiten, auch für den Pauschalabzug beim Unterhalt. Die Wegleitung legt das Baujahr so fest und zeigt es nur für den Eigenmietwert.',
  it: 'La tua abitazione ha avuto una ristrutturazione pesante: Taxpresso conta l’età dello stabile dalla fine dei lavori, anche per la deduzione forfettaria della manutenzione. La guida fissa così l’anno di costruzione e lo mostra solo per il valore locativo.',
} as const;

const TERMS: HomeTerms = {
  'property.tax_value': ['Estimation fiscale', `${GUIDE} p. 3; ${ANNEX} p. 1`],
  'property.rental_value': ['Valeur locative', `${GUIDE} p. 10; ${ANNEX} p. 1 (chiffre 10)`],
  'property.upkeep': ['Frais d’entretien effectifs', `${GUIDE} p. 5 to 9; ${ANNEX} p. 2 (540)`],
  'plan.property_value': ['Estimation fiscale', `${GUIDE} p. 3`],
  'plan.property_rental_value': ['Valeur locative', `${GUIDE} p. 10`],
  'plan.mortgage_balance': ['Dettes privées', 'vd-2025-guide p. 41 (code 610)'],
  'plan.mortgage_interest': [
    'Intérêts des dettes privées',
    `${LAW} art. 37 al. 1 let. a (p. 22); ${GUIDE} p. 6`,
  ],
};

/** The home's ledger keys, with the terms of annex 07. */
export const VD_HOME_KEYS = homeKeys(TERMS, false);
