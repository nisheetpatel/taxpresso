// The tax on lump sums from the 2nd pillar and pillar 3a in Vaud (prestations en capital provenant
// de la prévoyance; packages/rules-ch, capital/ has the engine), for the tax year 2026.
//
// LI art. 49 (vd-2026-law-li p. 28): taxed apart at a fifth of the rates of the income scale (art.
// 47), without the deductions of art. 37 al. 1 let. k, 39, 40 and 42; spouses' lump sums are added
// up, at the quotient of spouses without children, 1.8 (al. 4, art. 43). The canton's coefficient
// applies (vd-2026-law-impot-annuel art. 2 names art. 49), the 2026 reduction of the income tax
// doesn't (vd-2026-law-lripp art. 4 al. 2). The commune where you lived when it was paid taxes it
// (vd-na-law-licom art. 15 al. 1, p. 7).
//
// Al. 4 gives spouses a quotient and says nothing of a single parent's 1.3. The federal calculator
// divides by 1.3; the guide says no more than the law (vd-2025-guide p. 55). Not computed
// (docs/sources/vd/NOTES.md).
import {
  capitalKeys,
  chf,
  decimals,
  inEach,
  LUMP_SUM_REFUSED,
  LUMP_SUM_ROUNDING,
  lumpSumBase,
  lumpSumLevy,
  percent,
  round5,
  roundTo,
  text as t,
  type Cited,
  type LumpSumLaw,
  type LumpSumWorked,
  type Text,
} from '@taxpresso/rules-ch';
import { communeOf, partsText } from './assess.js';
import type { VaudCantonal } from './canton.js';
import { communeRate } from './communes.js';
import { NOTE } from './explain.js';
import { amountSteps, communalTax } from './law.js';
import { vdParamsFor } from './params.js';
import { atRate, rateDeterminingIncome, ratePpm } from './rules.js';
import { scaleTax } from './tariff.js';
import type { VdTaxResult } from './types.js';

const NB = '\u00a0';
const LAW = 'vd-2026-law-li';
const FORM = 'vd-2025-form-21010 p. 1 (form page 4, 2)';

/** Art. 49 al. 2 and 4: a fifth of the scale's rates; spouses at 1.8 parts (hundredths). */
export const VD_LUMP_SUM_RATE: Cited<{ share: number; spousesParts: number }> = {
  value: { share: 5, spousesParts: 180 },
  source: `${LAW} art. 49 al. 2 and 4 (p. 28), art. 43 al. 2 let. b (p. 26)`,
};

/** A single parent: the law and the guide don't say whether their quotient of 1.3 counts. */
export const VD_LUMP_SUM_SINGLE_PARENT: Text = t(
  'Cantonal and communal tax on pension capital not computed: for a lump sum, the law gives a married couple a quotient (1.8 parts) and doesn’t say whether a single parent’s 1.3 parts count (LI art. 49 al. 4). Your tax office (office d’impôt) can tell you.',
  `Impôt cantonal et communal sur les prestations en capital non calculé${NB}: pour un capital, la loi accorde un quotient aux époux (1,8 part) et ne dit pas si la part de 1,3 d’un parent seul compte (LI art. 49 al. 4). Votre office d’impôt peut vous le dire.`,
  'Kantons- und Gemeindesteuer auf Kapitalleistungen nicht berechnet: Für eine Kapitalleistung gibt das Gesetz Ehepaaren einen Quotienten (1.8 Teile) und sagt nicht, ob die 1.3 Teile von Alleinerziehenden zählen (LI art. 49 al. 4). Dein Steueramt (office d’impôt) kann es dir sagen.',
  'Imposta cantonale e comunale sulle prestazioni in capitale non calcolata: per un capitale la legge concede un quoziente ai coniugi (1,8 parti) e non dice se contano le 1,3 parti di un genitore solo (LI art. 49 al. 4). Il tuo ufficio d’imposta (office d’impôt) può dirtelo.',
);

/** A rate in millionths of a percent, as a percentage with six decimals, the zeros dropped. */
const rateText = (ppm: number, lang: 'en' | 'fr' | 'de' | 'it') =>
  `${decimals(String(ppm / 1_000_000), lang)}${NB}%`;

export const VD_LUMP_SUM: LumpSumLaw<VaudCantonal, VdTaxResult> = {
  line: () => 'p4-capital',
  form: { term: 'Prestations en capital provenant de la prévoyance', source: FORM },
  terms: {
    tax: 'impôt cantonal et communal',
    cantonal: 'impôt cantonal',
    communal: 'impôt communal',
  },
  together: 'couple',
  source: `${LAW} art. 49 (p. 28)`,
  within: { refused: LUMP_SUM_REFUSED.dueCommune('LICom art. 15 al. 1') },
  answers: ['communePart', 'ownHousehold', 'mainUpkeep'],
  // Only the housing deduction rests on it (660).
  settled: { rent: { value: 0 } },
  tax({ taxYear, input, icc, couple, amount }): LumpSumWorked | { unsupported: Text[] } {
    if (!couple && icc.parts !== 100) return { unsupported: [VD_LUMP_SUM_SINGLE_PARENT] };
    const P = vdParamsFor(taxYear);
    const C = communeOf(P.taxYear, input.commune as string);
    const part = communeRate(C, input.cantonal?.communePart);
    if (part === 'part') return { unsupported: [NOTE.communePart] };
    const unit = amountSteps(P.taxYear).value.income;
    const taxed = Math.floor(amount.amount / unit) * unit;
    const { share, spousesParts } = VD_LUMP_SUM_RATE.value;
    const parts = couple ? spousesParts : 100;
    const at = parts === 100 ? taxed : rateDeterminingIncome(taxed, parts);
    const scale = scaleTax(P.incomeScale.value, at);
    // The rate as for the income: to six decimals of a percent, before its fifth.
    const ppm = at > 0 ? ratePpm(scale, at) : 0;
    const f = atRate(taxed, ppm);
    const simple = parts === 100 ? roundTo(scale, share, 5) : roundTo(f.num, f.den * share, 5);
    const base = lumpSumBase({
      from: amount,
      amount: simple,
      how: couple
        ? inEach(
            (l) =>
              ({
                en: `The income scale (LI art. 47) at ${chf(taxed)} divided by ${partsText(parts, l)} parts, ${chf(at)}: ${rateText(ppm, l)}. A fifth of that rate on ${chf(taxed)}, to 5 centimes: ${chf(simple)}.`,
                fr: `Le barème du revenu (LI art. 47) à ${chf(taxed)} divisé par ${partsText(parts, l)} part, ${chf(at)}${NB}: ${rateText(ppm, l)}. Un cinquième de ce taux sur ${chf(taxed)}, à 5 centimes près${NB}: ${chf(simple)}.`,
                de: `Der Einkommenstarif (LI art. 47) bei ${chf(taxed)} geteilt durch ${partsText(parts, l)} Teile, ${chf(at)}: ${rateText(ppm, l)}. Ein Fünftel dieses Satzes auf ${chf(taxed)}, auf 5 Rappen: ${chf(simple)}.`,
                it: `La scala del reddito (LI art. 47) a ${chf(taxed)} diviso per ${partsText(parts, l)} parti, ${chf(at)}: ${rateText(ppm, l)}. Un quinto di questa aliquota su ${chf(taxed)}, ai 5 centesimi: ${chf(simple)}.`,
              })[l],
          )
        : t(
            `The income scale (LI art. 47) at ${chf(taxed)}: ${chf(scale)}. A fifth of it, to 5 centimes: ${chf(simple)}.`,
            `Le barème du revenu (LI art. 47) à ${chf(taxed)}${NB}: ${chf(scale)}. Un cinquième, à 5 centimes près${NB}: ${chf(simple)}.`,
            `Der Einkommenstarif (LI art. 47) bei ${chf(taxed)}: ${chf(scale)}. Ein Fünftel davon, auf 5 Rappen: ${chf(simple)}.`,
            `La scala del reddito (LI art. 47) a ${chf(taxed)}: ${chf(scale)}. Un quinto, ai 5 centesimi: ${chf(simple)}.`,
          ),
      sources: [VD_LUMP_SUM_RATE.source, P.incomeScale.source, amountSteps(P.taxYear).source],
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
        term: VD_LUMP_SUM.terms[of]!,
      });
    const where = part.fraction ? `${C.name}, ${part.fraction.name}` : C.name;
    return {
      steps: [base],
      levies: [
        levy(
          'cantonal',
          P.cantonalCoefficient.value,
          inEach(() => `coefficient cantonal ${taxYear}`),
          [
            P.cantonalCoefficient.source,
            'vd-2026-law-impot-annuel art. 2 (p. 1)',
            'vd-2026-law-lripp art. 4 al. 2 (p. 2)',
          ],
        ),
        levy(
          'communal',
          part.rate,
          inEach(() => `coefficient communal, ${where}`),
          [P.communes.source, communalTax(P.taxYear).source],
        ),
      ],
    };
  },
};

/** The lump sums' ledger keys, with the return's terms. */
export const VD_LUMP_SUM_KEYS = capitalKeys({
  official: 'Prestations en capital provenant de la prévoyance',
  source: FORM,
});
