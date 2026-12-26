// How a Neuchâtel result reads (packages/rules-ch, view.ts): the cantonal and communal tax (impôt
// direct cantonal et communal: the base tax on income and wealth, which the canton's coefficient and
// the commune's multiply, less the rebate per child) and the federal tax the tax office derives
// from the return, with the official French terms of the Neuchâtel return. The extension's generic
// views (compute_tax, the estimate card, the final check, the plans) read it; nothing is computed
// here.
import {
  chf,
  lumpSumView,
  type ResultView,
  type Text,
  type ViewLine,
  type ViewRow,
} from '@taxpresso/rules-ch';
import { pc } from './assess.js';
import { NE_LUMP_SUM } from './capital.js';
import { allLines } from './compute.js';
import type { NeTaxResult } from './types.js';

const LABEL = {
  icc: {
    en: 'Cantonal and communal tax (impôt direct cantonal et communal)',
    fr: 'Impôt direct cantonal et communal',
    it: 'Imposta cantonale e comunale (impôt direct cantonal et communal)',
    de: 'Kantons- und Gemeindesteuern (impôt direct cantonal et communal)',
  },
  ifd: {
    en: 'Federal direct tax (impôt fédéral direct)',
    fr: 'Impôt fédéral direct',
    it: 'Imposta federale diretta (impôt fédéral direct)',
    de: 'Direkte Bundessteuer (impôt fédéral direct)',
  },
  cantonalIncome: {
    en: 'Cantonal tax on income (impôt cantonal sur le revenu)',
    fr: 'Impôt cantonal sur le revenu',
    it: 'Imposta cantonale sul reddito (impôt cantonal sur le revenu)',
    de: 'Kantonssteuer auf dem Einkommen (impôt cantonal sur le revenu)',
  },
  communalIncome: {
    en: 'Communal tax on income (impôt communal sur le revenu)',
    fr: 'Impôt communal sur le revenu',
    it: 'Imposta comunale sul reddito (impôt communal sur le revenu)',
    de: 'Gemeindesteuer auf dem Einkommen (impôt communal sur le revenu)',
  },
  cantonalWealth: {
    en: 'Cantonal tax on wealth (impôt cantonal sur la fortune)',
    fr: 'Impôt cantonal sur la fortune',
    it: 'Imposta cantonale sulla sostanza (impôt cantonal sur la fortune)',
    de: 'Kantonssteuer auf dem Vermögen (impôt cantonal sur la fortune)',
  },
  communalWealth: {
    en: 'Communal tax on wealth (impôt communal sur la fortune)',
    fr: 'Impôt communal sur la fortune',
    it: 'Imposta comunale sulla sostanza (impôt communal sur la fortune)',
    de: 'Gemeindesteuer auf dem Vermögen (impôt communal sur la fortune)',
  },
} satisfies Record<string, Text>;

/** Every computed line with a stable id, for the explanation tree. */
function lines(r: NeTaxResult): ViewLine[] {
  const out: ViewLine[] = [];
  const i = r.icc;
  if (i) {
    const x = i.taxes;
    out.push(
      { id: 'icc.grossIncome', line: i.grossIncome },
      { id: 'icc.netIncome', line: i.netIncome },
      { id: 'icc.incomeAfterCosts', line: i.incomeAfterCosts },
      { id: 'icc.taxableIncome', line: i.taxableIncome },
      { id: 'icc.rateIncome', line: i.rateIncome },
      { id: 'icc.wealth.grossWealth', line: i.wealth.grossWealth },
      { id: 'icc.wealth.netWealth', line: i.wealth.netWealth },
      { id: 'icc.wealth.taxableWealth', line: i.wealth.taxableWealth },
      { id: 'icc.incomeBase', line: x.incomeBase },
      ...(x.rebate.amount
        ? [
            { id: 'icc.cantonalBeforeRebate', line: x.cantonalBeforeRebate },
            { id: 'icc.rebate', line: x.rebate },
          ]
        : []),
      { id: 'icc.cantonalIncome', line: x.cantonalIncome },
      { id: 'icc.communalIncome', line: x.communalIncome },
      { id: 'icc.wealthBase', line: x.wealthBase },
      { id: 'icc.cantonalWealth', line: x.cantonalWealth },
      { id: 'icc.communalWealth', line: x.communalWealth },
      { id: 'icc.total', line: x.total },
    );
  }
  const d = r.ifd;
  if (d) {
    out.push(
      { id: 'ifd.grossIncome', line: d.grossIncome },
      { id: 'ifd.incomeAfterDeductions', line: d.incomeAfterDeductions },
      { id: 'ifd.netIncome', line: d.netIncome },
      { id: 'ifd.taxableIncome', line: d.taxableIncome },
      { id: 'ifd.scaleIncome', line: d.scaleIncome },
      { id: 'ifd.scaleTax', line: d.scaleTax },
      { id: 'ifd.childReduction', line: d.childReduction },
      { id: 'ifd.tax', line: d.tax },
    );
  }
  return out;
}

const own: ResultView<NeTaxResult> = {
  canton: 'NE',
  preview: true,
  where: (r) =>
    `canton of Neuchâtel, commune ${r.commune.name} (BFS ${r.commune.bfs}; communal coefficient ${pc(r.commune.rate, 'en')} of the base tax)`,
  german: true,
  previewNote: 'The rules Neuchâtel’s documents don’t spell out are listed below.',
  cantonal(icc) {
    const x = icc.taxes;
    const rebate = x.rebate.amount
      ? ` (after the rebate for children, rabais d’impôt, ${chf(-x.rebate.amount)})`
      : '';
    return [
      `Cantonal and communal tax (impôt direct cantonal et communal): ${chf(x.total.amount)} = on income, cantonal tax (impôt cantonal) ${chf(x.cantonalIncome.amount)}${rebate} + communal tax (impôt communal) ${chf(x.communalIncome.amount)}; on wealth, cantonal ${chf(x.cantonalWealth.amount)} + communal ${chf(x.communalWealth.amount)}. Each is a percentage of the base tax (impôt de base) ${chf(x.incomeBase.amount)} on income, ${chf(x.wealthBase.amount)} on wealth.`,
      `Taxable income (revenu imposable, 11) ${chf(icc.taxableIncome.amount)}, ${icc.family ? 'at the rate of 52 % of the income (married couples and single parents)' : 'at the rate of the whole income'}; taxable wealth (fortune imposable, 11) ${chf(icc.wealth.taxableWealth.amount)}.`,
      'No church tax: the churches’ contribution (contribution ecclésiastique) is voluntary in Neuchâtel.',
    ];
  },
  federal: {
    name: 'Federal direct tax (impôt fédéral direct)',
    from: ', as the tax office derives it from the return (the guide, page 12)',
  },
  mainItems: 'Main items of the return',
  term: (i) => i.label.fr,
  structured: (icc) => ({
    total: icc.taxes.total.amount,
    cantonalIncome: icc.taxes.cantonalIncome.amount,
    communalIncome: icc.taxes.communalIncome.amount,
    cantonalWealth: icc.taxes.cantonalWealth.amount,
    communalWealth: icc.taxes.communalWealth.amount,
    childRebate: -icc.taxes.rebate.amount || 0,
    incomeBaseTax: icc.taxes.incomeBase.amount,
    wealthBaseTax: icc.taxes.wealthBase.amount,
    taxableIncome: icc.taxableIncome.amount,
    rateIncome: icc.rateIncome.amount,
    taxableWealth: icc.wealth.taxableWealth.amount,
  }),
  ifdCode: 'IFD',
  detailNote: ' (IFD: the federal tax, on the lines of the return)',
  lines,
  detailLines:
    /rateIncome|incomeBase|cantonalIncome|communalIncome|wealthBase|cantonalWealth|communalWealth|rebate|icc\.total|incomeAfterDeductions|scaleTax|childReduction|ifd\.tax$/,
  wealthItems: (icc) => icc.wealth.items,
  rows(r) {
    const out: ViewRow[] = [];
    if (r.icc) out.push({ id: 'icc', label: LABEL.icc, line: r.icc.taxes.total });
    if (r.ifd) out.push({ id: 'ifd', label: LABEL.ifd, line: r.ifd.tax });
    return out;
  },
  parts(r) {
    const x = r.icc?.taxes;
    if (!x) return [];
    return [
      { id: 'cantonalIncome', label: LABEL.cantonalIncome, line: x.cantonalIncome },
      { id: 'communalIncome', label: LABEL.communalIncome, line: x.communalIncome },
      { id: 'cantonalWealth', label: LABEL.cantonalWealth, line: x.cantonalWealth },
      { id: 'communalWealth', label: LABEL.communalWealth, line: x.communalWealth },
    ];
  },
  allLines,
  // The income tax: the cantonal and communal tax on income (the wealth taxes don't change
  // with a deduction from income), and the federal tax.
  incomeTax(r) {
    if (!r.icc || !r.ifd) return undefined;
    const x = r.icc.taxes;
    const cantonal = x.cantonalIncome.amount + x.communalIncome.amount;
    const federal = r.ifd.tax.amount;
    return {
      cantonalCentimes: cantonal,
      federalCentimes: federal,
      totalCentimes: cantonal + federal,
    };
  },
};

/** With the tax on lump sums from the 2nd pillar and pillar 3a, shown apart. */
export const view: ResultView<NeTaxResult> = lumpSumView(own, NE_LUMP_SUM);
