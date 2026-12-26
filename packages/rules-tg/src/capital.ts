// The tax on lump sums from the 2nd pillar and pillar 3a in Thurgau (Kapitalleistungen aus Vorsorge;
// packages/rules-ch, capital/ has the engine), for the tax year 2026.
//
// StG § 39 (p. 23) and StP 39 Nr. 2: taxed apart, a full year's tax, without the social deductions.
// The einfache Steuer is one rate: 2.0 % for spouses in ungetrennter Ehe (§ 39 Abs. 2) and, in the tax
// office's practice, for single people under the conditions of the Vollsplitting (§ 37 Abs. 2), 2.4 %
// for everyone else. All the lump sums of the year count together, both spouses' too, and
// the canton, the commune and the churches levy their multipliers on it. The commune where you lived
// when it fell due taxes it (§ 11 Abs. 3; StP 39 Nr. 1 ch. 5).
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
import type { ThurgauCantonal } from './canton.js';
import { churchRule } from './law.js';
import { tgParamsFor } from './params.js';
import type { TgTaxResult } from './types.js';

const NB = '\u00a0';
const LAW = 'tg-na-law-steuergesetz';
const PRACTICE = 'tg-na-stp-39-2-kapitalleistungen-berechnung';

/** § 39 Abs. 2: the einfache Steuer in hundredths of a percent. */
export const TG_LUMP_SUM_RATE: Cited<{ family: number; other: number }> = {
  value: { family: 200, other: 240 },
  source: `${LAW} § 39 (p. 23); ${PRACTICE}`,
};

export const TG_LUMP_SUM: LumpSumLaw<ThurgauCantonal, TgTaxResult> = {
  line: () => 'kapitalleistungen',
  form: { term: 'Kapitalleistungen aus Vorsorge', source: 'tg-na-stp-39-1-kapitalleistungen' },
  terms: {
    tax: 'Staats- und Gemeindesteuern',
    cantonal: 'Staatssteuer',
    communal: 'Gemeindesteuer',
    church: 'Kirchensteuer',
  },
  together: 'couple',
  source: `${LAW} § 39 (p. 23); ${PRACTICE}`,
  within: { refused: LUMP_SUM_REFUSED.dueCommune('StG § 11 Abs. 3') },
  answers: ['children', 'sharedCare', 'church'],
  tax({ taxYear, input, icc, amount }): LumpSumWorked {
    const P = tgParamsFor(taxYear);
    const C = communeOf(P.taxYear, input.commune as number);
    const rate = icc.splitting ? TG_LUMP_SUM_RATE.value.family : TG_LUMP_SUM_RATE.value.other;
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
      sources: [TG_LUMP_SUM_RATE.source],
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
        term: TG_LUMP_SUM.terms[of]!,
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
            [P.communes.source, churchRule.source],
            s.share,
          ),
        ),
      ],
    };
  },
};

/** The lump sums' ledger keys, with the official terms. */
export const TG_LUMP_SUM_KEYS = capitalKeys({
  official: 'Kapitalleistungen aus Vorsorge',
  source: 'tg-na-stp-39-1-kapitalleistungen',
});
