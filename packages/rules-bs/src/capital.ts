// The tax on lump sums from the 2nd pillar and pillar 3a in Basel-Stadt (Kapitalleistungen aus
// Vorsorge; packages/rules-ch, capital/ has the engine), for the tax year 2026.
//
// StG § 39 (bs-na-law-stg p. 18): taxed apart from the other income, on a tariff of its own, without
// adding up the spouses' lump sums; a person's lump sums of the same tax period are added up, and
// neither the general nor the social deductions apply. The guide says the same, with the same tariff
// (bs-2026-guide-wegleitung-b p. 18: "zu 100 % besteuert"). In the city the canton levies it all; in
// Riehen and Bettingen the canton takes its share and the commune its Steuerfuss (§ 2 and § 228), as
// for the income tax.
//
// Someone who moves between the city and Riehen or Bettingen is taxed where they lived when it was
// paid (guide p. 8). The church tax isn't computed, as for the income tax.
import {
  capitalKeys,
  chf,
  inEach,
  LUMP_SUM_REFUSED,
  LUMP_SUM_ROUNDING,
  lumpSumBase,
  lumpSumLevy,
  lumpSumTariff,
  percent,
  roundCentime,
  text as t,
  type Cited,
  type LumpSumLaw,
  type LumpSumTariff,
  type LumpSumWorked,
} from '@taxpresso/rules-ch';
import { communeOf } from './assess.js';
import type { BaselCantonal } from './canton.js';
import { NOTE } from './explain.js';
import { communalTax } from './law.js';
import { bsParamsFor } from './params.js';
import { shareOfTax } from './rules.js';
import type { BsTaxResult } from './types.js';

const NB = '\u00a0';
const LAW = 'bs-na-law-stg';
const GUIDE = 'bs-2026-guide-wegleitung-b';

/** § 39 Abs. 1. */
export const BS_LUMP_SUM_TARIFF: Cited<LumpSumTariff> = {
  value: {
    steps: [
      [25_000, 300],
      [25_000, 400],
      [50_000, 600],
    ],
    above: 800,
  },
  source: `${LAW} § 39 Abs. 1 (p. 18); ${GUIDE} p. 18`,
};

export const BS_LUMP_SUM: LumpSumLaw<BaselCantonal, BsTaxResult> = {
  line: () => 'H1-4',
  form: { term: 'Kapitalleistungen aus Vorsorge', source: `${GUIDE} p. 18 (4)` },
  terms: {
    tax: 'kantonale Steuern',
    cantonal: 'kantonale Steuer',
    communal: 'Gemeindesteuer',
  },
  together: 'person',
  source: `${LAW} § 39 Abs. 1 and 2 (p. 18)`,
  within: { refused: LUMP_SUM_REFUSED.dueCommune('Wegleitung 2026 p. 8') },
  answers: ['church', 'childrenMinor', 'cohabiting', 'mainUpkeep'],
  // Only a deduction rests on it (770).
  settled: { referenceAge: { p1: false, p2: false } },
  tax({ taxYear, input, amount }): LumpSumWorked {
    const P = bsParamsFor(taxYear);
    const C = communeOf(P.taxYear, input.commune as string);
    const { numerator, how } = lumpSumTariff(BS_LUMP_SUM_TARIFF.value, amount.amount);
    const simple = roundCentime(numerator, 10_000);
    const base = lumpSumBase({
      from: amount,
      amount: simple,
      how: t(
        `The tariff for lump sums (StG § 39): ${how.en} = ${chf(simple)}.`,
        `Le barème des capitaux (StG § 39)${NB}: ${how.fr} = ${chf(simple)}.`,
        `Der Tarif für Kapitalleistungen (StG § 39): ${how.de} = ${chf(simple)}.`,
        `La tariffa dei capitali (StG § 39): ${how.it} = ${chf(simple)}.`,
      ),
      sources: [BS_LUMP_SUM_TARIFF.source],
    });
    const levy = (of: 'cantonal' | 'communal', share: number, what: string) =>
      lumpSumLevy({
        of,
        base: base.line,
        amount: shareOfTax(simple, share),
        rate: (l) => percent(share, l),
        what: inEach(() => what),
        rounding: LUMP_SUM_ROUNDING.five,
        sources: [P.communes.source, communalTax(P.taxYear).source],
        term: BS_LUMP_SUM.terms[of]!,
      });
    return {
      steps: [base],
      levies: [
        levy('cantonal', C.cantonIncomeShare, 'Kantonssteuerquote'),
        // The city levies no communal tax: the canton takes it all.
        ...(C.incomeRate > 0 ? [levy('communal', C.incomeRate, `Steuerfuss ${C.name}`)] : []),
      ],
      ...(input.cantonal?.church === false ? {} : { notCounted: [NOTE.church] }),
    };
  },
};

/** The lump sums' ledger keys, with the return's terms. */
export const BS_LUMP_SUM_KEYS = capitalKeys({
  official: 'Kapitalleistungen aus Vorsorge (4.)',
  source: `${GUIDE} p. 18`,
  date: 'Auszahlung am',
});
