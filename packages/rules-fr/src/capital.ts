// The tax on lump sums from the 2nd pillar and pillar 3a in Fribourg (prestations en capital
// provenant de la prévoyance; packages/rules-ch, capital/ has the engine), for the tax year 2026.
//
// LICD art. 39 (fr-2025-law-licd-consolidee p. 29 and 30): taxed apart, a full year's tax, without
// the social deductions of art. 36: 1 % of the first CHF 50,000, 2, 3 and 4 % of the next three
// slices of 50,000 and 5 % of the rest. CHF 10,000 come off first for spouses who live together and
// for people who live with children they support (al. 2bis). The lump sums of a calendar year are
// added up, spouses' too, and a net total under CHF 10,000 is free (al. 4; guide p. 40). These rates
// are fixed: the canton's yearly coefficient isn't applied (art. 2 al. 2, p. 1). The communes and the
// parishes levy their coefficient of the cantonal tax (guide p. 40).
//
// The net total is counted in whole CHF 100, like any income (art. 37 al. 4, p. 28), as the federal
// calculator does. That calculator also frees a net total of exactly CHF 10,000; the law frees what
// is under it (docs/sources/fr/NOTES.md). LICo art. 9 al. 2 shares the yearly taxes on income and
// wealth between two communes of one year, and says nothing of this one: refused.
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
  round5,
  roundCentime,
  type Cited,
  type LumpSumLaw,
  type LumpSumTariff,
  type LumpSumWorked,
  type Text,
} from '@taxpresso/rules-ch';
import { communeOf } from './assess.js';
import type { FribourgCantonal } from './canton.js';
import { parishOf } from './communes.js';
import { NOTE } from './explain.js';
import { communalTax, amountSteps } from './law.js';
import { frParamsFor } from './params.js';
import type { FrTaxResult } from './types.js';

const NB = '\u00a0';
const LAW = 'fr-2025-law-licd-consolidee';
const GUIDE = 'fr-2025-guide-instructions-generales p. 40 (X.I, Prestations en capital)';

/** Art. 39 al. 2: the cantonal tax. */
export const FR_LUMP_SUM_TARIFF: Cited<LumpSumTariff> = {
  value: {
    steps: [
      [50_000, 100],
      [50_000, 200],
      [50_000, 300],
      [50_000, 400],
    ],
    above: 500,
  },
  source: `${LAW} art. 39 al. 2 (p. 29), art. 2 al. 2 (p. 1); ${GUIDE}`,
};

/** Art. 39 al. 2bis and 4, in centimes: the family's deduction, and under which net total no tax. */
export const FR_LUMP_SUM_LIMITS: Cited<{ family: number; free: number }> = {
  value: { family: 10_000_00, free: 10_000_00 },
  source: `${LAW} art. 39 al. 2bis and 4 (p. 30); ${GUIDE}`,
};

export const FR_LUMP_SUM: LumpSumLaw<FribourgCantonal, FrTaxResult> = {
  line: () => 'DP-E',
  form: { term: 'Prestations en capital', source: GUIDE },
  terms: {
    tax: 'impôt cantonal et communal',
    cantonal: 'impôt cantonal',
    communal: 'impôt communal',
    church: 'impôt ecclésiastique',
  },
  together: 'couple',
  source: `${LAW} art. 39 (p. 29 and 30)`,
  within: { refused: LUMP_SUM_REFUSED.openCommune },
  answers: ['church', 'children'],
  tax({ taxYear, input, icc, couple, amount }): LumpSumWorked {
    const P = frParamsFor(taxYear);
    const C = communeOf(P.taxYear, input.commune);
    const { family, free } = FR_LUMP_SUM_LIMITS.value;
    const deducted = icc.family ? Math.min(family, amount.amount) : 0;
    const net = amount.amount - deducted;
    const unit = amountSteps().value.income;
    const taxed = net < free ? 0 : Math.floor(net / unit) * unit;
    const { numerator, how } = lumpSumTariff(FR_LUMP_SUM_TARIFF.value, taxed);
    const cantonal = roundCentime(numerator, 10_000);
    const off = (l: 'en' | 'fr' | 'de' | 'it') =>
      deducted === 0
        ? ''
        : {
            en: `${chf(amount.amount)} less ${chf(deducted)} for a couple or a parent with children: ${chf(net)}. `,
            fr: `${chf(amount.amount)} moins ${chf(deducted)} pour un couple ou un parent avec enfants${NB}: ${chf(net)}. `,
            de: `${chf(amount.amount)} minus ${chf(deducted)} für ein Paar oder einen Elternteil mit Kindern: ${chf(net)}. `,
            it: `${chf(amount.amount)} meno ${chf(deducted)} per una coppia o un genitore con figli: ${chf(net)}. `,
          }[l];
    const base = lumpSumBase({
      from: amount,
      amount: cantonal,
      how: inEach((l) =>
        taxed === 0
          ? {
              en: `${off(l)}Under ${chf(free)} a year: no tax.`,
              fr: `${off(l)}Moins de ${chf(free)} par an${NB}: aucun impôt.`,
              de: `${off(l)}Unter ${chf(free)} im Jahr: keine Steuer.`,
              it: `${off(l)}Meno di ${chf(free)} l’anno: nessuna imposta.`,
            }[l]
          : {
              en: `${off(l)}In whole CHF 100: ${how.en} = ${chf(cantonal)}.`,
              fr: `${off(l)}Par CHF 100 entiers${NB}: ${how.fr} = ${chf(cantonal)}.`,
              de: `${off(l)}In ganzen CHF 100: ${how.de} = ${chf(cantonal)}.`,
              it: `${off(l)}In CHF 100 interi: ${how.it} = ${chf(cantonal)}.`,
            }[l],
      ),
      sources: [
        FR_LUMP_SUM_TARIFF.source,
        FR_LUMP_SUM_LIMITS.source,
        ...(taxed === 0 ? [] : [amountSteps().source]),
      ],
      term: 'impôt cantonal de base',
    });
    const levy = (
      of: 'cantonal' | 'communal' | 'church',
      bp: number,
      what: Text,
      sources: readonly string[],
    ) =>
      lumpSumLevy({
        of,
        base: base.line,
        amount: round5(cantonal * bp, 10_000),
        rate: (l) => percent(bp, l),
        what,
        rounding: LUMP_SUM_ROUNDING.five,
        sources,
        term: FR_LUMP_SUM.terms[of]!,
      });
    const levies = [
      levy(
        'cantonal',
        10_000,
        {
          en: 'the rates are fixed, without the canton’s yearly coefficient',
          fr: 'les taux sont fixes, sans le coefficient annuel du canton',
          de: 'die Sätze sind fest, ohne den jährlichen Steuerfuss des Kantons',
          it: 'le aliquote sono fisse, senza il coefficiente annuale del cantone',
        },
        [FR_LUMP_SUM_TARIFF.source],
      ),
      levy(
        'communal',
        C.rate,
        inEach(() => `coefficient, ${C.name}`),
        [P.communes.source, communalTax().source, GUIDE],
      ),
    ];
    // The church tax as on the income: only when both spouses are in the same church.
    const church = input.cantonal?.church;
    const members = [church?.p1 ?? 'none', ...(couple ? [church?.p2 ?? 'none'] : [])];
    const [one, ...others] = [...new Set(members)];
    if (others.length > 0) return { steps: [base], levies, notCounted: [NOTE.churchMixed] };
    if (one && one !== 'none') {
      const parish = parishOf(C, one, church?.parish);
      if (parish === 'parish') return { steps: [base], levies, notCounted: [NOTE.parish] };
      levies.push(
        levy(
          'church',
          parish.income,
          {
            en: `coefficient, parish of ${parish.name}`,
            fr: `coefficient, paroisse ${parish.name}`,
            de: `Koeffizient, Pfarrei bzw. Kirchgemeinde ${parish.name}`,
            it: `coefficiente, parrocchia di ${parish.name}`,
          },
          [P.communes.source, communalTax().source, GUIDE],
        ),
      );
    }
    return { steps: [base], levies };
  },
};

/** The lump sums' ledger keys, with the return's terms. */
export const FR_LUMP_SUM_KEYS = capitalKeys({
  official: 'Prestations en capital (E)',
  source: GUIDE,
});
