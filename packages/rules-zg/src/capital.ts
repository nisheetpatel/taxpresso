// The tax on lump sums from the 2nd pillar and pillar 3a in Zug (Kapitalleistungen aus Vorsorge;
// packages/rules-ch, capital/ has the engine), for the tax year 2026.
//
// StG § 37 (zg-2026-law-steuergesetz p. 27): taxed apart, always a full year's tax, without the
// social deductions; the einfache Kantonssteuer is 30 % of the household's tariff (§ 35) up to a
// limit and 40 % for what is above it, at least 1 %; the lump sums of a calendar year are added up.
// The limit, CHF 216,000 in the law, is adjusted to CHF 230,600 for 2026
// (zg-2026-deductions-sozialabzuege p. 1). The canton, the commune, the parishes and the
// Bürgergemeinden then levy their Steuerfuss, as on the income.
//
// "30 % of the tariff for the first 230,600, 40 % for the amount above": Taxpresso takes 30 % of
// what the tariff gives on 230,600 and 40 % of what it adds above. The federal calculator does the
// same to the franc; one rate on the whole, split at the limit, doesn't (docs/sources/zg/NOTES.md).
// The commune where you lived when it fell due taxes it (§ 171 Abs. 1 with § 11 Abs. 3).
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
} from '@taxpresso/rules-ch';
import { communeOf, levy as levyOf, type LevyPart } from './assess.js';
import type { ZugCantonal } from './canton.js';
import { churchOf, citizensOf, Notes } from './compute.js';
import { NOTE } from './explain.js';
import { churchRule, citizensRule, simpleTaxRule, tariffRounding } from './law.js';
import { zgParamsFor } from './params.js';
import { simpleTax } from './tariff.js';
import type { ZgTaxResult } from './types.js';

const NB = '\u00a0';
const LAW = 'zg-2026-law-steuergesetz';
const FORM = 'zg-2025-form-steuererklaerung-k p. 4 (Kapitalleistungen aus Vorsorge)';

/** § 37 Abs. 2: the limit in centimes, the two shares of the tariff and the least, in percent. */
export const ZG_LUMP_SUM_RATE: Cited<{
  limit: number;
  below: number;
  above: number;
  atLeast: number;
}> = {
  value: { limit: 230_600_00, below: 30, above: 40, atLeast: 1 },
  source: `${LAW} § 37 Abs. 2 (p. 27); zg-2026-deductions-sozialabzuege p. 1 (§ 37 Abs. 2, Grenzbetrag)`,
};

const CHURCH: Record<string, string> = {
  catholic: 'kath. Kirchgemeinde',
  reformed: 'ref. Kirchgemeinde',
};

export const ZG_LUMP_SUM: LumpSumLaw<ZugCantonal, ZgTaxResult> = {
  line: () => 'S4-kapital',
  form: { term: 'Kapitalleistungen aus Vorsorge', source: FORM },
  terms: {
    tax: 'Kantons- und Gemeindesteuern',
    cantonal: 'Kantonssteuer',
    communal: 'Gemeindesteuer',
    church: 'Kirchensteuer',
    citizens: 'Bürgersteuer',
  },
  together: 'couple',
  source: `${LAW} § 37 (p. 27)`,
  within: { refused: LUMP_SUM_REFUSED.dueCommune('StG § 171 Abs. 1, § 11 Abs. 3') },
  answers: ['children', 'mainCare', 'church', 'citizenOf'],
  tax({ taxYear, input, icc, couple, amount }): LumpSumWorked {
    const P = zgParamsFor(taxYear);
    const C = communeOf(P.taxYear, input.commune as string);
    const unit = tariffRounding().value.income;
    const taxed = Math.floor(amount.amount / unit) * unit;
    const { limit, below, above, atLeast } = ZG_LUMP_SUM_RATE.value;
    const married = icc.tariff === 'married';
    const tariff = P.income.value[married ? 'married' : 'single'];
    const first = simpleTax(tariff, Math.min(taxed, limit));
    const rest = simpleTax(tariff, taxed) - first;
    const worked = roundCentime(first * below + rest * above, 100);
    const least = roundCentime(taxed * atLeast, 100);
    const simple = Math.max(worked, least);
    const name = married ? 'Mehrpersonentarif' : 'Grundtarif';
    const pc = (x: number, l: 'en' | 'fr' | 'de' | 'it') => percent(x * 100, l);
    const base = lumpSumBase({
      from: amount,
      amount: simple,
      how: inEach((l) => {
        const parts =
          rest > 0
            ? `${chf(first)} x ${pc(below, l)} + ${chf(rest)} x ${pc(above, l)}`
            : `${chf(first)} x ${pc(below, l)}`;
        const floor = worked < least;
        return {
          en: `The tariff (${name}) on ${chf(taxed)}, in whole CHF 100: ${chf(first)}${rest > 0 ? ` for the first ${chf(limit)} and ${chf(rest)} for what is above` : ''}. ${parts} = ${chf(worked)}${floor ? `, but at least ${pc(atLeast, l)} of the lump sum: ${chf(least)}` : ''}.`,
          fr: `Le barème (${name}) sur ${chf(taxed)}, par CHF 100 entiers${NB}: ${chf(first)}${rest > 0 ? ` pour les premiers ${chf(limit)} et ${chf(rest)} pour le reste` : ''}. ${parts} = ${chf(worked)}${floor ? `, mais au moins ${pc(atLeast, l)} du capital${NB}: ${chf(least)}` : ''}.`,
          de: `Der Tarif (${name}) auf ${chf(taxed)}, in ganzen CHF 100: ${chf(first)}${rest > 0 ? ` für die ersten ${chf(limit)} und ${chf(rest)} für den Rest` : ''}. ${parts} = ${chf(worked)}${floor ? `, aber mindestens ${pc(atLeast, l)} der Kapitalleistung: ${chf(least)}` : ''}.`,
          it: `La tariffa (${name}) su ${chf(taxed)}, in CHF 100 interi: ${chf(first)}${rest > 0 ? ` per i primi ${chf(limit)} e ${chf(rest)} per il resto` : ''}. ${parts} = ${chf(worked)}${floor ? `, ma almeno ${pc(atLeast, l)} del capitale: ${chf(least)}` : ''}.`,
        }[l];
      }),
      sources: [ZG_LUMP_SUM_RATE.source, P.income.source, tariffRounding().source],
      term: 'einfache Kantonssteuer',
    });
    const levy = (
      of: 'cantonal' | 'communal' | 'church' | 'citizens',
      rate: number,
      what: string,
      sources: readonly string[],
      shareBp = 10_000,
    ) =>
      lumpSumLevy({
        of,
        base: base.line,
        amount: levyOf(simple, rate, shareBp),
        rate: (l) => percent(rate, l),
        what:
          shareBp === 10_000
            ? inEach(() => what)
            : t(
                `${what}, half for one spouse`,
                `${what}, la moitié pour un conjoint`,
                `${what}, die Hälfte für einen Ehegatten`,
                `${what}, la metà per un coniuge`,
              ),
        rounding: LUMP_SUM_ROUNDING.five,
        sources,
        term: ZG_LUMP_SUM.terms[of]!,
      });
    // The churches and the Bürgergemeinde as for the income, with the same reasons left out.
    const notes = new Notes();
    const own = input.cantonal ?? {};
    const church = churchOf(
      {
        commune: C.name,
        ...(own.church ? { church: own.church } : {}),
        ...(input.children ? { children: input.children } : {}),
      },
      P,
      couple,
      notes,
    );
    const citizens = citizensOf(
      own.citizenOf ? { citizenOf: own.citizenOf } : {},
      P,
      couple,
      notes,
    );
    const parish = (p: LevyPart) =>
      levy(
        'church',
        p.rate,
        `Steuerfuss ${CHURCH[p.who]}`,
        [
          p.who === 'reformed' ? P.reformed.source : P.communes.source,
          churchRule(P.taxYear).source,
        ],
        p.shareBp,
      );
    return {
      steps: [base],
      levies: [
        levy('cantonal', P.canton.value, 'kantonaler Steuerfuss', [
          P.canton.source,
          simpleTaxRule(P.taxYear).source,
        ]),
        levy('communal', C.rate, `Steuerfuss ${C.name}`, [
          P.communes.source,
          simpleTaxRule(P.taxYear).source,
        ]),
        ...(church ?? []).map(parish),
        ...(citizens
          ? [
              levy(
                'citizens',
                citizens.rate,
                `Steuerfuss Bürgergemeinde ${citizens.who}`,
                [P.communes.source, citizensRule(P.taxYear).source],
                citizens.shareBp,
              ),
            ]
          : []),
      ],
      notCounted: [
        ...notes.floor,
        ...notes.notCounted.filter((n) => n !== NOTE.churchNotAsked && n !== NOTE.citizensNotAsked),
      ],
      unverified: notes.unverified,
    };
  },
};

/** The lump sums' ledger keys, with the return's terms. */
export const ZG_LUMP_SUM_KEYS = capitalKeys({
  official: 'Kapitalleistungen aus Vorsorge, Gesamtbetrag',
  source: FORM,
  date: 'Auszahlungsdatum',
});
