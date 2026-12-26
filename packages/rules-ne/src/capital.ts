// The tax on lump sums from the 2nd pillar and pillar 3a in Neuchâtel (prestations en capital
// provenant de la prévoyance; packages/rules-ch, capital/ has the engine), for the tax year 2026.
//
// LCdir art. 42 (ne-na-law-lcdir p. 30; the guide p. 50): taxed apart, a full year's tax at a quarter
// of the rate of the income scale, the rate of the base tax never under 2.5 %, without the general
// and social deductions and without any further reduction of the rate; the rebate per child isn't
// applied either (art. 40c al. 4, p. 29). The lump sums of a year are added up, spouses' too, and
// the rate is the one of 52 % of the total (guide p. 50). The canton and the commune levy their
// coefficient of it, as on the income (art. 3; ne-2026-tariff-afc-feuille-cantonale p. 17).
//
// The guide names only married people for the 52 %. The scale art. 42 refers to (art. 40bquater
// al. 3) gives it to single parents living with their children too, and so does the federal
// calculator: applied, and said (docs/sources/ne/NOTES.md). A move to another commune in the year:
// art. 271 splits the tax of a year by the days and says nothing of a lump sum: refused.
import {
  capitalKeys,
  chf,
  inEach,
  LUMP_SUM_REFUSED,
  LUMP_SUM_ROUNDING,
  lumpSumBase,
  lumpSumLevy,
  percent,
  round5,
  type Cited,
  type LumpSumLaw,
  type LumpSumWorked,
  type Text,
} from '@taxpresso/rules-ch';
import { communeOf, rateText } from './assess.js';
import type { NeuchatelCantonal } from './canton.js';
import { NOTE } from './explain.js';
import { amountSteps, coefficientRule, familyRate } from './law.js';
import { neParamsFor } from './params.js';
import { inSteps, rateAmount, rateOf, rounded, taxAt } from './tariff.js';
import type { NeTaxResult } from './types.js';

const NB = '\u00a0';
const LAW = 'ne-na-law-lcdir';
const GUIDE = 'ne-2025-guide-instructions-generales-pp';

/** Art. 42: the part of the scale's rate (1 over this), and the least rate, in basis points. */
export const NE_LUMP_SUM_RATE: Cited<{ share: number; atLeastBp: number }> = {
  value: { share: 4, atLeastBp: 250 },
  source: `${LAW} art. 42 (p. 30); ${GUIDE} p. 50`,
};

export const NE_LUMP_SUM: LumpSumLaw<NeuchatelCantonal, NeTaxResult> = {
  line: () => 'IC-3',
  form: { term: 'Prestations en capital', source: `${GUIDE} p. 14 and 50` },
  terms: {
    tax: 'impôt cantonal et communal',
    cantonal: 'impôt cantonal',
    communal: 'impôt communal',
  },
  together: 'couple',
  source: `${LAW} art. 42 (p. 30)`,
  within: { refused: LUMP_SUM_REFUSED.openCommune },
  answers: ['children'],
  tax({ taxYear, input, icc, couple, amount }): LumpSumWorked {
    const P = neParamsFor(taxYear);
    const C = communeOf(P.taxYear, input.commune);
    const scale = P.incomeScale.value;
    const taxed = inSteps(scale, amount.amount) * 100;
    const at = rateAmount(scale, amount.amount, icc.family);
    const full = rateOf(scale, amount.amount, icc.family);
    const { share, atLeastBp } = NE_LUMP_SUM_RATE.value;
    const quarter = { num: full.num, den: full.den * BigInt(share) };
    const least = { num: BigInt(atLeastBp), den: 10_000n };
    const floor = quarter.num * least.den < least.num * quarter.den;
    const simple = taxAt(scale, floor ? least : quarter, amount.amount);
    const base = lumpSumBase({
      from: amount,
      amount: simple,
      how: inEach((l) => {
        const scaleRate = rateText(rounded(full), l);
        const min = percent(atLeastBp, l);
        const q = rateText(rounded(quarter), l);
        const split = icc.family
          ? {
              en: ` at 52 % of ${chf(taxed)}, ${chf(at)}`,
              fr: ` à 52${NB}% de ${chf(taxed)}, ${chf(at)}`,
              de: ` bei 52 % von ${chf(taxed)}, ${chf(at)}`,
              it: ` al 52 % di ${chf(taxed)}, ${chf(at)}`,
            }[l]
          : {
              en: ` at ${chf(taxed)}`,
              fr: ` à ${chf(taxed)}`,
              de: ` bei ${chf(taxed)}`,
              it: ` a ${chf(taxed)}`,
            }[l];
        return {
          en: `The income scale’s rate${split}: ${scaleRate}. A quarter of it, ${q}${floor ? `, but never under ${min}` : ''}, on ${chf(taxed)}, to 5 centimes: ${chf(simple)}.`,
          fr: `Le taux du barème du revenu${split}${NB}: ${scaleRate}. Un quart, ${q}${floor ? `, mais jamais moins de ${min}` : ''}, sur ${chf(taxed)}, à 5 centimes près${NB}: ${chf(simple)}.`,
          de: `Der Satz des Einkommenstarifs${split}: ${scaleRate}. Ein Viertel davon, ${q}${floor ? `, aber nie unter ${min}` : ''}, auf ${chf(taxed)}, auf 5 Rappen: ${chf(simple)}.`,
          it: `L’aliquota della scala del reddito${split}: ${scaleRate}. Un quarto, ${q}${floor ? `, ma mai meno del ${min}` : ''}, su ${chf(taxed)}, ai 5 centesimi: ${chf(simple)}.`,
        }[l];
      }),
      sources: [
        NE_LUMP_SUM_RATE.source,
        P.incomeScale.source,
        amountSteps().source,
        ...(icc.family ? [familyRate().source] : []),
      ],
      term: 'impôt de base',
    });
    const levy = (
      of: 'cantonal' | 'communal',
      bp: number,
      what: Text,
      sources: readonly string[],
    ) =>
      lumpSumLevy({
        of,
        base: base.line,
        amount: round5(simple * bp, 10_000),
        rate: (l) => percent(bp, l),
        what,
        rounding: LUMP_SUM_ROUNDING.five,
        sources,
        term: NE_LUMP_SUM.terms[of]!,
      });
    return {
      steps: [base],
      levies: [
        levy(
          'cantonal',
          P.coefficient.value,
          inEach(() => `coefficient cantonal ${taxYear}`),
          [
            P.coefficient.source,
            coefficientRule().source,
            'ne-2026-tariff-afc-feuille-cantonale p. 17',
          ],
        ),
        levy(
          'communal',
          C.rate,
          inEach(() => `coefficient communal, ${C.name}`),
          [P.communes.source, coefficientRule().source],
        ),
      ],
      unverified: [NOTE.rounding, ...(icc.family && !couple ? [NOTE.lumpSumSingleParent] : [])],
    };
  },
};

/** The lump sums' ledger keys, with the return's terms. */
export const NE_LUMP_SUM_KEYS = capitalKeys({
  official: 'Prestations en capital',
  source: `${GUIDE} p. 14 and 50`,
});
