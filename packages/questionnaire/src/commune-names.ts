// A commune by the name people give it: its official name in the canton's list first; then, for a
// commune listed in two languages ("Biel/Bienne", "Evilard (Leubringen)"), either name; a name in
// another language; the first words of a longer name ("Yverdon" for Yverdon-les-Bains). Several
// communes that start the same way: the user says which. Names only, never a tax value.

/** Lower case, accents and punctuation folded: "Yverdon-les-Bains" and "yverdon les bains" match. */
export const fold = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/œ/g, 'oe')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

/**
 * Names in another language, by the folded official name. Fribourg's own list gives both of its
 * two (fr-2025-parish-coefficients-catholic p. 2 and 3: "Fribourg / Freiburg", "Murten / Morat").
 */
const OTHER_NAMES: Record<string, readonly string[]> = {
  basel: ['Bâle', 'Basilea'],
  bern: ['Berne', 'Berna'],
  delemont: ['Delsberg'],
  'brig glis': ['Brigue-Glis', 'Brigue'],
  fribourg: ['Freiburg', 'Friburgo'],
  geneve: ['Geneva', 'Genf', 'Ginevra'],
  lausanne: ['Losanna'],
  leuk: ['Loèche'],
  leukerbad: ['Loèche-les-Bains'],
  luzern: ['Lucerne', 'Lucerna'],
  martigny: ['Martinach'],
  murten: ['Morat'],
  porrentruy: ['Pruntrut'],
  neuchatel: ['Neuenburg'],
  raron: ['Rarogne'],
  salgesch: ['Salquenen'],
  sierre: ['Siders'],
  sion: ['Sitten'],
  'st gallen': ['Saint-Gall', 'Sankt Gallen', 'San Gallo'],
  visp: ['Viège'],
  zug: ['Zoug', 'Zugo'],
  zurich: ['Zurigo'],
};

/** Every name a commune answers to, folded: "Biel/Bienne" also as "biel" and "bienne". */
const namesOf = (name: string): string[] => [
  fold(name),
  ...name.split(/[/()]/).map(fold),
  ...(OTHER_NAMES[fold(name)] ?? []).map(fold),
];

/**
 * The communes a name can mean, when it isn't one's full official name: one, or several to choose
 * from (those whose name starts with the same whole words), or none.
 */
export function communesNamed<C extends { name: string }>(
  communes: readonly C[],
  raw: string,
): C[] {
  const f = fold(raw);
  // Too short to be a name: "FR" or "Le" would match a canton's initials or an article.
  if (f.length < 3) return [];
  const same = communes.filter((c) => namesOf(c.name).includes(f));
  if (same.length || f.length < 4) return same;
  return communes.filter((c) => fold(c.name).startsWith(`${f} `));
}
