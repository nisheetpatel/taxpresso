// The home its owners live in, in Lucerne (packages/rules-ch, property/home.ts has the engine): what
// Lucerne's documents say about it for the tax year 2026.
//
// The valuation notice (Schatzungsanzeige) gives the Mietwert and the Katasterwert. The form
// (Formular L; lu-2026-guide-wegleitung p. 18, 24 and 26) takes them in this order, in whole francs:
//   A 1   the Mietwert x the Mietwertansatz of the year: 100 % for a value of 2017 or later, else
//         by group of communes, year of the last full valuation and year of the building (p. 56, 57);
//   A 10  less 30 % for the home the owner lives in (lu-2026-law-steuergesetz § 28 Abs. 2, p. 16);
//   B     the upkeep on what is left: flat, 10 % for a building finished in 2016 or later and 20 %
//         for an older one, or the actual costs, one or the other;
//   C     75 % of the Katasterwert (§ 48 Abs. 2, p. 25).
// Both taxes take the same figures: the guide's page of differences (p. 54) names only two for a
// home, the hardship cut and rooms no longer used, which Taxpresso doesn't count and says.
//
// Lucerne levies no yearly tax on a private home.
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
  decimals,
  type TextLang,
} from '@taxpresso/rules-ch';
import { RENTAL_FORMER_2026, RENTAL_GROUPS_2026, RENTAL_RATES_2026 } from './2026/rental-rates.js';
import { communeByName } from './communes.js';

const NB = '\u00a0';
const GUIDE = 'lu-2026-guide-wegleitung';
const LAW = 'lu-2026-law-steuergesetz';
const NOTICE = 'lu-2026-other-schatzungsanzeige-broschuere';
const UPKEEP = `${GUIDE} p. 26 (Pauschalabzug); lu-2026-law-steuerverordnung § 10 (p. 4)`;

/** From a full valuation of this year on, the notice's Mietwert counts as it is. */
const AS_IS = 2017;

/** The 30 % taken off the rental value of the home the owner lives in, in basis points. */
export const OWN_USE_CUT: Cited<number> = {
  value: 3000,
  source: `${LAW} § 28 Abs. 2 (p. 16); ${GUIDE} p. 24`,
};

/** A group's Mietwertansatz in tenths of a percent; null for a building the table has no value for. */
export function rentalRate(group: number, valued: number, built: number): number | null {
  if (valued >= AS_IS) return 1000;
  const rows = RENTAL_RATES_2026.value[group]!;
  // Valued before 1997: the first row serves (p. 57).
  const [, rates] = rows.filter(([from]) => from <= valued).at(-1) ?? rows[0]!;
  return rates[built <= 1991 ? 0 : built <= 2007 ? 1 : 2];
}

/** Part A of Formular L for a home, in centimes; the rate in tenths of a percent. */
export interface FormularL {
  /** Mietwert gem. Schatzung. */
  notice: number;
  /** Schatzungsjahr: the year of the last full valuation. */
  valued: number;
  /** Mietwertansatz. */
  rate: number;
  /** A 1: aktueller Mietwert. */
  current: number;
  /** A 10: the 30 %. */
  cut: number;
}

/** Part A of Formular L; undefined while an answer is missing or the table has no value for it. */
export function formularL(
  home: OwnHomeInput,
  taxYear: number,
  commune: string | number,
): FormularL | undefined {
  const name = communeByName(taxYear, String(commune))?.name;
  const group = name === undefined ? undefined : RENTAL_GROUPS_2026.value[name];
  const valued = home.facts?.valued;
  if (!home.rentalValue || home.rentalValue.value <= 0) return undefined;
  if (group === undefined || typeof valued !== 'number' || home.built === undefined) {
    return undefined;
  }
  const rate = rentalRate(group, valued, home.built);
  if (rate === null) return undefined;
  const notice = roundFranc(home.rentalValue.value);
  const current = roundFranc(notice * rate, 1000);
  return {
    notice,
    valued,
    rate,
    current,
    cut: roundFranc(current * OWN_USE_CUT.value, 10_000),
  };
}

const LABEL = {
  en: 'Rental value of your home (Eigenmietwert)',
  fr: 'Valeur locative de votre logement (Eigenmietwert)',
  de: 'Eigenmietwert deines Zuhauses',
  it: 'Valore locativo della tua abitazione (Eigenmietwert)',
};

function rentalValues(home: OwnHomeInput, taxYear: number, commune: string | number) {
  const l = formularL(home, taxYear, commune);
  if (!l) return undefined;
  const line = (source: string) => {
    const tr = new Trace().src(source, `${NOTICE} p. 2`);
    tr.a(home.rentalValue);
    if (l.rate !== 1000) tr.src(RENTAL_RATES_2026.source);
    const cut = tr.p(OWN_USE_CUT);
    const v = l.current - l.cut;
    const valued = { en: 'valued in', fr: 'estimé en', de: 'geschätzt', it: 'stima del' };
    const rate = (lang: TextLang) =>
      l.rate === 1000
        ? ''
        : ` x ${decimals((l.rate / 10).toFixed(1), lang)}${lang === 'fr' ? NB : ' '}% (Mietwertansatz, ${valued[lang]} ${l.valued}) = ${chf(l.current)}`;
    return tr.line(v, LABEL, {
      en: `The Mietwert of your valuation notice, ${chf(l.notice)}${rate('en')}, less ${percent(cut, 'en')} as you live there, ${chf(l.cut)}: ${chf(v)}.`,
      fr: `Le Mietwert de votre estimation, ${chf(l.notice)}${rate('fr')}, moins ${percent(cut, 'fr')} car vous y habitez, ${chf(l.cut)}${NB}: ${chf(v)}.`,
      de: `Der Mietwert deiner Schatzungsanzeige, ${chf(l.notice)}${rate('de')}, abzüglich ${percent(cut, 'de')}, da du dort wohnst, ${chf(l.cut)}: ${chf(v)}.`,
      it: `Il Mietwert della tua decisione di stima, ${chf(l.notice)}${rate('it')}, meno il ${percent(cut, 'it')} perché ci abiti, ${chf(l.cut)}: ${chf(v)}.`,
    });
  };
  return {
    icc: line(`${GUIDE} p. 18 and 24 (A 1 and A 10)`),
    ifd: line(`${GUIDE} p. 24 and 54 (Mietwert)`),
  };
}

/** A building the table has no value for: valued before 2008, finished in 2008 or later. */
const VALUED_BEFORE = {
  en: 'Your home was valued before it was built, going by the two years you gave. Check the year on your valuation notice and the year it was built: until they fit, no tax is computed.',
  fr: `D’après les deux années indiquées, votre logement a été estimé avant d’être construit. Vérifiez l’année de l’estimation et celle de la construction${NB}: tant qu’elles ne concordent pas, aucun impôt n’est calculé.`,
  de: 'Nach den zwei Jahren, die du angegeben hast, wurde dein Zuhause geschätzt, bevor es gebaut war. Prüfe das Jahr auf der Schatzungsanzeige und das Baujahr: Solange sie nicht zusammenpassen, wird keine Steuer berechnet.',
  it: 'Secondo i due anni indicati, la tua abitazione è stata stimata prima di essere costruita. Controlla l’anno della stima e quello di costruzione: finché non combaciano, non è calcolata alcuna imposta.',
} as const;

/** A commune one part of which had its own group before it merged. */
export function formerCommune(home: OwnHomeInput, taxYear: number, commune: string | number) {
  const name = communeByName(taxYear, String(commune))?.name;
  const former = name === undefined ? undefined : RENTAL_FORMER_2026.value[name];
  const valued = home.facts?.valued;
  if (!former || typeof valued !== 'number' || home.built === undefined) return undefined;
  const [here, there] = [RENTAL_GROUPS_2026.value[name!]!, former.group].map((g) =>
    rentalRate(g, valued, home.built!),
  );
  return here === there ? undefined : former.name;
}

export const LU_HOME: OwnHomeLaw = {
  name: {
    en: 'the canton of Lucerne',
    fr: 'le canton de Lucerne',
    de: 'der Kanton Luzern',
    it: 'il Canton Lucerna',
  },
  terms: {
    rental: 'Eigenmietwert',
    value: 'Steuerwert',
    upkeep: 'Unterhalts- und Verwaltungskosten',
  },
  form: {
    en: 'the property form (Formular L, Liegenschaftenverzeichnis)',
    fr: 'le formulaire des immeubles (Formular L, Liegenschaftenverzeichnis)',
    de: 'im Formular L (Liegenschaftenverzeichnis)',
    it: 'nel modulo degli immobili (Formular L, Liegenschaftenverzeichnis)',
  },
  letter: {
    en: 'your valuation notice (Schatzungsanzeige)',
    fr: 'votre avis d’estimation (Schatzungsanzeige)',
    de: 'deine Schatzungsanzeige',
    it: 'il tuo avviso di stima (Schatzungsanzeige)',
  },
  sources: {
    rental: `${GUIDE} p. 24`,
    value: `${GUIDE} p. 18 (C) and 36; ${NOTICE} p. 2`,
    upkeep: UPKEEP,
  },
  valueShare: { value: 7500, source: `${LAW} § 48 Abs. 2 lit. a (p. 25); ${GUIDE} p. 36` },
  flat: { value: { years: 10, young: 1000, old: 2000 }, source: UPKEEP },
  oneChoice: true,
  federalValue: false,
  rentalValues,
  valuationHolds: true,
  answers: { valued: 'lu.home_valued' },
  refuse: (home) =>
    typeof home.facts?.valued === 'number' &&
    home.built !== undefined &&
    rentalRate(1, home.facts.valued, home.built) === null
      ? [VALUED_BEFORE]
      : [],
  unverified: (home, taxYear, commune) => {
    const former = formerCommune(home, taxYear, commune);
    return former
      ? [
          {
            en: `If your home is in the former commune of ${former}, its Mietwertansatz differs a little from the one Taxpresso took. Check it in the table of the tax guide.`,
            fr: `Si votre logement est dans l’ancienne commune de ${former}, son Mietwertansatz diffère un peu de celui que Taxpresso a pris. Vérifiez-le dans le tableau du guide fiscal.`,
            de: `Liegt dein Zuhause in der ehemaligen Gemeinde ${former}, weicht der Mietwertansatz etwas von dem ab, den Taxpresso genommen hat. Prüfe ihn in der Tabelle der Wegleitung.`,
            it: `Se la tua abitazione è nell’ex Comune di ${former}, il suo Mietwertansatz è un po’ diverso da quello preso da Taxpresso. Controllalo nella tabella della guida fiscale.`,
          },
        ]
      : [];
  },
  notes: [
    {
      en: 'Taxpresso doesn’t count two reductions of the rental value that you ask for with your return: when it is too heavy for a small income (Herabsetzung in Härtefällen, canton and commune only), and for rooms you no longer use at all (Unternutzungsabzug, federal tax only).',
      fr: 'Taxpresso ne compte pas deux réductions de la valeur locative, à demander avec votre déclaration : quand elle est trop lourde pour un petit revenu (Herabsetzung in Härtefällen, canton et commune seulement), et pour des pièces que vous n’utilisez plus du tout (Unternutzungsabzug, impôt fédéral seulement).',
      de: 'Zwei Abzüge vom Eigenmietwert, die du mit der Steuererklärung beantragst, zählt Taxpresso nicht: wenn er ein kleines Einkommen zu stark belastet (Herabsetzung in Härtefällen, nur Kanton und Gemeinde), und für Räume, die du gar nicht mehr nutzt (Unternutzungsabzug, nur Bundessteuer).',
      it: 'Taxpresso non conta due riduzioni del valore locativo, da chiedere con la dichiarazione: quando pesa troppo su un reddito modesto (Herabsetzung in Härtefällen, solo Cantone e Comune), e per locali che non usi più del tutto (Unternutzungsabzug, solo imposta federale).',
    },
  ],
};

const TERMS: HomeTerms = {
  'property.tax_value': ['Katasterwert', `${GUIDE} p. 18 (C); ${NOTICE} p. 2`],
  'property.rental_value': ['Mietwert gemäss Schatzung', `${GUIDE} p. 18 (A 1); ${NOTICE} p. 2`],
  'property.upkeep': ['Tatsächliche Unterhalts- und Verwaltungskosten', `${GUIDE} p. 18 (B 2)`],
  'plan.property_value': ['Katasterwert', `${GUIDE} p. 18`],
  'plan.property_rental_value': ['Mietwert', `${GUIDE} p. 24`],
  'plan.mortgage_balance': ['Schulden', `${GUIDE} p. 36`],
  'plan.mortgage_interest': ['Schuldzinsen', `${GUIDE} p. 29`],
};

/** The home's ledger keys, with the terms of Lucerne's Formular L. */
export const LU_HOME_KEYS = homeKeys(TERMS, false);
