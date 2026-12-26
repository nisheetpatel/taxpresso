// The tax on lump sums from the 2nd pillar and pillar 3a in St. Gallen (Kapitalleistungen aus
// Vorsorge; packages/rules-ch, capital/ has the engine), for the tax year 2026.
//
// StG Art. 52 (sg-2026-law-steuergesetz p. 27): taxed apart, a full year's tax, without the general
// or the social deductions. The einfache Steuer is one rate: 2.0 % for spouses taxed together, and
// for people who live with children or people in need and mainly bear their upkeep (Abs. 3, in the
// words of the Vollsplitting, Art. 50 Abs. 4); 2.2 % for everyone else. The canton, the commune and
// the churches levy their multipliers on it. Between communes, the rules between cantons apply (Art.
// 233, p. 90): the commune where you lived when it fell due (ch-na-law-lhid art. 4b al. 1).
import {
  capitalKeys,
  chf,
  inEach,
  LUMP_SUM_REFUSED,
  LUMP_SUM_ROUNDING,
  lumpSumBase,
  lumpSumLevy,
  percent,
  roundCentime,
  text as t,
  type Cited,
  type LumpSumLaw,
  type LumpSumWorked,
  type Text,
} from '@taxpresso/rules-ch';
import { CHURCH_NAME, communeOf, percentOf } from './assess.js';
import type { StGallenCantonal } from './canton.js';
import { churchRule } from './law.js';
import { sgParamsFor } from './params.js';
import type { SgTaxResult } from './types.js';

const NB = '\u00a0';
const LAW = 'sg-2026-law-steuergesetz';
const FORM = 'sg-2025-form-steuererklaerung p. 4 (40 and 41)';

/** Art. 52 Abs. 2 and 3: the einfache Steuer in hundredths of a percent. */
export const SG_LUMP_SUM_RATE: Cited<{ family: number; other: number }> = {
  value: { family: 200, other: 220 },
  source: `${LAW} Art. 52 Abs. 2 and 3 (p. 27)`,
};

export const SG_LUMP_SUM: LumpSumLaw<StGallenCantonal, SgTaxResult> = {
  line: (b) => (b.pillar === 'pillar2' ? '40.2' : '40.1'),
  form: { term: 'Kapitalleistungen aus Vorsorge', source: FORM },
  terms: {
    tax: 'Kantons- und Gemeindesteuern',
    cantonal: 'Kantonssteuer',
    communal: 'Gemeindesteuer',
    church: 'Kirchensteuer',
  },
  together: 'couple',
  source: `${LAW} Art. 52 (p. 27)`,
  within: { refused: LUMP_SUM_REFUSED.dueCommune('StG Art. 233') },
  answers: ['children', 'mainUpkeep', 'church'],
  tax({ taxYear, input, icc, amount }): LumpSumWorked {
    const P = sgParamsFor(taxYear);
    const C = communeOf(P.taxYear, input.commune as string);
    const rate = icc.splitting ? SG_LUMP_SUM_RATE.value.family : SG_LUMP_SUM_RATE.value.other;
    const simple = roundCentime(amount.amount * rate, 10_000);
    const base = lumpSumBase({
      from: amount,
      amount: simple,
      how: icc.splitting
        ? inEach(
            (l) =>
              ({
                en: `${chf(amount.amount)} x ${percent(rate, l)}, the rate for spouses taxed together and for people living with children they support: ${chf(simple)}.`,
                fr: `${chf(amount.amount)} x ${percent(rate, l)}, le taux des époux imposés ensemble et des personnes qui vivent avec des enfants à charge${NB}: ${chf(simple)}.`,
                de: `${chf(amount.amount)} x ${percent(rate, l)}, der Satz für gemeinsam besteuerte Ehegatten und für Personen, die mit Kindern leben, für die sie aufkommen: ${chf(simple)}.`,
                it: `${chf(amount.amount)} x ${percent(rate, l)}, l’aliquota per i coniugi tassati insieme e per chi vive con figli a carico: ${chf(simple)}.`,
              })[l],
          )
        : inEach(
            (l) =>
              ({
                en: `${chf(amount.amount)} x ${percent(rate, l)}, the rate for people on their own: ${chf(simple)}.`,
                fr: `${chf(amount.amount)} x ${percent(rate, l)}, le taux des personnes seules${NB}: ${chf(simple)}.`,
                de: `${chf(amount.amount)} x ${percent(rate, l)}, der Satz für die übrigen Steuerpflichtigen: ${chf(simple)}.`,
                it: `${chf(amount.amount)} x ${percent(rate, l)}, l’aliquota per le persone sole: ${chf(simple)}.`,
              })[l],
          ),
      sources: [SG_LUMP_SUM_RATE.source],
      term: 'einfache Steuer',
    });
    const levy = (
      of: 'cantonal' | 'communal' | 'church',
      bp: number,
      what: Text,
      sources: readonly string[],
      share = 100,
    ) =>
      lumpSumLevy({
        of,
        base: base.line,
        amount: percentOf(simple, bp, share),
        rate: (l) => percent(bp, l),
        what,
        rounding: LUMP_SUM_ROUNDING.five,
        sources,
        term: SG_LUMP_SUM.terms[of]!,
      });
    return {
      steps: [base],
      levies: [
        levy(
          'cantonal',
          P.multiplier.value,
          inEach(() => 'Staatssteuerfuss'),
          [P.multiplier.source],
        ),
        levy(
          'communal',
          C.rate,
          inEach(() => `Steuerfuss ${C.name}`),
          [P.communes.source],
        ),
        // As on the income: each adult's church, half each in a mixed marriage.
        ...icc.taxes.churchShares.map((s) =>
          levy(
            'church',
            s.rate,
            s.share === 100
              ? CHURCH_NAME[s.confession]
              : t(
                  `half of it, ${CHURCH_NAME[s.confession].en}`,
                  `la moitié, ${CHURCH_NAME[s.confession].fr}`,
                  `die Hälfte davon, ${CHURCH_NAME[s.confession].de}`,
                  `la metà, ${CHURCH_NAME[s.confession].it}`,
                ),
            [
              s.confession === 'christ_catholic' ? P.christCatholic.source : P.communes.source,
              churchRule(P.taxYear).source,
            ],
            s.share,
          ),
        ),
      ],
    };
  },
};

/** The lump sums' ledger keys, with the return's terms. */
export const SG_LUMP_SUM_KEYS = capitalKeys({
  official: 'Kapitalleistungen aus Vorsorge (40.)',
  source: FORM,
});
