// Each canton's law on tax at source, tax year 2026 (one file each); Geneva's is in rules-ge.
import type { SourceTaxCanton, SourceTaxLaw } from '../law.js';
import { AG } from './ag.js';
import { BE } from './be.js';
import { BL } from './bl.js';
import { BS } from './bs.js';
import { FR } from './fr.js';
import { JU } from './ju.js';
import { LU } from './lu.js';
import { NE } from './ne.js';
import { SG } from './sg.js';
import { SO } from './so.js';
import { TG } from './tg.js';
import { TI } from './ti.js';
import { VD } from './vd.js';
import { VS } from './vs.js';
import { ZG } from './zg.js';
import { ZH } from './zh.js';

export const SOURCE_TAX_LAWS: Record<SourceTaxCanton, SourceTaxLaw> = {
  AG,
  BE,
  BL,
  BS,
  FR,
  JU,
  LU,
  NE,
  SG,
  SO,
  TG,
  TI,
  VD,
  VS,
  ZG,
  ZH,
};

/** A canton's law for the tax year; undefined for Geneva. */
export function sourceTaxLaw(
  canton: string | undefined,
  taxYear: number,
): SourceTaxLaw | undefined {
  const law = (SOURCE_TAX_LAWS as Partial<Record<string, SourceTaxLaw>>)[canton ?? ''];
  return law?.taxYear === taxYear ? law : undefined;
}
