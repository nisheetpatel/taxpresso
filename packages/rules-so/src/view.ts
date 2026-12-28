// How a Solothurn result reads (packages/rules-ch, view.ts): the State, communal, church and personal
// tax (Staats-, Gemeinde- und Kirchensteuern, Personalsteuer: the tariffs give the ganze
// Staatssteuer on income and on wealth, which the State, the commune and the church each levy at
// their Steuerfuss) and the federal tax (./ifd.ts), with the terms of Solothurn's law. The
// extension's generic views (compute_tax, the estimate card, the final check, the plans) read it;
// nothing is computed here.
import {
  lumpSumView,
  chf,
  type ResultView,
  type Text,
  type ViewLine,
  type ViewRow,
} from '@taxpresso/rules-ch';
import { SO_LUMP_SUM } from './capital.js';
import { allLines } from './compute.js';
import type { SoTaxResult } from './types.js';

const LABEL = {
  icc: {
    en: 'Cantonal, communal and church tax (Staats-, Gemeinde- und Kirchensteuern)',
    fr: 'Impôts cantonal, communal et ecclésiastique (Staats-, Gemeinde- und Kirchensteuern)',
    it: 'Imposte cantonale, comunale e di culto (Staats-, Gemeinde- und Kirchensteuern)',
    de: 'Staats-, Gemeinde- und Kirchensteuern',
  },
  ifd: {
    en: 'Federal direct tax (direkte Bundessteuer)',
    fr: 'Impôt fédéral direct (direkte Bundessteuer)',
    it: 'Imposta federale diretta (direkte Bundessteuer)',
    de: 'Direkte Bundessteuer',
  },
  cantonal: {
    en: 'Cantonal tax (Staatssteuer)',
    fr: 'Impôt cantonal (Staatssteuer)',
    it: 'Imposta cantonale (Staatssteuer)',
    de: 'Staatssteuer',
  },
  communal: {
    en: 'Communal tax (Gemeindesteuer)',
    fr: 'Impôt communal (Gemeindesteuer)',
    it: 'Imposta comunale (Gemeindesteuer)',
    de: 'Gemeindesteuer',
  },
  church: {
    en: 'Church tax (Kirchensteuer)',
    fr: 'Impôt ecclésiastique (Kirchensteuer)',
    it: 'Imposta di culto (Kirchensteuer)',
    de: 'Kirchensteuer',
  },
  personal: {
    en: 'Personal tax (Personalsteuer)',
    fr: 'Taxe personnelle (Personalsteuer)',
    it: 'Imposta personale (Personalsteuer)',
    de: 'Personalsteuer',
  },
} satisfies Record<string, Text>;

/** The rate: of the income, or of the income divided by 1.9 (§ 44 Abs. 2). */
const RATE = {
  10: 'at the rate of that income',
  19: 'at the rate of that income divided by 1.9 (married couples, and people who mostly support a child living with them)',
} as const;

/** Every computed line with a stable id, for the explanation tree. */
function lines(r: SoTaxResult): ViewLine[] {
  const out: ViewLine[] = [];
  const i = r.icc;
  if (i) {
    const x = i.taxes;
    out.push(
      { id: 'icc.grossIncome', line: i.grossIncome },
      { id: 'icc.totalDeductions', line: i.totalDeductions },
      { id: 'icc.netIncome', line: i.netIncome },
      { id: 'icc.socialDeductions', line: i.socialDeductions },
      { id: 'icc.taxableIncome', line: i.taxableIncome },
      { id: 'icc.wealth.grossWealth', line: i.wealth.grossWealth },
      { id: 'icc.wealth.taxableWealth', line: i.wealth.taxableWealth },
      { id: 'icc.simpleIncome', line: x.simpleIncome },
      { id: 'icc.simpleWealth', line: x.simpleWealth },
      { id: 'icc.simple', line: x.simple },
      { id: 'icc.cantonal', line: x.cantonal },
      { id: 'icc.communal', line: x.communal },
      ...(x.church ? [{ id: 'icc.church', line: x.church }] : []),
      { id: 'icc.personal', line: x.personal },
      { id: 'icc.total', line: x.total },
    );
  }
  const f = r.ifd;
  if (f) {
    out.push(
      { id: 'ifd.grossIncome', line: f.grossIncome },
      { id: 'ifd.totalDeductions', line: f.totalDeductions },
      { id: 'ifd.baseIncome', line: f.baseIncome },
      { id: 'ifd.netIncome', line: f.netIncome },
      { id: 'ifd.taxableIncome', line: f.taxableIncome },
      { id: 'ifd.scaleIncome', line: f.scaleIncome },
      { id: 'ifd.scaleTax', line: f.scaleTax },
      { id: 'ifd.childReduction', line: f.childReduction },
      { id: 'ifd.tax', line: f.tax },
    );
  }
  return out;
}

const own: ResultView<SoTaxResult> = {
  canton: 'SO',
  preview: true,
  german: true,
  where: (r) =>
    `canton of Solothurn, commune ${r.commune.name} (Steuerfuss ${r.commune.rate} % of the ganze Staatssteuer)`,
  previewNote: 'The rules Solothurn’s documents don’t spell out are listed below.',
  cantonal(icc) {
    const x = icc.taxes;
    return [
      `Cantonal, communal and church tax (Staats-, Gemeinde- und Kirchensteuern): ${chf(x.total.amount)} = cantonal tax (Staatssteuer) ${chf(x.cantonal.amount)} + communal tax (Gemeindesteuer) ${chf(x.communal.amount)}${x.church ? ` + church tax (Kirchensteuer) ${chf(x.church.amount)}` : ''} + personal tax (Personalsteuer) ${chf(x.personal.amount)}. All but the last are a percentage (Steuerfuss) of the ganze Staatssteuer ${chf(x.simple.amount)}: on income ${chf(x.simpleIncome.amount)}, on wealth ${chf(x.simpleWealth.amount)}.`,
      `Taxable income (steuerbares Einkommen) ${chf(icc.taxableIncome.amount)}, ${RATE[icc.divisor]}; taxable wealth (steuerbares Vermögen) ${chf(icc.wealth.taxableWealth.amount)}.`,
      ...(x.church
        ? []
        : [
            'No church tax (Kirchensteuer): no one said they are a member of a church that levies it.',
          ]),
    ];
  },
  federal: {
    name: 'Federal direct tax (direkte Bundessteuer)',
    from: ', computed with the federal rules on the same income',
  },
  mainItems: 'Main items of the Solothurn return',
  term: (i) => i.label.de,
  structured: (icc) => ({
    total: icc.taxes.total.amount,
    cantonal: icc.taxes.cantonal.amount,
    communal: icc.taxes.communal.amount,
    church: icc.taxes.church?.amount ?? null,
    personal: icc.taxes.personal.amount,
    simpleIncome: icc.taxes.simpleIncome.amount,
    simpleWealth: icc.taxes.simpleWealth.amount,
    taxableIncome: icc.taxableIncome.amount,
    taxableWealth: icc.wealth.taxableWealth.amount,
    divisor: icc.divisor / 10,
  }),
  ifdCode: 'Bund',
  detailNote: ' (Bund: the federal tax, on the Solothurn line of the same deduction)',
  lines,
  detailLines: /simple|cantonal|communal|church|personal|total$|scaleTax|ifd\.tax$/,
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
      { id: 'cantonal', label: LABEL.cantonal, line: x.cantonal },
      { id: 'communal', label: LABEL.communal, line: x.communal },
      ...(x.church ? [{ id: 'church', label: LABEL.church, line: x.church }] : []),
      { id: 'personal', label: LABEL.personal, line: x.personal },
    ];
  },
  allLines,
  // The State, the commune and the church levy one percentage of the ganze Staatssteuer on income and
  // wealth together (StG § 5, § 253), so the cantonal part is the whole of it: the wealth part and
  // the personal tax don't change with a deduction, and what the plans compare is the difference.
  incomeTax(r) {
    if (!r.icc || !r.ifd) return undefined;
    const cantonal = r.icc.taxes.total.amount;
    const federal = r.ifd.tax.amount;
    return {
      cantonalCentimes: cantonal,
      federalCentimes: federal,
      totalCentimes: cantonal + federal,
    };
  },
};

/** With the tax on lump sums from the 2nd pillar and pillar 3a, shown apart. */
export const view: ResultView<SoTaxResult> = lumpSumView(own, SO_LUMP_SUM);
