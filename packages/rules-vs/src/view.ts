// How a Valais result reads (packages/rules-ch, view.ts): the cantonal and communal tax (impôts
// cantonal et communal: each its own scale, the commune's as the commune indexes it, times its
// coefficient, with the church tax of the few communes that levy one and the commune's personal tax)
// and the federal tax the authority derives from the same return, with the official French terms of
// the Valais return. Valais is bilingual: the taxes' names are in German too. The extension's generic
// views (compute_tax, the estimate card, the final check, the plans) read it; nothing is computed here.
import {
  chf,
  lumpSumView,
  type ResultView,
  type Text,
  type ViewLine,
  type ViewRow,
} from '@taxpresso/rules-ch';
import { VS_LUMP_SUM } from './capital.js';
import { allLines } from './compute.js';
import type { VsTaxResult } from './types.js';

const LABEL = {
  icc: {
    en: 'Cantonal and communal tax (impôts cantonal et communal)',
    fr: 'Impôts cantonal et communal',
    it: 'Imposta cantonale e comunale (impôts cantonal et communal)',
    de: 'Kantons- und Gemeindesteuern (impôts cantonal et communal)',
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
  churchIncome: {
    en: 'Church tax on income (impôt de culte)',
    fr: 'Impôt de culte sur le revenu',
    it: 'Imposta di culto sul reddito (impôt de culte)',
    de: 'Kirchensteuer auf dem Einkommen (impôt de culte)',
  },
  churchWealth: {
    en: 'Church tax on wealth (impôt de culte)',
    fr: 'Impôt de culte sur la fortune',
    it: 'Imposta di culto sulla sostanza (impôt de culte)',
    de: 'Kirchensteuer auf dem Vermögen (impôt de culte)',
  },
  personal: {
    en: 'Personal tax of the commune (impôt personnel)',
    fr: 'Impôt personnel communal',
    it: 'Imposta personale del Comune (impôt personnel)',
    de: 'Kopfsteuer der Gemeinde (impôt personnel)',
  },
} satisfies Record<string, Text>;

/** Every computed line with a stable id, for the explanation tree. */
function lines(r: VsTaxResult): ViewLine[] {
  const out: ViewLine[] = [];
  const i = r.icc;
  if (i) {
    const x = i.taxes;
    out.push(
      { id: 'icc.grossIncome', line: i.grossIncome },
      { id: 'icc.totalDeductions', line: i.totalDeductions },
      { id: 'icc.netIncome', line: i.netIncome },
      { id: 'icc.netTaxableIncome', line: i.netTaxableIncome },
      { id: 'icc.taxableIncome', line: i.taxableIncome },
      { id: 'icc.wealth.grossWealth', line: i.wealth.grossWealth },
      { id: 'icc.wealth.taxableWealth', line: i.wealth.taxableWealth },
      { id: 'icc.cantonalBase', line: x.cantonalBase },
      { id: 'icc.cantonalIncome', line: x.cantonalIncome },
      { id: 'icc.communalBase', line: x.communalBase },
      { id: 'icc.communalIncome', line: x.communalIncome },
      { id: 'icc.cantonalWealth', line: x.cantonalWealth },
      { id: 'icc.communalWealth', line: x.communalWealth },
      ...(x.churchIncome ? [{ id: 'icc.churchIncome', line: x.churchIncome }] : []),
      ...(x.churchWealth ? [{ id: 'icc.churchWealth', line: x.churchWealth }] : []),
      { id: 'icc.personal', line: x.personal },
      { id: 'icc.total', line: x.total },
    );
  }
  const d = r.ifd;
  if (d) {
    out.push(
      { id: 'ifd.grossIncome', line: d.grossIncome },
      { id: 'ifd.totalDeductions', line: d.totalDeductions },
      { id: 'ifd.netIncome', line: d.netIncome },
      { id: 'ifd.netIncome2', line: d.netIncome2 },
      { id: 'ifd.taxableIncome', line: d.taxableIncome },
      { id: 'ifd.scaleIncome', line: d.scaleIncome },
      { id: 'ifd.scaleTax', line: d.scaleTax },
      { id: 'ifd.childReduction', line: d.childReduction },
      { id: 'ifd.tax', line: d.tax },
    );
  }
  return out;
}

const own: ResultView<VsTaxResult> = {
  canton: 'VS',
  preview: true,
  german: true,
  where: (r) =>
    `canton of Valais, commune ${r.commune.name} (BFS ${r.commune.bfs}; communal coefficient ${(r.commune.rate / 10_000).toFixed(2)}, scale indexed at ${r.commune.index} %)`,
  previewNote: 'The rules Valais’s documents don’t spell out are listed below.',
  cantonal(icc) {
    const x = icc.taxes;
    const church =
      x.churchIncome && x.churchWealth
        ? `; church tax (impôt de culte) ${chf(x.churchIncome.amount + x.churchWealth.amount)}`
        : '';
    return [
      `Cantonal and communal tax (impôts cantonal et communal): ${chf(x.total.amount)} = on income, cantonal tax (impôt cantonal) ${chf(x.cantonalIncome.amount)} + communal tax (impôt communal) ${chf(x.communalIncome.amount)}; on wealth, cantonal ${chf(x.cantonalWealth.amount)} + communal ${chf(x.communalWealth.amount)}${church}; personal tax (impôt personnel) ${chf(x.personal.amount)}. The canton and the commune each have their own scale.`,
      `Net taxable income (revenu net imposable, 2600) ${chf(icc.netTaxableIncome.amount)}${icc.taxableIncome.amount === icc.netTaxableIncome.amount ? '' : `, ${chf(icc.taxableIncome.amount)} after the deduction the tax office takes off itself`}; net taxable wealth (fortune nette imposable, 4100) ${chf(icc.wealth.taxableWealth.amount)}.`,
      ...(church
        ? []
        : [
            'No church tax (impôt de culte): only a few communes of Valais levy one, from the members of a recognised church.',
          ]),
    ];
  },
  federal: {
    name: 'Federal direct tax (impôt fédéral direct)',
    from: ', as the tax office derives it from the return',
  },
  mainItems: 'Main items of the return',
  term: (i) => i.label.fr,
  structured: (icc) => ({
    total: icc.taxes.total.amount,
    cantonalIncome: icc.taxes.cantonalIncome.amount,
    communalIncome: icc.taxes.communalIncome.amount,
    cantonalWealth: icc.taxes.cantonalWealth.amount,
    communalWealth: icc.taxes.communalWealth.amount,
    church:
      icc.taxes.churchIncome && icc.taxes.churchWealth
        ? icc.taxes.churchIncome.amount + icc.taxes.churchWealth.amount
        : null,
    personalTax: icc.taxes.personal.amount,
    netTaxableIncome: icc.netTaxableIncome.amount,
    taxableIncome: icc.taxableIncome.amount,
    taxableWealth: icc.wealth.taxableWealth.amount,
  }),
  ifdCode: 'IFD',
  detailNote: ' (IFD: the federal tax, on the codes of the return)',
  lines,
  detailLines:
    /cantonalBase|cantonalIncome|communalBase|communalIncome|cantonalWealth|communalWealth|church|personal|icc\.total|netIncome2|scaleTax|childReduction|ifd\.tax$/,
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
    return (
      [
        'cantonalIncome',
        'communalIncome',
        'cantonalWealth',
        'communalWealth',
        'churchIncome',
        'churchWealth',
        'personal',
      ] as const
    ).flatMap((id) => {
      const line = x[id];
      return line ? [{ id, label: LABEL[id], line }] : [];
    });
  },
  allLines,
  // The income tax: the cantonal, communal and church tax on income (the wealth taxes and the personal tax
  // don't change with a deduction from income), and the federal tax.
  incomeTax(r) {
    if (!r.icc || !r.ifd) return undefined;
    const x = r.icc.taxes;
    const cantonal =
      x.cantonalIncome.amount + x.communalIncome.amount + (x.churchIncome?.amount ?? 0);
    const federal = r.ifd.tax.amount;
    return {
      cantonalCentimes: cantonal,
      federalCentimes: federal,
      totalCentimes: cantonal + federal,
    };
  },
};

export const view: ResultView<VsTaxResult> = lumpSumView(own, VS_LUMP_SUM);
