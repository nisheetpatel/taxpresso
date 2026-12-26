// The plans before 31 December are federal rules, written once for every canton; their sources name
// the federal law and, beside it, Geneva's own documents. Elsewhere Geneva's say nothing: they are
// left out wherever a plan's sources go to the user or the assistant.

/** A citation names documents by id (SPEC.md 7b), apart by "; ": `ch-na-law-lifd p. 25; …`. */
const CITED = /^[a-z]{2}-(?:\d{4}|na)-/;

/** `value` with every citation in it kept to the federal documents and `canton`'s own. */
export function ownSources<T>(value: T, canton: string): T {
  const own = canton.toLowerCase();
  const walk = (v: unknown): unknown => {
    if (typeof v === 'string') {
      if (!CITED.test(v)) return v;
      return v
        .split('; ')
        .filter((s) => !CITED.test(s) || s.startsWith('ch-') || s.startsWith(`${own}-`))
        .join('; ');
    }
    if (Array.isArray(v)) {
      // A source that was only another canton's goes; anything else stays, an empty text included.
      return v.map(walk).filter((x, i) => x !== '' || v[i] === '');
    }
    if (v && typeof v === 'object') {
      return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)]));
    }
    return v;
  };
  return walk(value) as T;
}
