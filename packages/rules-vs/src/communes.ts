// The communes of Valais: each applies its own coefficient to the communal tax on income and on
// wealth (LF art. 178 al. 4 and 179 al. 2), and its own indexation to the communes' income scale
// (art. 178 al. 5 and 6), so two communes with the same coefficient can tax the same income
// differently. The table of the year is in ./<year>/communes.ts, written by scripts/vs-communes.mjs.
import type { Cited } from '@taxpresso/rules-ch';
import { vsParamsFor } from './params.js';

export interface VsCommune {
  /** The federal commune number. */
  bfs: number;
  name: string;
  /** The coefficient on the communal tax, in percent (100 to 150). */
  coefficient: number;
  /** The indexation of the commune's income scale, in percent (176: the classes x 1.1 to the 7th x 1.06). */
  index: number;
  /**
   * The church tax (impôt de culte) of a commune that levies one, in hundredths of a percent of its
   * tax on income and wealth (LREE art. 14 al. 1 and 2), for members of the Roman Catholic church.
   */
  catholic?: number;
}

/** The communes of a tax year, in the order of their federal number. */
export function communesFor(taxYear: number): Cited<readonly VsCommune[]> {
  return vsParamsFor(taxYear).communes;
}

/** A commune by its federal number, or undefined. */
export function communeByBfs(taxYear: number, bfs: string | number): VsCommune | undefined {
  return communesFor(taxYear).value.find((c) => c.bfs === Number(bfs));
}

/** A commune's slug, from its name: "Saint-Maurice" is saint-maurice. */
export const slugOf = (name: string) =>
  name
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
