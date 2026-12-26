// The official words on the page (a form's labels, a document's title) stay in the language they are
// printed in, whatever the page's.
export type OfficialLang = 'fr' | 'de' | 'it';

const FRENCH = new Set(['GE', 'VD', 'FR', 'JU', 'NE', 'VS']);

/** The language a canton's form is printed in; Geneva's before the canton is known. */
export function formLang(canton: string | undefined): OfficialLang {
  if (canton === undefined || FRENCH.has(canton)) return 'fr';
  return canton === 'TI' ? 'it' : 'de';
}

/** The language of an official document, from its id ("zh-2025-guide-wegleitung"). */
export function documentLang(id: string): OfficialLang {
  const own = /-(fr|de|it)$/.exec(id)?.[1];
  if (own) return own as OfficialLang;
  const canton = id.slice(0, 2).toUpperCase();
  // The federal documents cited are the French editions.
  return formLang(canton === 'CH' ? undefined : canton);
}

const wordsOf = (s: string) => s.toLowerCase().match(/\p{L}{2,}|\d+/gu) ?? [];

/** Whether a gloss says anything its official label doesn't. */
export function adds(gloss: string, label: string): boolean {
  const said = new Set(wordsOf(label));
  return wordsOf(gloss).some((w) => !said.has(w));
}

/** ", person 1" at the end of a gloss, or before its bracket: noise for someone who files alone. */
const FIRST = /, (?:person|personne|Person|persona) 1(?=$| \()/;

/**
 * What a line says under its official label, or nothing. In the form's own language the label speaks
 * for itself, so only a gloss with a detail stays: what is counted in, a figure, where it is from.
 */
export function glossOf(
  gloss: string,
  label: string,
  { same, alone }: { same: boolean; alone: boolean },
): string {
  const said = alone ? gloss.replace(FIRST, '') : gloss;
  if (!adds(said, label) || (same && !/[,:(\d]/.test(said))) return '';
  return said;
}
