// Who may pay into pillar 3a, and with which limit, before anything is worked out: only employees and
// the self-employed (OPP3 art. 7 al. 1), each on their own in a couple. Someone who lives on a
// pension, or earned nothing, sees no room and no saving. For someone whose only income was benefits
// replacing pay, the federal ordinance doesn't say, and the cantons' own documents do or don't.
import type { No3aReason, PersonInput, Pillar3aResult } from '@taxpresso/optimizer';
import { LPP_ENTRY_SALARY, PILLAR3A_WHO, type SupportedCanton } from '@taxpresso/rules-ch';

/**
 * The cantons whose documents say that benefits replacing pay for a while (daily allowances of the
 * unemployment, sickness or accident insurance) keep the right to pay in, and where they say it.
 */
const ON_BENEFITS: Partial<Record<SupportedCanton, string>> = {
  BE: 'be-2025-wegleitung-np-fr p. 200',
  BL: 'bl-na-steuerbuch p. 183 (29 Nr. 14)',
  FR: 'fr-2025-guide-instructions-generales p. 25 (code 4.130)',
  LU: 'lu-2026-deductions-steuerbuch-band1 p. 169-170',
  VD: 'vd-2025-guide p. 30 (code 310)',
  ZG: 'zg-2025-guide-wegleitung p. 36',
};

/** St. Gallen's own answer depends on the kind of benefits, which the questions don't tell apart. */
const ON_SOME_BENEFITS: Partial<Record<SupportedCanton, { says: string; source: string }>> = {
  SG: {
    says: 'unemployment benefits keep the right while they last, most sickness, accident or disability benefits don’t',
    source: 'sg-na-deductions-saeule-3a p. 3 (StB 45 Nr. 9)',
  },
};

/** Work of the year: a salary, or a business of their own. */
const EARNED = ['salary', 'self_employment'];

/** What the answers, the plans' figures and the documents say of one person. */
export interface RightInput {
  canton: SupportedCanton | undefined;
  /** The answer to the income question; undefined while it isn't answered. */
  sources: readonly string[] | undefined;
  /** What the user said about a pension fund. */
  fund: boolean | undefined;
  /** The salary certificate shows the person's contributions to a pension fund (box 10.1). */
  contributes: boolean;
  /** The year's gross salary, everything together, in centimes. */
  grossCentimes: number | undefined;
  /** Any earned income is known: a salary certificate, a rough salary, a business's profit. */
  earns: boolean;
  /** They worked here for part of the year only (arrival or departure): the salary isn't a year's. */
  partYear: boolean;
  /** A legitimation card, or a status no document settles, in the household (official-status.ts). */
  statusUnclear?: boolean;
}

/** The 3a part of a person in the plans: whether they may pay in, and their pension fund. */
export function pillar3aRight(
  p: RightInput,
): Pick<PersonInput, 'hasPensionFund' | 'noFundAssumed' | 'no3a'> {
  const has = (source: string) => p.sources?.includes(source) === true;
  const no3a: No3aReason | undefined = p.statusUnclear
    ? 'status_unclear'
    : !p.sources || p.earns || EARNED.some(has)
      ? undefined
      : !has('replacement_income')
        ? 'no_earned_income'
        : p.canton && ON_BENEFITS[p.canton]
          ? undefined
          : 'benefits_unclear';
  if (no3a) return { hasPensionFund: p.fund === true, no3a };
  if (p.fund !== undefined) return { hasPensionFund: p.fund };
  if (p.contributes) return { hasPensionFund: true };
  // Most employees have one, the self-employed without a salary usually not.
  if (has('self_employment') && !has('salary')) return { hasPensionFund: false };
  // At or under the entry salary the pension fund isn't compulsory. Only a whole year's salary
  // compares with it: with benefits or a pension besides, or part of a year, it was earned in less
  // (ch-na-law-lpp p. 2, art. 2 al. 2: the salary is then the one of a whole year).
  const wholeYear = !p.partYear && !has('replacement_income') && !has('pension');
  if (
    wholeYear &&
    p.grossCentimes !== undefined &&
    p.grossCentimes > 0 &&
    p.grossCentimes <= LPP_ENTRY_SALARY.value
  ) {
    return { hasPensionFund: false, noFundAssumed: true };
  }
  return { hasPensionFund: true };
}

const WHO: Record<string, string> = { p1: 'you', p2: 'your spouse or partner' };

/** For the chat: who may not pay in and why, and what a limit or a right rests on, with sources. */
export function pillar3aRightText(
  plan: Pillar3aResult,
  canton: { code: SupportedCanton; name: { en: string } } | undefined,
  sourcesOf: (person: 'p1' | 'p2') => readonly string[] | undefined,
): string[] {
  const lines: string[] = [];
  const name = canton?.name.en ?? 'the canton';
  for (const p of plan.people) {
    const who = WHO[p.person];
    const sources = sourcesOf(p.person) ?? [];
    const worked = EARNED.some((s) => sources.includes(s));
    if (p.no3a === 'no_earned_income') {
      lines.push(
        `- ${who}: may not pay into 3a this year: only employees and the self-employed may, so someone with an earned income in the year (${PILLAR3A_WHO.earnedIncome}). No room and no saving. If they did work this year, even for a short time, the income answer is what to correct: the year the work ends still counts in full (${PILLAR3A_WHO.yearWorkEnds}).`,
      );
    } else if (p.no3a === 'status_unclear') {
      lines.push(
        `- ${who}: no document Taxpresso has says whether someone in this situation may pay into 3a, so no room and no saving are shown: the user asks the 3a provider or the tax office before paying in.`,
      );
    } else if (p.no3a === 'benefits_unclear') {
      const some = canton && ON_SOME_BENEFITS[canton.code];
      lines.push(
        `- ${who}: only benefits replacing pay this year. The federal ordinance opens 3a to employees and the self-employed (${PILLAR3A_WHO.earnedIncome}) and says nothing of benefits; ${
          some
            ? `in ${name}, ${some.says} (${some.source})`
            : `no ${name} document Taxpresso has says whether they are enough`
        }. So no room and no saving are shown: the user asks the tax office or the 3a provider before paying in.`,
      );
    } else if (!worked && sources.includes('replacement_income') && canton) {
      const source = ON_BENEFITS[canton.code];
      if (source) {
        lines.push(
          `- ${who}: on benefits only, which keep the right to pay in while they last (${source}).`,
        );
      }
    }
    if (!p.no3a && worked && sources.includes('pension')) {
      lines.push(
        `- ${who}: works and receives a pension. After the reference age, paying into 3a is possible for five years at most, as long as the work goes on (${PILLAR3A_WHO.afterReferenceAge}).`,
      );
    }
  }
  if (plan.assumptions.includes('no_pension_fund_assumed')) {
    lines.push(
      `- No pension fund assumed: the salary is at or under CHF ${(LPP_ENTRY_SALARY.value / 100).toLocaleString('en-US')} a year, where it isn't compulsory (${LPP_ENTRY_SALARY.source}). Say so, and ask whether the payslip shows a pension fund contribution (LPP, BVG); if it does, save it with set_fact (plan.has_pension_fund, true).`,
    );
  }
  return lines;
}
