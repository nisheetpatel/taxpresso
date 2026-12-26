// The home its owners live in, the simple case, for every canton but Geneva (whose own rules are
// packages/rules-ge, engine/property.ts): one house or flat in the household's commune, lived in all
// year, owned by one spouse or by both (docs/design/cantons.md, section 2).
//
// What every canton shares: the rental value is income and the upkeep, flat or actual, is deducted
// from it, whichever is higher, for each tax apart (./swiss.ts has the federal law); its value
// counts in the wealth tax; the mortgage is a debt like any other and its interest is deducted up to
// the income from wealth, the rental value included, plus CHF 50,000. What only a canton says, with
// where it says it, is its OwnHomeLaw: its flat upkeep rate, whether it gives the federal tax a
// rental value of its own, its yearly property tax, how its own figures are worked out where no
// letter gives them. Taxpresso never estimates a value a canton or a commune sets.
//
// Anything outside the simple case fails closed, each case with its reason (homeReturn): a missing
// home changes every other figure, so no tax is shown rather than one computed around it.
import { chf, percent, roundFranc, Trace } from '../core/calc.js';
import type { Cited } from '../core/cited.js';
import type { TextLang } from '../core/text.js';
import type {
  Amount,
  HomeResult,
  HomeTax,
  HouseholdInput,
  LimitApplied,
  Line,
  OwnHomeInput,
  TaxResult,
  Text,
} from '../core/types.js';
import { federalUpkeep, SWISS_PROPERTY_INSTRUCTIONS, SWISS_PROPERTY_RULES } from './swiss.js';

const NB = ' ';
type Words = Text;
const w = (en: string, fr: string, de: string, it: string): Words => ({ en, fr, de, it });

/**
 * The tax year the cantons' documents on a home were read for. (From 2029 the rental value of a
 * home its owner lives in is no longer taxed: ./swiss.ts, RENTAL_VALUE_REFORM.)
 */
export const HOME_TAX_YEAR = 2026;

/**
 * A canton's flat upkeep deduction, a share of the gross rental value in basis points: `young` for a
 * building at most `years` years old at the start of the tax year, `old` for an older one. One rate
 * whatever the age: the same figure twice.
 */
export interface FlatUpkeep {
  years: number;
  young: number;
  old: number;
  /** The age counts at the end of the tax year (Basel-Landschaft), not at its start. */
  endOfYear?: boolean;
  /** The most the flat deduction can be, in centimes, by the same ages (Neuchâtel). */
  max?: { young: number; old: number };
}

/** What a canton's documents say about the home its owners live in, with where they say it. */
export interface OwnHomeLaw {
  /** The canton within a sentence: "the canton of Zurich", "le canton de Zurich". */
  name: Words;
  /** The official terms of its form, in its language. */
  terms: {
    /** Eigenmietwert, valeur locative, valore locativo. */
    rental: string;
    /** Vermögenssteuerwert, estimation fiscale, valore di stima. */
    value: string;
    /** Unterhaltskosten, frais d'entretien, spese di manutenzione. */
    upkeep: string;
  };
  /**
   * Where the home goes on the form, with its official term: "Your home is declared on …", "se
   * déclare dans …", and with the preposition in German and Italian, "deklarierst du im …", "si
   * dichiara nell’…".
   */
  form: Words;
  /** The paper that gives its values, within a sentence: "the commune’s new valuation (…)". */
  letter: Words;
  sources: {
    /** Where the rental value for the canton's tax is said, and how it is declared. */
    rental: string;
    /** The rental value of the federal tax, where the canton gives another one. */
    rentalFederal?: string;
    /** Its value for the wealth tax. */
    value: string;
    /** The upkeep, flat or actual, for the canton's tax. */
    upkeep: string;
  };
  /** The flat upkeep rate of the canton's tax. */
  flat: Cited<FlatUpkeep>;
  /**
   * The year the building's age counts from for the flat upkeep of both taxes, where it isn't the
   * year it was built (Vaud: the end of a heavy renovation).
   */
  ageFrom?: (home: OwnHomeInput) => number | undefined;
  /**
   * The form takes one choice, flat or actual, for both taxes: Taxpresso computes both and keeps the
   * one that gives less tax. Absent: each tax takes its own higher deduction.
   */
  oneChoice?: boolean;
  /**
   * The canton gives the federal tax a rental value of its own (HomeInput.rentalValueFederal).
   * False: one value serves both taxes.
   */
  federalValue: boolean;
  /** The letter gives the land's value apart from the building's (Basel-Landschaft). */
  landApart?: boolean;
  /**
   * The share of the letter's rental value that both taxes take for a home lived in all year, in
   * basis points (St. Gallen: 30 % less; Ticino: 90 % of an income value). `of`: what the share is
   * taken of, which isn't the rental value of the last return. `federal`: the federal tax's own
   * share, where it differs (Thurgau: 20 % less instead of 40 %). Absent: all of it.
   */
  rentalShare?: Cited<number> & { of: Words; federal?: Cited<number> };
  /**
   * The share of the letter's value the wealth tax takes for a home its owners live in, in basis
   * points (Lucerne: 75 %). Absent: all of it.
   */
  valueShare?: Cited<number>;
  /**
   * The federal tax takes a higher rental value than the canton's, by a surcharge the documents don't
   * give for the year (Aargau): the canton's value counts, the federal tax is a floor, and this says
   * so. Only with one value for both taxes (`federalValue` false).
   */
  federalOpen?: Words;
  /**
   * The federal tax takes the canton's rental value plus this share of it (basis points), for a home
   * whose value for the wealth tax is at most `upTo`, in centimes (Solothurn). Without that value the
   * federal rental value isn't known. Only with one value for both taxes (`federalValue` false).
   */
  federalSurcharge?: Cited<{ bp: number; upTo: number }>;
  /**
   * Where no letter gives the rental value: the canton's own way of working it out (Vaud). It takes
   * the place of the two values of the input; undefined while an answer is missing.
   */
  rentalValues?: (
    home: OwnHomeInput,
    taxYear: number,
    commune: string | number,
  ) => { icc: Line; ifd: Line } | undefined;
  /** The yearly tax on the property itself, billed apart, when the documents settle it. */
  propertyTax?: (home: OwnHomeInput, taxYear: number, commune: string | number) => Line | undefined;
  /**
   * That tax is an upkeep cost: Taxpresso adds it to the actual costs, for both taxes, and on top of
   * the flat rate of the canton's tax where `flat` says so (Bern). Absent: it isn't deducted.
   */
  propertyTaxDeducted?: { source: string; flat?: boolean };
  /**
   * A valuation of an earlier year holds until a new one comes: its letter counts whatever its year.
   * Absent: only the year's own letter does (Zurich valued every home anew for 2026).
   */
  valuationHolds?: boolean;
  /** What only this canton asks about the home: the ledger key of each answer, by its name in `facts`. */
  answers?: Readonly<Record<string, string>>;
  /** The names of `answers` this home needs, from what is answered so far. Absent: all of them. */
  needs?: (home: Pick<OwnHomeInput, 'kind' | 'facts'>) => readonly string[];
  /** Said with every home: a tax billed apart, a reduction on request, what differs by canton. */
  notes?: readonly Words[];
  /** Rules whose detail the documents don't spell out, or where they disagree. */
  unverified?: (home: OwnHomeInput, taxYear: number, commune: string | number) => readonly Words[];
  /** What the canton's documents leave open for this home: no tax then, and why. */
  refuse?: (home: OwnHomeInput, taxYear: number) => readonly Words[];
}

/** A limit a rule applied to the home, for the canton to put on its own line code. */
export type HomeLimit = Pick<
  LimitApplied,
  'tax' | 'kind' | 'given' | 'limit' | 'counted' | 'source'
>;

/** The home's lines in each tax, before the canton puts them on its form. */
export interface HomeFigures extends HomeResult {
  /** The gross rental value in each tax, in centimes: part of the income from wealth. */
  gross: { icc: number; ifd: number };
  /** What isn't known yet: the taxes are floors. */
  incomplete: Text[];
  /** What isn't known yet and can only lower the taxes: the mortgage. */
  ceiling: Text[];
  assumptions: Text[];
  unverified: Text[];
  limits: HomeLimit[];
}

const BASE = {
  en: 'its rental value',
  fr: 'de sa valeur locative',
  de: 'seines Eigenmietwerts',
  it: 'del suo valore locativo',
};

/** The building's age: over `years` years old at the start of the tax year. */
export function olderThan(built: number, years: number, taxYear: number): boolean {
  // Finished during `built`: on 1 January of the tax year it is between (taxYear - built - 1) and
  // (taxYear - built) years old, so the year alone settles which side of `years` it is on.
  return taxYear - built > years;
}

const LABEL = {
  value: (l: OwnHomeLaw): Text => ({
    en: `Your home (${l.terms.value})`,
    fr: `Votre logement (${l.terms.value})`,
    de: `Dein Zuhause (${l.terms.value})`,
    it: `La tua abitazione (${l.terms.value})`,
  }),
  rental: (l: OwnHomeLaw): Text => ({
    en: `Rental value of your home (${l.terms.rental})`,
    fr: `Valeur locative de votre logement (${l.terms.rental})`,
    de: `Eigenmietwert deines Zuhauses (${l.terms.rental})`,
    it: `Valore locativo della tua abitazione (${l.terms.rental})`,
  }),
  upkeep: (l: OwnHomeLaw): Text => ({
    en: `Upkeep of your home (${l.terms.upkeep})`,
    fr: `Entretien de votre logement (${l.terms.upkeep})`,
    de: `Unterhalt deines Zuhauses (${l.terms.upkeep})`,
    it: `Manutenzione della tua abitazione (${l.terms.upkeep})`,
  }),
};

/** Why the lower of two deductions counts: the other tax gains more from it. */
const ONE_CHOICE = {
  en: 'as both taxes take the same choice here and this one gives less tax in all, not',
  fr: 'car les deux impôts prennent ici le même choix et celui-ci donne moins d’impôt en tout, et non',
  de: 'da hier für beide Steuern dieselbe Wahl gilt und diese insgesamt weniger Steuern ergibt, und nicht',
  it: 'perché le due imposte fanno qui la stessa scelta e questa dà meno imposte in tutto, e non',
};

interface Upkeep {
  amount: number;
  flat?: number;
  actual: number;
  used: HomeTax['used'];
  tr: Trace;
  how: Text;
}

/** The year the building's age counts from: when it was built, unless the canton says otherwise. */
const ageYear = (law: OwnHomeLaw, home: OwnHomeInput) => law.ageFrom?.(home) ?? home.built;

/** The year's actual upkeep costs, with the yearly property tax where it is one of them. */
function actualCosts(
  home: OwnHomeInput,
  tr: Trace,
  property: Line | undefined,
  law: OwnHomeLaw,
): number {
  const costs = Math.max(0, tr.a(home.upkeep));
  if (!costs || !property || !law.propertyTaxDeducted) return costs;
  tr.from(property).src(law.propertyTaxDeducted.source);
  return costs + property.amount;
}

/** The property tax counted in an upkeep deduction: with the actual costs, or on top of the flat rate. */
function propertyTaxIn(
  law: OwnHomeLaw,
  used: HomeTax['used'],
  property: Line | undefined,
  onFlat: boolean,
): { propertyTax?: number } {
  const counted =
    property && law.propertyTaxDeducted && (used === 'actual' || (used === 'flat' && onFlat));
  return counted ? { propertyTax: property.amount } : {};
}

/** The canton's upkeep deduction: the flat rate or the actual costs, whichever is higher. */
function cantonalUpkeep(
  law: OwnHomeLaw,
  home: OwnHomeInput,
  rental: Line,
  taxYear: number,
  property: Line | undefined,
): Upkeep {
  const tr = new Trace().from(rental).src(law.sources.upkeep);
  const actual = actualCosts(home, tr, property, law);
  const { years, young, old, endOfYear, max } = law.flat.value;
  const built = ageYear(law, home);
  const day = endOfYear ? taxYear + 1 : taxYear;
  const oneRate = young === old;
  const bp =
    oneRate || built === undefined
      ? oneRate
        ? old
        : undefined
      : olderThan(built, years, day)
        ? old
        : young;
  if (bp === undefined) {
    return {
      amount: actual,
      actual,
      used: actual > 0 ? 'actual' : 'none',
      tr,
      how: {
        en: `Actual upkeep costs: ${chf(actual)}. The flat rate depends on the building’s age, which isn’t known.`,
        fr: `Frais d’entretien effectifs${NB}: ${chf(actual)}. Le forfait dépend de l’âge du bâtiment, qui n’est pas connu.`,
        de: `Tatsächliche Unterhaltskosten: ${chf(actual)}. Die Pauschale hängt vom Alter des Gebäudes ab, und das ist nicht bekannt.`,
        it: `Spese di manutenzione effettive: ${chf(actual)}. Il forfait dipende dall’età dell’edificio, che non è nota.`,
      },
    };
  }
  tr.p(law.flat);
  const share = roundFranc(rental.amount * bp, 10_000);
  const most = max?.[bp === old ? 'old' : 'young'];
  const flat = most === undefined ? share : Math.min(share, most);
  /** Said only when the maximum cuts the flat deduction. */
  const capped = flat < share ? chf(flat) : undefined;
  const onTop = property && law.propertyTaxDeducted?.flat ? property.amount : 0;
  if (onTop) tr.from(property).src(law.propertyTaxDeducted!.source);
  const used = home.upkeepChoice ?? (actual > flat + onTop ? 'actual' : 'flat');
  const amount = used === 'actual' ? actual : flat + onTop;
  // One choice for both taxes can be the lower deduction in this one.
  const lower = amount < Math.max(actual, flat + onTop);
  const over = bp === old && built !== undefined && olderThan(built, years, day);
  const age = (lang: TextLang) =>
    oneRate
      ? ''
      : {
          en: ` (the building is ${over ? 'over' : 'at most'} ${years} years old)`,
          fr: ` (bâtiment de ${over ? `plus de ${years} ans` : `${years} ans au plus`})`,
          de: ` (das Gebäude ist ${over ? 'über' : 'höchstens'} ${years} Jahre alt)`,
          it: ` (l’edificio ha ${over ? 'più di' : 'al massimo'} ${years} anni)`,
        }[lang];
  const cap = (lang: TextLang) =>
    capped
      ? `, ${{ en: 'at most', fr: 'au plus', de: 'höchstens', it: 'al massimo' }[lang]} ${capped}`
      : '';
  const plus = onTop
    ? {
        en: `, plus the property tax ${chf(onTop)}: ${chf(amount)}`,
        fr: `, plus l’impôt sur l’immeuble ${chf(onTop)}${NB}: ${chf(amount)}`,
        de: `, plus die Liegenschaftssteuer ${chf(onTop)}: ${chf(amount)}`,
        it: `, più l’imposta immobiliare ${chf(onTop)}: ${chf(amount)}`,
      }
    : { en: '', fr: '', de: '', it: '' };
  return {
    amount,
    flat: flat + onTop,
    actual,
    used,
    tr,
    how:
      used === 'actual'
        ? {
            en: `Actual upkeep costs ${chf(actual)}, ${lower ? ONE_CHOICE.en : 'more than'} the flat ${percent(bp, 'en')} of ${BASE.en}${age('en')}${cap('en')}, ${chf(flat)}${plus.en ? `, plus the property tax ${chf(onTop)}` : ''}.`,
            fr: `Frais d’entretien effectifs ${chf(actual)}, ${lower ? ONE_CHOICE.fr : 'plus que'} le forfait de ${percent(bp, 'fr')} ${BASE.fr}${age('fr')}${cap('fr')}, ${chf(flat)}${plus.fr ? `, plus l’impôt sur l’immeuble ${chf(onTop)}` : ''}.`,
            de: `Tatsächliche Unterhaltskosten ${chf(actual)}, ${lower ? ONE_CHOICE.de : 'mehr als'} die Pauschale von ${percent(bp, 'de')} ${BASE.de}${age('de')}${cap('de')}, ${chf(flat)}${plus.de ? `, plus die Liegenschaftssteuer ${chf(onTop)}` : ''}.`,
            it: `Spese di manutenzione effettive ${chf(actual)}, ${lower ? `${ONE_CHOICE.it} il` : 'più del'} forfait del ${percent(bp, 'it')} ${BASE.it}${age('it')}${cap('it')}, ${chf(flat)}${plus.it ? `, più l’imposta immobiliare ${chf(onTop)}` : ''}.`,
          }
        : {
            en: `The flat ${percent(bp, 'en')} of ${BASE.en}${age('en')}${cap('en')}: ${chf(flat)}${plus.en}${actual > 0 ? `, ${lower ? ONE_CHOICE.en : 'more than'} the actual costs, ${chf(actual)}` : ''}.`,
            fr: `Le forfait de ${percent(bp, 'fr')} ${BASE.fr}${age('fr')}${cap('fr')}${NB}: ${chf(flat)}${plus.fr}${actual > 0 ? `, ${lower ? ONE_CHOICE.fr : 'plus que'} les frais effectifs, ${chf(actual)}` : ''}.`,
            de: `Die Pauschale von ${percent(bp, 'de')} ${BASE.de}${age('de')}${cap('de')}: ${chf(flat)}${plus.de}${actual > 0 ? `, ${lower ? ONE_CHOICE.de : 'mehr als'} die tatsächlichen Kosten, ${chf(actual)}` : ''}.`,
            it: `Il forfait del ${percent(bp, 'it')} ${BASE.it}${age('it')}${cap('it')}: ${chf(flat)}${plus.it}${actual > 0 ? `, ${lower ? `${ONE_CHOICE.it} le` : 'più delle'} spese effettive, ${chf(actual)}` : ''}.`,
          },
  };
}

/** A value of the letter, for one tax. */
function rentalLine(
  law: OwnHomeLaw,
  a: Amount | undefined,
  tax: 'icc' | 'ifd',
  taxYear: number,
  /** The home's value for the wealth tax, where it decides the federal surcharge. */
  taxValue?: Amount,
): Line | undefined {
  if (!a || a.value <= 0) return undefined;
  const surcharge = tax === 'ifd' ? law.federalSurcharge : undefined;
  if (surcharge && (!taxValue || taxValue.value <= 0)) return undefined;
  const tr = new Trace().src(
    tax === 'ifd' && law.sources.rentalFederal ? law.sources.rentalFederal : law.sources.rental,
  );
  if (tax === 'ifd') {
    tr.src(
      SWISS_PROPERTY_RULES.income,
      SWISS_PROPERTY_INSTRUCTIONS[taxYear as 2025 | 2026].rentalValue,
    );
  }
  const letter = roundFranc(tr.a(a));
  const federal = law.federalValue && tax === 'ifd';
  if (law.rentalShare) {
    const share = (tax === 'ifd' && law.rentalShare.federal) || law.rentalShare;
    const bp = tr.p(share);
    const v = roundFranc(letter * bp, 10_000);
    return tr.line(v, LABEL.rental(law), {
      en: `${percent(bp, 'en')} of ${law.rentalShare.of.en}, ${chf(letter)}, as you live there all year: ${chf(v)}.`,
      fr: `${percent(bp, 'fr')} ${law.rentalShare.of.fr}, ${chf(letter)}, car vous y habitez toute l’année${NB}: ${chf(v)}.`,
      de: `${percent(bp, 'de')} ${law.rentalShare.of.de}, ${chf(letter)}, da du das ganze Jahr dort wohnst: ${chf(v)}.`,
      it: `${percent(bp, 'it')} ${law.rentalShare.of.it}, ${chf(letter)}, perché ci abiti tutto l’anno: ${chf(v)}.`,
    });
  }
  if (surcharge) {
    const { bp, upTo } = tr.p(surcharge);
    if (roundFranc(tr.a(taxValue)) <= upTo) {
      const v = roundFranc(letter * (10_000 + bp), 10_000);
      return tr.line(v, LABEL.rental(law), {
        en: `The rental value your papers give, ${chf(letter)}, plus the federal tax’s surcharge of ${percent(bp, 'en')} for a home valued at ${chf(upTo)} or less (${law.terms.value}): ${chf(v)}.`,
        fr: `La valeur locative que donnent vos papiers, ${chf(letter)}, plus le supplément de ${percent(bp, 'fr')} de l’impôt fédéral pour un logement estimé à ${chf(upTo)} au plus (${law.terms.value})${NB}: ${chf(v)}.`,
        de: `Der Eigenmietwert, den deine Unterlagen angeben, ${chf(letter)}, plus der Zuschlag der direkten Bundessteuer von ${percent(bp, 'de')} für ein Zuhause mit einem Wert bis ${chf(upTo)} (${law.terms.value}): ${chf(v)}.`,
        it: `Il valore locativo indicato dai tuoi documenti, ${chf(letter)}, più il supplemento del ${percent(bp, 'it')} dell’imposta federale per un’abitazione stimata al massimo ${chf(upTo)} (${law.terms.value}): ${chf(v)}.`,
      });
    }
  }
  const v = letter;
  return tr.line(v, LABEL.rental(law), {
    en: `The rental value your papers give for the year${federal ? ' for the federal tax' : ''}: ${chf(v)}.`,
    fr: `La valeur locative que donnent vos papiers pour l’année${federal ? ' pour l’impôt fédéral' : ''}${NB}: ${chf(v)}.`,
    de: `Der Eigenmietwert, den deine Unterlagen für das Jahr angeben${federal ? ', für die direkte Bundessteuer' : ''}: ${chf(v)}.`,
    it: `Il valore locativo indicato dai tuoi documenti per l’anno${federal ? ' per l’imposta federale' : ''}: ${chf(v)}.`,
  });
}

/**
 * A yearly property tax of so many per mille of the home's value, for OwnHomeLaw.propertyTax:
 * undefined without a rate or a value, or under the smallest amount billed.
 */
export function perMilleTax(p: {
  home: OwnHomeInput;
  /** The rate, in units of 1/`per` of the value (`per` 100,000: hundredths of a per mille). */
  rate: number | null | undefined;
  per: number;
  /** The rate as printed, "1.20"; French takes a comma. */
  shown: string;
  sources: readonly string[];
  /** The tax's official name, with what it is, "billed apart" included. */
  label: Text;
  /** Where it is levied: "Thun". */
  place: string;
  /** The value's official term. */
  value: string;
  /** Who owes it, on which day, after a comma. */
  owed: Text;
  /** The smallest amount billed, in centimes. */
  least?: number;
}): Line | undefined {
  if (!p.rate || !p.home.taxValue || p.home.taxValue.value <= 0) return undefined;
  const tr = new Trace().src(...p.sources);
  const value = roundFranc(tr.a(p.home.taxValue));
  const amount = roundFranc(value * p.rate, p.per);
  if (amount < (p.least ?? 1)) return undefined;
  return tr.line(amount, p.label, {
    en: `${p.place}: ${p.shown} per mille of the ${p.value} ${chf(value)}: ${chf(amount)}, ${p.owed.en}.`,
    fr: `${p.place}${NB}: ${p.shown.replace('.', ',')}${NB}‰ de la valeur (${p.value}) ${chf(value)}${NB}: ${chf(amount)}, ${p.owed.fr}.`,
    de: `${p.place}: ${p.shown} Promille des Werts (${p.value}) ${chf(value)}: ${chf(amount)}, ${p.owed.de}.`,
    it: `${p.place}: ${p.shown.replace('.', ',')} per mille del valore (${p.value}) ${chf(value)}: ${chf(amount)}, ${p.owed.it}.`,
  });
}

/** The home's lines, for a household of the simple case (homeReturn refuses the others first). */
export function ownHome(
  law: OwnHomeLaw,
  home: OwnHomeInput,
  taxYear: number,
  commune: string | number,
): HomeFigures {
  const incomplete: Text[] = [];
  const limits: HomeLimit[] = [];
  const worked = law.rentalValues?.(home, taxYear, commune);
  const rentalIcc = law.rentalValues
    ? worked?.icc
    : rentalLine(law, home.rentalValue, 'icc', taxYear);
  const rentalIfd = law.rentalValues
    ? worked?.ifd
    : rentalLine(
        law,
        law.federalValue ? home.rentalValueFederal : home.rentalValue,
        'ifd',
        taxYear,
        home.taxValue,
      );
  const missing = (what: Words): Text =>
    w(
      `Your home: ${what.en} isn’t known yet, so it isn’t counted. The tax is at least what is shown until ${law.letter.en} is in.`,
      `Votre logement${NB}: ${what.fr} n’est pas encore connue, elle n’est donc pas comptée. L’impôt est au moins celui affiché, jusqu’à ce que ${law.letter.fr} soit là.`,
      `Dein Zuhause: ${what.de} ist noch nicht bekannt und zählt darum nicht. Die Steuer ist mindestens so hoch wie angezeigt, bis ${law.letter.de} da ist.`,
      `La tua abitazione: ${what.it} non è ancora noto, quindi non è contato. L’imposta è almeno quella indicata, finché non c’è ${law.letter.it}.`,
    );
  if (!rentalIcc) {
    incomplete.push(
      missing(
        w(
          `its rental value (${law.terms.rental})`,
          `sa valeur locative (${law.terms.rental})`,
          `sein Eigenmietwert (${law.terms.rental})`,
          `il suo valore locativo (${law.terms.rental})`,
        ),
      ),
    );
  }
  if (rentalIcc && !rentalIfd) {
    incomplete.push(
      missing(
        w(
          'its rental value for the federal tax',
          'sa valeur locative pour l’impôt fédéral',
          'sein Eigenmietwert für die direkte Bundessteuer',
          'il suo valore locativo per l’imposta federale',
        ),
      ),
    );
  }

  if (rentalIfd && law.federalOpen) incomplete.push(law.federalOpen);

  const propertyTax = law.propertyTax?.(home, taxYear, commune);
  const icc: HomeTax = { used: 'none' };
  const ifd: HomeTax = { used: 'none' };
  if (rentalIcc) {
    const u = cantonalUpkeep(law, home, rentalIcc, taxYear, propertyTax);
    icc.rental = rentalIcc;
    if (law.rentalShare && home.rentalValue) icc.letter = roundFranc(home.rentalValue.value);
    icc.used = u.used;
    Object.assign(icc, propertyTaxIn(law, u.used, propertyTax, !!law.propertyTaxDeducted?.flat));
    if (u.amount > 0) icc.upkeep = u.tr.line(-u.amount, LABEL.upkeep(law), u.how);
    if (u.flat !== undefined && u.actual > 0) {
      limits.push({
        tax: 'icc',
        kind: 'choice',
        given: u.actual,
        limit: u.flat,
        counted: u.amount,
        source: law.flat.source,
      });
    }
  }
  if (rentalIfd) {
    const inputs = new Trace().from(rentalIfd);
    const costs = actualCosts(home, inputs, propertyTax, law);
    const actual = law.oneChoice && icc.used === 'flat' ? 0 : costs;
    const built = ageYear(law, home);
    const federal = (a: number, flat = true) =>
      federalUpkeep({
        taxYear: taxYear as 2025 | 2026,
        income: rentalIfd.amount,
        ...(built !== undefined && flat ? { old: olderThan(built, 10, taxYear) } : {}),
        actual: a,
        inputs: [inputs],
        base: BASE,
      });
    // One choice for both taxes: the actual costs count here even below the federal flat rate.
    const best = federal(actual);
    const u =
      home.upkeepChoice === 'actual' && best.used === 'flat'
        ? { ...federal(actual, false), flat: best.flat }
        : best;
    ifd.rental = rentalIfd;
    ifd.used = u.used;
    Object.assign(ifd, propertyTaxIn(law, u.used, propertyTax, false));
    if (u.amount > 0) {
      ifd.upkeep = u.trace
        .src('ch-na-ordonnance-frais-immeubles art. 5 al. 2 (p. 3)')
        .line(-u.amount, LABEL.upkeep(law), u.how);
    }
    if (u.flat !== undefined && actual > 0) {
      limits.push({
        tax: 'ifd',
        kind: 'choice',
        given: actual,
        limit: u.flat,
        counted: u.amount,
        source: SWISS_PROPERTY_INSTRUCTIONS[taxYear as 2025 | 2026].flat,
      });
    }
  }

  let value: Line | undefined;
  let valueLetter: number | undefined;
  // The land apart: a floor until both are in; the user's own rough figure is for both together.
  const landMissing = law.landApart && !home.landValue && home.taxValue?.status !== 'estimate';
  let landValue: number | undefined;
  if (home.taxValue && home.taxValue.value > 0 && !landMissing) {
    const tr = new Trace().src(law.sources.value);
    if (law.landApart && home.landValue) landValue = roundFranc(tr.a(home.landValue));
    const letter = roundFranc(tr.a(home.taxValue)) + (landValue ?? 0);
    const bp = law.valueShare ? tr.p(law.valueShare) : 10_000;
    if (law.valueShare) valueLetter = letter;
    const v = roundFranc(letter * bp, 10_000);
    const part =
      bp === 10_000
        ? landValue === undefined
          ? { en: '', fr: '', de: '', it: '' }
          : {
              en: `the land ${chf(landValue)} and the building ${chf(letter - landValue)}, together `,
              fr: `le terrain ${chf(landValue)} et le bâtiment ${chf(letter - landValue)}, ensemble `,
              de: `das Land ${chf(landValue)} und das Gebäude ${chf(letter - landValue)}, zusammen `,
              it: `il terreno ${chf(landValue)} e l’edificio ${chf(letter - landValue)}, insieme `,
            }
        : {
            en: `${chf(letter)}, of which ${percent(bp, 'en')} counts as you live there: `,
            fr: `${chf(letter)}, dont ${percent(bp, 'fr')} compte car vous y habitez${NB}: `,
            de: `${chf(letter)}, wovon ${percent(bp, 'de')} zählen, da du dort wohnst: `,
            it: `${chf(letter)}, di cui conta il ${percent(bp, 'it')} perché ci abiti: `,
          };
    value = tr.line(v, LABEL.value(law), {
      en: `The value your papers give for the wealth tax: ${part.en}${chf(v)}. The mortgage counts apart, as a debt.`,
      fr: `La valeur que donnent vos papiers pour l’impôt sur la fortune${NB}: ${part.fr}${chf(v)}. L’hypothèque compte à part, comme une dette.`,
      de: `Der Wert, den deine Unterlagen für die Vermögenssteuer angeben: ${part.de}${chf(v)}. Die Hypothek zählt separat, als Schuld.`,
      it: `Il valore indicato dai tuoi documenti per l’imposta sulla sostanza: ${part.it}${chf(v)}. L’ipoteca conta a parte, come debito.`,
    });
  } else {
    incomplete.push(
      missing(
        w(
          `its value for the wealth tax (${law.terms.value})`,
          `sa valeur pour l’impôt sur la fortune (${law.terms.value})`,
          `sein Wert für die Vermögenssteuer (${law.terms.value})`,
          `il suo valore per l’imposta sulla sostanza (${law.terms.value})`,
        ),
      ),
    );
  }
  const chosen = [icc.used, ifd.used].filter((u) => u !== 'none');
  return {
    kind: home.kind,
    owner: home.owner,
    ...(value ? { value } : {}),
    ...(valueLetter !== undefined ? { valueLetter } : {}),
    ...(landValue !== undefined ? { landValue } : {}),
    icc,
    ifd,
    ...(propertyTax ? { propertyTax } : {}),
    gross: { icc: rentalIcc?.amount ?? 0, ifd: rentalIfd?.amount ?? 0 },
    incomplete,
    ceiling: home.mortgageUnknown ? [HOME_NOTE.mortgage] : [],
    assumptions: [
      ...(chosen.length ? [law.oneChoice ? HOME_NOTE.oneChoice : HOME_NOTE.choice] : []),
      ...(home.upkeep ? [] : chosen.length ? [HOME_NOTE.noCosts] : []),
      ...((icc.propertyTax ?? ifd.propertyTax) ? [HOME_NOTE.propertyTax] : []),
      ...(law.notes ?? []),
    ],
    unverified: [...(law.unverified?.(home, taxYear, commune) ?? [])],
    limits,
  };
}

/** What the result says about any home (four languages: the dashboard shows them). */
export const HOME_NOTE = {
  oneChoice: w(
    'Upkeep of your home: Taxpresso takes the same choice for both taxes, the flat deduction or your actual costs, whichever gives less tax in all. You choose again every year.',
    `Entretien de votre logement${NB}: Taxpresso fait le même choix pour les deux impôts, le forfait ou vos frais effectifs, selon ce qui donne le moins d’impôt en tout. Le choix se refait chaque année.`,
    'Unterhalt deines Zuhauses: Taxpresso trifft für beide Steuern dieselbe Wahl, den Pauschalabzug oder deine effektiven Kosten, je nachdem, was insgesamt weniger Steuern ergibt. Du wählst jedes Jahr neu.',
    'Manutenzione della tua abitazione: Taxpresso fa la stessa scelta per le due imposte, la deduzione forfettaria o le tue spese effettive, secondo quale dà meno imposte in tutto. La scelta si rifà ogni anno.',
  ),
  choice: w(
    'Upkeep of your home: for each tax Taxpresso takes the flat deduction or your actual costs, whichever is higher. The choice is made again every year.',
    `Entretien de votre logement${NB}: pour chaque impôt, Taxpresso prend le forfait ou vos frais effectifs, selon ce qui est le plus élevé. Le choix se refait chaque année.`,
    'Unterhalt deines Zuhauses: Für jede Steuer nimmt Taxpresso den Pauschalabzug oder deine effektiven Kosten, je nachdem, was höher ist. Die Wahl gilt jedes Jahr neu.',
    'Manutenzione della tua abitazione: per ogni imposta Taxpresso prende la deduzione forfettaria o le tue spese effettive, secondo quale è più alta. La scelta si rifà ogni anno.',
  ),
  noCosts: w(
    'No upkeep invoices are in, so the flat deduction counts. If you paid more for upkeep this year, add them: they count instead.',
    `Aucune facture d’entretien n’est là, le forfait compte donc. Si vous avez payé davantage cette année, ajoutez-les${NB}: elles compteront à la place.`,
    'Es sind keine Unterhaltsrechnungen da, darum zählt der Pauschalabzug. Hast du dieses Jahr mehr für den Unterhalt bezahlt, füge sie hinzu: Dann zählen sie stattdessen.',
    'Non ci sono fatture di manutenzione, quindi conta la deduzione forfettaria. Se quest’anno hai pagato di più, aggiungile: conteranno al suo posto.',
  ),
  propertyTax: w(
    'Your home’s yearly property tax counts among its upkeep costs. Taxpresso works it out and adds it, so leave its bill out of your upkeep costs.',
    `L’impôt annuel sur votre logement fait partie de ses frais d’entretien. Taxpresso le calcule et l’ajoute${NB}: ne mettez pas sa facture dans vos frais d’entretien.`,
    'Die jährliche Steuer auf deinem Zuhause gehört zu den Unterhaltskosten. Taxpresso berechnet sie und zählt sie dazu: Lass ihre Rechnung bei deinen Unterhaltskosten weg.',
    'L’imposta annua sulla tua abitazione fa parte delle spese di manutenzione. Taxpresso la calcola e la aggiunge: non mettere la sua fattura tra le tue spese di manutenzione.',
  ),
  mortgage: w(
    'Your mortgage: neither its statement nor a rough figure is in yet, so neither the debt nor its interest is counted.',
    `Votre hypothèque${NB}: ni le relevé ni un montant approximatif n’est encore là, ni la dette ni ses intérêts ne sont donc comptés.`,
    'Deine Hypothek: Weder der Auszug noch ein ungefährer Betrag ist da, darum zählen weder die Schuld noch die Zinsen.',
    'La tua ipoteca: non c’è ancora né l’estratto né un importo approssimativo, quindi non sono contati né il debito né gli interessi.',
  ),
} as const satisfies Record<string, Words>;

/**
 * A canton whose form has one figure for both taxes, with a flat upkeep of 20 % for every building,
 * where the federal ordinance gives 10 % to one at most ten years old
 * (ch-na-ordonnance-frais-immeubles art. 5 al. 2, p. 3). `form` is how each language calls the
 * canton's: "Zurich’s form", "le formulaire zurichois", "das Zürcher Formular".
 */
export const federalFlatOpen = (form: Words): Words =>
  w(
    `Your home was at most ten years old at the start of the year. The federal rules give such a home a flat upkeep deduction of 10 %, while ${form.en} form has one figure for both taxes, with 20 %. Taxpresso takes 10 % for the federal tax, so this tax may come out a little lower.`,
    `Votre logement avait dix ans au plus au début de l’année. Les règles fédérales lui donnent un forfait d’entretien de 10${NB}%, alors que le formulaire ${form.fr} n’a qu’un montant pour les deux impôts, avec 20${NB}%. Taxpresso prend 10${NB}% pour l’impôt fédéral, qui peut donc être un peu plus bas.`,
    `Dein Zuhause war Anfang Jahr höchstens zehn Jahre alt. Nach den Regeln des Bundes beträgt der Pauschalabzug dann 10 %, das ${form.de} Formular kennt aber nur einen Betrag für beide Steuern, mit 20 %. Taxpresso rechnet für die Bundessteuer mit 10 %; sie kann also etwas tiefer ausfallen.`,
    `All’inizio dell’anno la tua abitazione aveva al massimo dieci anni. Secondo le regole federali la deduzione forfettaria è allora del 10 %, mentre il modulo ${form.it} ha un solo importo per le due imposte, con il 20 %. Taxpresso prende il 10 % per l’imposta federale, che può quindi risultare un po’ più bassa.`,
  );

/** Why a home isn't prepared (fail closed), from the rest of the household. */
export const HOME_REFUSED = {
  partYear: w(
    'A home of your own in the year you arrived from abroad or left Switzerland: Taxpresso can’t prepare it yet, so no tax is computed.',
    `Un logement dont vous êtes propriétaire l’année de votre arrivée de l’étranger ou de votre départ de Suisse${NB}: Taxpresso ne peut pas encore le préparer, aucun impôt n’est donc calculé.`,
    'Ein eigenes Zuhause in dem Jahr, in dem du aus dem Ausland zugezogen oder aus der Schweiz weggezogen bist: Das kann Taxpresso noch nicht vorbereiten, darum wird keine Steuer berechnet.',
    'Un’abitazione di tua proprietà nell’anno in cui sei arrivato dall’estero o hai lasciato la Svizzera: Taxpresso non può ancora prepararla, quindi non è calcolata alcuna imposta.',
  ),
  newHome: w(
    'Your home was finished this year, so you haven’t lived in it all year: Taxpresso can’t prepare that yet, so no tax is computed.',
    `Votre logement a été terminé cette année, vous ne l’avez donc pas habité toute l’année${NB}: Taxpresso ne peut pas encore le préparer, aucun impôt n’est donc calculé.`,
    'Dein Zuhause ist dieses Jahr fertig geworden, du hast also nicht das ganze Jahr darin gewohnt: Das kann Taxpresso noch nicht vorbereiten, darum wird keine Steuer berechnet.',
    'La tua abitazione è stata terminata quest’anno, quindi non ci hai abitato tutto l’anno: Taxpresso non può ancora prepararla, quindi non è calcolata alcuna imposta.',
  ),
  year: w(
    'A home of your own: Taxpresso has your canton’s rules on it for the tax year 2026 only, so no tax is computed.',
    `Un logement dont vous êtes propriétaire${NB}: Taxpresso n’a les règles de votre canton que pour l’année fiscale 2026, aucun impôt n’est donc calculé.`,
    'Ein eigenes Zuhause: Taxpresso hat die Regeln deines Kantons dazu nur für das Steuerjahr 2026, darum wird keine Steuer berechnet.',
    'Un’abitazione di tua proprietà: Taxpresso ha le regole del tuo Cantone solo per l’anno fiscale 2026, quindi non è calcolata alcuna imposta.',
  ),
} as const satisfies Record<string, Words>;

/** Why the household's home is outside the simple case; empty when it isn't. */
export function homeRefusals<C>(input: HouseholdInput<C>, law: OwnHomeLaw): Text[] {
  const home = input.home;
  if (!home) return [];
  const out: Text[] = [...(home.refused ?? [])];
  if (input.period) out.push(HOME_REFUSED.partYear);
  if (input.taxYear !== HOME_TAX_YEAR) out.push(HOME_REFUSED.year);
  if (home.built !== undefined && home.built >= input.taxYear) out.push(HOME_REFUSED.newHome);
  if (!out.length) out.push(...(law.refuse?.(home, input.taxYear) ?? []));
  return out;
}

const add = (list: readonly Text[], more: readonly Text[]) => [
  ...list,
  ...more.filter((m) => !list.some((x) => x.en === m.en)),
];

/**
 * A canton's return for a household that owns the home it lives in, or not: `compute` is the canton's
 * engine, which reads `input.home` through `ownHome` and puts its lines on its form. Outside the
 * simple case no tax is computed, with the reasons; within it, the result says how the home was
 * counted, and is a floor while one of its values isn't known.
 */
export function homeReturn<C, R extends TaxResult>(
  input: HouseholdInput<C>,
  law: OwnHomeLaw,
  compute: (input: HouseholdInput<C>) => R,
): R {
  const { home, ...rest } = input;
  if (!home) return compute(input);
  const refused = homeRefusals(input, law);
  if (refused.length) {
    const r = compute(rest);
    return {
      ...r,
      icc: null,
      ifd: null,
      total: null,
      notCounted: [],
      unverifiedRules: [],
      unsupported: add(refused, r.unsupported),
      homeRefused: refused,
    };
  }
  if (law.oneChoice && home.built !== undefined && (home.upkeep?.value ?? 0) > 0) {
    if (!home.upkeepChoice) return cheaper(input, home, law, compute);
  }
  const r = compute(input);
  if (!r.icc) return r;
  const f = ownHome(law, home, input.taxYear, input.commune);
  return {
    ...r,
    assumptions: add(r.assumptions, f.assumptions),
    unverifiedRules: add(r.unverifiedRules, f.unverified),
    ...(f.incomplete.length
      ? { complete: false, incomplete: add(r.incomplete, f.incomplete) }
      : {}),
    ...(f.ceiling.length ? { ceiling: add(r.ceiling ?? [], f.ceiling) } : {}),
    home: {
      kind: f.kind,
      owner: f.owner,
      ...(f.value ? { value: f.value } : {}),
      ...(f.valueLetter !== undefined ? { valueLetter: f.valueLetter } : {}),
      ...(f.landValue !== undefined ? { landValue: f.landValue } : {}),
      icc: f.icc,
      ifd: f.ifd,
      ...(f.propertyTax ? { propertyTax: f.propertyTax } : {}),
    },
  };
}

/** The one choice of the form, flat or actual, that gives less tax in all; the flat rate on a tie. */
function cheaper<C, R extends TaxResult>(
  input: HouseholdInput<C>,
  home: OwnHomeInput,
  law: OwnHomeLaw,
  compute: (input: HouseholdInput<C>) => R,
): R {
  const choose = (upkeepChoice: 'flat' | 'actual') =>
    homeReturn({ ...input, home: { ...home, upkeepChoice } }, law, compute);
  const flat = choose('flat');
  const actual = choose('actual');
  if (flat.total !== null && actual.total !== null) {
    return actual.total < flat.total ? actual : flat;
  }
  // A tax not computed for one of them: the choice that deducts more from both together, even when
  // it is the one without a tax. The other would pass for the lower tax, which nobody checked.
  const deducted = (upkeepChoice: 'flat' | 'actual') => {
    const f = ownHome(law, { ...home, upkeepChoice }, input.taxYear, input.commune);
    return (f.icc.upkeep?.amount ?? 0) + (f.ifd.upkeep?.amount ?? 0);
  };
  return deducted('actual') < deducted('flat') ? actual : flat;
}

/** The home's limits (flat or actual upkeep) in one tax, on the canton's line for the upkeep. */
export function homeLimits(
  f: Pick<HomeFigures, 'limits' | 'owner'>,
  tax: 'icc' | 'ifd',
  code: string,
  person: LimitApplied['person'] = 'household',
): LimitApplied[] {
  return f.limits
    .filter((l) => l.tax === tax)
    .map((l) => ({ ...l, code, person, rule: 'home_upkeep' }));
}

/** The rental value less its upkeep, for a form with one line for both ("Nettoertrag"). */
export function homeNet(t: HomeTax): { trace: Trace; amount: number; how: Text } | undefined {
  if (!t.rental) return undefined;
  const amount = t.rental.amount + (t.upkeep?.amount ?? 0);
  const trace = new Trace()
    .src(...t.rental.sources, ...(t.upkeep?.sources ?? []))
    .from(t.rental, t.upkeep);
  return {
    trace,
    amount,
    how: {
      en: `Rental value of your home ${chf(t.rental.amount)}${t.upkeep ? ` less its upkeep ${chf(-t.upkeep.amount)}` : ''}: ${chf(amount)}.${t.upkeep ? ` ${t.upkeep.how.en}` : ''}`,
      fr: `Valeur locative de votre logement ${chf(t.rental.amount)}${t.upkeep ? ` moins son entretien ${chf(-t.upkeep.amount)}` : ''}${NB}: ${chf(amount)}.${t.upkeep ? ` ${t.upkeep.how.fr}` : ''}`,
      de: `Eigenmietwert deines Zuhauses ${chf(t.rental.amount)}${t.upkeep ? ` abzüglich Unterhalt ${chf(-t.upkeep.amount)}` : ''}: ${chf(amount)}.${t.upkeep ? ` ${t.upkeep.how.de}` : ''}`,
      it: `Valore locativo della tua abitazione ${chf(t.rental.amount)}${t.upkeep ? ` meno la manutenzione ${chf(-t.upkeep.amount)}` : ''}: ${chf(amount)}.${t.upkeep ? ` ${t.upkeep.how.it}` : ''}`,
    },
  };
}

/** Every line of the home, for the views that walk a result's lines. */
export function homeLines(h: HomeResult | undefined): Line[] {
  if (!h) return [];
  return [h.value, h.icc.rental, h.icc.upkeep, h.ifd.rental, h.ifd.upkeep, h.propertyTax].filter(
    (l): l is Line => l !== undefined,
  );
}
