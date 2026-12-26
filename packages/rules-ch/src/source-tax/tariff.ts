// The tariff code an employer takes source tax at in the eleven cantons other than Geneva, worked
// out from the household instead of asked: a letter, the number of children it counts and the
// church letter ("C1N"). The letters are federal (ch-na-ordonnance-impot-source art. 1), and the
// federal tax administration's circular 45 says when each applies:
//
// - A: single, separated, divorced or widowed, no child in the household.
// - H + children: the same, living with children they mainly support. Of unmarried parents living
//   together, the one with the higher gross income; the other, A0.
// - B + children: married, the spouse without income.
// - C + children: married, the spouse with income: a salary, self-employment or benefits that
//   replace pay, in Switzerland or abroad.
// - The church letter is the canton's law (SourceTaxLaw.church); no letter where every tariff holds
//   church tax.
// - G: benefits an insurer pays itself; Taxpresso has no table for it, the attestation gives the tax.
//
// Nothing is guessed: where an answer is missing, or the circular leaves the case open, no code is
// derived and `open` says why. A tariff read from a payslip wins (extension/src/source-tax.ts).
// Geneva's own derivation is packages/rules-ge/src/source-tax/tariff.ts.
import {
  FEDERAL_SOURCE_TAX,
  SOURCE_TAX_CODES,
  type SourceTaxLaw,
  TARIFF_CHILDREN,
  tariffCodes,
} from './law.js';

export interface CantonTariffPerson {
  person: 'p1' | 'p2';
  /** Taxed at source (derived from the answers, or answered where the law doesn't settle it). */
  atSource: boolean;
  /** Their kinds of income (profile.income_sources); undefined when not answered. */
  incomeSources?: readonly string[];
  /** The church they answered (the canton's own key); undefined when not answered. */
  church?: string;
}

export interface CantonTariffHousehold {
  /** Married or in a registered partnership, living together (one declaration). */
  couple: boolean;
  children?: number;
  custody?: 'with_household' | 'shared' | 'elsewhere';
  /** A single parent living with the children's other parent, unmarried. */
  livesWithOtherParent?: boolean;
  /** Of unmarried parents living together: this one has the higher gross income. */
  earnsMore?: boolean;
  people: readonly CantonTariffPerson[];
}

export type CantonTariffWhy =
  | 'single'
  | 'single_parent'
  | 'spouse_no_income'
  | 'spouse_income'
  /** H: unmarried parents living together, this one earns more. */
  | 'parent_earns_more'
  /** A0: unmarried parents living together, the other one earns more. */
  | 'other_parent_earns_more'
  /** A0: a single parent with shared custody, where the canton says so. */
  | 'shared_custody';

export type CantonTariffOpen =
  | 'answers_missing'
  /** The church the person belongs to isn't answered, and the canton's tariff depends on it. */
  | 'church_missing'
  /** Spouses of whom only one belongs to a church that pays: the canton's documents don't say. */
  | 'church_couple'
  /** The spouse's only income is a pension: whether it counts as replacing pay isn't settled. */
  | 'spouse_pension'
  /** Children in alternating custody: the circular gives no tariff for it. */
  | 'shared_custody'
  /** More children than the tables Taxpresso has. */
  | 'too_many_children';

export type CantonTariffAssumption =
  /** Every child counts: a minor, or in a first training, and mainly supported by the person. */
  'children_supported';

export interface CantonTariff {
  person: 'p1' | 'p2';
  /** The official code, e.g. "C1N"; none when `open`. */
  code?: string;
  why?: CantonTariffWhy;
  open?: CantonTariffOpen;
  /** Has benefits, which an insurer paying them itself takes at tariff G (no table here). */
  benefitsAtG?: boolean;
  assumptions: CantonTariffAssumption[];
  sources: string[];
}

const C45 = 'ch-na-is-circulaire-45';
const OIS = 'ch-na-ordonnance-impot-source';
const RULES = {
  a: `${OIS} p. 1 (art. 1 al. 1 let. a)`,
  b: `${C45} p. 15 (ch. 4.2)`,
  c: `${C45} p. 15 and 16 (ch. 4.2)`,
  h: `${C45} p. 16 (ch. 4.3)`,
  children: `${C45} p. 17 (ch. 4.7)`,
} as const;

/** Income that makes a spouse "with income" for tariff C. */
const SPOUSE_INCOME = ['salary', 'self_employment', 'replacement_income'];

/** The tariff of each person taxed at source; people who are not get none. */
export function cantonTariffs(h: CantonTariffHousehold, law: SourceTaxLaw): CantonTariff[] {
  return h.people.filter((p) => p.atSource).map((p) => one(h, p, law));
}

/** The church letter for a person, or why it can't be told. */
function letterOf(
  h: CantonTariffHousehold,
  p: CantonTariffPerson,
  law: SourceTaxLaw,
): 'Y' | 'N' | '' | 'church_missing' | 'church_couple' {
  const c = law.church;
  if (c.kind === 'none') return 'N';
  if (c.kind === 'included') return '';
  const pays = (x: CantonTariffPerson | undefined) =>
    x?.church === undefined ? undefined : c.payers.includes(x.church);
  const own = pays(p);
  const spouse = h.couple ? h.people.find((s) => s.person !== p.person) : undefined;
  if (spouse && c.couple !== 'own') {
    const theirs = pays(spouse);
    if (own === undefined || theirs === undefined) return 'church_missing';
    if (own !== theirs) return c.couple === 'either' ? 'Y' : 'church_couple';
  }
  return own === undefined ? 'church_missing' : own ? 'Y' : 'N';
}

function one(h: CantonTariffHousehold, p: CantonTariffPerson, law: SourceTaxLaw): CantonTariff {
  const benefitsAtG = p.incomeSources?.includes('replacement_income') === true;
  const base = { person: p.person, ...(benefitsAtG ? { benefitsAtG } : {}) };
  const g = benefitsAtG ? [FEDERAL_SOURCE_TAX.benefitsTaxedByInsurer] : [];
  const open = (why: CantonTariffOpen, sources: string[]): CantonTariff => ({
    ...base,
    open: why,
    assumptions: [],
    sources: [...sources, ...g],
  });
  const done = (
    tariff: 'A' | 'B' | 'C' | 'H',
    count: number,
    why: CantonTariffWhy,
    sources: string[],
  ): CantonTariff => {
    const cited = [...sources, ...(count > 0 ? [RULES.children] : [])];
    if (count > TARIFF_CHILDREN) return open('too_many_children', [law.tariffFile]);
    const letter = letterOf(h, p, law);
    if (letter === 'church_missing' || letter === 'church_couple') {
      return open(letter, [law.church.source]);
    }
    return {
      ...base,
      code: `${tariff}${count}${letter}`,
      why,
      assumptions: count > 0 ? ['children_supported'] : [],
      sources: [...cited, law.church.source, ...g],
    };
  };

  if (h.children === undefined) return open('answers_missing', []);
  const kids = Number.isInteger(h.children) && h.children > 0 ? h.children : 0;
  if (kids > 0 && h.custody === undefined) return open('answers_missing', []);
  // Children who mostly live with the other parent are not in this household's tariff.
  const count = h.custody === 'elsewhere' ? 0 : kids;
  if (count > 0 && h.custody === 'shared') {
    if (!h.couple && law.singleSharedCustody) {
      return done('A', 0, 'shared_custody', [law.singleSharedCustody.source]);
    }
    return open('shared_custody', [RULES.h, RULES.children]);
  }

  if (h.couple) {
    const spouse = h.people.find((s) => s.person !== p.person);
    if (!spouse?.incomeSources) return open('answers_missing', [RULES.c]);
    if (spouse.incomeSources.some((s) => SPOUSE_INCOME.includes(s))) {
      return done('C', count, 'spouse_income', [RULES.c]);
    }
    if (spouse.incomeSources.includes('pension')) return open('spouse_pension', [RULES.c]);
    return done('B', count, 'spouse_no_income', [RULES.b]);
  }

  if (count === 0) return done('A', 0, 'single', [RULES.a]);
  if (h.livesWithOtherParent === undefined) return open('answers_missing', [RULES.h]);
  if (!h.livesWithOtherParent) return done('H', count, 'single_parent', [RULES.h]);
  if (h.earnsMore === undefined) return open('answers_missing', [RULES.h]);
  return h.earnsMore
    ? done('H', count, 'parent_earns_more', [RULES.h])
    : done('A', 0, 'other_parent_earns_more', [RULES.h]);
}

/** What is written isn't one of the canton's tariffs, or misses its church letter. */
export class CantonTariffCodeError extends Error {}

/**
 * The official code for what a payslip or the user writes in a canton other than Geneva: "b2n" gives
 * "B2N". Without a church letter, N where the canton has no other; elsewhere it throws and says what
 * is missing: the two variants give different taxes, so nothing is guessed. A letter is dropped where
 * the canton's tariffs have none.
 */
export function normalizeCantonTariff(law: SourceTaxLaw, code: string): string {
  const m = /^([A-Z])(\d)([NY]?)$/.exec(code.trim().toUpperCase());
  if (!m) {
    throw new CantonTariffCodeError(`“${code}” is not a source-tax tariff code (like A0N or B2N).`);
  }
  const base = `${m[1]}${m[2]}`;
  if (law.church.kind === 'included') {
    if (!tariffCodes(law).includes(base)) throw new CantonTariffCodeError(notInTables(base));
    return base;
  }
  const only = law.church.kind === 'none';
  if (only && m[3] === 'Y') {
    throw new CantonTariffCodeError(
      `This canton publishes its source-tax tariffs without church tax only: ${base}N.`,
    );
  }
  if (!only && !m[3]) {
    throw new CantonTariffCodeError(
      `The tariff's last letter is missing: ${base}Y with church tax, ${base}N without. The payslip shows it.`,
    );
  }
  const full = `${base}${m[3] || 'N'}`;
  if (!SOURCE_TAX_CODES.includes(full)) {
    throw new CantonTariffCodeError(notInTables(base));
  }
  return full;
}

const notInTables = (base: string) =>
  `Taxpresso has the tariffs A0 to A6, B0 to B6, C0 to C6 and H1 to H6 only; ${base} isn't one of them.`;
