// The tax on lump sums from the 2nd pillar and pillar 3a in Bern (Kapitalleistungen aus Vorsorge;
// packages/rules-ch, capital/ has the engine), for the tax year 2026.
//
// StG Art. 44 (be-2026-stg-de p. 34 and 35): taxed apart, without the social deductions, on a tariff
// of its own: one for spouses living together and for people who live with children or people in
// need and mainly bear their upkeep (Abs. 2, the same people as the income tariff of Art. 42 Abs. 1),
// one for everyone else (Abs. 3). Lump sums under CHF 5,300 are free, the lump sums of a year are
// added up (Abs. 4), and what is under CHF 100 isn't counted (Abs. 5). The canton, the commune and
// the church levy their Steueranlagen on it, as on the income (Art. 2 and 3).
//
// Which commune taxes it after a move within the canton isn't in the documents read: refused.
import {
  capitalKeys,
  chf,
  inEach,
  LUMP_SUM_REFUSED,
  LUMP_SUM_ROUNDING,
  lumpSumBase,
  lumpSumLevy,
  lumpSumTariff,
  roundCentime,
  text as t,
  type Cited,
  type LumpSumLaw,
  type LumpSumTariff,
  type LumpSumWorked,
} from '@taxpresso/rules-ch';
import { communeOf, CONFESSION, multiple } from './assess.js';
import type { BernCantonal } from './canton.js';
import { churchRate } from './communes.js';
import { NOTE } from './explain.js';
import { churchRates, multipliers } from './law.js';
import { beParamsFor } from './params.js';
import type { BeTaxResult } from './types.js';

const NB = '\u00a0';
const LAW = 'be-2026-stg-de';
const GUIDE = 'be-2025-wegleitung-np-de p. 117';

/** Art. 44 Abs. 2 and 3. */
export const BE_LUMP_SUM_TARIFF: Record<'married' | 'other', Cited<LumpSumTariff>> = {
  married: {
    value: {
      steps: [
        [55_400, 65],
        [55_400, 90],
        [110_800, 115],
        [110_800, 130],
        [221_500, 150],
        [332_300, 180],
        [553_900, 190],
      ],
      above: 200,
    },
    source: `${LAW} Art. 44 Abs. 2 (p. 34)`,
  },
  other: {
    value: {
      steps: [
        [27_700, 65],
        [27_700, 85],
        [55_400, 110],
        [55_400, 115],
        [110_800, 130],
        [166_200, 160],
        [276_900, 185],
        [553_900, 190],
      ],
      above: 200,
    },
    source: `${LAW} Art. 44 Abs. 3 (p. 34 and 35)`,
  },
};

/** Abs. 4: a year's lump sums under CHF 5,300 are free. Abs. 5: in whole CHF 100. In centimes. */
export const BE_LUMP_SUM_LIMITS: Cited<{ freeBelow: number; unit: number }> = {
  value: { freeBelow: 5_300_00, unit: 100_00 },
  source: `${LAW} Art. 44 Abs. 4 and 5 (p. 35)`,
};

export const BE_LUMP_SUM: LumpSumLaw<BernCantonal, BeTaxResult> = {
  line: () => 'f1-kapitalleistungen',
  form: { term: 'Kapitalleistungen', source: GUIDE },
  terms: {
    tax: 'Kantons- und Gemeindesteuern',
    cantonal: 'Kantonssteuer',
    communal: 'Gemeindesteuer',
    church: 'Kirchensteuer',
  },
  together: 'couple',
  source: `${LAW} Art. 44 (p. 34 and 35)`,
  within: { refused: LUMP_SUM_REFUSED.openCommune },
  answers: ['marriedTariff', 'church'],
  // Only a deduction rests on it (Abzug für Alleinstehende).
  settled: { ownHousehold: false },
  tax({ taxYear, input, icc, couple, amount }): LumpSumWorked {
    const P = beParamsFor(taxYear);
    const C = communeOf(P.taxYear, input.commune as number);
    const { freeBelow, unit } = BE_LUMP_SUM_LIMITS.value;
    const married = icc.tariff === 'married';
    const tariff = BE_LUMP_SUM_TARIFF[married ? 'married' : 'other'];
    const free = amount.amount < freeBelow;
    const taxed = free ? 0 : Math.floor(amount.amount / unit) * unit;
    const { numerator, how } = lumpSumTariff(tariff.value, taxed);
    const simple = roundCentime(numerator, 10_000);
    const base = lumpSumBase({
      from: amount,
      amount: simple,
      how: free
        ? t(
            `Lump sums of less than ${chf(freeBelow)} in a year are free of this tax.`,
            `Les capitaux de moins de ${chf(freeBelow)} dans l’année sont exonérés de cet impôt.`,
            `Kapitalleistungen unter ${chf(freeBelow)} im Jahr sind steuerfrei.`,
            `I capitali inferiori a ${chf(freeBelow)} in un anno sono esenti da questa imposta.`,
          )
        : married
          ? t(
              `On ${chf(taxed)} (in whole CHF 100), the lump-sum tariff for couples and for people living with children they support: ${how.en} = ${chf(simple)}.`,
              `Sur ${chf(taxed)} (par tranches entières de CHF 100), le barème des capitaux pour les couples et les personnes qui vivent avec des enfants à charge${NB}: ${how.fr} = ${chf(simple)}.`,
              `Auf ${chf(taxed)} (in ganzen CHF 100), der Vorsorgetarif für Ehepaare und für Personen, die mit Kindern leben, für die sie aufkommen: ${how.de} = ${chf(simple)}.`,
              `Su ${chf(taxed)} (in CHF 100 interi), la tariffa dei capitali per le coppie e per chi vive con figli a carico: ${how.it} = ${chf(simple)}.`,
            )
          : t(
              `On ${chf(taxed)} (in whole CHF 100), the lump-sum tariff for people on their own: ${how.en} = ${chf(simple)}.`,
              `Sur ${chf(taxed)} (par tranches entières de CHF 100), le barème des capitaux pour les personnes seules${NB}: ${how.fr} = ${chf(simple)}.`,
              `Auf ${chf(taxed)} (in ganzen CHF 100), der Vorsorgetarif für die übrigen Steuerpflichtigen: ${how.de} = ${chf(simple)}.`,
              `Su ${chf(taxed)} (in CHF 100 interi), la tariffa dei capitali per le persone sole: ${how.it} = ${chf(simple)}.`,
            ),
      sources: [tariff.source, BE_LUMP_SUM_LIMITS.source],
      term: 'einfache Steuer',
    });
    const levy = (
      of: 'cantonal' | 'communal' | 'church',
      rate: number,
      what: ReturnType<typeof t>,
      sources: readonly string[],
    ) =>
      lumpSumLevy({
        of,
        base: base.line,
        amount: roundCentime(simple * rate, 10_000),
        rate: () => multiple(rate),
        what,
        rounding: LUMP_SUM_ROUNDING.centime,
        sources,
        term: BE_LUMP_SUM.terms[of]!,
      });
    const levies = [
      levy(
        'cantonal',
        P.cantonalRate.value,
        inEach(() => `Steueranlage ${taxYear}`),
        [P.cantonalRate.source, multipliers(P.taxYear).source],
      ),
      levy(
        'communal',
        C.rate,
        inEach(() => `Steueranlage ${C.name}`),
        [P.communes.source, multipliers(P.taxYear).source],
      ),
    ];
    // The church tax as on the income: only when everyone is in the same church (NOTE.churchMixed).
    const church = input.cantonal?.church;
    const members = [church?.p1 ?? 'none', ...(couple ? [church?.p2 ?? 'none'] : [])];
    const [one, ...others] = [...new Set(members)];
    if (others.length > 0) return { steps: [base], levies, notCounted: [NOTE.churchMixed] };
    if (one && one !== 'none') {
      const rate = churchRate(C, one, church?.part);
      if (rate === 'part') return { steps: [base], levies, notCounted: [NOTE.part] };
      if (rate === 'conflict') return { steps: [base], levies, notCounted: [NOTE.churchConflict] };
      levies.push(
        levy(
          'church',
          rate,
          inEach((l) => `Kirchensteuersatz, ${CONFESSION[one][l]}`),
          [P.communes.source, churchRates(P.taxYear).source],
        ),
      );
    }
    return { steps: [base], levies };
  },
};

/** The lump sums' ledger keys, with the return's terms. */
export const BE_LUMP_SUM_KEYS = capitalKeys({
  official: 'Kapitalleistungen (2. Säule, Säule 3a)',
  source: GUIDE,
});
