// A form line's gloss in the dashboard's four languages: the English and the French are written next
// to the line, the German and the Italian come from one list (./label-list.ts), since the twelve
// forms ask for the same things.
import type { Text } from '../core/types.js';
import { LABELS } from './label-list.js';

/** Glosses the list doesn't have: a test loads every form and fails on any (labels.test.ts). */
export const UNLISTED = new Set<string>();

const plain = (s: string) => s.replace(/\u00a0/g, ' ');

/** The end of a gloss: whose line it is, or for which tax ("Side job, person 2"). */
const ENDS: readonly [en: RegExp, fr: RegExp, de: string, it: string][] = [
  [/, person 1$/, /, personne 1$/, ', Person 1', ', persona 1'],
  [/, person 2$/, /, personne 2$/, ', Person 2', ', persona 2'],
  [/, taxpayer$/, /, contribuable$/, ', steuerpflichtige Person', ', contribuente'],
  [/, spouse$/, /, conjoint$/, ', Ehegatte oder Ehegattin', ', coniuge'],
  [/, federal tax$/, /, impôt fédéral$/, ', Bundessteuer', ', imposta federale'],
];

const listed = (en: string, fr: string) => LABELS[`${en}|${plain(fr)}`] ?? LABELS[en];

/** A line's gloss in four languages. */
export function label(en: string, fr: string): Text {
  const found = listed(en, fr);
  if (found) return { en, fr, de: found[0], it: found[1] };
  for (const [e, f, de, it] of ENDS) {
    const line = e.test(en) ? listed(en.replace(e, ''), fr.replace(f, '')) : undefined;
    if (line) return { en, fr, de: line[0] + de, it: line[1] + it };
  }
  const [e, f] = ENDS.find(([x]) => x.test(en)) ?? [/$^/, /$^/];
  UNLISTED.add(`${en.replace(e, '')}|${plain(fr).replace(f, '')}`);
  return { en, fr, de: en, it: en };
}

/** The language a canton's form is printed in. */
export type FormLang = 'fr' | 'de' | 'it';

/**
 * A line's name: the gloss with the form's own term in parentheses, and that term alone in the
 * form's language.
 */
export function printed(term: string, lang: FormLang, en: string, fr: string): Text {
  const words = label(en, fr);
  const named = (l: keyof Text) => (l === lang ? term : `${words[l]} (${term})`);
  return { en: named('en'), fr: named('fr'), de: named('de'), it: named('it') };
}
