// The rules on tax at source for the canton of the return, behind one interface: Geneva's own
// (packages/rules-ge: its directives, its annual model, its tables), and the other cantons' (their
// law file in packages/rules-ch/src/source-tax/cantons, the federal circular 45 and their official
// tables). ./source-tax.ts turns them into facts, ./planning.ts into the comparison.
import {
  type CantonTariff,
  cantonTariffs,
  FEDERAL_SOURCE_TAX,
  type SourceTaxLaw,
  sourceTaxLaw,
} from '@taxpresso/rules-ch';
import {
  cantonSourceTax,
  CantonTariffError,
  hasCantonTables,
} from '@taxpresso/rules-ch/source-tax-tables';
import {
  type DerivedTariff,
  deriveTariffs,
  SOURCE_TAX_FACTS,
  SOURCE_TAX_SOURCES,
  SOURCE_TAX_SUBJECT,
  sourceTax,
  SourceTaxError,
  touThresholds,
} from '@taxpresso/rules-ge';
import type { Workspace } from './workspace.js';

/** What the tariff depends on, from the answers. */
export interface TariffHousehold {
  couple: boolean;
  children?: number;
  custody?: 'with_household' | 'shared' | 'elsewhere';
  livesWithOtherParent?: boolean;
  earnsMore?: boolean;
  people: {
    person: 'p1' | 'p2';
    atSource: boolean;
    incomeSources?: readonly string[];
    church?: string;
  }[];
}

/** What the official table takes on a gross amount; nothing above the table, or without a table. */
export type TableTax =
  | { tariff: string; taxCentimes: number; sources: string[] }
  | { none: 'beyond_tables' | 'no_table'; sources: string[] };

export interface SourceTaxRules {
  /** The canton's law; absent for Geneva. */
  law?: SourceTaxLaw;
  tariffs(h: TariffHousehold): (DerivedTariff | CantonTariff)[];
  /** The tax on the gross pay of the year, or of `days` days of it (30 a month). */
  tax(tariff: string, grossCentimes: number, days?: number): TableTax;
  /**
   * month: each month's pay has its own rate, a 13th salary or a bonus that of the month it is paid
   * in. year: one rate, that of the year's pay.
   */
  model: 'month' | 'year';
  /** A yearly model: the rate of `rateOnCentimes` for the year, on the gross pay. */
  taxAtRateOf(tariff: string, grossCentimes: number, rateOnCentimes: number): TableTax;
  /** Where who is taxed at source, and on what, is written. */
  subject?: { who: string; benefits: string; toOrdinary: string };
  /** The gross pay per person and year from which the ordinary assessment is compulsory. */
  grossLimitCentimes: number;
  /**
   * Part of a year: a bonus is added to the periodic pay as it is, not converted to a year. The
   * federal circular says so (ch. 11.2, p. 64); Geneva's directives leave it open.
   */
  oneOffAddedAsPaid: boolean;
  benefitsTaxedByInsurer: string;
}

/** The law of the return's canton on tax at source; undefined for Geneva and where there is none. */
export function sourceTaxLawOf(ws: Workspace): SourceTaxLaw | undefined {
  const canton = ws.canton().canton;
  return canton && !canton.tou ? sourceTaxLaw(canton.code, ws.engine.taxYear) : undefined;
}

/** The rules for the return's canton; undefined where Taxpresso has none. */
export function sourceTaxRulesOf(ws: Workspace): SourceTaxRules | undefined {
  const canton = ws.canton().canton;
  if (canton?.tou) return genevaRules(ws.engine.taxYear);
  const law = sourceTaxLawOf(ws);
  return law && cantonRules(law);
}

function genevaRules(taxYear: number): SourceTaxRules {
  const subject = SOURCE_TAX_SUBJECT[taxYear as 2025 | 2026];
  const year = SOURCE_TAX_SOURCES[taxYear as 2025 | 2026];
  return {
    tariffs: (h) => {
      try {
        return deriveTariffs({ taxYear, ...h });
      } catch {
        // A year without directives: no barème rather than another year's.
        return [];
      }
    },
    model: 'year',
    taxAtRateOf: (tariff, grossCentimes, rateOnCentimes) => {
      const sources = [
        year?.tables ?? '',
        year?.readable ?? '',
        year?.annualModel ?? '',
        `ge-${taxYear}-source-directives ${taxYear === 2025 ? 'p. 20 and 21' : 'p. 21 and 22'} (ch. 4.2.9, 4.2.10)`,
      ].filter(Boolean);
      try {
        const t = sourceTax(taxYear, tariff, rateOnCentimes, 'year');
        return {
          tariff: t.tariff,
          taxCentimes: Math.round((grossCentimes * t.rateBp) / 10_000),
          sources,
        };
      } catch (err) {
        if (!(err instanceof SourceTaxError)) throw err;
        return { none: 'beyond_tables', sources };
      }
    },
    tax: (tariff, grossCentimes, days) => {
      const sources = [
        year?.tables ?? '',
        year?.readable ?? '',
        year?.annualModel ?? '',
        days
          ? `ge-${taxYear}-source-directives ${taxYear === 2025 ? 'p. 16 and 21' : 'p. 16 and 22'} (ch. 4.2.5, 4.2.10)`
          : '',
      ].filter(Boolean);
      try {
        // A part year: the employer takes the rate of the salary converted to a year (directives
        // ch. 4.2.5 and 4.2.10) and applies it to the salary paid.
        const annual = days ? Math.round((grossCentimes * 360) / days) : undefined;
        const t = sourceTax(taxYear, tariff, annual ?? grossCentimes, 'year');
        return {
          tariff: t.tariff,
          taxCentimes: annual ? Math.round((grossCentimes * t.rateBp) / 10_000) : t.taxCentimes,
          sources,
        };
      } catch (err) {
        if (!(err instanceof SourceTaxError)) throw err;
        return { none: 'beyond_tables', sources };
      }
    },
    ...(subject ? { subject } : {}),
    grossLimitCentimes: touThresholds(taxYear).gross.value,
    oneOffAddedAsPaid: false,
    benefitsTaxedByInsurer: SOURCE_TAX_FACTS.benefitsTaxedByInsurer,
  };
}

function cantonRules(law: SourceTaxLaw): SourceTaxRules {
  return {
    law,
    tariffs: (h) => cantonTariffs(h, law),
    model: law.model.value,
    taxAtRateOf: (tariff, grossCentimes, rateOnCentimes) => {
      const sources = [
        law.tariffFile,
        FEDERAL_SOURCE_TAX.tables,
        law.model.source,
        'ch-na-is-circulaire-45 p. 43 and 44 (ch. 7.3.4)',
      ];
      if (!hasCantonTables(law.canton)) return { none: 'no_table', sources };
      try {
        const t = cantonSourceTax(law.canton, tariff, rateOnCentimes);
        return {
          tariff: t.tariff,
          taxCentimes: Math.round((grossCentimes * t.rateBp) / 10_000),
          sources,
        };
      } catch (err) {
        if (!(err instanceof CantonTariffError)) throw err;
        return { none: 'beyond_tables', sources };
      }
    },
    tax: (tariff, grossCentimes, days) => {
      const sources = [
        law.tariffFile,
        FEDERAL_SOURCE_TAX.tables,
        law.model.source,
        ...(days
          ? [`ch-na-is-circulaire-45 p. 27 and 28 (ch. 6.6), p. 43 and 44 (ch. 7.3.4)`]
          : []),
      ];
      if (!hasCantonTables(law.canton)) return { none: 'no_table', sources };
      try {
        const t = cantonSourceTax(law.canton, tariff, grossCentimes, days);
        return { tariff: t.tariff, taxCentimes: t.taxCentimes, sources };
      } catch (err) {
        if (!(err instanceof CantonTariffError)) throw err;
        return { none: 'beyond_tables', sources };
      }
    },
    subject: {
      who: law.facts.who,
      benefits: law.facts.benefits,
      toOrdinary: law.facts.toOrdinary,
    },
    grossLimitCentimes: law.gross.value,
    oneOffAddedAsPaid: true,
    benefitsTaxedByInsurer: law.facts.benefitsTaxedByInsurer,
  };
}
