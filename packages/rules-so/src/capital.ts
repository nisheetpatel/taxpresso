// The tax on lump sums from the 2nd pillar and pillar 3a in Solothurn (Kapitalleistungen aus
// Vorsorge; packages/rules-ch, capital/ has the engine), for the tax year 2026.
//
// StG § 47 (p. 25): a full year's tax apart from the other income, a quarter of the tax § 44 gives
// (the divisor 1.9 included), without the social deductions; every lump sum of the year counts
// together, those of both spouses too (StVO 12 § 7 Abs. 3). The canton, the commune and the church
// levy their Steuerfuss, as on the income (§ 47 Abs. 4).
//
// Between two communes of the canton, the federal harmonisation law holds in the same way (§ 249bis):
// the lump sum goes to the commune where you lived when it fell due. Taxpresso doesn't ask on which
// day that was: refused.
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
  type Cited,
  type LumpSumLaw,
  type LumpSumWorked,
  type Text,
} from '@taxpresso/rules-ch';
import { churchLevy, communeOf } from './assess.js';
import type { SolothurnCantonal } from './canton.js';
import { NOTE } from './explain.js';
import { CHURCH_RULE, DIVISOR_RULE, MULTIPLIERS, TAX_ROUNDING } from './law.js';
import { soParamsFor } from './params.js';
import { round5 } from './rules.js';
import { incomeSimpleTax } from './tariff.js';
import type { SoTaxResult } from './types.js';

const NB = '\u00a0';
const LAW = 'so-2026-law-steuergesetz';

/** § 47 Abs. 2: the share of the tax of § 44, one of so many. */
export const SO_LUMP_SUM_SHARE: Cited<number> = {
  value: 4,
  source: `${LAW} § 47 Abs. 2 (p. 25); so-2026-estv-kapitalleistungen p. 2`,
};

export const SO_LUMP_SUM: LumpSumLaw<SolothurnCantonal, SoTaxResult> = {
  line: () => 'kapital',
  form: { term: 'Kapitalleistungen aus Vorsorge', source: `${LAW} § 30 (p. 15), § 47 (p. 25)` },
  terms: {
    tax: 'Staats- und Gemeindesteuern',
    cantonal: 'Staatssteuer',
    communal: 'Gemeindesteuer',
    church: 'Kirchensteuer',
  },
  together: 'couple',
  source: `${LAW} § 47 (p. 25); so-na-law-steuerverordnung-12-berufliche-vorsorge § 7 Abs. 3 (p. 3)`,
  within: { refused: LUMP_SUM_REFUSED.dueCommune('StG § 249bis') },
  answers: ['mainUpkeep', 'church', 'childAges'],
  tax({ taxYear, input, icc, amount }): LumpSumWorked {
    const P = soParamsFor(taxYear);
    const C = communeOf(P.taxYear, input.commune);
    const share = SO_LUMP_SUM_SHARE.value;
    const full = incomeSimpleTax(P.incomeTariff.value, amount.amount, icc.divisor);
    const simple = roundCentime(full, share);
    const divided = icc.divisor === 19;
    const base = lumpSumBase({
      from: amount,
      amount: simple,
      how: {
        en: `The income tariff${divided ? ' at the rate of the amount divided by 1.9' : ''} on ${chf(amount.amount)}: ${chf(full)}, of which a quarter: ${chf(simple)}.`,
        fr: `Le barème du revenu${divided ? ' au taux du montant divisé par 1,9' : ''} sur ${chf(amount.amount)}${NB}: ${chf(full)}, dont un quart${NB}: ${chf(simple)}.`,
        de: `Der Einkommenstarif${divided ? ' zum Satz des durch 1,9 geteilten Betrags' : ''} auf ${chf(amount.amount)}: ${chf(full)}, davon ein Viertel: ${chf(simple)}.`,
        it: `La tariffa del reddito${divided ? ' all’aliquota dell’importo diviso per 1,9' : ''} su ${chf(amount.amount)}: ${chf(full)}, di cui un quarto: ${chf(simple)}.`,
      },
      sources: [
        SO_LUMP_SUM_SHARE.source,
        P.incomeTariff.source,
        ...(divided ? [DIVISOR_RULE.source] : []),
      ],
      term: 'ganze Staatssteuer',
    });
    const levy = (
      of: 'cantonal' | 'communal' | 'church',
      num: number,
      den: number,
      what: Text,
      sources: readonly string[],
    ) =>
      lumpSumLevy({
        of,
        base: base.line,
        amount: round5(simple * num, 10_000 * den),
        rate: (l) => percent(Math.round(num / den), l),
        what,
        rounding: LUMP_SUM_ROUNDING.five,
        sources: [...sources, MULTIPLIERS.source, TAX_ROUNDING.source],
        term: SO_LUMP_SUM.terms[of]!,
      });
    const levies = [
      levy(
        'cantonal',
        P.cantonalRate.value * 100,
        1,
        inEach(() => 'Steuerfuss Kanton'),
        [P.cantonalRate.source],
      ),
      levy(
        'communal',
        C.rateBp,
        1,
        inEach(() => `Steuerfuss ${C.name}`),
        [P.communes.source],
      ),
    ];
    // The church tax as on the income: the engine shared it between the family's churches there.
    if (icc.church) {
      const { shares, num, den } = churchLevy(C, icc.church);
      if (shares.length) {
        levies.push(
          levy(
            'church',
            num,
            den,
            inEach(() => 'Steuerfuss Kirche'),
            [P.communes.source, CHURCH_RULE.source],
          ),
        );
      }
    }
    return { steps: [base], levies, unverified: [NOTE.rounding] };
  },
};

/** The lump sums' ledger keys, with the law's terms. */
export const SO_LUMP_SUM_KEYS = capitalKeys({
  official: 'Kapitalleistungen aus Vorsorge',
  source: `${LAW} § 30 (p. 15), § 47 (p. 25)`,
});
