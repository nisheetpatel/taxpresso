// The words a result carries, in the dashboard's four languages.
import type { Text } from './types.js';

export type TextLang = keyof Text;

/** A text in the four languages. */
export const text = (en: string, fr: string, de: string, it: string): Text => ({ en, fr, de, it });

/** A text in the language asked for. */
export const say = (words: Text, lang: TextLang): string => words[lang];

/** A number's decimals the way the language writes them: "47.5", in French and Italian "47,5". */
export const decimals = (number: string, lang: TextLang): string =>
  lang === 'fr' || lang === 'it' ? number.replace('.', ',') : number;

/** A text built the same way in every language: a list of texts joined, a code and its label. */
export const inEach = (build: (lang: TextLang) => string): Text => ({
  en: build('en'),
  fr: build('fr'),
  de: build('de'),
  it: build('it'),
});

const MONTHS: Record<TextLang, string> = {
  en: 'January February March April May June July August September October November December',
  fr: 'janvier février mars avril mai juin juillet août septembre octobre novembre décembre',
  de: 'Januar Februar März April Mai Juni Juli August September Oktober November Dezember',
  it: 'gennaio febbraio marzo aprile maggio giugno luglio agosto settembre ottobre novembre dicembre',
};
const FIRST: Partial<Record<TextLang, string>> = { fr: '1er', it: '1°' };

/** A day in words: 2026-03-01 is "1 March 2026", "1er mars 2026", "1. März 2026", "1° marzo 2026". */
export function dayIn(iso: string, lang: TextLang): string {
  const [y, m, d] = iso.split('-').map(Number) as [number, number, number];
  const day = d === 1 && FIRST[lang] ? FIRST[lang] : lang === 'de' ? `${d}.` : `${d}`;
  return `${day} ${MONTHS[lang].split(' ')[m - 1] ?? ''} ${y}`;
}

/**
 * Whether every reason a canton gives for computing no tax only waits for an answer: those start
 * with "Say" or "Give" ("Say how old each child was"), the others say what isn't supported.
 */
export const asksOnly = (reasons: readonly Text[]): boolean =>
  reasons.length > 0 && reasons.every((r) => /^(?:Say|Give) /.test(r.en));
