// The tax on lump sums from the 2nd pillar and pillar 3a in Jura (prestations en capital à caractère
// de prévoyance; packages/rules-ch, capital/ has the engine), for the tax year 2026.
//
// LI art. 37 (ju-2026-law-li p. 26): taxed apart, a full year's tax, without the personal deductions
// of art. 34. Its unit rates, on slices the yearly decree indexes (ju-2026-arrete-indexation p. 4
// and 5), have two scales, that of the families of art. 35 al. 1 and that of everyone else; like the
// unit tax on income they are multiplied by the State's quotité and by the commune's (art. 2). The
// church tax is its percentage of the State's tax.
//
// The amount counts in whole CHF 100, like a taxable income (art. 150), as the federal calculator
// does (test/golden/estv/capital-ju-2026.json). That the lump sums of a year are added up, spouses'
// too, is not written in art. 37: Taxpresso adds them up, which can only give more tax, and says so.
// Art. 106 al. 1 gives the year's communal tax to the commune of 31 December; it says nothing of
// this one: refused after a move (docs/sources/ju/NOTES.md).
import {
  capitalKeys,
  chf,
  inEach,
  LUMP_SUM_REFUSED,
  LUMP_SUM_ROUNDING,
  lumpSumBase,
  lumpSumLevy,
  lumpSumTariff,
  percent,
  round5,
  roundCentime,
  type Cited,
  type LumpSumLaw,
  type LumpSumTariff,
  type LumpSumWorked,
  type Text,
} from '@taxpresso/rules-ch';
import { communeOf, quotite } from './assess.js';
import type { JuraCantonal } from './canton.js';
import { catholicRate } from './communes.js';
import { NOTE } from './explain.js';
import { amountSteps, churchTax, communalTax } from './law.js';
import { juParamsFor } from './params.js';
import type { JuTaxResult } from './types.js';

const NB = '\u00a0';
const LAW = 'ju-2026-law-li';
const DECREE = 'ju-2026-arrete-indexation';
const GUIDE = 'ju-2025-guide-general p. 42 (codes 905 and 905 C)';

/** The two scales of art. 37 al. 2: the unit rates, in hundredths of a percent. */
export const JU_LUMP_SUM_TARIFF: Cited<{ family: LumpSumTariff; other: LumpSumTariff }> = {
  value: {
    family: {
      steps: [
        [56_700, 90],
        [56_700, 110],
      ],
      above: 130,
    },
    other: {
      steps: [
        [56_700, 110],
        [56_700, 130],
      ],
      above: 170,
    },
  },
  source: `${DECREE} art. 2 (LI art. 37 al. 2; p. 4 and 5)`,
};

/** Lump sums of one year, added up: art. 37 doesn't say it. */
export const JU_LUMP_SUM_ADDED: Text = {
  en: 'Pension capital: the documents of Jura don’t say whether several lump sums of one year are added up for the cantonal and communal tax. Taxpresso adds them up, yours and your spouse’s: your tax may be lower.',
  fr: `Prestations en capital${NB}: les documents jurassiens ne disent pas si plusieurs capitaux d’une même année s’additionnent pour l’impôt cantonal et communal. Taxpresso les additionne, les vôtres et ceux de votre conjoint${NB}: votre impôt peut être plus bas.`,
  de: 'Kapitalleistungen: Die Dokumente des Jura sagen nicht, ob mehrere Kapitalleistungen eines Jahres für die Kantons- und Gemeindesteuer zusammengezählt werden. Taxpresso zählt sie zusammen, deine und die deines Ehepartners: Deine Steuer kann tiefer sein.',
  it: 'Prestazioni in capitale: i documenti del Giura non dicono se più capitali di uno stesso anno si sommano per l’imposta cantonale e comunale. Taxpresso li somma, i tuoi e quelli del tuo coniuge: la tua imposta può essere più bassa.',
};

export const JU_LUMP_SUM: LumpSumLaw<JuraCantonal, JuTaxResult> = {
  line: ({ person }) => (person === 'p2' ? '905C' : '905'),
  form: { term: 'Prestations en capital (codes 905 et 905 C)', source: GUIDE },
  terms: {
    tax: 'impôts d’Etat et communal',
    cantonal: 'impôt d’Etat',
    communal: 'impôt communal',
    church: 'impôt ecclésiastique',
  },
  together: 'couple',
  source: `${LAW} art. 37 (p. 26)`,
  within: { refused: LUMP_SUM_REFUSED.openCommune },
  answers: ['church', 'children', 'aloneWithChildren'],
  tax({ taxYear, input, icc, couple, benefits, amount }): LumpSumWorked {
    const P = juParamsFor(taxYear);
    const C = communeOf(P.taxYear, input.commune);
    const unit = amountSteps().value.income;
    const taxed = Math.floor(amount.amount / unit) * unit;
    const scale = icc.family ? 'family' : 'other';
    const { numerator, how } = lumpSumTariff(JU_LUMP_SUM_TARIFF.value[scale], taxed);
    const simple = roundCentime(numerator, 10_000);
    const base = lumpSumBase({
      from: amount,
      amount: simple,
      how: inEach(
        (l) =>
          ({
            en: `In whole CHF 100, at the unit rates of ${icc.family ? 'a married couple or a parent alone with their children' : 'a person alone'}: ${how.en} = ${chf(simple)}.`,
            fr: `Par CHF 100 entiers, aux taux unitaires ${icc.family ? 'd’un couple marié ou d’un parent seul avec ses enfants' : 'd’une personne seule'}${NB}: ${how.fr} = ${chf(simple)}.`,
            de: `In ganzen CHF 100, zu den Einheitssätzen ${icc.family ? 'eines Ehepaars oder eines Elternteils allein mit den Kindern' : 'einer Person allein'}: ${how.de} = ${chf(simple)}.`,
            it: `In CHF 100 interi, alle aliquote unitarie ${icc.family ? 'di una coppia sposata o di un genitore solo con i figli' : 'di una persona sola'}: ${how.it} = ${chf(simple)}.`,
          })[l],
      ),
      sources: [JU_LUMP_SUM_TARIFF.source, amountSteps().source],
      term: 'impôt au taux unitaire',
    });
    // The unit tax times a quotité, from the exact unit tax (test/capital.test.ts).
    const levy = (of: 'cantonal' | 'communal', rate: number, who: Text, sources: string[]) =>
      lumpSumLevy({
        of,
        base: base.line,
        amount: round5(numerator * rate, 1_000_000),
        rate: (l) => quotite(rate, l),
        what: who,
        rounding: LUMP_SUM_ROUNDING.five,
        sources,
        term: JU_LUMP_SUM.terms[of]!,
      });
    const levies = [
      levy(
        'cantonal',
        P.stateRate.value,
        {
          en: 'the State’s quotité',
          fr: 'quotité de l’Etat',
          de: 'Steueranlage des Kantons',
          it: 'moltiplicatore del cantone',
        },
        [P.stateRate.source],
      ),
      levy(
        'communal',
        C.rate,
        {
          en: `quotité, ${C.name}`,
          fr: `quotité, ${C.name}`,
          de: `Steueranlage, ${C.name}`,
          it: `moltiplicatore, ${C.name}`,
        },
        [P.communes.source, communalTax().source],
      ),
    ];
    const unverified = benefits.length > 1 ? { unverified: [JU_LUMP_SUM_ADDED] } : {};
    // The church tax as on the income: only when both spouses are in the same church.
    const church = input.cantonal?.church;
    const members = [church?.p1 ?? 'none', ...(couple ? [church?.p2 ?? 'none'] : [])];
    const [one, ...others] = [...new Set(members)];
    if (others.length > 0) {
      return { steps: [base], levies, notCounted: [NOTE.churchMixed], ...unverified };
    }
    if (one && one !== 'none') {
      const rate = one === 'reformed' ? P.communes.value.reformed : catholicRate(C, church?.parish);
      if (rate === 'part') {
        return { steps: [base], levies, notCounted: [NOTE.parish], ...unverified };
      }
      const state = levies[0]!.line;
      levies.push(
        lumpSumLevy({
          of: 'church',
          base: state,
          amount: round5(state.amount * rate, 10_000),
          rate: (l) => percent(rate, l),
          what: {
            en: `of the State’s tax, ${one === 'reformed' ? 'Reformed church' : `Catholic church, ${C.name}`}`,
            fr: `de l’impôt d’Etat, ${one === 'reformed' ? 'Eglise réformée' : `Eglise catholique, ${C.name}`}`,
            de: `der Kantonssteuer, ${one === 'reformed' ? 'reformierte Kirche' : `katholische Kirche, ${C.name}`}`,
            it: `dell’imposta cantonale, ${one === 'reformed' ? 'Chiesa riformata' : `Chiesa cattolica, ${C.name}`}`,
          },
          rounding: LUMP_SUM_ROUNDING.five,
          sources: [P.communes.source, churchTax().source],
          term: JU_LUMP_SUM.terms.church!,
        }),
      );
    }
    return { steps: [base], levies, ...unverified };
  },
};

/** The lump sums' ledger keys, with the return's terms. */
export const JU_LUMP_SUM_KEYS = capitalKeys({
  official: 'Prestations en capital',
  source: GUIDE,
});
