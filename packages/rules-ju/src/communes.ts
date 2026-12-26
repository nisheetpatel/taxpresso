// Jura's communes and their rates, one table per tax year, generated from the canton's table by
// scripts/ju-communes.mjs. The communal tax is the unit tax on income and on wealth times the
// commune's quotité (LI art. 2 and 105); the church tax is a percentage of the State's tax, the
// Reformed one the same everywhere, the Catholic one by commune.
//
// Seven communes born of a merger keep different Catholic rates for the former communes inside them:
// those have `parts`, and only a Catholic there is asked which one.
import type { Cited } from '@taxpresso/rules-ch';
import { COMMUNES_2026 } from './2026/communes.js';

export interface JuPart {
  /** The former commune; the merged commune's own name for the row that names none. */
  name: string;
  /** Catholic church tax in hundredths of a percent of the State's tax (7.20 -> 720). */
  catholic: number;
}

export interface JuCommune {
  /** The federal commune number. */
  bfs: number;
  name: string;
  district: string;
  /** The commune's quotité on income and wealth, in hundredths (2.10 -> 210). */
  rate: number;
  /** The yearly property tax (taxe immobilière), in hundredths of a per mille of the official value. */
  propertyTax: number;
  /** Catholic church tax when the whole commune has one rate, in the unit of `JuPart.catholic`. */
  catholic?: number;
  parts?: readonly JuPart[];
}

export interface JuCommunes {
  /** Reformed church tax, the same in every commune, in hundredths of a percent. */
  reformed: number;
  communes: readonly JuCommune[];
}

const YEARS: Partial<Record<number, Cited<JuCommunes>>> = { 2026: COMMUNES_2026 };

export function communesFor(taxYear: number): Cited<JuCommunes> {
  const table = YEARS[taxYear];
  if (!table) throw new RangeError(`No Jura communes for ${taxYear}.`);
  return table;
}

/** Lower case, accents and punctuation folded, and the "(JU)" of the federal names dropped. */
export function foldName(name: string): string {
  return name
    .replace(/\s*\(JU\)$/i, '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** A commune by its federal number, or by its name (accents and case aside). */
export function communeByRef(taxYear: number, ref: string | number): JuCommune | undefined {
  const all = communesFor(taxYear).value.communes;
  if (typeof ref === 'number') return all.find((c) => c.bfs === ref);
  return all.find((c) => foldName(c.name) === foldName(ref));
}

/** The Catholic rate of a commune, or 'part' when its former communes differ and none was named. */
export function catholicRate(commune: JuCommune, part?: string): number | 'part' {
  if (commune.catholic !== undefined) return commune.catholic;
  if (part === undefined) return 'part';
  const found = commune.parts?.find((p) => foldName(p.name) === foldName(part));
  return found?.catholic ?? 'part';
}
