// Solothurn's communes, by their federal number, one list per tax year, written by
// scripts/so-communes.mjs: the Steuerfuss of the commune and of its three churches (StG § 253), and
// the personal tax the commune and its parishes add to the canton's (§ 73, § 250 Abs. 3).
import type { Cited } from '@taxpresso/rules-ch';
import { soParamsFor } from './params.js';

/** The three churches that levy a church tax in Solothurn. */
export const CHURCHES = ['reformed', 'catholic', 'christ_catholic'] as const;
export type Church = (typeof CHURCHES)[number];
export type Confession = Church | 'none';

export interface SoCommune {
  /** The federal commune number. */
  bfs: number;
  name: string;
  /** The commune's Steuerfuss for natural persons, in hundredths of a percent (112 % is 11200). */
  rateBp: number;
  /** The churches' Steuerfüsse there, in hundredths of a percent; 0: none levied. */
  church: Record<Church, number>;
  /** The commune's own personal tax for each adult, in centimes, besides the canton's. */
  personal: number;
  /** A parish's own personal tax for each adult member, in centimes, where it has one. */
  parishPersonal?: Partial<Record<Church, number>>;
}

export function communesFor(taxYear: number): Cited<readonly SoCommune[]> {
  return soParamsFor(taxYear).communes;
}

/** Lower case, accents and punctuation folded: "Däniken" and "daniken" match. */
export function foldName(name: string): string {
  return name
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** A commune's slug, for display: its name folded ("Aeschi (SO)" -> "aeschi-so"). */
export const slugOf = (name: string) => foldName(name).replace(/ /g, '-');

/** The commune of a year by its federal number, or by its name (accents and case aside). */
export function communeByRef(taxYear: number, ref: string | number): SoCommune | undefined {
  const all = communesFor(taxYear).value;
  if (typeof ref === 'number') return all.find((c) => c.bfs === ref);
  const f = foldName(ref);
  return all.find((c) => foldName(c.name) === f);
}

/** A percentage in hundredths of a percent, as words write it: 11200 is "112", 1550 is "15.5". */
export const percentOf = (bp: number) => String(bp / 100);
