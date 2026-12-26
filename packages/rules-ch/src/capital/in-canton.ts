// The separate tax on lump sums from the 2nd pillar (pension fund, vested benefits) and pillar 3a, in
// the cantons other than Geneva (Kapitalleistung aus Vorsorge, prestation en capital provenant de la
// prévoyance, prestazione in capitale della previdenza): a tax of its own, for the year the lump sum
// was received, never part of the progressive income (each canton's law; ch-na-law-lifd art. 38 for
// the federal tax, ../ifd/capital.ts). What differs is how a canton works out its own part: a share
// of the income tariff (Vaud, Zug, Aargau), the rate of a yearly pension (Zurich, Ticino), a tariff
// of its own (Bern, both Basels, Lucerne, Fribourg) or one rate (St. Gallen); whether the spouses'
// lump sums are added up; and which commune taxes it. Its documents say so (`LumpSumLaw`, one per
// canton: packages/rules-<c>, capital.ts).
//
// The tax never depends on the household's other income, so it is worked out on the household
// without it: a home, a business or a missing figure that stops the income tax doesn't stop this one.
//
// Fails closed (not computed, with the reason): a lump sum paid on leaving Switzerland, or for a
// reason other than the three the law treats alike (retirement, a home, self-employment); a person
// whose salary is taxed at source; an arrival from abroad or a departure in the year; a move from
// another canton, which taxes what fell due while you lived there; a move within the canton, unless
// its documents say that the commune of 31 December counts.
import { chf, floorFranc, Trace } from '../core/calc.js';
import { inEach, type TextLang } from '../core/text.js';
import type {
  CapitalBenefitInput,
  CapitalInput,
  CapitalTax,
  EnginePerson,
  HouseholdInput,
  IfdCapitalTax,
  Item,
  Line,
  LumpSumItem,
  TaxResult,
  Text,
} from '../core/types.js';
import { ifdCapitalTax } from '../ifd/capital.js';
import { ifdParamsFor } from '../ifd/params.js';
import type { CapitalView, ResultView, ViewLine } from '../view.js';
import { lumpSumFrom, saidRoughly } from './ledger.js';

const NB = '\u00a0';
type Words = Required<Text>;
const w = (en: string, fr: string, de: string, it: string): Words => ({ en, fr, de, it });

/** The tax year the cantons' documents were read for. Other years are refused. */
export const LUMP_SUM_TAX_YEAR = 2026;

/** The parts of the cantonal and communal tax a canton's law gives. */
export type LumpSumPart = 'cantonal' | 'communal' | 'church' | 'citizens';

/** A line of the working out, with its id in the explanation tree. */
export interface LumpSumStep {
  id: string;
  line: Line;
}

/** What a canton's law works out for one amount: its lines, then what each authority levies. */
export interface LumpSumWorked {
  /** The lines before the levies (the income for the rate, the base tax). */
  steps: LumpSumStep[];
  /** What each authority levies, in the order of the tax bill. */
  levies: { of: LumpSumPart; line: Line }[];
  assumptions?: Text[];
  notCounted?: Text[];
  unverified?: Text[];
}

/** What a canton's law reads: one amount, whose it is, and the household's own tax position. */
export interface LumpSumContext<Cantonal, R extends TaxResult> {
  taxYear: number;
  /** The household without its income, home and business: civil status, children, commune, church. */
  input: HouseholdInput<Cantonal>;
  /** That household's result: the tariff, the commune's multiplier, the churches. */
  result: R;
  icc: NonNullable<R['icc']>;
  couple: boolean;
  /** The lump sums taxed together, and their total in whole francs. */
  benefits: readonly CapitalBenefitInput[];
  amount: Line;
  /** The one whose lump sums they are, where the law taxes each spouse apart. */
  person?: EnginePerson;
  annuitant?: CapitalInput['annuitant'];
}

/** What a canton's documents say about lump sums from the 2nd pillar and pillar 3a. */
export interface LumpSumLaw<Cantonal = unknown, R extends TaxResult = TaxResult> {
  /** The line of the form (its key in the canton's form map), by pillar or person where it has two. */
  line(benefit: Pick<CapitalBenefitInput, 'pillar' | 'person'>): string;
  /** How the form names them, and where. */
  form: { term: string; source: string };
  /** The canton's own words for its taxes, in its language: shown in parentheses. */
  terms: { tax: string } & Readonly<Partial<Record<LumpSumPart, string>>>;
  /** 'couple': the spouses' lump sums of a year are added up. 'person': each spouse's apart. */
  together: 'couple' | 'person';
  /** The law on the separate tax, and that a year's lump sums are added up: manifest id, article. */
  source: string;
  /**
   * A move between two communes of the canton in the year: what the result says when the commune of
   * 31 December taxes the lump sum (`counted`), or why the tax isn't computed (`refused`).
   */
  within: { counted: Words } | { refused: Words };
  /**
   * The canton's own answers this tax needs (its tariff, its commune's part, the churches): the only
   * ones its rules are given, so that nothing else about the household can stop it.
   */
  answers: readonly (keyof Cantonal & string)[];
  /** Answers the income tax can't do without and this tax never uses (a rent), set to nothing. */
  settled?: Partial<Cantonal>;
  /** The cantonal, communal and church tax on one amount, or why it can't be worked out. */
  tax(ctx: LumpSumContext<Cantonal, R>): LumpSumWorked | { unsupported: Text[] };
}

const PILLAR: Record<CapitalBenefitInput['pillar'], Words> = {
  pillar2: w(
    '2nd pillar (pension fund or vested benefits)',
    '2e pilier (caisse de pension ou libre passage)',
    '2. Säule (Pensionskasse oder Freizügigkeit)',
    '2° pilastro (cassa pensione o libero passaggio)',
  ),
  pillar3a: w('pillar 3a', 'pilier 3a', 'Säule 3a', 'pilastro 3a'),
};

const WHO: Record<EnginePerson, Words> = {
  p1: w('you', 'vous', 'du', 'tu'),
  p2: w(
    'your spouse or partner',
    'votre conjoint ou partenaire',
    'dein Partner oder deine Partnerin',
    'il tuo coniuge o partner',
  ),
};
/** " (your spouse or partner)", for a couple only. */
const whose = (person: EnginePerson | undefined, couple: boolean): Words =>
  person && couple ? inEach((l) => ` (${WHO[person][l]})`) : w('', '', '', '');

/** Why the tax on a lump sum isn't computed. */
export const LUMP_SUM_REFUSED = {
  year: w(
    `Tax on pension capital not computed: the canton’s documents were read for ${LUMP_SUM_TAX_YEAR} only.`,
    `Impôt sur les prestations en capital non calculé${NB}: les documents du canton ont été lus pour ${LUMP_SUM_TAX_YEAR} seulement.`,
    `Steuer auf Kapitalleistungen nicht berechnet: Die Dokumente des Kantons wurden nur für ${LUMP_SUM_TAX_YEAR} gelesen.`,
    `Imposta sulle prestazioni in capitale non calcolata: i documenti del cantone sono stati letti solo per il ${LUMP_SUM_TAX_YEAR}.`,
  ),
  leaving: w(
    'Tax on pension capital not computed: a lump sum paid on leaving Switzerland is taxed at source, once you live abroad (LIFD art. 96). Taxpresso doesn’t support it yet.',
    `Impôt sur les prestations en capital non calculé${NB}: un capital versé lors d’un départ de Suisse est imposé à la source, une fois que vous habitez à l’étranger (LIFD art. 96). Taxpresso ne le prend pas encore en charge.`,
    'Steuer auf Kapitalleistungen nicht berechnet: Eine beim Wegzug aus der Schweiz ausbezahlte Kapitalleistung wird an der Quelle besteuert, sobald du im Ausland wohnst (DBG Art. 96). Taxpresso unterstützt das noch nicht.',
    'Imposta sulle prestazioni in capitale non calcolata: un capitale versato alla partenza dalla Svizzera è tassato alla fonte, una volta che abiti all’estero (LIFD art. 96). Taxpresso non lo supporta ancora.',
  ),
  other: w(
    'Tax on pension capital not computed: a lump sum paid for another reason (disability, a death, a divorce, a transfer) may be taxed otherwise or not at all. Taxpresso doesn’t support it yet.',
    `Impôt sur les prestations en capital non calculé${NB}: un capital versé pour un autre motif (invalidité, décès, divorce, transfert) peut être imposé autrement ou pas du tout. Taxpresso ne le prend pas encore en charge.`,
    'Steuer auf Kapitalleistungen nicht berechnet: Eine aus einem anderen Grund ausbezahlte Kapitalleistung (Invalidität, Todesfall, Scheidung, Übertragung) wird vielleicht anders oder gar nicht besteuert. Taxpresso unterstützt das noch nicht.',
    'Imposta sulle prestazioni in capitale non calcolata: un capitale versato per un altro motivo (invalidità, decesso, divorzio, trasferimento) può essere tassato diversamente o non esserlo affatto. Taxpresso non lo supporta ancora.',
  ),
  atSource: (who: Words): Words =>
    w(
      `Tax on pension capital not computed: the salary of the person who received it is taxed at source${who.en}, and how such a lump sum is taxed then depends on their permit and their return. Taxpresso doesn’t support it yet.`,
      `Impôt sur les prestations en capital non calculé${NB}: le salaire de la personne qui l’a reçu est imposé à la source${who.fr}, et l’imposition d’un tel capital dépend alors de son permis et de sa déclaration. Taxpresso ne le prend pas encore en charge.`,
      `Steuer auf Kapitalleistungen nicht berechnet: Der Lohn der Person, die sie erhalten hat, wird an der Quelle besteuert${who.de}, und wie eine solche Kapitalleistung dann besteuert wird, hängt von der Bewilligung und der Steuererklärung ab. Taxpresso unterstützt das noch nicht.`,
      `Imposta sulle prestazioni in capitale non calcolata: il salario della persona che l’ha ricevuto è tassato alla fonte${who.it}, e la tassazione di un tale capitale dipende allora dal permesso e dalla dichiarazione. Taxpresso non lo supporta ancora.`,
    ),
  arrived: w(
    'Tax on pension capital not computed: you arrived from abroad this year, and a lump sum paid before you arrived is not taxed here. Taxpresso doesn’t support it yet.',
    `Impôt sur les prestations en capital non calculé${NB}: vous arrivez de l’étranger cette année, et un capital versé avant votre arrivée n’est pas imposé ici. Taxpresso ne le prend pas encore en charge.`,
    'Steuer auf Kapitalleistungen nicht berechnet: Du bist dieses Jahr aus dem Ausland zugezogen, und eine vor dem Zuzug ausbezahlte Kapitalleistung wird hier nicht besteuert. Taxpresso unterstützt das noch nicht.',
    'Imposta sulle prestazioni in capitale non calcolata: sei arrivato dall’estero quest’anno, e un capitale versato prima del tuo arrivo non è tassato qui. Taxpresso non lo supporta ancora.',
  ),
  left: w(
    'Tax on pension capital not computed: you left Switzerland this year, and a lump sum paid once you live abroad is taxed at source (LIFD art. 96). Taxpresso doesn’t support it yet.',
    `Impôt sur les prestations en capital non calculé${NB}: vous avez quitté la Suisse cette année, et un capital versé une fois que vous habitez à l’étranger est imposé à la source (LIFD art. 96). Taxpresso ne le prend pas encore en charge.`,
    'Steuer auf Kapitalleistungen nicht berechnet: Du bist dieses Jahr aus der Schweiz weggezogen, und eine Kapitalleistung, die ausbezahlt wird, wenn du im Ausland wohnst, wird an der Quelle besteuert (DBG Art. 96). Taxpresso unterstützt das noch nicht.',
    'Imposta sulle prestazioni in capitale non calcolata: hai lasciato la Svizzera quest’anno, e un capitale versato quando abiti all’estero è tassato alla fonte (LIFD art. 96). Taxpresso non lo supporta ancora.',
  ),
  /** The canton where you lived when it fell due taxes it: ch-na-law-lhid art. 4b al. 1 (p. 4). */
  otherCanton: w(
    `Tax on pension capital not computed: you moved here from another canton this year, and a lump sum is taxed by the canton where you lived when it was paid, not by the one of 31 December (LHID art. 4b al. 1). Taxpresso doesn’t support it yet.`,
    `Impôt sur les prestations en capital non calculé${NB}: vous venez d’un autre canton cette année, et un capital est imposé par le canton où vous habitiez quand il a été versé, pas par celui du 31 décembre (LHID art. 4b al. 1). Taxpresso ne le prend pas encore en charge.`,
    `Steuer auf Kapitalleistungen nicht berechnet: Du bist dieses Jahr aus einem anderen Kanton zugezogen, und eine Kapitalleistung besteuert der Kanton, in dem du bei der Auszahlung gewohnt hast, nicht der vom 31. Dezember (StHG Art. 4b Abs. 1). Taxpresso unterstützt das noch nicht.`,
    `Imposta sulle prestazioni in capitale non calcolata: sei arrivato da un altro cantone quest’anno, e un capitale è tassato dal cantone in cui abitavi quando è stato versato, non da quello del 31 dicembre (LAID art. 4b cpv. 1). Taxpresso non lo supporta ancora.`,
  ),
  /** A move within the canton: the commune of the day it fell due taxes it, says `source`. */
  dueCommune: (source: string): Words =>
    w(
      `Cantonal and communal tax on pension capital not computed: you moved to another commune this year, and this tax goes by the commune where you lived when the lump sum was paid (${source}). Taxpresso only knows the one of 31 December.`,
      `Impôt cantonal et communal sur les prestations en capital non calculé${NB}: vous avez changé de commune cette année, et cet impôt suit la commune où vous habitiez quand le capital a été versé (${source}). Taxpresso ne connaît que celle du 31 décembre.`,
      `Kantons- und Gemeindesteuer auf Kapitalleistungen nicht berechnet: Du bist dieses Jahr in eine andere Gemeinde gezogen, und für diese Steuer zählt die Gemeinde, in der du bei der Auszahlung gewohnt hast (${source}). Taxpresso kennt nur die vom 31. Dezember.`,
      `Imposta cantonale e comunale sulle prestazioni in capitale non calcolata: quest’anno hai cambiato comune, e per questa imposta conta il comune in cui abitavi quando il capitale è stato versato (${source}). Taxpresso conosce solo quello del 31 dicembre.`,
    ),
  /** A move within the canton: the documents don't say which commune taxes a lump sum. */
  openCommune: w(
    'Cantonal and communal tax on pension capital not computed: you moved to another commune this year, and the canton’s documents don’t say whether the commune where you lived when the lump sum was paid or the one of 31 December taxes it.',
    `Impôt cantonal et communal sur les prestations en capital non calculé${NB}: vous avez changé de commune cette année, et les documents du canton ne disent pas si c’est la commune où vous habitiez quand le capital a été versé ou celle du 31 décembre qui l’impose.`,
    'Kantons- und Gemeindesteuer auf Kapitalleistungen nicht berechnet: Du bist dieses Jahr in eine andere Gemeinde gezogen, und die Dokumente des Kantons sagen nicht, ob die Gemeinde bei der Auszahlung oder die vom 31. Dezember sie besteuert.',
    'Imposta cantonale e comunale sulle prestazioni in capitale non calcolata: quest’anno hai cambiato comune, e i documenti del cantone non dicono se la tassa il comune in cui abitavi quando il capitale è stato versato o quello del 31 dicembre.',
  ),
  /** The household itself stops its canton's rules (a tariff the answers don't settle). */
  household: w(
    'Cantonal and communal tax on pension capital not computed, because the tariff of your household isn’t settled: the reason is listed here too.',
    `Impôt cantonal et communal sur les prestations en capital non calculé, parce que le barème de votre ménage n’est pas établi${NB}: la raison figure aussi ici.`,
    'Kantons- und Gemeindesteuer auf Kapitalleistungen nicht berechnet, weil der Tarif deines Haushalts nicht feststeht: Der Grund steht ebenfalls hier.',
    'Imposta cantonale e comunale sulle prestazioni in capitale non calcolata, perché la tariffa della tua economia domestica non è stabilita: anche il motivo è indicato qui.',
  ),
  federalScale: w(
    'Federal tax on pension capital not computed, because the federal scale of your household isn’t settled.',
    'Impôt fédéral sur les prestations en capital non calculé, parce que le barème fédéral de votre ménage n’est pas établi.',
    'Bundessteuer auf Kapitalleistungen nicht berechnet, weil der Bundestarif deines Haushalts nicht feststeht.',
    'Imposta federale sulle prestazioni in capitale non calcolata, perché la tariffa federale della tua economia domestica non è stabilita.',
  ),
  /** A buy-in and a lump sum from the 2nd pillar in one year: ch-na-law-lpp art. 79b al. 3 (p. 66). */
  buyIn: w(
    'Tax on your income not computed: the same person bought into a pension fund and took a lump sum from the 2nd pillar this year. The benefits of a buy-in can’t be paid as a lump sum for three years (LPP art. 79b al. 3), so the tax office may take back its deduction, and the documents don’t say how much. The tax on the lump sum itself is computed.',
    `Impôt sur votre revenu non calculé${NB}: la même personne a fait un rachat dans une caisse de pension et reçu un capital du 2e pilier cette année. Les prestations d’un rachat ne peuvent pas être versées en capital pendant trois ans (LPP art. 79b al. 3)${NB}: l’administration peut supprimer sa déduction, et les documents ne disent pas de combien. L’impôt sur le capital lui-même est calculé.`,
    'Steuer auf deinem Einkommen nicht berechnet: Dieselbe Person hat sich dieses Jahr in eine Pensionskasse eingekauft und eine Kapitalleistung aus der 2. Säule bezogen. Leistungen aus einem Einkauf dürfen drei Jahre lang nicht als Kapital ausbezahlt werden (BVG Art. 79b Abs. 3), deshalb kann das Steueramt den Abzug wieder aufrechnen, und die Dokumente sagen nicht, um wie viel. Die Steuer auf der Kapitalleistung selbst ist berechnet.',
    'Imposta sul tuo reddito non calcolata: quest’anno la stessa persona ha fatto un riscatto in una cassa pensione e ha ricevuto un capitale del 2° pilastro. Le prestazioni di un riscatto non possono essere versate in capitale per tre anni (LPP art. 79b cpv. 3), quindi l’ufficio di tassazione può riprenderne la deduzione, e i documenti non dicono in che misura. L’imposta sul capitale stesso è calcolata.',
  ),
} as const;

/** What the result says about a household's lump sums. */
export const LUMP_SUM_SAID = {
  otherYear: (pillar: CapitalBenefitInput['pillar'], date: string, taxYear: number): Words => {
    const y = date.slice(0, 4);
    return w(
      `A lump sum from ${PILLAR[pillar].en} paid on ${date}: it belongs to the tax of ${y}, not ${taxYear} (LIFD art. 38 al. 1bis).`,
      `Un capital du ${PILLAR[pillar].fr} versé le ${date}${NB}: il relève de l’impôt ${y}, pas ${taxYear} (LIFD art. 38 al. 1bis).`,
      `Eine Kapitalleistung (${PILLAR[pillar].de}), ausbezahlt am ${date}: Sie gehört zur Steuer ${y}, nicht ${taxYear} (DBG Art. 38 Abs. 1bis).`,
      `Un capitale (${PILLAR[pillar].it}) versato il ${date}: rientra nell’imposta del ${y}, non del ${taxYear} (LIFD art. 38 cpv. 1bis).`,
    );
  },
  noDate: (taxYear: number): Words =>
    w(
      `Pension capital: an attestation without its date is counted for ${taxYear}, the year it is for.`,
      `Prestations en capital${NB}: une attestation sans date est comptée pour ${taxYear}, l’année qu’elle concerne.`,
      `Kapitalleistungen der Vorsorge: Eine Bescheinigung ohne Datum wird für ${taxYear} gezählt, das Jahr, das sie betrifft.`,
      `Prestazioni in capitale: un’attestazione senza data è conteggiata per il ${taxYear}, l’anno a cui si riferisce.`,
    ),
  noReason: w(
    'Pension capital: the reason for the payment isn’t read on its attestation. Taxpresso counts it as paid for retirement, a home or self-employment, which are taxed the same way. If it was paid because you left Switzerland, or for another reason, say so: its tax is then not computed.',
    `Prestations en capital${NB}: le motif du versement n’est pas lu sur l’attestation. Taxpresso le compte comme versé pour la retraite, un logement ou une activité indépendante, imposés de la même façon. S’il a été versé pour un départ de Suisse ou pour un autre motif, dites-le${NB}: son impôt n’est alors pas calculé.`,
    'Kapitalleistungen der Vorsorge: Der Grund der Auszahlung wird auf der Bescheinigung nicht gelesen. Taxpresso behandelt sie als für die Pensionierung, Wohneigentum oder eine selbständige Erwerbstätigkeit ausbezahlt, die gleich besteuert werden. Wenn sie wegen eines Wegzugs aus der Schweiz oder aus einem anderen Grund ausbezahlt wurde, sag es: Dann wird ihre Steuer nicht berechnet.',
    'Prestazioni in capitale: il motivo del versamento non è letto sull’attestazione. Taxpresso lo considera versato per il pensionamento, un’abitazione o un’attività indipendente, tassati allo stesso modo. Se è stato versato perché hai lasciato la Svizzera, o per un altro motivo, dillo: in tal caso la sua imposta non viene calcolata.',
  ),
  apart: w(
    'Pension capital: each spouse’s lump sums are taxed on their own for the cantonal tax, and the two together for the federal tax.',
    `Prestations en capital${NB}: les capitaux de chaque conjoint sont imposés séparément pour l’impôt cantonal, et ensemble pour l’impôt fédéral.`,
    'Kapitalleistungen der Vorsorge: Für die Kantonssteuer werden die Kapitalleistungen jedes Ehegatten für sich besteuert, für die Bundessteuer beide zusammen.',
    'Prestazioni in capitale: per l’imposta cantonale i capitali di ciascun coniuge sono tassati separatamente, per l’imposta federale insieme.',
  ),
} as const;

const PART: Record<LumpSumPart | 'base', Words> = {
  base: w(
    'Base tax on pension capital',
    'Impôt de base sur les prestations en capital',
    'Einfache Steuer auf Kapitalleistungen',
    'Imposta di base sulle prestazioni in capitale',
  ),
  cantonal: w(
    'Cantonal tax on pension capital',
    'Impôt cantonal sur les prestations en capital',
    'Kantonssteuer auf Kapitalleistungen',
    'Imposta cantonale sulle prestazioni in capitale',
  ),
  communal: w(
    'Communal tax on pension capital',
    'Impôt communal sur les prestations en capital',
    'Gemeindesteuer auf Kapitalleistungen',
    'Imposta comunale sulle prestazioni in capitale',
  ),
  church: w(
    'Church tax on pension capital',
    'Impôt ecclésiastique sur les prestations en capital',
    'Kirchensteuer auf Kapitalleistungen',
    'Imposta di culto sulle prestazioni in capitale',
  ),
  citizens: w(
    'Civic community tax on pension capital',
    'Impôt de la commune bourgeoise sur les prestations en capital',
    'Bürgersteuer auf Kapitalleistungen',
    'Imposta del patriziato sulle prestazioni in capitale',
  ),
};
/** A part's label, with the canton's own word for it. */
const partLabel = (part: LumpSumPart | 'base', term: string | undefined): Text =>
  inEach((l) => `${PART[part][l]}${term ? ` (${term})` : ''}`);

/** How a figure of this tax is rounded, in words. */
export const LUMP_SUM_ROUNDING = {
  centime: w('to the centime', 'au centime', 'auf den Rappen', 'al centesimo'),
  five: w('to 5 centimes', 'aux 5 centimes', 'auf 5 Rappen', 'ai 5 centesimi'),
  ten: w('to 10 centimes', 'aux 10 centimes', 'auf 10 Rappen', 'ai 10 centesimi'),
} as const;

/**
 * The base tax of a lump sum (einfache Steuer, impôt de base): the amount every authority's
 * multiplier applies to. `how` says how it was found; `term` is the canton's word for it.
 */
export function lumpSumBase(o: {
  from: Line;
  amount: number;
  how: Text;
  sources: readonly string[];
  term?: string;
}): LumpSumStep {
  return {
    id: 'base',
    line: new Trace()
      .from(o.from)
      .src(...o.sources)
      .line(o.amount, partLabel('base', o.term), o.how),
  };
}

/** What one authority levies: the base tax times its multiplier. */
export function lumpSumLevy(o: {
  of: LumpSumPart;
  base: Line;
  amount: number;
  /** The multiplier as printed: "95 %", "1.54". */
  rate: (lang: TextLang) => string;
  /** Whose it is: "multiplier of the canton (Steuerfuss)". */
  what: Text;
  rounding: Text;
  sources: readonly string[];
  /** The canton's word for this tax. */
  term?: string;
}): { of: LumpSumPart; line: Line } {
  return {
    of: o.of,
    line: new Trace()
      .from(o.base)
      .src(...o.sources)
      .line(
        o.amount,
        partLabel(o.of, o.term),
        inEach(
          (l) =>
            `${chf(o.base.amount)} x ${o.rate(l)} (${o.what[l]}), ${o.rounding[l]}${l === 'fr' ? NB : ''}: ${chf(o.amount)}.`,
        ),
      ),
  };
}

/** The year of a YYYY-MM-DD date. */
const yearOf = (date: string) => Number(date.slice(0, 4));

const add = (list: readonly Text[], more: readonly Text[]): Text[] => {
  const out = [...list];
  for (const x of more) if (!out.some((n) => n.en === x.en)) out.push(x);
  return out;
};

/** The household without what its other taxes rest on: who they are, where, their churches. */
function bare<C, R extends TaxResult>(
  input: HouseholdInput<C>,
  law: LumpSumLaw<C, R>,
): HouseholdInput<C> {
  const { taxYear, commune, civilStatus, children, childSupport, ifdParentalScale, cantonal } =
    input;
  const own = Object.fromEntries(
    law.answers.filter((k) => cantonal?.[k] !== undefined).map((k) => [k, cantonal![k]]),
  ) as Partial<C>;
  return {
    taxYear,
    commune,
    civilStatus,
    people: input.people.map((p) => ({ id: p.id })),
    ...(children
      ? {
          children: children.map((c) => {
            const child = { ...c };
            delete child.childcare;
            return child;
          }),
        }
      : {}),
    ...(childSupport ? { childSupport } : {}),
    ...(ifdParentalScale !== undefined ? { ifdParentalScale } : {}),
    cantonal: { ...own, ...law.settled } as C,
  };
}

/** A person's buy-ins of the year into a pension fund, paid directly or from the salary. */
const boughtIn = (input: HouseholdInput, person: EnginePerson) => {
  const p = input.people.find((x) => x.id === person);
  return (
    (p?.pensionBuyIn?.value ?? 0) > 0 ||
    (p?.employments ?? []).some((e) => (e.pensionBuyIn?.value ?? 0) > 0)
  );
};

/** One item per lump sum, on the form's line. */
function itemOf<C, R extends TaxResult>(
  law: LumpSumLaw<C, R>,
  b: CapitalBenefitInput,
): LumpSumItem {
  const trace = new Trace().src(law.form.source);
  const v = trace.a(b.amount);
  const from = lumpSumFrom(b);
  const when = b.date
    ? w(
        `, paid on ${b.date}`,
        `, versé le ${b.date}`,
        `, ausbezahlt am ${b.date}`,
        `, versato il ${b.date}`,
      )
    : w('', '', '', '');
  return {
    code: law.line(b),
    person: b.person,
    ...(b.id ? { id: b.id } : {}),
    pillar: b.pillar,
    ...(b.date ? { date: b.date } : {}),
    ...trace.line(
      v,
      w(
        `Pension capital (${law.form.term})`,
        `Prestations en capital (${law.form.term})`,
        `Kapitalleistungen (${law.form.term})`,
        `Prestazioni in capitale (${law.form.term})`,
      ),
      w(
        `Lump sum from ${PILLAR[b.pillar].en}${when.en}, ${from.en}: ${chf(v)}.`,
        `Capital du ${PILLAR[b.pillar].fr}${when.fr}, ${from.fr}${NB}: ${chf(v)}.`,
        `Kapitalleistung (${PILLAR[b.pillar].de})${when.de}, ${from.de}: ${chf(v)}.`,
        `Capitale (${PILLAR[b.pillar].it})${when.it}, ${from.it}: ${chf(v)}.`,
      ),
    ),
  };
}

/** Lump sums added up for one tax, in whole francs. */
function addedUp(items: readonly Item[], who: Words, sources: readonly string[]): Line {
  const total = floorFranc(items.reduce((s, i) => s + i.amount, 0));
  const n = items.length;
  return new Trace()
    .src(...sources)
    .from(...items)
    .line(
      total,
      w(
        'Pension capital of the year',
        'Prestations en capital de l’année',
        'Kapitalleistungen des Jahres',
        'Prestazioni in capitale dell’anno',
      ),
      w(
        `${n === 1 ? 'The lump sum' : `The ${n} lump sums`} of the year${who.en}, added up for one tax, in whole francs: ${chf(total)}.`,
        `${n === 1 ? 'Le capital' : `Les ${n} capitaux`} de l’année${who.fr}, additionnés pour un seul impôt, en francs entiers${NB}: ${chf(total)}.`,
        `${n === 1 ? 'Die Kapitalleistung' : `Die ${n} Kapitalleistungen`} des Jahres${who.de}, für eine einzige Steuer zusammengezählt, in ganzen Franken: ${chf(total)}.`,
        `${n === 1 ? 'Il capitale' : `I ${n} capitali`} dell’anno${who.it}, sommati per un’unica imposta, in franchi interi: ${chf(total)}.`,
      ),
    );
}

const BOTH = w(
  ', both spouses’ together',
  ', ceux des deux conjoints ensemble',
  ', die beider Ehegatten zusammen',
  ', quelli dei due coniugi insieme',
);
const LIFD_SPOUSES = 'ch-na-law-lifd art. 9 al. 1 (p. 5)';
const LIFD_YEAR = 'ch-na-law-lifd art. 38 al. 1bis (p. 32)';
const LIFD_APART = 'ch-na-law-lifd art. 38 al. 1 (p. 32)';

/** What the lump sums add to a result. */
interface Outcome {
  capital?: CapitalTax;
  secondPillar: EnginePerson[];
  unsupported: Text[];
  notCounted: Text[];
  assumptions: Text[];
  unverified: Text[];
}

/** Why neither tax is computed, by what the household said and what its attestations say. */
function refusals<C>(
  input: HouseholdInput<C>,
  capital: CapitalInput,
  counted: readonly CapitalBenefitInput[],
): Text[] {
  const out: Text[] = [];
  const couple = input.people.length > 1;
  if (input.taxYear !== LUMP_SUM_TAX_YEAR) out.push(LUMP_SUM_REFUSED.year);
  if (counted.some((b) => b.reason === 'leaving')) out.push(LUMP_SUM_REFUSED.leaving);
  if (counted.some((b) => b.reason === 'other')) out.push(LUMP_SUM_REFUSED.other);
  for (const person of new Set(counted.map((b) => b.person))) {
    if (capital.atSource?.includes(person)) {
      out.push(LUMP_SUM_REFUSED.atSource(whose(person, couple)));
    }
  }
  const arrived = capital.arrivedFromAbroad || input.period?.kind === 'arrival';
  const left = capital.leftSwitzerland || input.period?.kind === 'departure';
  if (arrived) out.push(LUMP_SUM_REFUSED.arrived);
  if (left) out.push(LUMP_SUM_REFUSED.left);
  if (capital.moved === 'from_other_canton') {
    out.push(LUMP_SUM_REFUSED.otherCanton);
  }
  return out;
}

/** The cantonal, communal and church tax on every lump sum counted, or why it isn't computed. */
function cantonalTax<C, R extends TaxResult>(
  input: HouseholdInput<C>,
  capital: CapitalInput,
  counted: readonly CapitalBenefitInput[],
  items: readonly Item[],
  all: Line,
  result: R,
  law: LumpSumLaw<C, R>,
): { icc: CapitalTax['icc'] } & Omit<Outcome, 'capital' | 'secondPillar'> {
  const said = {
    unsupported: [] as Text[],
    notCounted: [] as Text[],
    assumptions: [] as Text[],
    unverified: [] as Text[],
  };
  if (capital.moved === 'within_canton') {
    if ('refused' in law.within) return { icc: null, ...said, unsupported: [law.within.refused] };
    said.assumptions.push(law.within.counted);
  }
  const icc = result.icc as NonNullable<R['icc']> | null;
  if (!icc) {
    return {
      icc: null,
      ...said,
      unsupported: add([LUMP_SUM_REFUSED.household], result.unsupported),
    };
  }
  const couple = input.people.length > 1;
  const owners = [...new Set(counted.map((b) => b.person))];
  const apart = law.together === 'person' && owners.length > 1;
  // One tax on everything together, or one per spouse.
  const groups: { person?: EnginePerson; benefits: CapitalBenefitInput[]; amount: Line }[] = apart
    ? owners.map((person) => ({
        person,
        benefits: counted.filter((b) => b.person === person),
        amount: addedUp(
          items.filter((i) => i.person === person),
          whose(person, true),
          [law.source],
        ),
      }))
    : [
        {
          ...(law.together === 'person' ? { person: owners[0]! } : {}),
          benefits: [...counted],
          amount: all,
        },
      ];
  if (apart) said.assumptions.push(LUMP_SUM_SAID.apart);
  const steps: LumpSumStep[] = [];
  const levies: Line[] = [];
  for (const g of groups) {
    const out = law.tax({
      taxYear: input.taxYear,
      input,
      result,
      icc,
      couple,
      benefits: g.benefits,
      amount: g.amount,
      ...(g.person ? { person: g.person } : {}),
      ...(capital.annuitant ? { annuitant: capital.annuitant } : {}),
    });
    if ('unsupported' in out) {
      return { icc: null, ...said, unsupported: add(said.unsupported, out.unsupported) };
    }
    const id = (x: string) => (apart ? `${g.person}.${x}` : x);
    const of = apart ? whose(g.person, true) : w('', '', '', '');
    const named = (line: Line): Line =>
      apart ? { ...line, label: inEach((l) => `${line.label[l]}${of[l]}`) } : line;
    if (apart) steps.push({ id: id('amount'), line: named(g.amount) });
    steps.push(...out.steps.map((s) => ({ id: id(s.id), line: named(s.line) })));
    steps.push(...out.levies.map((s) => ({ id: id(s.of), line: named(s.line) })));
    levies.push(...out.levies.map((s) => named(s.line)));
    said.assumptions = add(said.assumptions, out.assumptions ?? []);
    said.notCounted = add(said.notCounted, out.notCounted ?? []);
    said.unverified = add(said.unverified, out.unverified ?? []);
  }
  const total = levies.reduce((s, l) => s + l.amount, 0);
  const tax = new Trace()
    .src(law.source)
    .from(...levies)
    .line(
      total,
      w(
        `Cantonal and communal tax on pension capital (${law.terms.tax})`,
        `Impôt cantonal et communal sur les prestations en capital (${law.terms.tax})`,
        `Kantons- und Gemeindesteuer auf Kapitalleistungen (${law.terms.tax})`,
        `Imposta cantonale e comunale sulle prestazioni in capitale (${law.terms.tax})`,
      ),
      inEach(
        (lang) =>
          `${levies.map((l) => `${l.label[lang]} ${chf(l.amount)}`).join(' + ')} = ${chf(total)}.`,
      ),
    );
  return { icc: { tax, steps }, ...said };
}

/** The two taxes together, when both are computed. */
function both(icc: Line, ifd: Line, law: string): Line {
  const total = icc.amount + ifd.amount;
  return new Trace()
    .from(icc, ifd)
    .src(law, LIFD_APART)
    .line(
      total,
      w(
        'Tax on pension capital (taxed apart)',
        'Impôt sur les prestations en capital (imposées à part)',
        'Steuer auf Kapitalleistungen (separat besteuert)',
        'Imposta sulle prestazioni in capitale (tassate a parte)',
      ),
      w(
        `Cantonal and communal ${chf(icc.amount)} + federal ${chf(ifd.amount)} = ${chf(total)}, a tax of its own, apart from the tax on your income.`,
        `Cantonal et communal ${chf(icc.amount)} + fédéral ${chf(ifd.amount)} = ${chf(total)}, un impôt distinct de l’impôt sur votre revenu.`,
        `Kanton und Gemeinde ${chf(icc.amount)} + Bund ${chf(ifd.amount)} = ${chf(total)}, eine eigene Steuer, getrennt von der Steuer auf deinem Einkommen.`,
        `Cantonale e comunale ${chf(icc.amount)} + federale ${chf(ifd.amount)} = ${chf(total)}, un’imposta a sé, separata dall’imposta sul tuo reddito.`,
      ),
    );
}

/** The separate tax on the household's lump sums of the year, and what to say about it. */
function lumpSumTax<C, R extends TaxResult>(
  input: HouseholdInput<C>,
  capital: CapitalInput,
  law: LumpSumLaw<C, R>,
  compute: (input: HouseholdInput<C>) => R,
): Outcome {
  const out: Outcome = {
    secondPillar: [],
    unsupported: [],
    notCounted: [],
    assumptions: [],
    unverified: [],
  };
  // Each counts for the year it was paid (LIFD art. 38 al. 1bis; each canton's law).
  const counted = capital.benefits.filter((b) => !b.date || yearOf(b.date) === input.taxYear);
  out.notCounted = add(
    [],
    capital.benefits
      .filter((b) => !counted.includes(b))
      .map((b) => LUMP_SUM_SAID.otherYear(b.pillar, b.date!, input.taxYear)),
  );
  if (!counted.length) return out;
  // A rough amount has no paper to miss anything on: ./ledger.ts says what it is counted as.
  const papers = counted.filter((b) => !saidRoughly(b));
  if (papers.some((b) => !b.date)) out.assumptions.push(LUMP_SUM_SAID.noDate(input.taxYear));
  if (papers.some((b) => !b.reason)) out.assumptions.push(LUMP_SUM_SAID.noReason);
  const items = counted.map((b) => itemOf(law, b));
  const couple = input.people.length > 1;
  const amount = addedUp(items, couple ? BOTH : w('', '', '', ''), [
    law.source,
    LIFD_SPOUSES,
    LIFD_YEAR,
  ]);
  out.secondPillar = [
    ...new Set(counted.filter((b) => b.pillar === 'pillar2').map((b) => b.person)),
  ];
  const head = { items, amount, secondPillar: out.secondPillar.length > 0 };
  const refused = refusals(input, capital, counted);
  if (refused.length > 0) {
    out.unsupported = refused;
    out.capital = { ...head, icc: null, ifd: null, total: null };
    return out;
  }

  const household = bare(input, law);
  const result = compute(household);
  const canton = cantonalTax(household, capital, counted, items, amount, result, law);
  out.unsupported = add(out.unsupported, canton.unsupported);
  out.notCounted = add(out.notCounted, canton.notCounted);
  out.assumptions = add(out.assumptions, canton.assumptions);
  out.unverified = add(out.unverified, canton.unverified);
  let ifd: IfdCapitalTax | null = null;
  if (!result.ifd) out.unsupported = add(out.unsupported, [LUMP_SUM_REFUSED.federalScale]);
  else {
    const f = ifdCapitalTax(ifdParamsFor(input.taxYear), amount, result.ifd.scale, input.taxYear);
    if ('unsupported' in f) out.unsupported = add(out.unsupported, [f.unsupported]);
    else {
      ifd = f.tax;
      out.unverified = add(out.unverified, f.unverified);
    }
  }
  out.capital = {
    ...head,
    icc: canton.icc,
    ifd,
    total: canton.icc && ifd ? both(canton.icc.tax, ifd.tax, law.source) : null,
  };
  return out;
}

/**
 * A canton's return with the tax on its household's lump sums beside it (`TaxResult.capital`), never
 * in its total. `compute` is the canton's own computeReturn, which never sees them. A buy-in and a
 * lump sum from the 2nd pillar of one person in one year: the income tax isn't computed.
 */
export function lumpSumReturn<C, R extends TaxResult>(
  input: HouseholdInput<C>,
  law: LumpSumLaw<C, R>,
  compute: (input: HouseholdInput<C>) => R,
): R {
  const { capital, ...own } = input;
  const r = compute(own);
  if (!capital?.benefits.length) return r;
  const x = lumpSumTax(own, capital, law, compute);
  const buyIn = x.secondPillar.some((p) => boughtIn(input, p));
  return {
    ...r,
    ...(buyIn ? { icc: null, ifd: null, total: null } : {}),
    ...(x.capital ? { capital: x.capital } : {}),
    needsOk: r.needsOk + (x.capital?.items.filter((i) => i.needsOk).length ?? 0),
    unsupported: add(r.unsupported, [...x.unsupported, ...(buyIn ? [LUMP_SUM_REFUSED.buyIn] : [])]),
    notCounted: add(r.notCounted, x.notCounted),
    assumptions: add(r.assumptions, x.assumptions),
    unverifiedRules: add(r.unverifiedRules, x.unverified),
  };
}

/** Every line of the tax on the lump sums with a stable id. */
export function lumpSumLines(r: TaxResult): ViewLine[] {
  const c = r.capital;
  if (!c) return [];
  return [
    { id: 'capital.amount', line: c.amount },
    ...(c.icc?.steps ?? []).map((s) => ({ id: `capital.${s.id}`, line: s.line })),
    ...(c.icc ? [{ id: 'capital.icc', line: c.icc.tax }] : []),
    ...(c.ifd
      ? [
          { id: 'capital.ifd.scaleIncome', line: c.ifd.scaleIncome },
          { id: 'capital.ifd.scaleTax', line: c.ifd.scaleTax },
          { id: 'capital.ifd', line: c.ifd.tax },
        ]
      : []),
    ...(c.total ? [{ id: 'capital.total', line: c.total }] : []),
  ];
}

/** The tax on pension capital as the views show it: its rows sit with the taxes, outside the total. */
function capitalView(r: TaxResult, term: string): CapitalView | undefined {
  const c = r.capital;
  if (!c) return undefined;
  return {
    amount: {
      id: 'capital.amount',
      label: w(
        `Pension capital of the year (${term})`,
        `Prestations en capital de l’année (${term})`,
        `Kapitalleistungen des Jahres (${term})`,
        `Prestazioni in capitale dell’anno (${term})`,
      ),
      line: c.amount,
    },
    rows: [
      ...(c.icc
        ? [
            {
              id: 'capital.icc',
              label: w(
                'Pension capital, cantonal and communal tax (not in the total)',
                'Prestations en capital, impôt cantonal et communal (non compris dans le total)',
                'Kapitalleistungen, Kantons- und Gemeindesteuer (nicht im Total)',
                'Prestazioni in capitale, imposta cantonale e comunale (non compresa nel totale)',
              ),
              line: c.icc.tax,
            },
          ]
        : []),
      ...(c.ifd
        ? [
            {
              id: 'capital.ifd',
              label: w(
                'Pension capital, federal direct tax (not in the total)',
                'Prestations en capital, impôt fédéral direct (non compris dans le total)',
                'Kapitalleistungen, direkte Bundessteuer (nicht im Total)',
                'Prestazioni in capitale, imposta federale diretta (non compresa nel totale)',
              ),
              line: c.ifd.tax,
            },
          ]
        : []),
    ],
    total: c.total
      ? {
          id: 'capital.total',
          label: w(
            'Tax on pension capital, taxed apart',
            'Impôt sur les prestations en capital, imposées à part',
            'Steuer auf Kapitalleistungen, separat besteuert',
            'Imposta sulle prestazioni in capitale, tassate a parte',
          ),
          line: c.total,
        }
      : null,
  };
}

/** A canton's view with the tax on lump sums in it: its lines, its rows and its explanation. */
export function lumpSumView<R extends TaxResult>(
  view: ResultView<R>,
  law: { form: { term: string } },
): ResultView<R> {
  return {
    ...view,
    lines: (r) => [...view.lines(r), ...lumpSumLines(r)],
    detailLines: new RegExp(`${view.detailLines.source}|^capital\\.`, view.detailLines.flags),
    capital: (r) => capitalView(r, law.form.term),
    allLines: (r) => [
      ...view.allLines(r),
      ...(r.capital ? r.capital.items : []),
      ...lumpSumLines(r).map((x) => x.line),
    ],
  };
}
