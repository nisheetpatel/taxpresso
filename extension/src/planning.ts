// "Before 31 December" beyond the 3a room (pension fund buy-in, 3a catch-up) and the TOU card
// (SPEC.md section 8, groups B and C), read from the answers, the planning inputs and this year's
// documents, the same for the MCP tools and the dashboard. Also the user's decisions
// (decisions.json, SPEC.md sections 3 and 4): append-only, the latest per optimization counts.
// A decision only records what the user chose: Taxpresso never sends a request to the AFC.
import type { Decision } from '@taxpresso/ledger';
import {
  type CatchUpResult,
  type Deduction,
  type HouseholdInput,
  type HouseholdNoTax,
  type LppBuyInResult,
  lppBuyInPlan,
  noTaxOf,
  ordinaryTaxEstimator,
  type Pillar3aResult,
  pillar3aCatchUpPlan,
  savingOf,
  type PayNeed,
  type TouInput,
  type TouPerson,
  type TouReasonId,
  type TouResult,
  touPlan,
  type TouWithheld,
} from '@taxpresso/optimizer';
import { sourceTaxLaw, tariffCodes, type Text } from '@taxpresso/rules-ch';
import { SOURCE_TAX_FACTS, sourceTaxTariffs, TOU_FACTS, touDeadline } from '@taxpresso/rules-ge';
import {
  LPP_BUYIN_FACTS,
  PILLAR3A_2025,
  PILLAR3A_2026,
  PILLAR3A_CATCHUP_FACTS,
  PILLAR3A_WHO,
} from '@taxpresso/rules-ch';
import * as z from 'zod/v4';
import { CANTONS, type CantonEntry } from './cantons.js';
import { dayText } from '@taxpresso/questionnaire';
import { departureDay, movedKind } from './moved.js';
import { ownedProperty } from './property.js';
import { hasOfficialStatus } from './official-status.js';
import { backToSource, type SourceTax, sourceTaxLines, sourceTaxOf } from './source-tax.js';
import { assessmentText, LEAVING_SOURCE, lawView, openCases, reasonsOf } from './source-tax-law.js';
import { sourceTaxLawOf, sourceTaxRulesOf } from './source-tax-rules.js';
import {
  comparisonText,
  openPoints,
  openRange,
  payQuestionsOf,
  touDay,
  undecided,
  whatSettles,
  whyOpen,
} from './tou-open.js';
import { isPrepared, PLAN_KEYS, WorkspaceError, type Via, type Workspace } from './workspace.js';
import { lastDayOf, payingYear } from './year-over.js';

type Who = 'p1' | 'p2';
const WORK = ['salary', 'replacement_income', 'self_employment'];
/** Income of one's own, for a spouse not taxed at source (a mixed couple). */
const OWN_INCOME = ['salary', 'replacement_income', 'pension', 'self_employment'];
/** Income the comparison's ordinary tax doesn't count yet: no comparison rather than a wrong one. */
const UNCOUNTED = ['pension', 'self_employment'];

export interface StoredDecision extends Decision {
  via: Via;
}
interface DecisionsFile {
  version: 1;
  decisions: StoredDecision[];
}

const loaded = new WeakMap<Workspace, DecisionsFile>();
const locks = new WeakMap<Workspace, Promise<unknown>>();

/** Loads decisions.json once (a missing folder is no decision). Call before reading the views. */
export async function planningReady(ws: Workspace): Promise<void> {
  if (loaded.has(ws)) return;
  const file = await ws.vault.readState<DecisionsFile>('decisions.json', {
    version: 1,
    decisions: [],
  });
  if (!loaded.has(ws)) {
    loaded.set(ws, { version: 1, decisions: Array.isArray(file.decisions) ? file.decisions : [] });
  }
}

/** What the plans read besides the workspace's state: the decisions recorded (Workspace.memo). */
const decisionsKey = (ws: Workspace) => String(loaded.get(ws)?.decisions.length ?? -1);

/** The decision that counts for each optimization: the latest one. */
export function currentDecision(ws: Workspace, id: string): StoredDecision | undefined {
  return loaded
    .get(ws)
    ?.decisions.filter((d) => d.optimizationId === id)
    .at(-1);
}

/** A planning figure; 0 means "cleared", except where 0 is a real answer (paid nothing). */
function planMoney(ws: Workspace, key: string, person: Who, zeroCounts = false) {
  const v = ws.ledger.get(key, person)?.value;
  return typeof v === 'number' && (zeroCounts ? v >= 0 : v > 0) ? v : undefined;
}

function planFlag(ws: Workspace, key: string): boolean | undefined {
  const v = ws.ledger.get(key, 'household')?.value;
  return typeof v === 'boolean' ? v : undefined;
}

/** The household for the plans: the same one the 3a room is worked out on (Workspace.planHousehold). */
const household = (ws: Workspace) => ws.planHousehold();

export function lppView(ws: Workspace): LppBuyInResult {
  return ws.memo('plan.lpp', '', () => lppViewOf(ws));
}

function lppViewOf(ws: Workspace): LppBuyInResult {
  const { h } = household(ws);
  return lppBuyInPlan(
    h,
    h.people.map((p) => {
      const capacity = planMoney(ws, 'plan.lpp_buyin_capacity', p.person);
      const amount = planMoney(ws, 'plan.lpp_buyin_amount', p.person);
      return {
        person: p.person,
        ...(capacity !== undefined ? { capacityCentimes: capacity } : {}),
        ...(amount !== undefined ? { amountCentimes: amount } : {}),
      };
    }),
  );
}

/**
 * Nobody in the household has a salary, so nobody has a pension fund at work to buy into (the rule
 * of its question, data/ch/2026/questions.yaml), and nobody said what a fund of their own allows.
 */
function withoutFund(ws: Workspace): boolean {
  const { people, answers } = ws.snapshot();
  return people.every((person) => {
    const sources = answers.get(`profile.income_sources|${person}`);
    const p = person as Who;
    return (
      Array.isArray(sources) &&
      !sources.includes('salary') &&
      planMoney(ws, 'plan.lpp_buyin_capacity', p) === undefined &&
      planMoney(ws, 'plan.lpp_buyin_amount', p) === undefined &&
      ws.documentMoney('lpp.buyin', p) === undefined
    );
  });
}

/**
 * This year's 3a room per person, which a catch-up comes after: the 2026 limits from the 3a plan,
 * against what was paid (the attestation when there is one). Also used by ./last-year-review.ts.
 */
export function room2026(ws: Workspace): Record<Who, number> {
  return ws.memo('plan.room2026', '', () => room2026Of(ws));
}

function room2026Of(ws: Workspace): Record<Who, number> {
  const room: Record<Who, number> = { p1: 0, p2: 0 };
  for (const p of ws.plan().people) room[p.person] = p.roomCentimes;
  return room;
}

export function catchUpView(ws: Workspace): CatchUpResult {
  return ws.memo('plan.catchUp', '', () => catchUpViewOf(ws));
}

function catchUpViewOf(ws: Workspace): CatchUpResult {
  const { h } = household(ws);
  const room = room2026(ws);
  return pillar3aCatchUpPlan(
    h,
    h.people.map((p) => {
      const paid2025 = planMoney(ws, 'plan.pillar3a_paid_2025', p.person, true);
      return {
        person: p.person,
        hasPensionFund: p.hasPensionFund,
        room2026Centimes: room[p.person],
        ...(p.no3a ? { notAllowed: true } : {}),
        ...(paid2025 !== undefined ? { paid2025Centimes: paid2025 } : {}),
      };
    }),
  );
}

/** All the plans before 31 December together: one figure for "Ways to save" (docs/design/simple.md). */
export interface SavingsTotal {
  /** What the household ends up paying less: net of what TOU costs, when the saving needs it. */
  totalCentimes: number;
  /** The total by tax; not when it is net of TOU, which compares both taxes together. */
  cantonalCentimes?: number;
  federalCentimes?: number;
  /** What TOU alone costs more than the tax at source, already taken off the total. */
  touCostCentimes?: number;
  /** The plans it adds up: the 3a room, the 3a catch-up, a pension fund buy-in the user gave. */
  parts: ('pillar3a' | 'pillar3a_catchup' | 'lpp_buyin')[];
  /** Taxed at source without TOU: these deductions lower the tax only with TOU. */
  onlyWithTou: boolean;
  /** How the pay came is open: the total is the least it can be. */
  atLeast?: true;
  assumptions: string[];
  sources: string[];
}

/**
 * What paying everything in before 31 December would save, all plans at once: the engine run with
 * and without the 3a room, the 3a catch-up and the buy-in amount the user gave (SPEC.md section 8),
 * on the household the buy-in, catch-up and TOU cards read. Each part only when its own card shows
 * a saving; nothing when no salary is known or the canton's tax can't be computed (fail closed).
 */
export function savingsTotal(ws: Workspace): SavingsTotal | undefined {
  return ws.memo('plan.savings', decisionsKey(ws), () => savingsTotalOf(ws));
}

/** Everything the household could still pay in before 31 December, each part when its card has it. */
function everythingPaidIn(ws: Workspace): { extra: Deduction[]; parts: SavingsTotal['parts'] } {
  const { h } = household(ws);
  const parts = new Set<SavingsTotal['parts'][number]>();
  const extra: Deduction[] = [];
  const room = room2026(ws);
  for (const p of h.people) {
    if (room[p.person] > 0) {
      extra.push({ person: p.person, kind: 'pillar3a', centimes: room[p.person] });
      parts.add('pillar3a');
    }
  }
  const catchUp = catchUpView(ws);
  if (catchUp.saving) {
    for (const r of catchUp.people) {
      if (r.catchUpCentimes > 0) {
        extra.push({ person: r.person, kind: 'pillar3a_catchup', centimes: r.catchUpCentimes });
        parts.add('pillar3a_catchup');
      }
    }
  }
  const lpp = lppView(ws);
  if (lpp.saving) {
    for (const r of lpp.people) {
      if (r.amountCentimes) {
        extra.push({ person: r.person, kind: 'lpp_buyin', centimes: r.amountCentimes });
        parts.add('lpp_buyin');
      }
    }
  }
  return { extra, parts: [...parts] };
}

/**
 * Taxed at source in Geneva, a payment lowers the tax only with TOU (TOU_FACTS.deductionsOnlyWithTou),
 * and TOU itself can cost more than the tax at source: the comparison of the TOU card, with only
 * what is paid already and with everything paid in. Undefined when TOU isn't a condition (not taxed
 * at source, in place, compulsory, or already chosen) or the comparison isn't possible yet.
 */
export interface TouNet {
  /** Tax at source minus ordinary tax, above 0 when TOU gives back: with what is paid already. */
  paidCentimes: number;
  /** The same with everything paid in before 31 December. */
  allCentimes: number;
  /** Even with everything paid in, TOU costs more than the tax at source: no saving to offer. */
  costsMore: boolean;
  /**
   * How the pay came is open, so the tax withheld is too (TouResult.open): the two figures above are
   * the least TOU can give back, and what settles it.
   */
  open?: PayNeed[];
}

export function touNet(ws: Workspace): TouNet | undefined {
  return ws.memo('plan.touNet', decisionsKey(ws), () => {
    if (ws.yearOver()) return undefined;
    const tou = touView(ws);
    if (!touOptional(tou)) return undefined;
    const input = touInputOf(ws, ws.today());
    const paid = input.deductions.filter((d) => !d.planned);
    const compare = (extra: Deduction[]) => {
      const r = touPlan({ ...input, deductions: [...paid, ...extra] }, sourceTaxLawOf(ws));
      return { least: r.differenceCentimes ?? r.open?.lowCentimes, open: r.open };
    };
    const { least: paidCentimes } = compare([]);
    const { least: allCentimes, open } = compare(everythingPaidIn(ws).extra);
    if (paidCentimes === undefined || allCentimes === undefined) return undefined;
    // While how the pay came is open, TOU costs more only if it does at the most as well.
    const most = open ? open.highCentimes : allCentimes;
    return {
      paidCentimes,
      allCentimes,
      costsMore: most !== undefined && most < MIN_SAVING,
      ...(open ? { open: open.needs } : {}),
    };
  });
}

/** Less than CHF 10 is no saving to show. */
const MIN_SAVING = 1000;

/** TOU is a condition of every saving: taxed at source, not in place, not compulsory, not chosen. */
const touOptional = (tou: TouView): boolean =>
  tou.applies &&
  tou.mode !== 'in_place' &&
  tou.mode !== 'compulsory' &&
  tou.decision?.choice !== 'request';

/** Why the plans show no saving although one could be computed: the plans' own reason to hold it. */
export type SavingHeld =
  /** Taxed at source: TOU, which it needs, costs more than it saves. */
  | 'tou_costs_more'
  /** Taxed at source: how the pay came decides whether TOU, which it needs, pays (TouNet.open). */
  | 'tou_open'
  /** The household's tax isn't worked out (compute_tax says why): no tax shown, no saving shown. */
  | 'tax_not_computed'
  /** They have left Switzerland: the year's return stops at that day. */
  | 'left';

/**
 * They have left Switzerland. The return of the year covers 1 January to that day (LIFD art. 40 al.
 * 3), and no document we have says that a payment made after it still counts: no plan is offered.
 */
export function leftOn(ws: Workspace): string | undefined {
  const day = departureDay(ws.snapshot().answers);
  return day && ws.today() > day ? day : undefined;
}

/** The last day a payment can still lower the year's tax, in words: 31 December, or the departure. */
export const payBy = (ws: Workspace): string =>
  dayText(departureDay(ws.snapshot().answers) ?? lastDayOf(ws.taxYear), 'en');

function savingHeld(ws: Workspace): SavingHeld | undefined {
  if (ws.estimate().result?.total === null || hasOfficialStatus(ws.snapshot().answers)) {
    return 'tax_not_computed';
  }
  if (leftOn(ws)) return 'left';
  const net = touNet(ws);
  if (net?.costsMore) return 'tou_costs_more';
  return net?.open && net.allCentimes < MIN_SAVING ? 'tou_open' : undefined;
}

/** A plan without the saving that can't be offered, and why. */
function offered<T extends { saving?: unknown }>(ws: Workspace, plan: T): T & Held {
  const held = plan.saving || leftOn(ws) ? savingHeld(ws) : undefined;
  if (!held) return plan;
  const rest = { ...plan, held };
  delete rest.saving;
  return rest;
}
export interface Held {
  held?: SavingHeld;
}

/** Pillar 3a as it may be offered: Workspace.plan(), without a saving that TOU would eat up. */
export function pillar3aView(ws: Workspace): Pillar3aResult & Held {
  return offered(ws, ws.plan());
}

function savingsTotalOf(ws: Workspace): SavingsTotal | undefined {
  if (ws.yearOver() || savingHeld(ws)) return undefined;
  // Leaving this year: their return comes first, before the day they leave (./journey.ts); each
  // plan keeps its own saving until then.
  if (movedKind(ws.snapshot().answers.get('profile.moved|household')) === 'departure') {
    return undefined;
  }
  const { h } = household(ws);
  if (noTaxOf(h)) return undefined;
  const estimator = ordinaryTaxEstimator(h);
  if (!estimator) return undefined;
  const { extra, parts } = everythingPaidIn(ws);
  if (!extra.length) return undefined;
  const base: Deduction[] = h.people.map((p) => ({
    person: p.person,
    kind: 'pillar3a',
    centimes: p.paidCentimes,
  }));
  const saving = savingOf(estimator.taxWith, base, extra);
  if (saving.totalCentimes < MIN_SAVING) return undefined;
  // What TOU costs more on its own comes off: the figure is what they end up paying less.
  const net = touNet(ws);
  const cost = net && net.paidCentimes < 0 ? -net.paidCentimes : 0;
  return {
    ...(net && cost ? { totalCentimes: net.allCentimes, touCostCentimes: cost } : saving),
    ...(net?.open && cost ? { atLeast: true as const } : {}),
    parts,
    onlyWithTou: atSourceElsewhere(ws) || touOptional(touView(ws)),
    assumptions: estimator.assumptions,
    sources: estimator.sources,
  };
}

export interface TouView extends TouResult {
  decision?: StoredDecision;
  /** The pension fund buy-ins the comparison counts although they aren't paid yet, together. */
  plannedBuyInCentimes?: number;
}

export function touView(ws: Workspace, today = ws.today()): TouView {
  return ws.memo('plan.tou', `${decisionsKey(ws)}|${today}`, () => touViewOf(ws, today));
}

function touViewOf(ws: Workspace, today: string): TouView {
  const input = touInputOf(ws, today);
  const result = touPlan(input, sourceTaxLawOf(ws));
  const decision = result.applies ? currentDecision(ws, 'tou') : undefined;
  const planned = input.deductions.filter((d) => d.planned).reduce((sum, d) => sum + d.centimes, 0);
  return {
    ...result,
    ...(decision ? { decision } : {}),
    ...(planned && result.ordinary ? { plannedBuyInCentimes: planned } : {}),
  };
}

/** What the TOU card compares; `planned`: a buy-in the user only plans to pay. */
function touInputOf(
  ws: Workspace,
  today: string,
): Omit<TouInput, 'deductions'> & { deductions: (Deduction & { planned?: true })[] } {
  const { h, unconfirmed: householdUnconfirmed } = household(ws);
  // A canton whose rules on tax at source Taxpresso doesn't have, or that it doesn't prepare: there
  // is nothing to compare.
  if ((h.other && !sourceTaxRulesOf(ws)) || ws.outsideCantons()) {
    return {
      taxYear: ws.engine.taxYear,
      today,
      household: h,
      people: h.people.map((p) => ({ person: p.person, taxedAtSource: false })),
      deductions: [],
      unconfirmed: false,
    };
  }
  const snap = ws.snapshot();
  const answer = (key: string, person: Who) => snap.answers.get(`${key}|${person}`);
  // Who is taxed at source, the barème and the tax withheld: facts, never asked (./source-tax.ts).
  const st = sourceTaxOf(ws);
  const back = backToSource(ws);
  const property = ownedProperty(ws);
  let unconfirmed = householdUnconfirmed;
  const deductions: (Deduction & { planned?: true })[] = [];
  const people: TouPerson[] = h.people.map((p) => {
    const sources = answer('profile.income_sources', p.person);
    const s = st?.people.find((x) => x.person === p.person);
    const atSource = answer('profile.taxed_at_source', p.person) === true;
    if (atSource) unconfirmed ||= s?.unconfirmed === true;
    const list = Array.isArray(sources) ? sources : [];
    // Deductions that only count with TOU: what was paid into 3a, pension fund buy-ins.
    if (p.paidCentimes > 0) {
      deductions.push({ person: p.person, kind: 'pillar3a', centimes: p.paidCentimes });
    }
    // Once the year is over, only what a document shows as paid: a planned buy-in is too late.
    const paidIn = ws.documentMoney('lpp.buyin', p.person)?.centimes;
    const buyIn =
      paidIn ?? (ws.yearOver() ? undefined : planMoney(ws, 'plan.lpp_buyin_amount', p.person));
    if (buyIn) {
      deductions.push({
        person: p.person,
        kind: 'lpp_buyin',
        centimes: buyIn,
        ...(paidIn === undefined ? { planned: true as const } : {}),
      });
    }
    const tou = answer('profile.tou', p.person);
    const w = s?.withheld;
    return {
      person: p.person,
      taxedAtSource: atSource,
      // Back at source after an ordinary taxation is a case of its own, which this follows from.
      ...(back === 'yes' ? { tou: 'no' } : tou === 'already' || tou === 'no' ? { tou } : {}),
      ...(s?.grossCentimes !== undefined ? { grossCentimes: s.grossCentimes } : {}),
      ...(s && s.grossAtLeastCentimes > 0 ? { grossAtLeastCentimes: s.grossAtLeastCentimes } : {}),
      ...(s?.grossAtMostCentimes !== undefined
        ? { grossAtMostCentimes: s.grossAtMostCentimes }
        : {}),
      ...(list.includes('self_employment')
        ? {
            selfEmployed: true,
            ...(p.businessCentimes !== undefined ? { ownWorkCentimes: p.businessCentimes } : {}),
          }
        : {}),
      ...(Array.isArray(sources) ? { working: list.some((x) => WORK.includes(x)) } : {}),
      // Not taxed at source, with income of their own: Taxpresso doesn't compare such a couple.
      ...(!atSource && list.some((x) => OWN_INCOME.includes(x)) ? { ownIncome: true } : {}),
      // A pension or self-employment: the ordinary tax of the comparison doesn't count them yet.
      ...(list.some((x) => UNCOUNTED.includes(x)) ? { uncounted: true } : {}),
      ...(list.includes('replacement_income') && !s?.benefitsDocumented
        ? { benefitsUnknown: true }
        : {}),
      ...(atSource && w
        ? {
            withheld: {
              centimes: w.centimes,
              from: w.from,
              ...(w.tariff ? { tariff: w.tariff } : {}),
              ...(w.open ? { open: w.open } : {}),
              ...(w.lowCentimes !== undefined ? { lowCentimes: w.lowCentimes } : {}),
              ...(w.highCentimes !== undefined ? { highCentimes: w.highCentimes } : {}),
            } satisfies TouWithheld,
          }
        : {}),
    };
  });
  // The ordinary tax counts the benefits the insurance paid itself (Geneva's rubric 11.50).
  const withBenefits: HouseholdInput = {
    ...h,
    people: h.people.map((p) => {
      const b = st?.people.find((x) => x.person === p.person)?.benefits?.centimes;
      return b ? { ...p, replacementCentimes: b } : p;
    }),
  };
  const otherIncome = planFlag(ws, 'plan.tou_other_income');
  const taxableWealth = planFlag(ws, 'plan.tou_taxable_wealth');
  // Church tax taken at source from someone who owes it: the tariff's last letter says so, else the
  // church answer; while that is missing, it may be. Whoever doesn't owe it gets it back.
  const church = st?.law?.church;
  const churchAtSource =
    church !== undefined &&
    church.kind !== 'none' &&
    st!.people.some((p) => {
      if (!p.atSource) return false;
      if (p.tariff && church.kind === 'answer') return p.tariff.endsWith('Y');
      const said = answer(church.key, p.person);
      return said === undefined || church.payers.includes(String(said));
    });
  // Leaving Switzerland: TOU goes with the departure form, by the day they give notice of it. That
  // day isn't known, so the day they leave only tells that it has passed.
  const leaving = st?.period?.kind === 'departure' ? st.period : undefined;
  return {
    taxYear: ws.engine.taxYear,
    today,
    household: withBenefits,
    people,
    ...(otherIncome !== undefined ? { otherIncome } : {}),
    ...(taxableWealth !== undefined ? { taxableWealth } : {}),
    ...(property ? { property } : {}),
    ...(back ? { backToSource: back } : {}),
    deductions,
    unconfirmed,
    ...(churchAtSource ? { churchAtSource } : {}),
    ...(leaving
      ? {
          deadline: {
            date: leaving.to,
            onDeparture: true as const,
            source: h.other
              ? LEAVING_SOURCE
              : `ge-${ws.engine.taxYear}-source-directives ${ws.engine.taxYear === 2025 ? 'p. 53' : 'p. 54'} (ch. 8.5)`,
          },
        }
      : {}),
  };
}

/**
 * Someone taxed at source in a canton Taxpresso doesn't have. The federal law holds there too:
 * without an ordinary assessment no further deduction counts (ch-na-law-lifd p. 51, art. 89a al. 4),
 * so every saving says so. Every canton it has comes with its own rules (./source-tax-rules.ts).
 */
function atSourceElsewhere(ws: Workspace): boolean {
  if (ws.canton().canton || !ws.outsideCantons()) return false;
  const snap = ws.snapshot();
  return snap.people.some((p) => snap.answers.get(`profile.taxed_at_source|${p}`) === true);
}

/** Planning fields the dashboard sends, and the key each one is. */
export const PLANNING_FIELDS = {
  lppCapacity: 'plan.lpp_buyin_capacity',
  lppAmount: 'plan.lpp_buyin_amount',
  paid2025: 'plan.pillar3a_paid_2025',
  withheld: 'plan.source_tax_withheld',
  tariff: 'plan.source_tax_tariff',
  otherIncome: 'plan.tou_other_income',
  taxableWealth: 'plan.tou_taxable_wealth',
  monthsWorked: 'plan.months_worked',
  extraPay: 'plan.extra_pay',
} as const satisfies Record<string, (typeof PLAN_KEYS)[number]>;

export const PlanningInput = z.object({
  person: z.enum(['p1', 'p2']).default('p1'),
  field: z.enum(Object.keys(PLANNING_FIELDS) as [keyof typeof PLANNING_FIELDS]),
  value: z.union([z.number().min(0).max(100_000_000), z.boolean(), z.string().max(10)]),
});

export const DecisionInput = z.object({
  id: z.literal('tou'),
  choice: z.enum(['request', 'decline']),
  /** The user ticked "I understand it can't be withdrawn" (dashboard) or said so (chat). */
  confirmed: z.boolean(),
});
export type DecisionInput = z.infer<typeof DecisionInput>;

/**
 * Records the user's TOU decision. Only with the comparison in front of them, before the deadline,
 * when TOU is not compulsory anyway; asking for TOU needs the explicit "can't be withdrawn" OK.
 */
export async function decide(
  ws: Workspace,
  input: DecisionInput,
  via: Via,
  today = ws.today(),
): Promise<StoredDecision> {
  const run = (locks.get(ws) ?? Promise.resolve()).then(async () => {
    await ws.ready();
    await planningReady(ws);
    const problem = ws.vault.problem();
    if (problem) throw new WorkspaceError(problem);
    // The request stays open after the year's end, until 31 March: only then is it too late.
    if (today > touDeadline(ws.taxYear)) {
      const l = sourceTaxLawOf(ws);
      throw new WorkspaceError(
        `${ws.taxYear} is over: a ${l?.names.short ?? 'TOU'} request for ${ws.taxYear} had to reach the tax office by ${touDeadline(ws.taxYear)} (${(l?.facts ?? TOU_FACTS).deadline}). There is nothing to decide now.`,
      );
    }
    const tou = touView(ws, today);
    const canton = ws.canton().canton;
    const law = sourceTaxLawOf(ws);
    const name = law?.names.short ?? 'TOU';
    if (!tou.applies) throw new WorkspaceError('No one in this household is taxed at source.');
    if (tou.deadlinePassed) {
      throw new WorkspaceError(
        `The deadline (${touDay(tou)}) has passed: there is nothing to decide.`,
      );
    }
    if (tou.mode === 'in_place') {
      throw new WorkspaceError(
        `${name} is already in place for this household: it stays every year while taxed at source, and the tax office sends the declaration (${law ? law.facts.everyYearAfter : SOURCE_TAX_FACTS.inPlace}). There is no choice to record.`,
      );
    }
    if (tou.mode === 'compulsory') {
      throw new WorkspaceError(
        `${name} is compulsory here: it must be announced by ${touDay(tou)}. There is no choice to record.`,
      );
    }
    if (tou.mode === 'unknown') {
      throw new WorkspaceError(
        `Taxpresso needs to know first whether ${name} is compulsory: ${(law && canton ? openCases(tou, law, canton.name) : stillOpen(tou)).join('; ')}. Then the user decides.`,
      );
    }
    // It may be compulsory: not asking is no choice then, and nothing is final before it is settled.
    if (tou.mode === 'check' && input.choice === 'decline') {
      throw new WorkspaceError(
        `Not recorded: ${name} may be compulsory here, so it can't be declined, and the tax at source isn't final. What is open: ${openReasons(ws, tou).join(' ')} The user can still ask for ${name} by ${touDay(tou)}.`,
      );
    }
    const delta = tou.differenceCentimes ?? tou.open?.lowCentimes;
    if (delta === undefined) {
      throw new WorkspaceError(
        'Taxpresso needs the comparison first: the tax withheld at source and the salary for the year.',
      );
    }
    if (input.choice === 'request' && !input.confirmed) {
      throw new WorkspaceError(
        `A ${name} request can’t be withdrawn once sent: the user must confirm they understand that.`,
      );
    }
    const decision: StoredDecision = {
      optimizationId: 'tou',
      choice: input.choice,
      decidedAt: new Date().toISOString(),
      deltaCentimes: delta,
      via,
    };
    const file = loaded.get(ws)!;
    const next: DecisionsFile = { version: 1, decisions: [...file.decisions, decision] };
    await ws.vault.writeState('decisions.json', next);
    loaded.set(ws, next);
    ws.record(via === 'chat' ? 'claude' : 'you', 'decide');
    return decision;
  });
  locks.set(
    ws,
    run.catch(() => undefined),
  );
  return run;
}

/** The cases that may make it compulsory, each with what is open about it, in the chat's words. */
function openReasons(ws: Workspace, tou: TouView): string[] {
  const law = sourceTaxLawOf(ws);
  const place = (ws.canton().canton ?? CANTONS.GE).name;
  return tou.reasons
    .filter((r) => r.status === 'check')
    .map((r) => {
      const what = law
        ? reasonsOf(law, place)[r.id as keyof ReturnType<typeof reasonsOf>]?.en
        : undefined;
      const said = (what ?? TOU_REASON_TEXT[r.id] ?? r.id).replace(/\.$/, '');
      return `${said.charAt(0).toUpperCase()}${said.slice(1)}.${r.why ? ` ${whyOpen(r.why, place).en}` : ''}`;
    });
}

/** What was recorded, for the chat, in the canton's own name for it. */
export function decidedText(ws: Workspace, choice: string): string {
  const tou = touView(ws);
  const law = sourceTaxLawOf(ws);
  const the = law ? `the ${law.names.short}` : 'TOU';
  if (choice === 'decline') {
    return `Recorded: ${law ? `no ${law.names.short}` : 'no TOU'} this year. The tax withheld at source stays final.`;
  }
  const d = tou.differenceCentimes;
  const result = tou.open
    ? openRange(tou.open, the)
    : d !== undefined
      ? `about ${chf(Math.abs(d))} ${d >= 0 ? 'back' : 'more'}`
      : undefined;
  const send = law
    ? `send it themselves (list_optimizations says how) so that it arrives by ${touDay(tou)}`
    : `send the DRIS/TOU form from their e-démarches space by ${touDay(tou)}`;
  return `Recorded: the user will ask for ${the}${result ? ` (${result}, estimated)` : ''}. Remind them to ${send}: Taxpresso doesn't send it.`;
}

/**
 * Everything the dashboard shows for the plans and the TOU card. Null once the year is over, except
 * while the TOU choice or its announcement is still open (31 March of the next year): then the TOU
 * part counts, and the plans before 31 December show no saving.
 */
export function planningView(ws: Workspace): PlanningView | null {
  return ws.memo('plan.view', `${decisionsKey(ws)}|${ws.today()}`, () => {
    if (!ws.yearOver()) return planningViewOf(ws);
    const tou = touView(ws);
    const open = tou.applies || atSourceElsewhere(ws);
    if (!open || ws.today() > tou.deadline) return null;
    const view = planningViewOf(ws);
    return { ...view, lpp: notAnymore(view.lpp), catchUp: notAnymore(view.catchUp) };
  });
}

/** A plan whose last day has passed: what it says without the saving nobody can get anymore. */
function notAnymore<T extends { saving?: unknown }>(plan: T): Omit<T, 'saving'> {
  const rest = { ...plan };
  delete rest.saving;
  return rest;
}

function planningViewOf(ws: Workspace) {
  const snap = ws.snapshot();
  const tou = touView(ws);
  const st = sourceTaxOf(ws);
  const canton = ws.canton().canton;
  const law = sourceTaxLawOf(ws);
  const elsewhere = atSourceElsewhere(ws);
  const net = touNet(ws);
  const moved = movedKind(snap.answers.get('profile.moved|household'));
  const inputs = snap.people.map((person) => {
    const p = person as Who;
    const tariff = ws.ledger.get('plan.source_tax_tariff', p)?.value;
    return {
      person: p,
      lppCapacity: planMoney(ws, 'plan.lpp_buyin_capacity', p) ?? null,
      lppAmount: planMoney(ws, 'plan.lpp_buyin_amount', p) ?? null,
      paid2025: planMoney(ws, 'plan.pillar3a_paid_2025', p, true) ?? null,
      withheld: planMoney(ws, 'plan.source_tax_withheld', p) ?? null,
      tariff: typeof tariff === 'string' ? tariff : null,
      taxedAtSource: snap.answers.get(`profile.taxed_at_source|${p}`) === true,
      monthsWorked: st?.people.find((x) => x.person === p)?.pay.months ?? null,
      extraPay: st?.people.find((x) => x.person === p)?.pay.extra ?? null,
      ask: payQuestionsOf(tou, st, p),
    };
  });
  return {
    inputs,
    otherIncome: planFlag(ws, 'plan.tou_other_income') ?? null,
    taxableWealth: planFlag(ws, 'plan.tou_taxable_wealth') ?? null,
    tariffs: law ? tariffCodes(law) : sourceTaxTariffs(ws.engine.taxYear),
    lpp: { ...offered(ws, lppView(ws)), ...(withoutFund(ws) ? { noFund: true as const } : {}) },
    catchUp: offered(ws, catchUpView(ws)),
    tou,
    /** While something is open: why it may be compulsory, by case, and what settles the figures. */
    ...(tou.reasons.some((r) => r.why)
      ? {
          touWhy: Object.fromEntries(
            tou.reasons.flatMap((r) =>
              r.why && r.status === 'check'
                ? [[r.id, whyOpen(r.why, (canton ?? CANTONS.GE).name)]]
                : [],
            ),
          ) as Partial<Record<TouReasonId, Text>>,
        }
      : {}),
    ...(tou.open ? { touSettles: whatSettles(tou.open.needs, tou.taxYear) } : {}),
    /** Taxed at source without a compulsory TOU: 3a and buy-ins lower the tax only with TOU. */
    needsTou: elsewhere || touOptional(tou),
    /** What TOU costs or gives back, before and after paying everything in, when it can be told. */
    ...(net ? { touNet: net } : {}),
    /** The canton's own names, cases and way to ask, outside Geneva (./source-tax-law.ts). */
    ...(law && canton
      ? {
          law: lawView(law, canton, tou.mode, st?.period?.kind === 'departure'),
        }
      : {}),
    /** Who is taxed at source, the barème and the tax withheld (./source-tax.ts), when someone is. */
    ...(st?.any ? { sourceTax: { ...st, law: undefined } } : {}),
    /** A year of arrival from abroad or of departure abroad, in any canton. */
    ...(moved ? { partYear: moved } : {}),
  };
}

export type PlanningView = ReturnType<typeof planningViewOf>;

/**
 * For a tax year that is over (docs/design/tax-years.md): what replaces the plans before 31
 * December. Nothing can be paid into the year anymore: what is paid now counts for the year running,
 * whose plans are one step away when Taxpresso prepares it (open_tax_year, or the card's button).
 * Only facts with their sources.
 */
export interface YearOverView {
  year: number;
  /** The year what is paid today counts for: its plans apply now (pillar 3a, buy-in, catch-up). */
  plansIn: number;
  /** Taxpresso prepares that year: it can be opened. */
  plansPrepared: boolean;
  /** What was paid into 3a in the year, in centimes, per person who paid. */
  paid: { person: Who; centimes: number; fromDocuments: boolean }[];
  /** 3a and buy-ins count in the year they are paid: what was paid is on the attestations. */
  paidInYear: string;
  /**
   * A 3a gap of this year can be made up later (rachat 3a), under conditions: who may have one, and
   * the last year for it ("au cours des dix années précédant le rachat", OPP 3 art. 7a al. 1 let. a).
   */
  catchUp?: { sources: string[]; open: Who[]; until: number };
  /**
   * People taxed at source: the day a request for the ordinary assessment must reach the tax
   * office, by law, whether it has passed, and the decision recorded, if any. `name`: the canton's
   * own, outside Geneva.
   */
  tou?: {
    deadline: string;
    passed: boolean;
    source: string;
    decision?: StoredDecision;
    name?: { short: string; full: string };
  };
}

export function yearOverView(ws: Workspace): YearOverView | undefined {
  if (!ws.yearOver()) return undefined;
  const year = ws.taxYear;
  const snap = ws.snapshot();
  const law = sourceTaxLawOf(ws);
  const atSource = snap.people.some(
    (p) => snap.answers.get(`profile.taxed_at_source|${p}`) === true,
  );
  const deadline = touDeadline(year);
  const decision = currentDecision(ws, 'tou');
  const plansIn = payingYear(ws.today());
  const { h, paidFromDocuments } = household(ws);
  // Who had the right to pay in that year (let. b) and didn't pay the most they could: without a
  // pension fund, their own limit is 20 % of what they earned, so up to the maximum it may be a gap.
  const limits = (year === 2025 ? PILLAR3A_2025 : PILLAR3A_2026).value;
  const open = h.people
    .filter(
      (p) =>
        !p.no3a &&
        p.paidCentimes <
          (p.hasPensionFund ? limits.capWithPensionFund : limits.capWithoutPensionFund),
    )
    .map((p) => p.person);
  return {
    year,
    plansIn,
    plansPrepared: isPrepared(plansIn),
    paid: h.people
      .filter((p) => p.paidCentimes > 0)
      .map((p) => ({
        person: p.person,
        centimes: p.paidCentimes,
        fromDocuments: paidFromDocuments.includes(p.person),
      })),
    // Payments "effectués en 2025" (ge-2025-guide-declaration-pp p. 18), the buy-in's own rule.
    paidInYear: LPP_BUYIN_FACTS.paidInYear,
    // The 3a catch-up makes up gaps from 2025 on (OPP 3 art. 7a, its transitional provision).
    ...(year >= 2025 && open.length
      ? {
          catchUp: {
            open,
            until: year + 10,
            sources: [
              PILLAR3A_CATCHUP_FACTS.onlyGapsFrom2025,
              PILLAR3A_CATCHUP_FACTS.gapYearConditions,
            ],
          },
        }
      : {}),
    // Its deadline is in the law (31 March of the next year).
    ...(atSource
      ? {
          tou: {
            deadline,
            passed: ws.today() > deadline,
            source: (law?.facts ?? TOU_FACTS).deadline,
            ...(decision ? { decision } : {}),
            ...(law ? { name: { short: law.names.short, full: law.names.assessment } } : {}),
          },
        }
      : {}),
  };
}

/** The chat's words for a year that is over (list_optimizations); `view`: TOU, while it is open. */
/** They have left Switzerland: no plan, and why (list_optimizations). */
export function leftText(ws: Workspace, day: string): string[] {
  const paid = household(ws).h.people.filter((p) => p.paidCentimes > 0);
  // When the return goes in is Geneva's own rule: said there only.
  const due =
    ws.canton().canton?.code === 'GE'
      ? ', and its return goes to the tax office with the departure form, before leaving (ge-2025-guide-declaration-pp p. 54)'
      : ' (ch-na-law-lifd p. 33, art. 40 al. 3)';
  return [
    `They left Switzerland on ${dayText(day, 'en')}. This year's tax covers 1 January to that day${due}. So there is nothing left to pay in to lower it: offer no 3a payment, buy-in or catch-up, and give no saving.`,
    paid.length
      ? `Paid into 3a before leaving: ${paid.map((p) => `${WHO[p.person]} ${chf(p.paidCentimes)}`).join('; ')}. It is in the return.`
      : 'No payment into 3a known. If they paid in before leaving, its attestation gives the amount.',
    'No document Taxpresso has says whether a payment made after leaving still counts: for one, they ask the tax office. A lump sum paid because they leave (pension fund or 3a) is taxed at source: not prepared.',
  ];
}

export function yearOverText(
  v: YearOverView,
  canton?: CantonEntry,
  view?: PlanningView | null,
): string[] {
  const tou = view?.tou.applies ? view.tou : undefined;
  const pillar3a = canton?.terms?.pillar3a ?? '3e pilier A';
  const buyIn = canton?.terms?.pensionBuyIn ?? 'rachat 2e pilier';
  const lines = [
    `Tax year ${v.year} is open, and it is over. Nothing paid now into pillar 3a (${pillar3a}), as a pension fund buy-in (${buyIn}) or as a 3a catch-up lowers the ${v.year} tax: payments count in the year they are paid, so what is paid now counts for ${v.plansIn}. The ${v.year} return takes what was paid in ${v.year}, from the attestations (${v.paidInYear}).`,
    v.paid.length
      ? `Paid into 3a in ${v.year}: ${v.paid.map((p) => `${WHO[p.person]} ${chf(p.centimes)}${p.fromDocuments ? ' (from the attestations)' : ' (what the user said: the attestation decides)'}`).join('; ')}.`
      : `No payment into 3a in ${v.year} known. If there was one, its attestation gives the amount.`,
    v.plansPrepared
      ? `When the user asks about 3a or a buy-in, say these plans apply to ${v.plansIn}, and offer to switch to ${v.plansIn} in one step: open_tax_year with year ${v.plansIn}, then list_optimizations (the dashboard has the same button). ${v.year} stays as it is.`
      : `When the user asks about 3a or a buy-in, say it counts for their ${v.plansIn} taxes, which this version of Taxpresso doesn't prepare yet: give no limit and no saving for ${v.plansIn}. The estimate of ${v.year} goes on working (compute_tax).`,
  ];
  if (v.catchUp) {
    lines.push(
      `Less than the maximum went into 3a in ${v.year} (${v.catchUp.open.map((p) => WHO[p]).join(', ')}): it isn’t lost, say so if they worry. The gap can be made up in ${v.plansIn} or later, until ${v.catchUp.until} (3a catch-up, rachat 3a), once that year's own 3a is paid in full, and under the law's other conditions (${v.catchUp.sources.join('; ')})${v.plansPrepared ? `: the ${v.plansIn} plans show it` : ''}.`,
    );
  }
  // Until the deadline the TOU part itself says where it stands (touText).
  if (v.tou && !tou) {
    const d = v.tou.decision;
    lines.push(
      `${v.tou.name ? `${v.tou.name.short} (${v.tou.name.full})` : 'TOU (taxation ordinaire ultérieure)'} for ${v.year}: a request had to reach the tax office by ${v.tou.deadline} (${v.tou.source})${v.tou.passed ? ', which has passed' : ''}.${d ? ` Recorded: ${d.choice === 'request' ? `the user asked for ${v.tou.name?.short ?? 'TOU'}` : `no ${v.tou.name?.short ?? 'TOU'}`}.` : ''} If the user asked for it in time, their ${v.year} return is an ordinary one: Taxpresso prepares it.`,
    );
  }
  if (tou) lines.push(...assessedText(tou, view?.sourceTax, canton, v.year));
  return lines;
}

const WHO: Record<string, string> = { p1: 'you', p2: 'your spouse or partner' };
const chf = (centimes: number) => `CHF ${Math.round(centimes / 100).toLocaleString('en-US')}`;
const about = (centimes: number) => chf(Math.round(centimes / 1000) * 1000);
const TOU_REASON_TEXT: Record<string, string> = {
  gross:
    'gross income taxed at source (salary, and benefits paid by an insurance) of CHF 120,000 or more for one person in the year',
  other_income:
    'other income not taxed at source of CHF 3,000 or more, the rental value of a home they own included (plan.tou_other_income)',
  taxable_wealth: 'taxable wealth on 31 December (plan.tou_taxable_wealth)',
  previous_tou: 'already taxed ordinarily (TOU) for an earlier year',
  back_to_source:
    'taxed ordinarily before, and at source again since a separation, a divorce, the spouse’s death or the loss of a C permit',
  spouse_without_activity:
    'a spouse without any activity: listed on the AFC page only, not in its 2026 directives, so the user should ask the AFC',
};
const TOU_ASSUMPTION_TEXT: Record<string, string> = {
  ordinary_may_be_lower:
    'The ordinary tax counts only flat deductions so far and average health premiums (no Geneva family deductions or childcare): the real one is likely lower, so TOU may be better than shown.',
  income_tax_only:
    'Income tax only; wealth tax is not counted (taxable wealth makes TOU compulsory anyway).',
  withheld_from_tariff:
    'Tax withheld estimated from the tariff on the yearly gross salary; box 12 of the salary certificate has the real figure.',
  same_pay_each_month:
    'The tax withheld is for the same pay all year: fewer months of work or a bonus change it.',
  tariff_c_correction:
    'Both spouses work (tariff C): the AFC may correct the tax withheld on both real incomes.',
  values_to_confirm: 'Some figures come from documents the user has not confirmed yet.',
  home_commune_rate: 'The communal part at the home commune rate only.',
  work_commune_split:
    'The communal part shared with the commune where the salary is earned, by gross income (not spelled out in the documents).',
  net_from_gross: 'Net salary taken as 88 % of the gross.',
  commune_default: 'Commune unknown: City of Geneva assumed.',
  no_income_for_some: 'No salary for one person: counted as zero.',
};

/** Why no saving is shown, when the household's own situation is what stops it. */
const NO_TAX_TEXT: Record<HouseholdNoTax, string> = {
  part_year_no_tax:
    'only part of the year is taxed here (they arrived from abroad or leave Switzerland during the year), at the rate of a full year’s income, and Taxpresso doesn’t work that out for this canton yet. Never give a whole year’s saving instead, and never estimate one.',
  day_unknown_no_tax:
    'the day they arrived or leave is what is missing: ask it with next_questions. Only the income from (or until) that day is taxed here.',
  canton_not_offered_no_tax:
    'Taxpresso doesn’t prepare the tax of their canton. The canton is answered: don’t ask for it again, and never estimate a saving yourself.',
  canton_unknown_no_tax:
    'the canton isn’t known yet, and each has its own tax: ask it first with next_questions.',
};

/** Why a plan shows no saving although it has the income; undefined when nothing stops it. */
export function noSavingText(
  assumptions: readonly string[],
  notComputed: readonly Text[] | undefined,
  canton: CantonEntry | undefined,
): string | undefined {
  const own = assumptions.find((a): a is HouseholdNoTax => a in NO_TAX_TEXT);
  if (own) return `No saving shown: ${NO_TAX_TEXT[own]}`;
  const noTax = canton?.plan?.noTax;
  if (noTax && assumptions.includes(noTax.assumption)) {
    return `No saving shown: ${canton.plan?.noTaxText?.en ?? noTax.assumption}`;
  }
  if (notComputed) {
    return `No saving shown: Taxpresso can't compute this household's tax yet. ${notComputed.map((t) => t.en).join(' ')}`.trim();
  }
  return undefined;
}

/**
 * The assumptions of the plans on another canton's engine, in words ("zh_preview",
 * "zh_commune_default"), from the registry: the canton's name and the commune assumed.
 */
export function cantonAssumptionText(a: string): string | undefined {
  for (const c of Object.values(CANTONS)) {
    if (!c.plan) continue;
    if (a === c.plan.assumptions.communeDefault) {
      return `Commune unknown: ${c.plan.communeName.en} assumed.`;
    }
    if (a === c.plan.assumptions.preview) {
      return `The rules ${c.name.en}’s documents don’t spell out are applied as in the estimate (compute_tax lists them).`;
    }
    if (a === c.plan.noTax?.assumption && c.plan.noTaxText) return c.plan.noTaxText.en;
  }
  return undefined;
}
/** What decides each compulsory case not known yet, and how Taxpresso learns it: plain facts. */
const OPEN_HOW: Record<string, string> = {
  gross:
    'the gross taxed at source of each person (the salary certificate, the benefits attestation, or a rough salary saved with set_fact plan.gross_salary)',
  other_income:
    'whether the household had CHF 3,000 or more of income not taxed at source, such as interest, dividends, alimony received, rent, the rental value of a home they own, a widow’s or orphan’s pension or self-employment (ask yes or no; set_fact plan.tou_other_income, or the TOU card)',
  taxable_wealth:
    'whether its wealth on 31 December was over the limits the TOU card shows (ask yes or no; set_fact plan.tou_taxable_wealth, or the TOU card)',
  previous_tou:
    'whether they are taxed ordinarily (TOU) for an earlier year (the TOU question, next_questions)',
  back_to_source: 'whether they were taxed ordinarily while married (its question, next_questions)',
  spouse_without_activity: 'the income of each spouse (the income question)',
};
const stillOpen = (tou: TouView) =>
  tou.reasons.filter((r) => r.status === 'unknown').map((r) => OPEN_HOW[r.id] ?? r.id);

function lppText(lpp: LppBuyInResult, by: string, canton: CantonEntry | undefined): string[] {
  const term = canton?.terms?.pensionBuyIn ?? 'rachat 2e pilier';
  const lines = ['', `Pension fund buy-in (${term}), before ${by}:`];
  for (const p of lpp.people) {
    const cap =
      p.capacityCentimes !== undefined
        ? `the fund allows ${chf(p.capacityCentimes)}`
        : 'what the fund allows is on the pension certificate, not given yet (plan.lpp_buyin_capacity)';
    const amount = p.amountCentimes ? `, considering ${chf(p.amountCentimes)}` : '';
    const over = p.overCapacity ? ' (more than the fund allows)' : '';
    lines.push(`- ${WHO[p.person]}: ${cap}${amount}${over}`);
  }
  if (lpp.problem === 'over_capacity') {
    lines.push('No saving shown: an amount is above what the fund allows.');
  } else if (lpp.problem === 'no_tax' || lpp.problem === 'not_computed') {
    lines.push(noSavingText(lpp.assumptions, lpp.notComputed, canton) ?? 'No saving shown.');
  } else if (lpp.saving) {
    lines.push(
      `Estimated saving: about ${about(lpp.saving.totalCentimes)} (cantonal and communal ${chf(lpp.saving.cantonalCentimes)}, federal ${chf(lpp.saving.federalCentimes)}), on top of the 3a already paid. Say it is an estimate.`,
    );
  } else if (lpp.problem === 'no_income') {
    lines.push('No salary yet: save a rough salary (plan.gross_salary) to estimate the saving.');
  } else {
    lines.push('No amount yet: the user can give one (plan.lpp_buyin_amount).');
  }
  lines.push(
    `Facts with sources: the fund accepts buy-ins up to what its rules allow (${lpp.facts.capacityFromFund}); bought-in benefits can't be taken as a lump sum for three years, or the deduction is taken back (${lpp.facts.threeYearRule}); a home-ownership withdrawal must be paid back first (${lpp.facts.homeWithdrawalFirst}); it counts in the year it is paid (${lpp.facts.paidInYear}).`,
  );
  return lines;
}

function catchUpText(cu: CatchUpResult, year: number, canton: CantonEntry | undefined): string[] {
  const lines = [
    '',
    `3a catch-up (${canton?.terms?.pillar3aCatchUp ?? 'rachat 3a'}, new from ${year}):`,
  ];
  for (const p of cu.people) {
    const what =
      p.status === 'unknown'
        ? 'not known: ask what they paid into 3a in 2025 (plan.pillar3a_paid_2025)'
        : p.status === 'no_gap'
          ? 'no gap in 2025, nothing to make up'
          : p.status === 'not_allowed'
            ? `no catch-up this year, for the same reason as the payment itself, above (${PILLAR3A_WHO.earnedIncome}; art. 7a al. 1)`
            : `can make up ${p.isMaximum ? 'up to ' : ''}${chf(p.catchUpCentimes)} of the 2025 gap${p.status === 'pay_this_year_first' ? `, after paying the full ${year} 3a first` : ''}`;
    lines.push(`- ${WHO[p.person]}: ${what}`);
  }
  const unknownRule = canton?.plan?.catchUp.unknownRule;
  if (canton && unknownRule && cu.assumptions.includes(unknownRule)) {
    lines.push(
      `No saving shown for ${canton.name.en}: no ${canton.name.en} document Taxpresso has gives the cantonal rule of a 3a catch-up yet. The federal rules below hold.`,
    );
  }
  const stopped = noSavingText(cu.assumptions, undefined, canton);
  if (stopped) lines.push(stopped);
  if (cu.saving) {
    lines.push(
      `Estimated saving of the catch-up, on top of the full ${year} payment: about ${about(cu.saving.totalCentimes)}. Say it is an estimate.`,
    );
  }
  lines.push(
    `Rules with sources: only gaps from 2025 (${cu.facts.onlyGapsFrom2025}); the full payment of the year first (${cu.facts.fullCurrentYearFirst}); one catch-up per gap year (${cu.facts.oneCatchUpPerGap}); not after taking 3a old-age benefits (${cu.facts.noOldAgeBenefit}); a written request to the 3a provider (${cu.facts.writtenRequest}).`,
  );
  return lines;
}

function touText(tou: TouView, st: SourceTax | undefined): string[] {
  const lines = [
    '',
    'Tax at source (impôt à la source): facts Taxpresso worked out, never ask for them:',
  ];
  for (const l of st ? sourceTaxLines(st, 'en') : []) {
    lines.push(
      `- ${l.text}${l.estimate ? ' Say it is an estimate.' : ''}${l.source ? ` (${l.source})` : ''}`,
    );
  }
  if (tou.missingWithheld.length) {
    lines.push(
      `- What gives the tax withheld for ${tou.missingWithheld.map((p) => WHO[p]).join(' and ')}: the documents above. If a payslip shows another barème, save it with set_fact (plan.source_tax_tariff); if an official statement (attestation-quittance) shows the year's tax, save it (plan.source_tax_withheld). Never ask the user for either.`,
    );
  }
  lines.push('', 'TOU (taxation ordinaire ultérieure):');
  const reasons = tou.reasons
    .filter((r) => r.status === (tou.mode === 'compulsory' ? 'yes' : 'check'))
    .map((r) => `${TOU_REASON_TEXT[r.id]} (${r.source})`);
  const credited = `the tax withheld at source counts towards the ordinary tax (${tou.facts.withheldCredited})`;
  if (tou.mode === 'in_place') {
    lines.push(
      `- A fact, not a choice: TOU is already in place and stays every year while taxed at source, the spouse included; the tax office sends the declaration each year, no DRIS/TOU form needed (${SOURCE_TAX_FACTS.inPlace}); ${credited}. Nothing to compare or decide: prepare the ordinary return.`,
    );
    return lines;
  }
  if (tou.mode === 'compulsory') {
    lines.push(
      `- A fact, not a choice: TOU is compulsory (${reasons.join('; ')}). The user announces it by ${touDay(tou)}${tou.deadlinePassed ? ' (passed)' : ''} with the DRIS/TOU form in their e-démarches space (${tou.facts.howToRequest}); ${credited}. Nothing to compare or decide: prepare the ordinary return.`,
    );
    return lines;
  }
  if (tou.mode === 'unknown') {
    lines.push(
      `- Whether TOU is compulsory isn't known yet (${tou.facts.compulsoryCases}): ${stillOpen(tou).join('; ')}. No decision before that.`,
    );
  }
  if (tou.mode === 'check') {
    lines.push(
      `- TOU may be compulsory: ${reasons.join('; ')}. ${openPoints(tou, CANTONS.GE.name).join(' ')} Say what is open. Not a choice yet: nothing can be declined, and the tax at source isn't final.`,
    );
  }
  if (tou.problem === 'mixed_couple') {
    lines.push(
      `- Only one of the couple is taxed at source; the other isn't and has income of their own (for example an international civil servant). Taxpresso doesn't compare TOU for this household: suggest asking the AFC (${SOURCE_TAX_FACTS.mixedCouple}).`,
    );
  } else if (tou.problem === 'benefits_unknown') {
    lines.push(
      '- No comparison yet: the benefits attestation (amount and tax taken at source) is missing, and the ordinary tax would leave the benefits out.',
    );
  } else if (tou.problem === 'income_not_counted') {
    lines.push(
      '- No comparison: there is a pension (or self-employment income) in the household, which the comparison does not count yet. The tax office (AFC) can say which is better.',
    );
  } else if (tou.problem === 'property_not_counted') {
    lines.push(
      '- No comparison: the ordinary tax would leave out the property they own, until Taxpresso has its rental value or rent and can prepare it.',
    );
  }
  if (tou.ordinary) {
    lines.push(
      `- Ordinary tax, estimated: ${chf(tou.ordinary.totalCentimes)}. Assumptions: ${tou.assumptions.map((a) => TOU_ASSUMPTION_TEXT[a] ?? cantonAssumptionText(a) ?? a).join(' ')}`,
    );
  }
  lines.push(...comparisonText(tou, st, 'TOU'));
  lines.push(
    `- A choice only once none of the compulsory cases applies (${tou.facts.compulsoryCases}). Deadline: ${touDay(tou)}${tou.deadlinePassed ? ' (passed)' : ''} (${tou.facts.deadline}). A request can't be withdrawn, even if the result is worse (${tou.facts.irrevocable}), and it applies every year after while taxed at source, the spouse included (${tou.facts.everyYearAfter}).`,
    tou.decision
      ? `- Decision recorded: ${tou.decision.choice === 'request' ? 'will request TOU' : 'not this year'} (${tou.decision.decidedAt.slice(0, 10)}).${undecided(tou)}`
      : '- No decision yet. Record only what the user explicitly chooses, with decide_optimization.',
    `- The user sends the request themselves: the DRIS/TOU form in their e-démarches space (${tou.facts.howToRequest}).`,
  );
  return lines;
}

/**
 * The chat's view of the buy-in, the 3a catch-up and TOU (C6: short, with sources). `canton`: the
 * canton of the return, for its official terms when it is not Geneva.
 */
/** A year of arrival or departure: what changes for the plans, with the documents that say it. */
function partYearText(view: PlanningView, prepared: boolean): string[] {
  if (!('partYear' in view) || !view.partYear) return [];
  const arrival = view.partYear === 'arrival';
  return [
    `${arrival ? 'A year of arrival from abroad' : 'A year of departure abroad'}: the pillar 3a maximum is the whole year's, also for part of a year (ch-na-law-opp3 art. 7 al. 1; the federal instructions, p. 1, don't list it among the deductions reduced)${prepared ? ", and the savings shown are at the real rate, a full year's income (LIFD art. 40 al. 3)" : ''}.${arrival ? ' A pension fund buy-in: for someone arriving from abroad who was never in a Swiss pension fund, the law limits buy-ins in the first five years (ch-na-law-lpp art. 79b al. 2, the Federal Council sets how): the pension fund states what it accepts. Say so before the user decides.' : ' A lump sum paid because they leave (pension fund or 3a) is taxed at source: not prepared.'}`,
  ];
}

/** Taxed at source: every saving needs the ordinary assessment (TOU), which can cost more than it saves. */
function touNeededText(view: PlanningView): string {
  const TOU = touName(view);
  const rule = `Taxed at source: 3a, pension fund buy-ins and 3a catch-ups lower the tax only with ${TOU} (${view.tou.facts.deductionsOnlyWithTou}).`;
  const net = 'touNet' in view ? view.touNet : undefined;
  const compulsory =
    view.tou.mode === 'choice'
      ? ''
      : ` Should ${TOU} turn out to be compulsory (see below), it applies anyway, and what is paid in then lowers the tax.`;
  if (net?.costsMore) {
    const cost =
      net.allCentimes < 0
        ? `${TOU} would cost about ${about(-net.allCentimes)} more than the tax at source even with everything paid in`
        : `${TOU} costs as much more as paying everything in would save`;
    return `${rule} By Taxpresso's estimate, ${cost}, so no saving is shown: don't present one, and don't suggest paying in to lower the tax.${compulsory}`;
  }
  if (net?.open) {
    const settle = whatSettles(net.open, view.tou.taxYear).en;
    if (net.allCentimes < MIN_SAVING) {
      return `${rule} Whether that pays depends on how the salary came, so no saving is shown and none can be given yet. ${settle}${compulsory}`;
    }
    return `${rule} With everything paid in and ${TOU}: at least about ${about(net.allCentimes)} less in the end, and it can be more. Give that figure, never the saving alone. ${settle}${compulsory}`;
  }
  if (net && net.paidCentimes < 0) {
    return `${rule} ${TOU} alone would cost about ${about(-net.paidCentimes)} more than the tax at source, with only what is paid already: with everything paid in and ${TOU}, about ${about(net.allCentimes)} less in the end. Give that figure, never the saving alone.${compulsory}`;
  }
  return `${rule} ${net ? '' : "Taxpresso can't compare the two taxes yet, so whether it pays is not known. "}Say so with every saving.`;
}

/** The ordinary assessment's name for the chat: Geneva's TOU, or the canton's own short name. */
export const touName = (view: PlanningView): string =>
  'law' in view && view.law ? view.law.short : 'TOU';

/** Tax at source and the ordinary assessment: Geneva's own words, or the canton's law's. */
function assessedText(
  tou: TouView,
  st: SourceTax | undefined,
  canton: CantonEntry | undefined,
  taxYear: number,
): string[] {
  const law = canton && !canton.tou ? sourceTaxLaw(canton.code, taxYear) : undefined;
  if (!law || !canton) return touText(tou, st);
  // What the comparison assumes, in the canton's words where they differ from Geneva's.
  const words = (a: string) => cantonAssumptionText(a) ?? TOU_ASSUMPTION_TEXT[a] ?? a;
  return assessmentText(tou, st && { ...st, law }, law, canton, words);
}

/** `by`: the last day a payment can still count, in words (payBy). */
export function planningText(
  view: PlanningView,
  year: number,
  by: string,
  canton?: CantonEntry,
): string[] {
  // The plans' own words for a canton other than Geneva.
  const other = canton && !canton.tou ? canton : undefined;
  return [
    ...(view.needsTou ? [touNeededText(view)] : []),
    ...partYearText(view, other === undefined || other.rules.partYear !== undefined),
    ...('noFund' in view.lpp && view.lpp.noFund ? [] : lppText(view.lpp, by, other)),
    ...catchUpText(view.catchUp, year, other),
    ...(view.tou.applies ? assessedText(view.tou, view.sourceTax, canton, year) : []),
  ];
}
