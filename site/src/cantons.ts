// The cantons Taxpresso works in, and the ones coming next: the one place the website names them.
// Copy that lists cantons (the FAQ "Which cantons work?") is generated from these lists with
// listOf, so a new canton is one line here. Names are the official exonyms in each language of the
// site. The extension's own list is SUPPORTED_CANTONS (packages/rules-ch); keep the two in step.

import type { Lang } from './content.ts';

/**
 * Both work for employees, the self-employed, retirees and families, who rent or own their home, for
 * a pension paid out as a lump sum, and for people taxed at source. Complete: also tax year 2025 and
 * a property abroad. Preview: with those gaps, which the app says.
 */
export type CantonStatus = 'complete' | 'preview';

export interface Canton {
  /** The official two-letter code. */
  code: string;
  name: Record<Lang, string>;
}

/** The cantons that work today, the most complete first. */
export const CANTONS: readonly (Canton & { status: CantonStatus })[] = [
  {
    code: 'GE',
    status: 'complete',
    name: { en: 'Geneva', fr: 'Genève', de: 'Genf', it: 'Ginevra', es: 'Ginebra', pt: 'Genebra' },
  },
  {
    code: 'ZH',
    status: 'preview',
    name: { en: 'Zurich', fr: 'Zurich', de: 'Zürich', it: 'Zurigo', es: 'Zúrich', pt: 'Zurique' },
  },
  {
    code: 'BE',
    status: 'preview',
    name: { en: 'Bern', fr: 'Berne', de: 'Bern', it: 'Berna', es: 'Berna', pt: 'Berna' },
  },
  {
    code: 'VD',
    status: 'preview',
    name: { en: 'Vaud', fr: 'Vaud', de: 'Waadt', it: 'Vaud', es: 'Vaud', pt: 'Vaud' },
  },
  {
    code: 'BS',
    status: 'preview',
    name: {
      en: 'Basel-Stadt',
      fr: 'Bâle-Ville',
      de: 'Basel-Stadt',
      it: 'Basilea Città',
      es: 'Basilea-Ciudad',
      pt: 'Basileia-Cidade',
    },
  },
  {
    code: 'BL',
    status: 'preview',
    name: {
      en: 'Basel-Landschaft',
      fr: 'Bâle-Campagne',
      de: 'Basel-Landschaft',
      it: 'Basilea Campagna',
      es: 'Basilea-Campiña',
      pt: 'Basileia-Campo',
    },
  },
  {
    code: 'ZG',
    status: 'preview',
    name: { en: 'Zug', fr: 'Zoug', de: 'Zug', it: 'Zugo', es: 'Zug', pt: 'Zug' },
  },
  {
    code: 'LU',
    status: 'preview',
    name: {
      en: 'Lucerne',
      fr: 'Lucerne',
      de: 'Luzern',
      it: 'Lucerna',
      es: 'Lucerna',
      pt: 'Lucerna',
    },
  },
  {
    code: 'SG',
    status: 'preview',
    name: {
      en: 'St. Gallen',
      fr: 'Saint-Gall',
      de: 'St. Gallen',
      it: 'San Gallo',
      es: 'San Galo',
      pt: 'São Galo',
    },
  },
  {
    code: 'FR',
    status: 'preview',
    name: {
      en: 'Fribourg',
      fr: 'Fribourg',
      de: 'Freiburg',
      it: 'Friburgo',
      es: 'Friburgo',
      pt: 'Friburgo',
    },
  },
  {
    code: 'TI',
    status: 'preview',
    name: { en: 'Ticino', fr: 'Tessin', de: 'Tessin', it: 'Ticino', es: 'Tesino', pt: 'Ticino' },
  },
  {
    code: 'AG',
    status: 'preview',
    name: {
      en: 'Aargau',
      fr: 'Argovie',
      de: 'Aargau',
      it: 'Argovia',
      es: 'Argovia',
      pt: 'Argóvia',
    },
  },
  {
    code: 'JU',
    status: 'preview',
    name: { en: 'Jura', fr: 'Jura', de: 'Jura', it: 'Giura', es: 'Jura', pt: 'Jura' },
  },
  {
    code: 'NE',
    status: 'preview',
    name: {
      en: 'Neuchâtel',
      fr: 'Neuchâtel',
      de: 'Neuenburg',
      it: 'Neuchâtel',
      es: 'Neuchâtel',
      pt: 'Neuchâtel',
    },
  },
  {
    code: 'VS',
    status: 'preview',
    name: { en: 'Valais', fr: 'Valais', de: 'Wallis', it: 'Vallese', es: 'Valais', pt: 'Valais' },
  },
  {
    code: 'SO',
    status: 'preview',
    name: {
      en: 'Solothurn',
      fr: 'Soleure',
      de: 'Solothurn',
      it: 'Soletta',
      es: 'Soleura',
      pt: 'Soleura',
    },
  },
  {
    code: 'TG',
    status: 'preview',
    name: {
      en: 'Thurgau',
      fr: 'Thurgovie',
      de: 'Thurgau',
      it: 'Turgovia',
      es: 'Turgovia',
      pt: 'Turgóvia',
    },
  },
];

/** When a canton that doesn't work yet should come: the next ones, then the ones after. */
export type CantonWhen = 'next' | 'then';

/** The cantons coming next, in order. Not in the extension yet. */
export const NEXT_CANTONS: readonly (Canton & { when: CantonWhen })[] = [];

const AND: Record<Lang, string> = { en: 'and', fr: 'et', de: 'und', it: 'e', es: 'y', pt: 'e' };

/**
 * Names as a list in running text: "A, B and C", "A, B et C", "A, B und C", "A, B e C",
 * "A, B y C". Spanish says "e" before a word that starts with the sound i ("Zug e Ibiza").
 */
export function listOf(lang: Lang, items: readonly string[]): string {
  if (items.length < 2) return items[0] ?? '';
  const last = items[items.length - 1]!;
  const and = lang === 'es' && /^h?i(?![aeouáéóú])/i.test(last) ? 'e' : AND[lang];
  return `${items.slice(0, -1).join(', ')} ${and} ${last}`;
}

/** The cantons of one group, named in a language, in the order of the lists above. */
export function cantonNames(lang: Lang, group: CantonStatus | CantonWhen): string[] {
  return [
    ...CANTONS.filter((c) => c.status === group),
    ...NEXT_CANTONS.filter((c) => c.when === group),
  ].map((c) => c.name[lang]);
}

/** Two to twenty-six, the most there can be, in words. */
const WORDS: Record<Lang, string> = {
  en: 'two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty twenty-one twenty-two twenty-three twenty-four twenty-five twenty-six',
  fr: 'deux trois quatre cinq six sept huit neuf dix onze douze treize quatorze quinze seize dix-sept dix-huit dix-neuf vingt vingt-et-un vingt-deux vingt-trois vingt-quatre vingt-cinq vingt-six',
  de: 'zwei drei vier fünf sechs sieben acht neun zehn elf zwölf dreizehn vierzehn fünfzehn sechzehn siebzehn achtzehn neunzehn zwanzig einundzwanzig zweiundzwanzig dreiundzwanzig vierundzwanzig fünfundzwanzig sechsundzwanzig',
  it: 'due tre quattro cinque sei sette otto nove dieci undici dodici tredici quattordici quindici sedici diciassette diciotto diciannove venti ventuno ventidue ventitré ventiquattro venticinque ventisei',
  es: 'dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciséis diecisiete dieciocho diecinueve veinte veintiún veintidós veintitrés veinticuatro veinticinco veintiséis',
  pt: 'dois três quatro cinco seis sete oito nove dez onze doze treze catorze quinze dezasseis dezassete dezoito dezanove vinte vinte_e_um vinte_e_dois vinte_e_três vinte_e_quatro vinte_e_cinco vinte_e_seis',
};

/** A number of cantons in words, for running text. */
export function inWords(lang: Lang, n: number): string {
  const word = WORDS[lang].split(' ')[n - 2];
  if (!word) throw new RangeError(`No word for ${n}.`);
  return word.replaceAll('_', ' ');
}

/** A number of cantons in each language. */
export const howMany = (n: number) =>
  Object.fromEntries(
    (Object.keys(WORDS) as Lang[]).map((lang) => [lang, inWords(lang, n)]),
  ) as Record<Lang, string>;

/** How many cantons work today, in words: the texts never write the number by hand. */
export const HOW_MANY = howMany(CANTONS.length);

/** How many cantons, of the 26, don't work yet, in words. */
export const HOW_MANY_MISSING = howMany(26 - CANTONS.length);
