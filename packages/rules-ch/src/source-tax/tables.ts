// The source-tax tables of the cantons other than Geneva, tax year 2026, and the tax they
// give on a gross amount. The tables are data (data/<c>/2026/source-tax/tariffs.json), packed by
// scripts/source-tax-tables.mjs from the official files <c>-2026-source-tariff-ascii: monthly
// incomes, a rate per row, and in three cantons a minimum tax (ch-na-is-recordformat-salaires p. 8,
// ch. 4.3 and 4.4).
//
// Imported as `@taxpresso/rules-ch/source-tax-tables`, never from the package's index: the website
// bundles the engine for the browser, and needs neither the tables nor node:zlib (a test in
// packages/rules-ch/test/source-tax/reach.test.ts holds this).
import ag from '../../../../data/ag/2026/source-tax/tariffs.json';
import be from '../../../../data/be/2026/source-tax/tariffs.json';
import bl from '../../../../data/bl/2026/source-tax/tariffs.json';
import bs from '../../../../data/bs/2026/source-tax/tariffs.json';
import fr from '../../../../data/fr/2026/source-tax/tariffs.json';
import ju from '../../../../data/ju/2026/source-tax/tariffs.json';
import lu from '../../../../data/lu/2026/source-tax/tariffs.json';
import ne from '../../../../data/ne/2026/source-tax/tariffs.json';
import sg from '../../../../data/sg/2026/source-tax/tariffs.json';
import so from '../../../../data/so/2026/source-tax/tariffs.json';
import tg from '../../../../data/tg/2026/source-tax/tariffs.json';
import vd from '../../../../data/vd/2026/source-tax/tariffs.json';
import vs from '../../../../data/vs/2026/source-tax/tariffs.json';
import zg from '../../../../data/zg/2026/source-tax/tariffs.json';
import zh from '../../../../data/zh/2026/source-tax/tariffs.json';
import type { SourceTaxCanton } from './law.js';
import { type PackedTables, type TariffTable, unpackTables } from './pack.js';

export interface TariffData extends PackedTables {
  canton: string;
  taxYear: number;
  source: string;
  sha256: string;
  church: string[];
}

/**
 * Ticino's table is not in the repository yet: the owner's local commit guard stops the generated
 * file (scripts/source-tax-tables.mjs --canton ti), so its tariffs give no amount until they decide.
 */
export type TableCanton = Exclude<SourceTaxCanton, 'TI'>;

export const TARIFF_DATA: Record<TableCanton, TariffData> = {
  AG: ag as unknown as TariffData,
  BE: be as unknown as TariffData,
  BL: bl as unknown as TariffData,
  BS: bs as unknown as TariffData,
  FR: fr as unknown as TariffData,
  JU: ju as unknown as TariffData,
  LU: lu as unknown as TariffData,
  NE: ne as unknown as TariffData,
  SG: sg as unknown as TariffData,
  SO: so as unknown as TariffData,
  TG: tg as unknown as TariffData,
  VD: vd as unknown as TariffData,
  VS: vs as unknown as TariffData,
  ZG: zg as unknown as TariffData,
  ZH: zh as unknown as TariffData,
};

/** Whether Taxpresso has the canton's tables: without them, only a document gives the tax taken. */
export const hasCantonTables = (canton: SourceTaxCanton): canton is TableCanton =>
  canton in TARIFF_DATA;

/** The amount is above the official table, or the tariff isn't in it. */
export class CantonTariffError extends Error {}

const unpacked = new Map<SourceTaxCanton, Map<string, TariffTable>>();

/** The tables of a canton, by code, decoded once. */
export function cantonTables(canton: SourceTaxCanton): Map<string, TariffTable> {
  let t = unpacked.get(canton);
  if (!t) {
    const data = (TARIFF_DATA as Partial<Record<SourceTaxCanton, TariffData>>)[canton];
    if (!data) throw new CantonTariffError(`${canton}: no tables in Taxpresso.`);
    t = unpackTables(data);
    unpacked.set(canton, t);
  }
  return t;
}

/**
 * A code without a church letter ("A0"): only where the tariff is the same with and without, or where
 * the canton's file has it with church tax alone, because everyone pays it at source (Jura).
 */
function letterless(tables: Map<string, TariffTable>, tariff: string): TariffTable | undefined {
  const [n, y] = [tables.get(`${tariff}N`), tables.get(`${tariff}Y`)];
  if (y && !n) return y;
  if (!n || !y || n.minimum !== y.minimum || n.top !== y.top) return undefined;
  const same = (a: ArrayLike<number>, b: ArrayLike<number>) =>
    a.length === b.length && Array.from(a).every((x, i) => x === b[i]);
  return same(n.from, y.from) && same(n.rates, y.rates) ? n : undefined;
}

export interface CantonSourceTax {
  /** The official code, e.g. "A0N". */
  tariff: string;
  /** In hundredths of a percent: 1035 = 10.35 %. */
  rateBp: number;
  taxCentimes: number;
  /** The canton's minimum tax was more than the rate gives. */
  minimum: boolean;
}

/**
 * Tax at source on the gross pay of `days` days (30 a month, 360 a year: circular 45, ch. 6.6 and
 * 7.3.4), with the rate of the pay per month: for a whole year in a canton that takes the tax month
 * by month, what the same pay each month gives.
 */
export function cantonSourceTax(
  canton: SourceTaxCanton,
  tariff: string,
  grossCentimes: number,
  days = 360,
): CantonSourceTax {
  const tables = cantonTables(canton);
  const table = tables.get(tariff) ?? letterless(tables, tariff);
  if (!table) throw new CantonTariffError(`${canton}: no ${tariff} table in Taxpresso.`);
  if (!Number.isSafeInteger(grossCentimes) || grossCentimes < 0) {
    throw new CantonTariffError('The gross amount must be a whole number of centimes, 0 or more.');
  }
  const month = grossCentimes * 30;
  if (month >= table.top * days) {
    throw new CantonTariffError(`${canton}: the ${tariff} table stops below this amount.`);
  }
  // Below the first row (1 franc a month) there is no tax.
  if (month < table.from[0]! * days) {
    return { tariff, rateBp: 0, taxCentimes: 0, minimum: false };
  }
  let lo = 0;
  let hi = table.from.length - 1;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (table.from[mid]! * days <= month) lo = mid;
    else hi = mid - 1;
  }
  const rateBp = table.rates[lo]!;
  const byRate = Math.round((grossCentimes * rateBp) / 10_000);
  const least = Math.round((table.minimum * days) / 30);
  return {
    tariff,
    rateBp,
    taxCentimes: Math.max(byRate, least),
    minimum: least > byRate,
  };
}
