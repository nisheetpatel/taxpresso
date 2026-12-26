// The official documents a page's data cites, by title and link (extension/src/journey.ts,
// `citations`): kept beside the page so that a list of sources never shows a file's internal name.
import type { FinalCheckSource } from './types-final-check';

let cited: Readonly<Record<string, FinalCheckSource[]>> = {};

export function rememberCited(next: Readonly<Record<string, FinalCheckSource[]>> = {}): void {
  cited = next;
}

/** The documents these citations name, each place once. */
export function documentsOf(sources: readonly string[]): FinalCheckSource[] {
  const seen = new Set<string>();
  return sources
    .flatMap((s) => cited[s] ?? [{ id: s, where: '' }])
    .filter((d) => {
      const key = `${d.id} ${d.where}`;
      return !seen.has(key) && seen.add(key);
    });
}
