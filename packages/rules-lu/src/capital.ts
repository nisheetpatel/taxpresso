// The tax on lump sums from the 2nd pillar and pillar 3a in Lucerne (Kapitalleistungen aus Vorsorge;
// packages/rules-ch, capital/ has the engine), for the tax year 2026.
//
// StG § 58 (lu-2026-law-steuergesetz p. 31): a year's lump sums are added up and taxed apart, always
// a full year's tax, without the social deductions. The Steuer je Einheit is 0.5 % on the first CHF
// 40,000 and, in the tax years 2025 to 2027, 1.4 % above (§ 259f, p. 103; 1 % again from 2028). The
// tariff doesn't depend on the civil status, and spouses' lump sums are added up (Steuerbuch, StG
// § 58 Nr. 1: lu-2026-deductions-steuerbuch-band1 p. 242). The state, the commune and the parishes
// levy their units of it, as on the income. What is under CHF 100 isn't counted, as in any taxable income (§ 57 Abs.
// 3, p. 30; the federal calculator does the same). The maximum burden of § 62 is for the income and
// the wealth tax.
//
// The commune where you lived when it fell due taxes it (Steuerverordnung § 43 Abs. 4; the same page
// of the Steuerbuch). Several early withdrawals for a home from one plan within five years are taxed
// together, for the year of the first (p. 243): the result says that it counts one.
import {
  capitalKeys,
  chf,
  decimals,
  inEach,
  LUMP_SUM_REFUSED,
  LUMP_SUM_ROUNDING,
  lumpSumBase,
  lumpSumLevy,
  lumpSumTariff,
  roundCentime,
  text as t,
  type Cited,
  type LumpSumLaw,
  type LumpSumTariff,
  type LumpSumWorked,
  type Text,
} from '@taxpresso/rules-ch';
import { communeOf, CONFESSION_NAME, units } from './assess.js';
import type { LucerneCantonal } from './canton.js';
import { churchShares, multipliers, tariffSteps } from './law.js';
import { luParamsFor } from './params.js';
import type { Confession, LuTaxResult } from './types.js';

const NB = '\u00a0';
const LAW = 'lu-2026-law-steuergesetz';
const BOOK = 'lu-2026-deductions-steuerbuch-band1';
const FORM = 'lu-2025-guide-wegleitung p. 20 (Kapitalleistungen aus Vorsorge)';

/** § 58 Abs. 2 with § 259f, tax years 2025 to 2027: per unit. */
export const LU_LUMP_SUM_TARIFF: Cited<LumpSumTariff> = {
  value: { steps: [[40_000, 50]], above: 140 },
  source: `${LAW} § 58 Abs. 2 (p. 31) and § 259f (p. 103); ${BOOK} p. 242`,
};

const ONE_WITHDRAWAL: Text = t(
  'Pension capital: Taxpresso takes it that you made no other early withdrawal for a home from the same plan in the last five years: Lucerne taxes those together, for the year of the first one (Steuerbuch Band 1, § 58 Nr. 1).',
  `Prestations en capital${NB}: Taxpresso part de l’idée que vous n’avez pas fait d’autre retrait anticipé pour un logement auprès de la même institution ces cinq dernières années${NB}: Lucerne les impose ensemble, pour l’année du premier (Steuerbuch Band 1, § 58 Nr. 1).`,
  'Kapitalleistungen der Vorsorge: Taxpresso nimmt an, dass du in den letzten fünf Jahren keinen anderen Vorbezug für Wohneigentum aus demselben Vorsorgeverhältnis gemacht hast: Luzern besteuert diese zusammen, für das Jahr des ersten (Steuerbuch Band 1, § 58 Nr. 1).',
  'Prestazioni in capitale: Taxpresso presume che negli ultimi cinque anni tu non abbia fatto altri prelievi anticipati per un’abitazione dallo stesso rapporto di previdenza: Lucerna li tassa insieme, per l’anno del primo (Steuerbuch Band 1, § 58 Nr. 1).',
);

const CHURCHES = ['catholic', 'reformed', 'christ_catholic'] as const satisfies readonly Exclude<
  Confession,
  'none'
>[];

export const LU_LUMP_SUM: LumpSumLaw<LucerneCantonal, LuTaxResult> = {
  line: () => 'S1-kapital',
  form: { term: 'Kapitalleistungen aus Vorsorge', source: FORM },
  terms: {
    tax: 'Staats- und Gemeindesteuern',
    cantonal: 'Staatssteuer',
    communal: 'Gemeindesteuer',
    church: 'Kirchensteuer',
  },
  together: 'couple',
  source: `${LAW} § 58 (p. 31); ${BOOK} p. 242`,
  within: { refused: LUMP_SUM_REFUSED.dueCommune('StV § 43 Abs. 4') },
  answers: ['familyTariff', 'church', 'children'],
  tax({ taxYear, input, icc, amount, benefits }): LumpSumWorked {
    const P = luParamsFor(taxYear);
    const C = communeOf(P.taxYear, input.commune as string);
    const unit = tariffSteps(P.taxYear).value.income;
    const taxed = Math.floor(amount.amount / unit) * unit;
    const { numerator, how } = lumpSumTariff(LU_LUMP_SUM_TARIFF.value, taxed);
    const perUnit = roundCentime(numerator, 10_000);
    const base = lumpSumBase({
      from: amount,
      amount: perUnit,
      how: t(
        `The tax per unit (Steuer je Einheit) on lump sums, in whole CHF 100: ${how.en} = ${chf(perUnit)}.`,
        `L’impôt par unité (Steuer je Einheit) sur les capitaux, par CHF 100 entiers${NB}: ${how.fr} = ${chf(perUnit)}.`,
        `Die Steuer je Einheit auf Kapitalleistungen, in ganzen CHF 100: ${how.de} = ${chf(perUnit)}.`,
        `L’imposta per unità (Steuer je Einheit) sui capitali, in CHF 100 interi: ${how.it} = ${chf(perUnit)}.`,
      ),
      sources: [LU_LUMP_SUM_TARIFF.source, tariffSteps(P.taxYear).source],
      term: 'Steuer je Einheit',
    });
    const levy = (
      of: 'cantonal' | 'communal' | 'church',
      num: number,
      members: number,
      what: Text,
      sources: readonly string[],
    ) =>
      lumpSumLevy({
        of,
        base: base.line,
        amount: roundCentime(perUnit * num, 10_000 * members),
        rate: (l) => decimals(units(num), l),
        what,
        rounding: LUMP_SUM_ROUNDING.centime,
        sources,
        term: LU_LUMP_SUM.terms[of]!,
      });
    const levies = [
      levy(
        'cantonal',
        P.stateUnits.value,
        1,
        unitsOf(() => String(taxYear)),
        [P.stateUnits.source, multipliers(P.taxYear).source],
      ),
      levy(
        'communal',
        C.units,
        1,
        unitsOf(() => C.name),
        [P.communes.source, multipliers(P.taxYear).source],
      ),
    ];
    // Each church's units for its share of the family's members (§ 240 Abs. 2).
    const members = icc.taxes.churchMembers ?? [];
    for (const c of CHURCHES) {
      const n = members.filter((m) => m === c).length;
      if (n === 0) continue;
      const parish =
        c === 'christ_catholic'
          ? { units: P.christCatholicUnits.value, source: P.christCatholicUnits.source }
          : { units: C[c].units, source: P.communes.source };
      const all = n === members.length;
      const line = levy(
        'church',
        parish.units,
        1,
        unitsOf((l) => CONFESSION_NAME[c][l]),
        [parish.source, churchShares(P.taxYear).source],
      );
      if (all) levies.push(line);
      else {
        const share = roundCentime(perUnit * parish.units * n, 10_000 * members.length);
        levies.push({
          of: 'church',
          line: {
            ...line.line,
            amount: share,
            how: t(
              `${chf(perUnit)} x ${units(parish.units)} units (${CONFESSION_NAME[c].en}), for ${n} of the family’s ${members.length} members: ${chf(share)}.`,
              `${chf(perUnit)} x ${decimals(units(parish.units), 'fr')} unités (${CONFESSION_NAME[c].fr}), pour ${n} des ${members.length} membres de la famille${NB}: ${chf(share)}.`,
              `${chf(perUnit)} x ${units(parish.units)} Einheiten (${CONFESSION_NAME[c].de}), für ${n} von ${members.length} Familienmitgliedern: ${chf(share)}.`,
              `${chf(perUnit)} x ${decimals(units(parish.units), 'it')} unità (${CONFESSION_NAME[c].it}), per ${n} dei ${members.length} membri della famiglia: ${chf(share)}.`,
            ),
          },
        });
      }
    }
    return {
      steps: [base],
      levies,
      ...(benefits.some((b) => b.reason === 'home') ? { assumptions: [ONE_WITHDRAWAL] } : {}),
    };
  },
};

/** "units (Einheiten), Kriens". */
function unitsOf(whose: (l: 'en' | 'fr' | 'de' | 'it') => string): Text {
  const word = { en: 'units', fr: 'unités', de: 'Einheiten', it: 'unità' };
  return inEach((l) => `${word[l]}, ${whose(l)}`);
}

/** The lump sums' ledger keys, with the return's terms. */
export const LU_LUMP_SUM_KEYS = capitalKeys({
  official: 'Kapitalleistungen aus Vorsorge',
  source: FORM,
  date: 'Auszahlungsdatum',
});
