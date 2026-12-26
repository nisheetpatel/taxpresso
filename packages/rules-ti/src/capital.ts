// The tax on lump sums from the 2nd pillar and pillar 3a in Ticino (prestazioni in capitale della
// previdenza; packages/rules-ch, capital/ has the engine), for the tax year 2026.
//
// LT art. 38 (ti-2026-law-lt-640-100 p. 19): taxed apart, a full year's tax, without the social
// deductions, at the rate that would apply if a corresponding yearly benefit were paid instead, at
// least 2 % and at most 3 %. ti-na-circolare-3-2009-prestazioni-capitale says how (p. 5 to 9): each
// lump sum becomes a yearly annuity by the age and sex of the person who receives it (table p. 15),
// the year's annuities are added up, spouses' too, the income tariff (art. 35) gives the rate at
// that annuity, to four decimals of a percent, and the rate applies to all the lump sums. The
// household on 31 December decides which tariff. The canton then levies its coefficient (art. 1a)
// and the commune its multiplier: the commune where you lived when you received it (p. 12).
//
// An annuity counts in whole CHF 100, like any income (art. 35 cpv. 3), and the rate is the tax on
// that amount over that amount. No document says it in so many words; the federal calculator's
// figures come out to the franc this way, once its own reading of the tariff is taken (it starts
// each category CHF 100 late: docs/sources/ti/NOTES.md, "Against the federal calculator").
import {
  capitalKeys,
  chf,
  decimals,
  inEach,
  LUMP_SUM_REFUSED,
  LUMP_SUM_ROUNDING,
  lumpSumBase,
  lumpSumLevy,
  percent,
  roundTo,
  text as t,
  Trace,
  type CapitalInput,
  type Cited,
  type EnginePerson,
  type LumpSumLaw,
  type LumpSumWorked,
  type Text,
  type TextLang,
} from '@taxpresso/rules-ch';
import { ANNUITY_PER_THOUSAND, annuityPerThousand, type AnnuityColumn } from './annuities.js';
import { communeOf } from './assess.js';
import type { TicinoCantonal } from './canton.js';
import { cantonalTax, communalTax, tariffRule } from './law.js';
import { tiParamsFor } from './params.js';
import { shareOfTax } from './rules.js';
import { categoryTax, tariffBase, type CategoryTariff } from './tariff.js';
import type { TiTaxResult } from './types.js';

const NB = '\u00a0';
const LAW = 'ti-2026-law-lt-640-100';
const CIRCULAR = 'ti-na-circolare-3-2009-prestazioni-capitale';
const FORM = 'ti-2025-form-modulo-1-de p. 4 (Kapitalleistungen aus Vorsorge)';

/** Art. 38 cpv. 2, in ten-thousandths of a percent. */
export const TI_LUMP_SUM_RATE: Cited<{ atLeast: number; atMost: number }> = {
  value: { atLeast: 20_000, atMost: 30_000 },
  source: `${LAW} art. 38 cpv. 2 (p. 19)`,
};

export const TI_LUMP_SUM_AGE: Text = t(
  'Cantonal and communal tax on pension capital not computed: Ticino turns a lump sum into a yearly annuity by your age and by its table’s column, men or women. Say how old you were when it was paid, and which column applies to you.',
  `Impôt cantonal et communal sur les prestations en capital non calculé${NB}: le Tessin convertit un capital en rente annuelle selon votre âge et la colonne de sa table, hommes ou femmes. Dites quel âge vous aviez quand il a été versé et quelle colonne s’applique à vous.`,
  'Kantons- und Gemeindesteuer auf Kapitalleistungen nicht berechnet: Das Tessin rechnet eine Kapitalleistung nach deinem Alter und der Spalte seiner Tabelle, Männer oder Frauen, in eine jährliche Rente um. Sag, wie alt du bei der Auszahlung warst und welche Spalte für dich gilt.',
  'Imposta cantonale e comunale sulle prestazioni in capitale non calcolata: il Ticino converte un capitale in una rendita annua in base alla tua età e alla colonna della sua tabella, uomo o donna. Di’ quanti anni avevi al momento del versamento e quale colonna vale per te.',
);

/**
 * Each lump sum's annuity goes by the age when it was paid (ti-na-circolare-3-2009-prestazioni-capitale p. 6); one age is asked per
 * person, the one at the last payment.
 */
const ONE_AGE: Text = t(
  'Each person’s age at their last lump sum counted for all of them. With a birthday between two payments, the cantonal and communal tax is slightly lower.',
  'L’âge de chaque personne à son dernier versement est retenu pour tous ses capitaux. Avec un anniversaire entre deux versements, l’impôt cantonal et communal est un peu plus bas.',
  'Für alle Kapitalleistungen einer Person zählt ihr Alter bei der letzten Auszahlung. Mit einem Geburtstag zwischen zwei Auszahlungen ist die Kantons- und Gemeindesteuer etwas tiefer.',
  'Per tutti i capitali di una persona conta la sua età all’ultimo versamento. Con un compleanno tra due versamenti, l’imposta cantonale e comunale è un po’ più bassa.',
);

/** The annuities per CHF 1,000 a person's lump sum may give: one when the answers settle it. */
function factorsOf(who: NonNullable<CapitalInput['annuitant']>[EnginePerson] | undefined) {
  const { age, column } = who ?? {};
  const columns: AnnuityColumn[] = column ? [column] : ['men', 'women'];
  const rows =
    age === undefined
      ? ANNUITY_PER_THOUSAND.value.map((_, a) => a)
      : [Math.min(age, ANNUITY_PER_THOUSAND.value.length - 1)];
  const all = rows.flatMap((a) => columns.map((c) => annuityPerThousand(a, c)));
  return { low: Math.min(...all), high: Math.max(...all) };
}

/** The rate at a yearly annuity, in ten-thousandths of a percent, within the law's two limits. */
export function tiLumpSumRate(tariff: CategoryTariff, annuity: number) {
  const income = tariffBase(tariff, annuity);
  const tax = categoryTax(tariff, annuity);
  const own = income === 0 ? 0 : roundTo(tax * 1_000_000, income, 1);
  const { atLeast, atMost } = TI_LUMP_SUM_RATE.value;
  return { income, tax, own, rate: Math.min(atMost, Math.max(atLeast, own)) };
}

/** "2.3553 %", from ten-thousandths of a percent. */
const pc4 = (rate: number, lang: TextLang) => {
  const digits = String(rate).padStart(5, '0');
  const text = `${digits.slice(0, -4)}.${digits.slice(-4)}`.replace(/\.?0+$/, '');
  return `${decimals(text, lang)}${lang === 'fr' ? NB : ' '}%`;
};

export const TI_LUMP_SUM: LumpSumLaw<TicinoCantonal, TiTaxResult> = {
  line: () => 'capitale',
  form: { term: 'Prestazioni in capitale della previdenza', source: FORM },
  terms: {
    tax: 'imposta cantonale e comunale',
    cantonal: 'imposta cantonale',
    communal: 'imposta comunale',
  },
  together: 'couple',
  source: `${LAW} art. 38 (p. 19), art. 58 cpv. 1 (p. 23); ${CIRCULAR} p. 5`,
  within: { refused: LUMP_SUM_REFUSED.dueCommune('Circolare n. 3/2009, 2.3') },
  answers: ['childrenMinor', 'changedThisYear'],
  tax({
    taxYear,
    input,
    icc,
    amount,
    benefits,
    annuitant,
  }): LumpSumWorked | { unsupported: Text[] } {
    const P = tiParamsFor(taxYear);
    const C = communeOf(P.taxYear, input.commune as string);
    const tariff = icc.incomeTariff === 'family' ? P.income.family : P.income.single;
    // Each lump sum as an annuity: centimes a year for CHF 1,000. Without an age or a column, the
    // lowest and the highest the table gives.
    const annuities = (which: 'low' | 'high') =>
      benefits.map((b) => ({
        b,
        factor: factorsOf(annuitant?.[b.person])[which],
      }));
    const yearly = (list: ReturnType<typeof annuities>) =>
      list.reduce((s, x) => s + roundTo(x.b.amount.value * x.factor, 100_000, 1), 0);
    const low = annuities('low');
    const annuity = yearly(low);
    const highest = yearly(annuities('high'));
    const at = tiLumpSumRate(tariff.value, annuity);
    const settled = annuity === highest;
    if (!settled && tiLumpSumRate(tariff.value, highest).rate !== at.rate)
      return { unsupported: [TI_LUMP_SUM_AGE] };
    // Paid before the person's last one of the year: they may have been a year younger.
    const last = (person: EnginePerson) =>
      benefits.reduce((d, b) => (b.person === person && (b.date ?? '') > d ? b.date! : d), '');
    const younger = yearly(
      low.map((x) => {
        const age = annuitant?.[x.b.person]?.age;
        return age && x.b.date && x.b.date < last(x.b.person)
          ? { ...x, factor: factorsOf({ ...annuitant?.[x.b.person], age: age - 1 }).low }
          : x;
      }),
    );
    const oneAge = tiLumpSumRate(tariff.value, younger).rate !== at.rate;
    const { atLeast, atMost } = TI_LUMP_SUM_RATE.value;
    const worth = new Trace()
      .from(amount)
      .src(ANNUITY_PER_THOUSAND.source, `${CIRCULAR} p. 6 and 7`)
      .line(
        annuity,
        t(
          'Yearly annuity for the rate (prestazione annua corrispondente)',
          'Rente annuelle déterminant le taux (prestazione annua corrispondente)',
          'Jährliche Rente für den Satz (prestazione annua corrispondente)',
          'Prestazione annua corrispondente, per l’aliquota',
        ),
        settled
          ? inEach((l) => {
              const sum = low.map((x) => `${chf(x.b.amount.value)} x ${chf(x.factor)}`).join(' + ');
              return {
                en: `${sum} for each CHF 1,000, by age and sex in the canton’s table: ${chf(annuity)} a year.`,
                fr: `${sum} par CHF 1’000, selon l’âge et le sexe dans la table du canton${NB}: ${chf(annuity)} par an.`,
                de: `${sum} je CHF 1’000, nach Alter und Geschlecht in der Tabelle des Kantons: ${chf(annuity)} im Jahr.`,
                it: `${sum} per ogni CHF 1’000, secondo l’età e il sesso nella tabella del cantone: ${chf(annuity)} l’anno.`,
              }[l];
            })
          : t(
              `Between ${chf(annuity)} and ${chf(highest)} a year, by age and sex in the canton’s table: the rate is the same.`,
              `Entre ${chf(annuity)} et ${chf(highest)} par an, selon l’âge et le sexe dans la table du canton${NB}: le taux est le même.`,
              `Zwischen ${chf(annuity)} und ${chf(highest)} im Jahr, nach Alter und Geschlecht in der Tabelle des Kantons: Der Satz ist derselbe.`,
              `Tra ${chf(annuity)} e ${chf(highest)} l’anno, secondo l’età e il sesso nella tabella del cantone: l’aliquota è la stessa.`,
            ),
      );
    const simple = roundTo(amount.amount * at.rate, 1_000_000, 5);
    const limit = (l: TextLang) =>
      at.own < atLeast
        ? {
            en: `, but at least ${pc4(atLeast, l)}`,
            fr: `, mais au moins ${pc4(atLeast, l)}`,
            de: `, aber mindestens ${pc4(atLeast, l)}`,
            it: `, ma almeno ${pc4(atLeast, l)}`,
          }[l]
        : at.own > atMost
          ? {
              en: `, but at most ${pc4(atMost, l)}`,
              fr: `, mais au plus ${pc4(atMost, l)}`,
              de: `, aber höchstens ${pc4(atMost, l)}`,
              it: `, ma al massimo ${pc4(atMost, l)}`,
            }[l]
          : '';
    const taken = `${chf(amount.amount)} x `;
    const base = lumpSumBase({
      from: worth,
      amount: simple,
      how: inEach((l) => {
        const read = `${chf(at.tax)} / ${chf(at.income)} = ${pc4(at.own, l)}`;
        const paid = `${taken}${pc4(at.rate, l)} = ${chf(simple)}`;
        return settled
          ? {
              en: `The rate of the income tariff at that annuity, in whole CHF 100: ${read}${limit(l)}. ${paid}.`,
              fr: `Le taux du barème du revenu pour cette rente, par CHF 100 entiers${NB}: ${read}${limit(l)}. ${paid}.`,
              de: `Der Satz des Einkommenstarifs für diese Rente, in ganzen CHF 100: ${read}${limit(l)}. ${paid}.`,
              it: `L’aliquota della tariffa sul reddito per questa rendita, in CHF 100 interi: ${read}${limit(l)}. ${paid}.`,
            }[l]
          : {
              en: `The rate at that annuity, never under ${pc4(atLeast, l)} nor over ${pc4(atMost, l)}: ${paid}.`,
              fr: `Le taux pour cette rente, jamais sous ${pc4(atLeast, l)} ni au-dessus de ${pc4(atMost, l)}${NB}: ${paid}.`,
              de: `Der Satz für diese Rente, nie unter ${pc4(atLeast, l)} und nie über ${pc4(atMost, l)}: ${paid}.`,
              it: `L’aliquota per questa rendita, mai sotto ${pc4(atLeast, l)} né sopra ${pc4(atMost, l)}: ${paid}.`,
            }[l];
      }),
      sources: [
        TI_LUMP_SUM_RATE.source,
        tariff.source,
        tariffRule(P.taxYear).source,
        `${CIRCULAR} p. 6 to 8`,
      ],
      term: 'imposta cantonale base',
    });
    const levy = (
      of: 'cantonal' | 'communal',
      coefficient: number,
      what: Text,
      sources: readonly string[],
    ) =>
      lumpSumLevy({
        of,
        base: base.line,
        amount: shareOfTax(simple, coefficient),
        rate: (l) => percent(coefficient, l),
        what,
        rounding: LUMP_SUM_ROUNDING.five,
        sources,
        term: TI_LUMP_SUM.terms[of]!,
      });
    const coefficient = P.amounts.coefficient;
    return {
      ...(oneAge ? { assumptions: [ONE_AGE] } : {}),
      steps: [{ id: 'annuity', line: worth }, base],
      levies: [
        levy(
          'cantonal',
          coefficient.value,
          inEach(() => 'coefficiente cantonale'),
          [coefficient.source, cantonalTax(P.taxYear).source],
        ),
        levy(
          'communal',
          C.rate,
          inEach(() => `moltiplicatore ${C.name}`),
          [P.communes.source, communalTax(P.taxYear).source, `${CIRCULAR} p. 12 (2.3)`],
        ),
      ],
    };
  },
};

/** The lump sums' ledger keys, with the return's terms. */
export const TI_LUMP_SUM_KEYS = capitalKeys({
  official: 'Prestazioni in capitale della previdenza',
  source: FORM,
});
