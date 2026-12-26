// The tax on lump sums from the 2nd pillar and pillar 3a in Basel-Landschaft (Kapitalleistungen aus
// Vorsorge; packages/rules-ch, capital/ has the engine), for the tax year 2026.
//
// StG § 36 (bl-na-steuergesetz-331 p. 28 and 29; bl-2026-wegleitung p. 11): taxed apart, 2 % on the
// first CHF 400,000 and 6 % above, at most 4.5 % in all; one person's lump sums of a calendar year
// are added up, two spouses' are not; no social deductions. The result is the normal state tax
// (§ 18bis), on which the canton levies its income tax multiplier (§ 19bis) and the commune its own
// (§ 19 Abs. 2). A move within the canton: the commune of 31 December (bl-2026-wegleitung p. 3).
//
// The church tax: the Roman Catholic one, in percent of the state tax, as for the income tax; the
// two others' rules aren't in the documents (docs/sources/bl/NOTES.md).
import {
  capitalKeys,
  chf,
  inEach,
  LUMP_SUM_ROUNDING,
  lumpSumBase,
  lumpSumLevy,
  lumpSumTariff,
  percent,
  roundCentime,
  text as t,
  type Cited,
  type LumpSumLaw,
  type LumpSumTariff,
  type LumpSumWorked,
  type Text,
} from '@taxpresso/rules-ch';
import { communeOf, percentOf } from './assess.js';
import type { BaselLandCantonal } from './canton.js';
import { NOTE } from './explain.js';
import { churchRule, communalTax } from './law.js';
import { blParamsFor } from './params.js';
import type { BlTaxResult } from './types.js';

const NB = '\u00a0';
const LAW = 'bl-na-steuergesetz-331';
const GUIDE = 'bl-2026-wegleitung';
const FORM = 'bl-2026-steuererklaerung-form p. 1 (965 to 968)';

/** § 36 Abs. 2: the rates, and the most the tax can be, in hundredths of a percent. */
export const BL_LUMP_SUM_TARIFF: Cited<LumpSumTariff & { atMost: number }> = {
  value: { steps: [[400_000, 200]], above: 600, atMost: 450 },
  source: `${LAW} § 36 Abs. 2 (p. 28 and 29); ${GUIDE} p. 11`,
};

/** § 27bis Abs. 3: contributions to pillar 3a of 1999 and 2000 can come off; not computed. */
const OLD_CONTRIBUTIONS: Text = t(
  'Pension capital: contributions to pillar 3a paid in 1999 and 2000 that the change of the tax system left out can be deducted from the lump sum (StG § 27bis Abs. 3). Taxpresso doesn’t do it: the tax shown is then a little too high.',
  `Prestations en capital${NB}: les cotisations au pilier 3a de 1999 et 2000 que le changement de système fiscal n’a pas prises en compte peuvent être déduites du capital (StG § 27bis Abs. 3). Taxpresso ne le fait pas${NB}: l’impôt affiché est alors un peu trop élevé.`,
  'Kapitalleistungen der Vorsorge: Beiträge an die Säule 3a von 1999 und 2000, die wegen des Systemwechsels nicht berücksichtigt wurden, können von der Kapitalleistung abgezogen werden (StG § 27bis Abs. 3). Taxpresso macht das nicht: Die angezeigte Steuer ist dann etwas zu hoch.',
  'Prestazioni in capitale: i contributi al pilastro 3a del 1999 e del 2000 non considerati per il cambio di sistema fiscale possono essere dedotti dal capitale (StG § 27bis Abs. 3). Taxpresso non lo fa: l’imposta indicata è quindi un po’ troppo alta.',
);

export const BL_LUMP_SUM: LumpSumLaw<BaselLandCantonal, BlTaxResult> = {
  line: (b) => (b.person === 'p1' ? '965' : '967'),
  form: { term: 'Kapitalleistungen aus Vorsorge', source: FORM },
  terms: {
    tax: 'Staats- und Gemeindesteuer',
    cantonal: 'Staatssteuer',
    communal: 'Gemeindesteuer',
    church: 'Kirchensteuer',
  },
  together: 'person',
  source: `${LAW} § 36 (p. 28 and 29) and § 94 (p. 57)`,
  within: {
    counted: t(
      'Pension capital: you moved within the canton this year; the commune where you live on 31 December taxes the whole year (Wegleitung 2026 p. 3).',
      `Prestations en capital${NB}: vous avez déménagé dans le canton cette année${NB}; la commune où vous habitez le 31 décembre impose toute l’année (Wegleitung 2026 p. 3).`,
      'Kapitalleistungen der Vorsorge: Du bist dieses Jahr innerhalb des Kantons umgezogen; die Gemeinde, in der du am 31. Dezember wohnst, besteuert das ganze Jahr (Wegleitung 2026 S. 3).',
      'Prestazioni in capitale: quest’anno hai traslocato all’interno del cantone; il comune in cui abiti il 31 dicembre tassa tutto l’anno (Wegleitung 2026 p. 3).',
    ),
  },
  answers: ['childrenOwnIncome', 'mainUpkeep', 'church'],
  tax({ taxYear, input, couple, amount, benefits }): LumpSumWorked {
    const P = blParamsFor(taxYear);
    const C = communeOf(P.taxYear, input.commune as string);
    const T = BL_LUMP_SUM_TARIFF.value;
    const { numerator, how } = lumpSumTariff(T, amount.amount);
    const capped = numerator > amount.amount * T.atMost;
    const normal = roundCentime(capped ? amount.amount * T.atMost : numerator, 10_000);
    const base = lumpSumBase({
      from: amount,
      amount: normal,
      how: capped
        ? inEach(
            (l) =>
              ({
                en: `${how.en} would be more than ${percent(T.atMost, l)} of the whole, the most the law takes (StG § 36): ${chf(amount.amount)} x ${percent(T.atMost, l)} = ${chf(normal)}.`,
                fr: `${how.fr} dépasserait ${percent(T.atMost, l)} du tout, le maximum de la loi (StG § 36)${NB}: ${chf(amount.amount)} x ${percent(T.atMost, l)} = ${chf(normal)}.`,
                de: `${how.de} wäre mehr als ${percent(T.atMost, l)} des Ganzen, das Höchste, was das Gesetz nimmt (StG § 36): ${chf(amount.amount)} x ${percent(T.atMost, l)} = ${chf(normal)}.`,
                it: `${how.it} supererebbe il ${percent(T.atMost, l)} del totale, il massimo della legge (StG § 36): ${chf(amount.amount)} x ${percent(T.atMost, l)} = ${chf(normal)}.`,
              })[l],
          )
        : t(
            `The rates for lump sums (StG § 36): ${how.en} = ${chf(normal)}.`,
            `Les taux des capitaux (StG § 36)${NB}: ${how.fr} = ${chf(normal)}.`,
            `Die Sätze für Kapitalleistungen (StG § 36): ${how.de} = ${chf(normal)}.`,
            `Le aliquote dei capitali (StG § 36): ${how.it} = ${chf(normal)}.`,
          ),
      sources: [BL_LUMP_SUM_TARIFF.source],
      term: 'normale Staatssteuer',
    });
    const levy = (
      of: 'cantonal' | 'communal' | 'church',
      on: LumpSumWorked['steps'][number]['line'],
      rate: number,
      what: string,
      sources: readonly string[],
    ) =>
      lumpSumLevy({
        of,
        base: on,
        amount: percentOf(on.amount, rate),
        rate: (l) => percent(rate, l),
        what: inEach(() => what),
        rounding: LUMP_SUM_ROUNDING.five,
        sources,
        term: BL_LUMP_SUM.terms[of]!,
      });
    const cantonal = levy('cantonal', base.line, P.multiplier.value, 'kantonaler Steuerfuss', [
      P.multiplier.source,
    ]);
    const levies = [
      cantonal,
      levy('communal', base.line, C.rate, `Steuerfuss ${C.name}`, [
        P.communes.source,
        communalTax(P.taxYear).source,
      ]),
    ];
    const notCounted: Text[] = benefits.some((b) => b.pillar === 'pillar3a')
      ? [OLD_CONTRIBUTIONS]
      : [];
    const church = input.cantonal?.church;
    if (!church) return { steps: [base], levies, notCounted };
    const members = [church.p1 ?? 'none', ...(couple ? [church.p2 ?? 'none'] : [])];
    const [one, ...others] = [...new Set(members)];
    if (one === 'none' && others.length === 0) return { steps: [base], levies, notCounted };
    if (others.length > 0) notCounted.push(NOTE.churchMixed);
    else if (one !== 'catholic' || !C.church) notCounted.push(NOTE.churchRules);
    else {
      levies.push(
        levy('church', cantonal.line, C.church.catholic, `röm.-kath. Kirchensteuer ${C.name}`, [
          P.communes.source,
          churchRule().source,
        ]),
      );
    }
    return { steps: [base], levies, notCounted };
  },
};

/** The lump sums' ledger keys, with the return's terms. */
export const BL_LUMP_SUM_KEYS = capitalKeys({
  official: 'Kapitalleistungen aus Vorsorge (965, 967)',
  source: FORM,
  date: 'Auszahlungsdatum',
});
