// How a Jura result reads (packages/rules-ch, view.ts): the State, communal and church tax (impôts
// d'Etat, communal et ecclésiastique: the unit tax on income and wealth, times the State's quotité
// and the commune's; the church's a percentage of the State's) and the federal tax the tax office
// derives from the return, with the official French terms of the Jura return. The extension's
// generic views (compute_tax, the estimate card, the final check, the plans) read it; nothing is
// computed here.
import {
  lumpSumView,
  chf,
  type ResultView,
  type Text,
  type ViewLine,
  type ViewRow,
} from '@taxpresso/rules-ch';
import { JU_LUMP_SUM } from './capital.js';
import { quotite } from './assess.js';
import { allLines } from './compute.js';
import { juParamsFor } from './params.js';
import type { JuTaxResult } from './types.js';

const LABEL = {
  icc: {
    en: 'Cantonal and communal tax (impôts d’Etat et communal)',
    fr: 'Impôts d’Etat et communal',
    it: 'Imposta cantonale e comunale (impôts d’Etat et communal)',
    de: 'Kantons- und Gemeindesteuern (impôts d’Etat et communal)',
  },
  ifd: {
    en: 'Federal direct tax (impôt fédéral direct)',
    fr: 'Impôt fédéral direct',
    it: 'Imposta federale diretta (impôt fédéral direct)',
    de: 'Direkte Bundessteuer (impôt fédéral direct)',
  },
  cantonalIncome: {
    en: 'Cantonal tax on income (impôt d’Etat sur le revenu)',
    fr: 'Impôt d’Etat sur le revenu',
    it: 'Imposta cantonale sul reddito (impôt d’Etat sur le revenu)',
    de: 'Kantonssteuer auf dem Einkommen (impôt d’Etat sur le revenu)',
  },
  communalIncome: {
    en: 'Communal tax on income (impôt communal sur le revenu)',
    fr: 'Impôt communal sur le revenu',
    it: 'Imposta comunale sul reddito (impôt communal sur le revenu)',
    de: 'Gemeindesteuer auf dem Einkommen (impôt communal sur le revenu)',
  },
  cantonalWealth: {
    en: 'Cantonal tax on wealth (impôt d’Etat sur la fortune)',
    fr: 'Impôt d’Etat sur la fortune',
    it: 'Imposta cantonale sulla sostanza (impôt d’Etat sur la fortune)',
    de: 'Kantonssteuer auf dem Vermögen (impôt d’Etat sur la fortune)',
  },
  communalWealth: {
    en: 'Communal tax on wealth (impôt communal sur la fortune)',
    fr: 'Impôt communal sur la fortune',
    it: 'Imposta comunale sulla sostanza (impôt communal sur la fortune)',
    de: 'Gemeindesteuer auf dem Vermögen (impôt communal sur la fortune)',
  },
  church: {
    en: 'Church tax (impôt ecclésiastique)',
    fr: 'Impôt ecclésiastique',
    it: 'Imposta di culto (impôt ecclésiastique)',
    de: 'Kirchensteuer (impôt ecclésiastique)',
  },
} satisfies Record<string, Text>;

/** Every computed line with a stable id, for the explanation tree. */
function lines(r: JuTaxResult): ViewLine[] {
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
      { id: 'icc.cantonalIncome', line: x.cantonalIncome },
      { id: 'icc.communalIncome', line: x.communalIncome },
      { id: 'icc.cantonalWealth', line: x.cantonalWealth },
      { id: 'icc.communalWealth', line: x.communalWealth },
      ...(x.church ? [{ id: 'icc.church', line: x.church }] : []),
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

const own: ResultView<JuTaxResult> = {
  canton: 'JU',
  preview: true,
  german: false,
  where: (r) =>
    `canton of Jura, commune ${r.commune.name} (BFS ${r.commune.bfs}; quotité ${quotite(r.commune.rate, 'en')}, the State’s ${quotite(juParamsFor(r.taxYear).stateRate.value, 'en')})`,
  previewNote: 'The rules Jura’s documents don’t spell out are listed below.',
  cantonal(icc) {
    const x = icc.taxes;
    const church = x.church
      ? `; church tax (impôt ecclésiastique) ${chf(x.church.amount)}, a share of the State’s tax`
      : '';
    return [
      `Cantonal and communal tax (impôts d’Etat et communal): ${chf(x.total.amount)} = on income, State tax (impôt d’Etat) ${chf(x.cantonalIncome.amount)} + communal tax (impôt communal) ${chf(x.communalIncome.amount)}; on wealth, State ${chf(x.cantonalWealth.amount)} + communal ${chf(x.communalWealth.amount)}${church}.`,
      `Taxable income (revenu imposable, 690) ${chf(icc.taxableIncome.amount)}, on the scale of ${icc.family ? 'married couples and parents alone with their children' : 'a person alone'}; taxable wealth (fortune imposable, 890) ${chf(icc.wealth.taxableWealth.amount)}.`,
      ...(x.church
        ? []
        : [
            'No church tax (impôt ecclésiastique): no one said they are a member of a recognised church.',
          ]),
    ];
  },
  federal: {
    name: 'Federal direct tax (impôt fédéral direct)',
    from: ', as the tax office derives it from the return (marked “IFD” in the guide)',
  },
  mainItems: 'Main items of the return',
  term: (i) => i.label.fr,
  structured: (icc) => ({
    total: icc.taxes.total.amount,
    cantonalIncome: icc.taxes.cantonalIncome.amount,
    communalIncome: icc.taxes.communalIncome.amount,
    cantonalWealth: icc.taxes.cantonalWealth.amount,
    communalWealth: icc.taxes.communalWealth.amount,
    church: icc.taxes.church?.amount ?? null,
    taxableIncome: icc.taxableIncome.amount,
    rateIncome: icc.rateIncome.amount,
    taxableWealth: icc.wealth.taxableWealth.amount,
  }),
  ifdCode: 'IFD',
  detailNote: ' (IFD: the federal tax, on the codes of the return)',
  lines,
  detailLines:
    /rateIncome|cantonalIncome|communalIncome|cantonalWealth|communalWealth|church|icc\.total|incomeAfterDeductions|scaleTax|childReduction|ifd\.tax$/,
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
      ...(x.church ? [{ id: 'church', label: LABEL.church, line: x.church }] : []),
    ];
  },
  allLines,
  // The income tax: the State's and the commune's on income, the church's share of the State's (the
  // taxes on wealth don't change with a deduction from income), and the federal tax.
  incomeTax(r) {
    if (!r.icc || !r.ifd) return undefined;
    const x = r.icc.taxes;
    const both = x.cantonalIncome.amount + x.cantonalWealth.amount;
    const church =
      x.church && both > 0 ? Math.round((x.church.amount * x.cantonalIncome.amount) / both) : 0;
    const cantonal = x.cantonalIncome.amount + x.communalIncome.amount + church;
    const federal = r.ifd.tax.amount;
    return {
      cantonalCentimes: cantonal,
      federalCentimes: federal,
      totalCentimes: cantonal + federal,
    };
  },
};

/** With the tax on lump sums from the 2nd pillar and pillar 3a, shown apart. */
export const view: ResultView<JuTaxResult> = lumpSumView(own, JU_LUMP_SUM);
