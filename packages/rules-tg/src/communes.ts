// Thurgau's political communes and their multipliers. A commune levies its income and wealth tax in
// percent of the einfache Steuer (StG § 6 and § 222), the school communes' part included, and so do
// the Evangelical and the Roman Catholic churches (Landeskirchen) where it lies. The table of the
// year is in ./<year>/communes.ts, written by scripts/tg-communes.mjs. No other church levies one.
import type { Cited } from '@taxpresso/rules-ch';
import { tgParamsFor } from './params.js';

export interface TgCommune {
  /** The federal commune number. */
  bfs: number;
  name: string;
  /** The multiplier of the commune with its school communes, in hundredths of a percent (142 % -> 14200). */
  rate: number;
  /** The Evangelical church's, in hundredths of a percent (16 % -> 1600). */
  reformed: number;
  /** The Roman Catholic church's. */
  catholic: number;
}

/** The two churches with a church tax, and no church (or another one, which levies none). */
export type Confession = 'reformed' | 'catholic' | 'none';

/** The communes of a tax year, in the order of their federal number. */
export function communesFor(taxYear: number): Cited<readonly TgCommune[]> {
  return tgParamsFor(taxYear).communes;
}

/** A commune by its federal number, or undefined. */
export function communeByBfs(taxYear: number, bfs: string | number): TgCommune | undefined {
  return communesFor(taxYear).value.find((c) => c.bfs === Number(bfs));
}

/** A commune's slug, from its name: "Kradolf-Schönenberg" is kradolf-schonenberg. */
export const slugOf = (name: string) =>
  name
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
