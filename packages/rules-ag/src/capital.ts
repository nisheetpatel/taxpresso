// The tax on lump sums from the 2nd pillar and pillar 3a in Aargau (Kapitalzahlungen aus Vorsorge;
// packages/rules-ch, capital/ has the engine), for the tax year 2026.
//
// StG § 45 (ag-na-law-steuergesetz p. 29 and 30; ag-2025-guide-wegleitung p. 12): a full year's tax
// apart from the other income, at 30 % of the tariff (§ 43: Tarif A, or B for couples and for
// parents who live with their children) and at least 1 %, without the general or the social
// deductions. All the lump sums paid in one year to a person alone or to spouses taxed together are
// added up (Abs. 2). The canton, the commune and the church levy their Steuerfuss, as on the income.
//
// § 20 Abs. 3 (p. 10) gives the lump sum to the canton where you lived when it fell due; between two
// communes of the canton, the documents say nothing: refused (docs/sources/ag/NOTES.md). The steps
// of the tariff and the rounding are the income tax's (§ 43 Abs. 3; law.ts, taxRounding).
import {
  capitalKeys,
  chf,
  inEach,
  LUMP_SUM_REFUSED,
  LUMP_SUM_ROUNDING,
  lumpSumBase,
  lumpSumLevy,
  percent,
  roundTo,
  roundCentime,
  type Cited,
  type LumpSumLaw,
  type LumpSumWorked,
  type Text,
} from '@taxpresso/rules-ch';
import { communeOf } from './assess.js';
import type { AargauCantonal } from './canton.js';
import { churchRate } from './communes.js';
import { NOTE } from './explain.js';
import { multipliers, taxRounding, tariffSteps } from './law.js';
import { agParamsFor } from './params.js';
import { incomeSimpleTax } from './tariff.js';
import type { AgTaxResult } from './types.js';

const NB = '\u00a0';
const LAW = 'ag-na-law-steuergesetz';
const GUIDE = 'ag-2025-guide-wegleitung p. 12 (Kapitalzahlungen aus Vorsorge und Versicherung)';

/** § 45 Abs. 1: the share of the tariff and the least, in percent. */
export const AG_LUMP_SUM_RATE: Cited<{ share: number; atLeast: number }> = {
  value: { share: 30, atLeast: 1 },
  source: `${LAW} § 45 Abs. 1 (p. 29); ${GUIDE}`,
};

export const AG_LUMP_SUM: LumpSumLaw<AargauCantonal, AgTaxResult> = {
  line: () => 'kapital',
  form: { term: 'Kapitalzahlungen aus Vorsorge und Versicherung', source: GUIDE },
  terms: {
    tax: 'Kantons- und Gemeindesteuern',
    cantonal: 'Kantonssteuer',
    communal: 'Gemeindesteuer',
    church: 'Kirchensteuer',
  },
  together: 'couple',
  source: `${LAW} § 45 (p. 29 and 30)`,
  within: { refused: LUMP_SUM_REFUSED.openCommune },
  answers: ['mainUpkeep', 'church', 'childBands'],
  tax({ taxYear, input, icc, couple, amount }): LumpSumWorked {
    const P = agParamsFor(taxYear);
    const C = communeOf(P.taxYear, input.commune as string);
    const unit = tariffSteps(P.taxYear).value.income;
    const taxed = Math.floor(amount.amount / unit) * unit;
    const { share, atLeast } = AG_LUMP_SUM_RATE.value;
    const full = incomeSimpleTax(P.incomeTariff.value, taxed, icc.tariff);
    const worked = roundCentime(full * share, 100);
    const least = roundCentime(taxed * atLeast, 100);
    const simple = Math.max(worked, least);
    const base = lumpSumBase({
      from: amount,
      amount: simple,
      how: inEach((l) => {
        const sum = `${chf(full)} x ${percent(share * 100, l)} = ${chf(worked)}`;
        const min = percent(atLeast * 100, l);
        const floor = worked < least;
        return {
          en: `The tariff (Tarif ${icc.tariff}) on ${chf(taxed)}, in whole CHF 100: ${sum}${floor ? `, but at least ${min} of the lump sum: ${chf(least)}` : ''}.`,
          fr: `Le barème (Tarif ${icc.tariff}) sur ${chf(taxed)}, par CHF 100 entiers${NB}: ${sum}${floor ? `, mais au moins ${min} du capital${NB}: ${chf(least)}` : ''}.`,
          de: `Der Tarif ${icc.tariff} auf ${chf(taxed)}, in ganzen CHF 100: ${sum}${floor ? `, aber mindestens ${min} der Kapitalzahlung: ${chf(least)}` : ''}.`,
          it: `La tariffa (Tarif ${icc.tariff}) su ${chf(taxed)}, in CHF 100 interi: ${sum}${floor ? `, ma almeno ${min} del capitale: ${chf(least)}` : ''}.`,
        }[l];
      }),
      sources: [AG_LUMP_SUM_RATE.source, P.incomeTariff.source, tariffSteps(P.taxYear).source],
      term: 'einfache Steuer',
    });
    const levy = (
      of: 'cantonal' | 'communal' | 'church',
      rate: number,
      what: Text,
      sources: readonly string[],
    ) =>
      lumpSumLevy({
        of,
        base: base.line,
        amount: roundTo(simple * rate, 100, 10),
        rate: (l) => percent(rate * 100, l),
        what,
        rounding: LUMP_SUM_ROUNDING.ten,
        sources: [...sources, taxRounding().source],
        term: AG_LUMP_SUM.terms[of]!,
      });
    const levies = [
      levy(
        'cantonal',
        P.cantonalRate.value,
        inEach(() => 'Steuerfuss Kanton'),
        [P.cantonalRate.source, multipliers(P.taxYear).source],
      ),
      levy(
        'communal',
        C.rate,
        inEach(() => `Steuerfuss ${C.name}`),
        [P.communes.source, multipliers(P.taxYear).source],
      ),
    ];
    // The church tax as on the income: only when both spouses are in the same church.
    const unverified = [NOTE.rounding];
    const church = input.cantonal?.church;
    const members = [church?.p1 ?? 'none', ...(couple ? [church?.p2 ?? 'none'] : [])];
    const [one, ...others] = [...new Set(members)];
    if (others.length > 0)
      return { steps: [base], levies, notCounted: [NOTE.churchMixed], unverified };
    if (one && one !== 'none') {
      const rate = churchRate(C, one, church?.parish);
      if (rate === 'parish')
        return { steps: [base], levies, notCounted: [NOTE.parish], unverified };
      levies.push(
        levy(
          'church',
          rate,
          inEach(() => 'Steuerfuss Kirche'),
          [P.communes.source, multipliers(P.taxYear).source],
        ),
      );
    }
    return { steps: [base], levies, unverified };
  },
};

/** The lump sums' ledger keys, with the return's terms. */
export const AG_LUMP_SUM_KEYS = capitalKeys({
  official: 'Kapitalzahlungen aus Vorsorge',
  source: GUIDE,
});
