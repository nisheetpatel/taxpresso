// Whose income is still unknown: they said what they live on (a salary, a pension, benefits, their own
// business) and no figure of it is in, rough or from a document. A tax without it would be shown as
// "about CHF 39" to someone who earns a salary, because a home or a bank account was known first; and
// as "CHF 0.00" to a couple who had not been asked yet.
import type { Fact } from '@taxpresso/ledger';
import type { TaxResult, Text } from '@taxpresso/rules-ch';

type PersonId = 'p1' | 'p2';
const NB = '\u00a0';

/** The income someone gave: rough yearly figures, or a document's own (salary, benefits, pension). */
export const INCOME_KEYS: ReadonlySet<string> = new Set([
  'plan.gross_salary',
  'plan.net_salary',
  'plan.pension_income',
  'plan.replacement_income',
  'plan.business_profit',
  'salary.gross',
  'salary.net',
  'pension.amount',
  'replacement.amount',
  'business.turnover',
]);

/** A figure of one of these, even zero, says what the person earns (a lump sum paid apart doesn't). */
const FROM_DOCUMENT = /^(salary|pension|replacement|business)\./;

export interface IncomeKnown {
  /** The people who live on something, and gave no figure of it yet. */
  unknown: PersonId[];
  /** No income figure is in, and someone earns one, or wasn't asked: there is no tax to show yet. */
  none: boolean;
}

/** What has a figure to give: alimony has none yet, a business where the canton's rules read one. */
const hasFigure = (source: unknown, business: boolean) =>
  source === 'salary' ||
  source === 'pension' ||
  source === 'replacement_income' ||
  (business && source === 'self_employment');

export function incomeKnown(
  people: readonly string[],
  answers: ReadonlyMap<string, unknown>,
  facts: readonly Fact[],
  /** The canton's rules read a business (./cantons.ts, readsBusiness). */
  business: boolean,
): IncomeKnown {
  const earning = people.filter((p): p is PersonId => {
    const sources = answers.get(`profile.income_sources|${p}`);
    return Array.isArray(sources) && sources.some((s) => hasFigure(s, business));
  });
  const gave = (p: string) =>
    facts.some(
      (f) =>
        f.person === p &&
        typeof f.value === 'number' &&
        (INCOME_KEYS.has(f.key) || FROM_DOCUMENT.test(f.key)),
    );
  const unknown = earning.filter((p) => !gave(p));
  const notAsked = people.some((p) => !Array.isArray(answers.get(`profile.income_sources|${p}`)));
  return { unknown, none: !people.some(gave) && (unknown.length > 0 || notAsked) };
}

const LEFT_OUT: Record<PersonId, Text> = {
  p1: {
    en: 'Your income isn’t in yet, so this tax leaves it out.',
    fr: `Votre revenu n’est pas encore là${NB}: cet impôt ne le compte pas.`,
    de: 'Dein Einkommen fehlt noch: Diese Steuer rechnet es nicht mit.',
    it: 'Il tuo reddito manca ancora: questa imposta non ne tiene conto.',
  },
  p2: {
    en: 'Your partner’s income isn’t in yet, so this tax leaves it out.',
    fr: `Le revenu de votre partenaire n’est pas encore là${NB}: cet impôt ne le compte pas.`,
    de: 'Das Einkommen deiner Partnerin oder deines Partners fehlt noch: Diese Steuer rechnet es nicht mit.',
    it: 'Il reddito del tuo partner manca ancora: questa imposta non ne tiene conto.',
  },
};

/** One income of two is in: the tax is at least what it gives, and says whose is missing. */
export function withIncomeLeftOut<R extends Pick<TaxResult, 'complete' | 'floor'>>(
  result: R,
  known: IncomeKnown,
): R {
  if (known.none || !known.unknown.length) return result;
  return {
    ...result,
    complete: false,
    floor: [...known.unknown.map((p) => LEFT_OUT[p]), ...(result.floor ?? [])],
  };
}
