// The tax on lump sums from the 2nd pillar and pillar 3a in Zurich (Kapitalleistungen aus Vorsorge;
// packages/rules-ch, capital/ has the engine), for the tax year 2026.
//
// StG § 37 (zh-2026-law-steuergesetz-631-1-stand-2026 p. 21): taxed apart, at the rate a yearly
// benefit of a twentieth of the lump sum would have, a full year's tax, without the social
// deductions; the einfache Staatssteuer is at least 2 % of the lump sum. The household's own tariff
// (§ 35), the spouses' lump sums added up (§ 7 Abs. 1, p. 3). The canton, the commune and the
// churches then levy their multipliers on it (§ 2, § 188, § 201 and 202). The commune is the one
// where you live when the lump sum falls due (§ 190 Abs. 2, p. 73).
//
// The Weisung on the tax bills still speaks of a tenth (zh-na-tariff-weisung-steuerrechnungen-zstb-
// 173-1 p. 9, Rz 55): the law says a twentieth and wins; the federal calculator computes a twentieth
// too (docs/sources/zh/NOTES.md). Its rounding is the bill's: the lump sum and the amount for the
// rate down to CHF 100 (Rz 45), the rate in percent cut after three decimals (Rz 67), the einfache
// Staatssteuer down to whole francs (Rz 71), each tax to 5 centimes (Rz 78).
import {
  capitalKeys,
  chf,
  decimals,
  inEach,
  LUMP_SUM_REFUSED,
  LUMP_SUM_ROUNDING,
  lumpSumBase,
  lumpSumLevy,
  mulDiv,
  percent as percentOf,
  roundTo,
  text as t,
  type Cited,
  type LumpSumLaw,
  type LumpSumWorked,
  type Text,
} from '@taxpresso/rules-ch';
import { churchRate, communeRate, CONFESSION } from './assess.js';
import type { ZurichCantonal } from './canton.js';
import { billRounding, churchSplit, multipliers, tariffRule } from './law.js';
import { zhParamsFor } from './params.js';
import { ZH_RATE } from './part-year.js';
import { tariffFraction } from './tariff.js';
import type { ZhTaxResult } from './types.js';

const NB = '\u00a0';
const LAW = 'zh-2026-law-steuergesetz-631-1-stand-2026';
const FORM = 'zh-2025-form-steuererklaerung-hauptformular p. 4 (40)';
const BILL = 'zh-na-tariff-weisung-steuerrechnungen-zstb-173-1';

/** § 37 Abs. 1: a twentieth of it gives the rate; the einfache Staatssteuer is at least 2 %. */
export const ZH_LUMP_SUM_RATE: Cited<{ share: number; minimumPercent: number }> = {
  value: { share: 20, minimumPercent: 2 },
  source: `${LAW} § 37 Abs. 1 (p. 21)`,
};

export const ZH_LUMP_SUM: LumpSumLaw<ZurichCantonal, ZhTaxResult> = {
  line: () => '510',
  form: { term: 'Kapitalleistungen aus Vorsorge', source: FORM },
  terms: {
    tax: 'Staats- und Gemeindesteuern',
    cantonal: 'Staatssteuer',
    communal: 'Gemeindesteuer',
    church: 'Kirchensteuer',
  },
  together: 'couple',
  source: `${LAW} § 37 (p. 21) and § 7 Abs. 1 (p. 3)`,
  within: { refused: LUMP_SUM_REFUSED.dueCommune('StG § 190 Abs. 2') },
  answers: ['communeVariant', 'marriedTariff', 'church'],
  tax({ taxYear, input, icc, couple, amount }): LumpSumWorked {
    const P = zhParamsFor(taxYear);
    const rounding = billRounding().value;
    const down = (c: number) => Math.floor(c / rounding.income) * rounding.income;
    const taxed = down(amount.amount);
    const { share, minimumPercent } = ZH_LUMP_SUM_RATE.value;
    const at = down(taxed / share);
    const married = icc.tariff === 'married';
    const tariff = married ? P.incomeTariff.married : P.incomeTariff.basic;
    // The rate in thousandths of a percent, the rest dropped; at least 2 %.
    const scale = 10 ** ZH_RATE.decimals;
    const found =
      at > 0
        ? mulDiv(
            [tariffFraction(tariff.value, at), 100, scale],
            [tariff.value.denominator, at],
            1,
            'down',
          )
        : 0;
    const rate = Math.max(found, minimumPercent * scale);
    const simple = mulDiv([taxed, rate], [100, scale], rounding.simpleTax, 'down');
    const name = married ? 'Verheiratetentarif' : 'Grundtarif';
    const percent = (thousandths: number) =>
      inEach((l) => `${decimals(String(thousandths / scale), l)}${NB}%`);
    const [own, used] = [percent(found), percent(rate)];
    const floor = rate > found;
    const base = lumpSumBase({
      from: amount,
      amount: simple,
      how: t(
        `The rate is the one the tariff (${name}) has for a twentieth of ${chf(taxed)}, taken as ${chf(at)}: ${own.en}${floor ? `, but at least ${used.en}` : ''}. ${chf(taxed)} x ${used.en}, in whole francs: ${chf(simple)}.`,
        `Le taux est celui du barème (${name}) pour un vingtième de ${chf(taxed)}, pris pour ${chf(at)}${NB}: ${own.fr}${floor ? `, mais au moins ${used.fr}` : ''}. ${chf(taxed)} x ${used.fr}, en francs entiers${NB}: ${chf(simple)}.`,
        `Der Satz ist der des Tarifs (${name}) für einen Zwanzigstel von ${chf(taxed)}, gerechnet als ${chf(at)}: ${own.de}${floor ? `, aber mindestens ${used.de}` : ''}. ${chf(taxed)} x ${used.de}, in ganzen Franken: ${chf(simple)}.`,
        `L’aliquota è quella della tariffa (${name}) per un ventesimo di ${chf(taxed)}, preso come ${chf(at)}: ${own.it}${floor ? `, ma almeno ${used.it}` : ''}. ${chf(taxed)} x ${used.it}, in franchi interi: ${chf(simple)}.`,
      ),
      sources: [
        ZH_LUMP_SUM_RATE.source,
        tariff.source,
        ...(married ? [tariffRule(P.taxYear).source] : []),
        `${BILL} p. 8 (Rz 45), p. 11 (Rz 67, 68 and 71)`,
      ],
      term: 'einfache Staatssteuer',
    });
    const commune = communeRate(
      P.taxYear,
      input.commune as number,
      input.cantonal?.communeVariant,
    ).ref!;
    const levy = (
      of: 'cantonal' | 'communal' | 'church',
      bp: number,
      what: Text,
      sources: string[],
    ) =>
      lumpSumLevy({
        of,
        base: base.line,
        amount: roundTo(simple * bp, 10_000, rounding.tax),
        rate: (l) => percentOf(bp, l),
        what,
        rounding: LUMP_SUM_ROUNDING.five,
        sources: [...sources, multipliers(P.taxYear).source, billRounding().source],
        term: ZH_LUMP_SUM.terms[of]!,
      });
    const levies = [
      levy(
        'cantonal',
        P.cantonalRate.value * 100,
        inEach(() => 'Staatssteuerfuss'),
        [P.cantonalRate.source],
      ),
      levy(
        'communal',
        commune.rate * 100,
        inEach(() => `Gemeindesteuerfuss ${commune.name}`),
        [P.communes.source],
      ),
    ];
    // Each member spouse carries half of their church's multiplier (§ 202).
    const church = input.cantonal?.church;
    const members = [church?.p1, ...(couple ? [church?.p2] : [])].filter(
      (m) => m !== undefined && m !== 'none',
    );
    if (members.length > 0) {
      const split = couple ? churchSplit(P.taxYear) : undefined;
      const part = split?.value.spouseShareBp ?? 10_000;
      const bp = members.reduce(
        (s, m) =>
          s + (churchRate(P.taxYear, commune.bfs, m, church?.parish)! * 100 * part) / 10_000,
        0,
      );
      const names = inEach((l) => members.map((m) => CONFESSION[m][l]).join(' + '));
      levies.push(
        levy(
          'church',
          bp,
          split
            ? t(
                `Kirchensteuerfuss, half for each spouse who is a member: ${names.en}`,
                `Kirchensteuerfuss, la moitié pour chaque conjoint membre${NB}: ${names.fr}`,
                `Kirchensteuerfuss, die Hälfte je Ehegatte, der Mitglied ist: ${names.de}`,
                `Kirchensteuerfuss, la metà per ogni coniuge membro: ${names.it}`,
              )
            : inEach((l) => `Kirchensteuerfuss, ${names[l]}`),
          [P.communes.source, ...(split ? [split.source] : [])],
        ),
      );
    }
    return { steps: [base], levies };
  },
};

/** The lump sums' ledger keys, with the return's terms. */
export const ZH_LUMP_SUM_KEYS = capitalKeys({
  official: 'Kapitalleistungen aus Vorsorge (40.)',
  source: FORM,
  date: 'Auszahlungsdatum',
});
