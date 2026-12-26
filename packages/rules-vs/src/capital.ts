// The tax on lump sums from the 2nd pillar and pillar 3a in Valais (prestations en capital provenant
// de la prévoyance; packages/rules-ch, capital/ has the engine), for the tax year 2026.
//
// LF art. 33b (vs-2026-law-loi-fiscale p. 32): taxed apart, a full year's tax, without the social
// deductions, at the rate that would apply if periodic benefits were paid instead, at least the
// scale's lowest rate (2 %) and at most 4 %; less 2 % of the tax, up to an amount, for spouses and
// for whoever lives with children whose upkeep they mainly provide. The yearly benefit is the lump
// sum as a life annuity by the Federal Tax Administration's table
// (vs-2026-afc-prestations-capital p. 3), which goes by age and sex; that table is printed in
// Ticino's circular (packages/rules-ch, capital/annuities.ts).
//
// The canton reads the rate on its scale; the commune on the communes' scale as it indexes it, times
// its coefficient (art. 178 al. 4 and 5), and the 4 % is the most for each. No document says in so
// many words that the coefficient comes before the 4 %; the federal calculator's figures for three
// communes come out this way (docs/sources/vs/NOTES.md, "Against the federal calculator").
import {
  ANNUITY_PER_THOUSAND,
  capitalKeys,
  chf,
  decimals,
  inEach,
  LUMP_SUM_REFUSED,
  mulDiv,
  roundTo,
  text as t,
  Trace,
  yearlyAnnuity,
  type Cited,
  type HouseholdInput,
  type Line,
  type LumpSumLaw,
  type LumpSumWorked,
  type Text,
  type TextLang,
} from '@taxpresso/rules-ch';
import { communeOf } from './assess.js';
import type { ValaisCantonal } from './canton.js';
import { CHURCH_TAX, COMMUNAL_TAX } from './law.js';
import { vsParamsFor } from './params.js';
import { incomeRate, wholeHundreds, type IndexedScale } from './tariff.js';
import type { VsTaxResult } from './types.js';

const NB = '\u00a0';
const LAW = 'vs-2026-law-loi-fiscale';
const GUIDE = 'vs-2025-guide-declaration';
const SHEET = 'vs-2026-afc-prestations-capital';
const FORM =
  'vs-2025-form-personnes-physiques p. 3 (7. Prestations en capital touchées, codes 1010 and 1020)';

/** Art. 33b al. 1, in ten-thousandths of a percent: the scale itself starts at 2 %. */
export const VS_LUMP_SUM_RATE: Cited<{ atLeast: number; atMost: number }> = {
  value: { atLeast: 20_000, atMost: 40_000 },
  source: `${LAW} art. 33b al. 1 (p. 32); ${SHEET} p. 3 (VS)`,
};

/** Art. 33b al. 4: 2 % of the tax, at most CHF 2'450 in 2026 (2'340 in the law, before its indexation). */
export const VS_LUMP_SUM_CUT: Cited<{ shareBp: number; max: number }> = {
  value: { shareBp: 200, max: 245_000 },
  source: `vs-2026-deductions-forfaitaires p. 1; ${LAW} art. 33b al. 4 (p. 32); ${GUIDE} p. 43`,
};

export const VS_LUMP_SUM_AGE: Text = t(
  'Cantonal and communal tax on pension capital not computed: Valais turns a lump sum into a yearly annuity by your age and by the table’s column, men or women. Say how old you were when it was paid, and which column applies to you.',
  `Impôts cantonal et communal sur les prestations en capital non calculés${NB}: le Valais convertit un capital en rente annuelle selon votre âge et la colonne de la table, hommes ou femmes. Dites quel âge vous aviez quand il a été versé et quelle colonne s’applique à vous.`,
  'Kantons- und Gemeindesteuer auf Kapitalleistungen nicht berechnet: Das Wallis rechnet eine Kapitalleistung nach deinem Alter und der Spalte der Tabelle, Männer oder Frauen, in eine jährliche Rente um. Sag, wie alt du bei der Auszahlung warst und welche Spalte für dich gilt.',
  'Imposta cantonale e comunale sulle prestazioni in capitale non calcolata: il Vallese converte un capitale in una rendita annua in base alla tua età e alla colonna della tabella, uomini o donne. Di’ quanti anni avevi al momento del versamento e quale colonna vale per te.',
);

/** One age is asked per person, the one at the last payment. */
const ONE_AGE: Text = t(
  'Each person’s age at their last lump sum counted for all of them. With a birthday between two payments, the cantonal and communal tax is slightly lower.',
  'L’âge de chaque personne à son dernier versement est retenu pour tous ses capitaux. Avec un anniversaire entre deux versements, les impôts cantonal et communal sont un peu plus bas.',
  'Für alle Kapitalleistungen einer Person zählt ihr Alter bei der letzten Auszahlung. Mit einem Geburtstag zwischen zwei Auszahlungen ist die Kantons- und Gemeindesteuer etwas tiefer.',
  'Per tutti i capitali di una persona conta la sua età all’ultimo versamento. Con un compleanno tra due versamenti, l’imposta cantonale e comunale è un po’ più bassa.',
);

const SHARED_CUSTODY: Text = t(
  'The 2 % less tax on pension capital for a parent who mainly provides for their children isn’t counted: with shared custody and no child support, the documents don’t say who has it.',
  `La réduction de 2${NB}% de l’impôt sur les prestations en capital pour le parent qui assure l’essentiel de l’entretien n’est pas comptée${NB}: en garde alternée sans contribution d’entretien, les documents ne disent pas qui y a droit.`,
  'Die um 2 % tiefere Steuer auf Kapitalleistungen für den Elternteil, der hauptsächlich für die Kinder aufkommt, ist nicht gerechnet: Bei geteilter Obhut ohne Unterhaltsbeiträge sagen die Dokumente nicht, wer sie erhält.',
  'La riduzione del 2 % dell’imposta sulle prestazioni in capitale per il genitore che provvede in modo prevalente ai figli non è contata: con custodia condivisa e senza alimenti, i documenti non dicono a chi spetta.',
);

/** Who has the cut of art. 33b al. 4: 'open' where the documents don't say. */
function cutFor(input: HouseholdInput<ValaisCantonal>): 'yes' | 'no' | 'open' {
  if (input.civilStatus === 'married') return 'yes';
  const here = (input.children ?? []).filter((c) => c.livesWithYou ?? true);
  if (here.some((c) => c.custody === 'full' || input.childSupport === 'receives')) return 'yes';
  return here.some((c) => c.custody !== 'full') && input.childSupport === 'none' ? 'open' : 'no';
}

/** "2.4274 %", from ten-thousandths of a percent. */
const pc4 = (rate: number, lang: TextLang) => {
  const digits = String(rate).padStart(5, '0');
  const text = `${digits.slice(0, -4)}.${digits.slice(-4)}`.replace(/\.?0+$/, '');
  return `${decimals(text, lang)}${lang === 'fr' ? NB : ' '}%`;
};

/**
 * The rate at a yearly annuity on a scale, times a commune's coefficient in percent (the canton: 100),
 * in ten-thousandths of a percent, at most the law's 4 %.
 */
export function vsLumpSumRate(scale: IndexedScale, annuity: number, coefficient = 100) {
  const own = incomeRate(scale, wholeHundreds(annuity));
  const levied = roundTo(own * coefficient, 100, 1);
  return { own, levied, rate: Math.min(VS_LUMP_SUM_RATE.value.atMost, levied) };
}

export const VS_LUMP_SUM: LumpSumLaw<ValaisCantonal, VsTaxResult> = {
  line: (b) => (b.person === 'p2' ? '1020' : '1010'),
  form: { term: 'Prestations en capital touchées', source: FORM },
  terms: {
    tax: 'impôts cantonal et communal',
    cantonal: 'impôt cantonal',
    communal: 'impôt communal',
    church: 'impôt de culte',
  },
  together: 'couple',
  source: `${LAW} art. 33b (p. 32), art. 6 (p. 5); ${GUIDE} p. 42 and 43`,
  within: { refused: LUMP_SUM_REFUSED.dueCommune('LF art. 189 al. 1') },
  answers: ['children', 'church'],
  // Who someone lives with changes the income tax only (art. 32 al. 3 let. c).
  settled: { living: 'alone' },
  tax({ taxYear, input, amount, benefits, annuitant }): LumpSumWorked | { unsupported: Text[] } {
    const P = vsParamsFor(taxYear);
    const C = communeOf(P.taxYear, input.commune as number);
    const canton = P.income.canton;
    const communes: IndexedScale = { ...P.income.communes.value, index: C.index };
    const { each, low: annuity, high: highest, younger } = yearlyAnnuity(benefits, annuitant);
    const rates = (a: number) => [
      vsLumpSumRate(canton.value, a),
      vsLumpSumRate(communes, a, C.coefficient),
    ];
    const same = (a: number, b: number) => rates(a).every((r, i) => r.rate === rates(b)[i]!.rate);
    const settled = annuity === highest;
    if (!settled && !same(annuity, highest)) return { unsupported: [VS_LUMP_SUM_AGE] };
    const [ofCanton, ofCommune] = rates(annuity) as [
      ReturnType<typeof vsLumpSumRate>,
      ReturnType<typeof vsLumpSumRate>,
    ];
    const worth = new Trace()
      .from(amount)
      .src(`${SHEET} p. 3 (VS)`, ANNUITY_PER_THOUSAND.source)
      .line(
        annuity,
        t(
          'Yearly annuity for the rate (prestations périodiques)',
          'Rente annuelle déterminant le taux (prestations périodiques)',
          'Jährliche Rente für den Satz (prestations périodiques)',
          'Rendita annua per l’aliquota (prestations périodiques)',
        ),
        settled
          ? inEach((l) => {
              const sum = each
                .map((x) => `${chf(x.b.amount.value)} x ${chf(x.factor)}`)
                .join(' + ');
              return {
                en: `${sum} for each CHF 1,000, by age and sex in the federal tax administration’s table: ${chf(annuity)} a year.`,
                fr: `${sum} par CHF 1’000, selon l’âge et le sexe dans la table de l’Administration fédérale des contributions${NB}: ${chf(annuity)} par an.`,
                de: `${sum} je CHF 1’000, nach Alter und Geschlecht in der Tabelle der Eidgenössischen Steuerverwaltung: ${chf(annuity)} im Jahr.`,
                it: `${sum} per ogni CHF 1’000, secondo l’età e il sesso nella tabella dell’Amministrazione federale delle contribuzioni: ${chf(annuity)} l’anno.`,
              }[l];
            })
          : t(
              `Between ${chf(annuity)} and ${chf(highest)} a year, by age and sex in the federal tax administration’s table: the rate is the same.`,
              `Entre ${chf(annuity)} et ${chf(highest)} par an, selon l’âge et le sexe dans la table de l’Administration fédérale des contributions${NB}: le taux est le même.`,
              `Zwischen ${chf(annuity)} und ${chf(highest)} im Jahr, nach Alter und Geschlecht in der Tabelle der Eidgenössischen Steuerverwaltung: Der Satz ist derselbe.`,
              `Tra ${chf(annuity)} e ${chf(highest)} l’anno, secondo l’età e il sesso nella tabella dell’Amministrazione federale delle contribuzioni: l’aliquota è la stessa.`,
            ),
      );
    const cut = cutFor(input);
    const { shareBp, max } = VS_LUMP_SUM_CUT.value;
    const atMost = VS_LUMP_SUM_RATE.value.atMost;

    /** The canton's or the commune's tax: the lump sums at its rate, less the cut. */
    const levy = (
      r: ReturnType<typeof vsLumpSumRate>,
      label: Text,
      scale: Text,
      coefficient: number,
      sources: readonly string[],
    ): Line => {
      const full = mulDiv([amount.amount, r.rate], [1_000_000], 5, 'near');
      const less = cut === 'yes' ? Math.min(max, roundTo(full * shareBp, 10_000, 5)) : 0;
      const due = full - less;
      const tr = new Trace().from(worth, amount).src(...sources, VS_LUMP_SUM_RATE.source);
      if (less) tr.src(VS_LUMP_SUM_CUT.source);
      return tr.line(
        due,
        label,
        inEach((l) => {
          const nb = l === 'fr' ? NB : '';
          const times = coefficient === 100 ? '' : ` x ${decimals(String(coefficient / 100), l)}`;
          const read = `${pc4(r.own, l)}${times}${times ? ` = ${pc4(r.levied, l)}` : ''}`;
          const capped = r.levied > atMost;
          const most = {
            en: `, but at most ${pc4(atMost, l)}`,
            fr: `, mais au plus ${pc4(atMost, l)}`,
            de: `, aber höchstens ${pc4(atMost, l)}`,
            it: `, ma al massimo ${pc4(atMost, l)}`,
          }[l];
          const reduced = {
            en: ` less ${percentCut(l)}`,
            fr: ` moins ${percentCut(l)}`,
            de: ` abzüglich ${percentCut(l)}`,
            it: ` meno ${percentCut(l)}`,
          }[l];
          const rate = {
            en: `The rate of the ${scale.en} at that annuity: ${read}`,
            fr: `Le taux du ${scale.fr} pour cette rente${nb}: ${read}`,
            de: `Der Satz des ${scale.de} für diese Rente: ${read}`,
            it: `L’aliquota della ${scale.it} per questa rendita: ${read}`,
          }[l];
          return `${rate}${capped ? most : ''}. ${chf(amount.amount)} x ${pc4(r.rate, l)} = ${chf(full)}${less ? `${reduced} (${chf(less)})` : ''}${nb}: ${chf(due)}.`;
        }),
      );
    };
    const percentCut = (l: TextLang) =>
      ({
        en: 'the 2 % for couples and parents',
        fr: `les 2${NB}% des couples et des parents`,
        de: 'die 2 % für Paare und Eltern',
        it: 'il 2 % per coppie e genitori',
      })[l];

    const cantonal = levy(
      ofCanton,
      t(
        'Cantonal tax on pension capital (impôt cantonal)',
        'Impôt cantonal sur les prestations en capital',
        'Kantonssteuer auf Kapitalleistungen (impôt cantonal)',
        'Imposta cantonale sulle prestazioni in capitale (impôt cantonal)',
      ),
      t('canton’s scale', 'barème cantonal', 'kantonalen Tarifs', 'tariffa cantonale'),
      100,
      [canton.source],
    );
    const communal = levy(
      ofCommune,
      t(
        `Communal tax on pension capital, ${C.name} (impôt communal)`,
        `Impôt communal sur les prestations en capital, ${C.name}`,
        `Gemeindesteuer auf Kapitalleistungen, ${C.name} (impôt communal)`,
        `Imposta comunale sulle prestazioni in capitale, ${C.name} (impôt communal)`,
      ),
      t(
        `communes’ scale, indexed at ${C.index} % in ${C.name}`,
        `barème communal, indexé à ${C.index}${NB}% à ${C.name}`,
        `kommunalen Tarifs, in ${C.name} indexiert mit ${C.index} %,`,
        `tariffa comunale, a ${C.name} indicizzata al ${C.index} %,`,
      ),
      C.coefficient,
      [P.income.communes.source, P.communes.source, COMMUNAL_TAX.source],
    );
    const levies: LumpSumWorked['levies'] = [
      { of: 'cantonal', line: cantonal },
      { of: 'communal', line: communal },
    ];

    // The church tax of the few communes that levy one: a share of the communal tax.
    // Not counted until each adult says which church they belong to, as on the income.
    const churches = input.people.map((p) => input.cantonal?.church?.[p.id]);
    const members = churches.filter((c) => c === 'catholic').length;
    if (C.catholic && members && !churches.includes(undefined)) {
      const half = members < churches.length ? 2 : 1;
      const due = mulDiv([communal.amount, C.catholic], [10_000, half], 5, 'near');
      levies.push({
        of: 'church',
        line: new Trace()
          .from(communal)
          .src(P.communes.source, CHURCH_TAX.source)
          .line(
            due,
            t(
              'Church tax on pension capital (impôt de culte)',
              'Impôt de culte sur les prestations en capital',
              'Kirchensteuer auf Kapitalleistungen (impôt de culte)',
              'Imposta di culto sulle prestazioni in capitale (impôt de culte)',
            ),
            inEach((l) => {
              const rate = `${decimals(String(C.catholic! / 100), l)}${l === 'fr' ? NB : ' '}%`;
              const from = chf(communal.amount);
              return {
                en: `${rate} of the communal tax ${from}${half === 2 ? ', half of it as one of you is a member' : ''}: ${chf(due)}.`,
                fr: `${rate} de l’impôt communal ${from}${half === 2 ? ', dont la moitié car l’un de vous est membre' : ''}${NB}: ${chf(due)}.`,
                de: `${rate} der Gemeindesteuer ${from}${half === 2 ? ', davon die Hälfte, da eine Person von euch Mitglied ist' : ''}: ${chf(due)}.`,
                it: `${rate} dell’imposta comunale ${from}${half === 2 ? ', la metà perché uno di voi è membro' : ''}: ${chf(due)}.`,
              }[l];
            }),
          ),
      });
    }
    return {
      ...(same(younger, annuity) ? {} : { assumptions: [ONE_AGE] }),
      ...(cut === 'open' ? { notCounted: [SHARED_CUSTODY] } : {}),
      steps: [{ id: 'annuity', line: worth }],
      levies,
    };
  },
};

/** The lump sums' ledger keys, with the return's terms. */
export const VS_LUMP_SUM_KEYS = capitalKeys({
  official: 'Prestations en capital touchées (7)',
  source: FORM,
  date: 'Date du paiement',
});
