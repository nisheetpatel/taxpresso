// Neuchâtel's communes and their coefficients, one table per tax year, generated from the canton's
// own table by scripts/ne-communes.mjs. A commune is found by its federal number (BFS), or by its
// name, accents and case aside. The communal tax on income and wealth is the commune's coefficient,
// the same for both, times the base tax of the cantonal scale (LCdir art. 3, 267, 268). The commune
// of residence on 31 December taxes the whole year only when you lived there all year: a move
// between Neuchâtel communes splits the communal tax by the time in each
// (ne-2025-guide-instructions-generales-pp p. 10), which the engine does not do.
import type { Cited } from '@taxpresso/rules-ch';
import { neParamsFor } from './params.js';

export interface NeCommune {
  /** The federal commune number (numéro OFS). */
  bfs: number;
  name: string;
  /** The communal coefficient, in hundredths of a percent of the base tax (65 % -> 6500). */
  rate: number;
}

export function communesFor(taxYear: number): Cited<readonly NeCommune[]> {
  return neParamsFor(taxYear).communes;
}

/** Lower case, accents and punctuation folded: "Milvignes" and "milvignes" match. */
export function foldName(name: string): string {
  return name
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** A commune's slug, for display and for facts stored as slugs: "Cressier (NE)" -> "cressier-ne". */
export const slugOf = (name: string) => foldName(name).replace(/ /g, '-');

/** The commune of a year by its BFS number, or by its name or slug (accents, case aside). */
export function communeByRef(taxYear: number, ref: string | number): NeCommune | undefined {
  const all = communesFor(taxYear).value;
  if (typeof ref === 'number') return all.find((c) => c.bfs === ref);
  const f = foldName(ref);
  return all.find((c) => foldName(c.name) === f);
}
