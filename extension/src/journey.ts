// Simple first (docs/design/simple.md): one next step and five stages, the same for Claude
// (get_status) and the dashboard. Derived from the workspace on every read, never stored. Ids and
// numbers only, plus Claude's instruction in English: the dashboard words each id in the page's
// language (ui/src/dashboard/i18n-journey.ts), get_status in English (journeyText below).
import { dayText, type Slot } from '@taxpresso/questionnaire';
import { asksOnly, SUPPORTED_CANTONS, type Text } from '@taxpresso/rules-ch';
import { SOURCE_TAX_DOCUMENTS } from '@taxpresso/rules-ch';
import { officialLinks, SOURCE_TAX_FACTS } from '@taxpresso/rules-ge';
import { abroadFacts, abroadHint, ownsPropertyAbroad } from './abroad.js';
import { propertyFacts, propertyHint, propertyReadingHint } from './property.js';
import { movedKind } from './moved.js';
import { partYearFacts, partYearHint } from './part-year.js';
import { returnDueFacts } from './return-due.js';
import { cantonNames, ownSoftware, readsBusiness, type CantonEntry } from './cantons.js';
import { BARCODE_PENDING } from './barcode.js';
import { ASSISTANT } from './config.js';
import { boundOf, hasFigures, stoppedReasons } from './estimate.js';
import { askRoughLumpSum } from './lump-sums.js';
import {
  planningView,
  savingsTotal,
  type SavingsTotal,
  type TouView,
  touView,
} from './planning.js';
import { sourceTaxFacts as shortFacts, sourceTaxOf } from './source-tax.js';
import { sourceTaxLawOf } from './source-tax-rules.js';
import { DEREGISTER, passedOpen, standing, type TouStanding, touStanding } from './tou-open.js';
import type { Workspace } from './workspace.js';
import { lastDayOf } from './year-over.js';

export const STAGES = ['about', 'documents', 'tax', 'save', 'file'] as const;
export type StageId = (typeof STAGES)[number];

/**
 * The dashboard's pages (docs/design/three-pages.md): a Start screen while nothing is known, then
 * Your tax, Pay less and File. Each stage is shown on one page; the user's words name the pages.
 */
export const PAGES = ['start', 'tax', 'save', 'file'] as const;
export type PageId = (typeof PAGES)[number];

export const PAGE_OF: Record<StageId, Exclude<PageId, 'start'>> = {
  about: 'tax',
  documents: 'tax',
  tax: 'tax',
  save: 'save',
  file: 'file',
};

/** The pages' names in English, for Claude: what the user sees on the tabs. */
export const PAGE_NAME: Record<Exclude<PageId, 'start'>, string> = {
  tax: 'Your tax',
  save: 'Pay less',
  file: 'File',
};

export type NextId =
  | 'folder'
  | 'not_supported'
  | 'start'
  | 'read'
  | 'whose'
  | 'canton'
  | 'prior'
  | 'questions'
  | 'confirm'
  | 'checks'
  | 'identify'
  | 'assessment'
  | 'documents'
  | 'income'
  | 'stopped'
  | 'save'
  | 'later'
  | 'file';

/** Numbers and dates a sentence needs; the dashboard formats money and dates itself. */
export interface Vars {
  n?: number;
  /** Centimes. */
  amount?: number;
  /** YYYY-MM-DD. */
  date?: string;
  year?: number;
  /** Centimes: the separate tax on pension capital, never in the total (`amount`). */
  capital?: number;
  /** Outside Geneva, the canton's short name for the ordinary assessment (NOV, TOU): the chat's. */
  short?: string;
  /** A saving that needs an ordinary assessment: its name in the canton (TOU, NOV). */
  only?: string;
  /** What the saving leaves out because it isn't supported, in words (English, for the chat). */
  without?: string;
  /** No tax although the income is given: what isn't worked out and why, in English, for the chat. */
  why?: string;
  /** The tax is at most, or at least, `amount` (./estimate.ts, boundOf); a saving, at least. */
  bound?: 'most' | 'least';
  /** Leaving this year: `date` is the day they deregister, whichever it is, so it isn't said. */
  departure?: true;
  /** The TOU choice of the next step: what is open, or that it doesn't pay (./tou-open.ts). */
  tou?: TouStanding;
}

export interface StageView {
  id: StageId;
  /** What the stage's one line says (ui i18n-journey: `stage.<id>.<status>`). */
  status: string;
  vars: Vars;
}

/** An official document a fact rests on: manifest id, where in it, its title and link. */
export interface FactSource {
  id: string;
  /** Page or article, as cited. */
  where: string;
  /** The title as published, where the sources list gives it. */
  title?: string;
  /** The official link, at the page cited for a PDF. */
  url?: string;
}

/**
 * A fact that needs no decision, in "About you": one short sentence, the same for both of a couple
 * said once; why it holds behind "Why?", its sources behind "Sources" (docs/design/simple.md).
 */
export interface Fact {
  id:
    | 'tou_already'
    | 'tou_compulsory'
    | 'tou_chosen_request'
    | 'tou_chosen_decline'
    | 'tou_passed'
    | 'tou_mixed'
    | 'source_tax'
    | 'abroad'
    | 'property'
    | 'part_year'
    /** When the return of a year that is over is, or was, due (./return-due.ts). */
    | 'return_due';
  /** Who it is about in a couple: you, your spouse or partner, or both of you. */
  who?: 'p1' | 'p2' | 'both';
  vars: Vars;
  /**
   * source_tax, abroad, part_year and property: the short sentence itself, in every language
   * (the TOU facts are worded from their id). Who is taxed at source, the barème and the tax
   * withheld are worked out from the answers (the questionnaire's `derive`, whose reasons are
   * written in four languages) and the documents (./source-tax.ts), never asked; a property
   * abroad is counted for the rate (./abroad.ts); a property in Geneva is declared on annexe D
   * (./property.ts).
   */
  text?: Text;
  /** Why it holds, or what it means, in a few more words: behind "Why?" on the dashboard. */
  why?: Text;
  /** Where it comes from: manifest id and page or article, as get_status cites it. */
  source?: string;
  /** The same, one official document each, with its title and link: behind "Sources". */
  sources?: FactSource[];
  /** An estimate, flagged wherever it shows (SPEC.md section 9). */
  estimate?: true;
}

export interface Journey {
  next: { id: NextId; stage: StageId | null; vars: Vars };
  /** The stage open by default: the next step's, else the first that isn't done. */
  stage: StageId;
  stages: StageView[];
  about: Fact[];
  /** At least one income or wealth figure: only then is there a tax to show. */
  hasFigures: boolean;
  /** An income is in, also while the tax waits for another answer (the commune). */
  incomeGiven: boolean;
  /** What Taxpresso can work out for "before 31 December", all plans together. */
  savings: SavingsTotal | null;
  /** The TOU card in "Ways to save": only when there is a real choice. */
  touChoice: boolean;
  /** The documents are in: the File stage opens. */
  documentsIn: boolean;
  /** Tax taken at source in the year, set against the tax: only when someone had tax withheld. */
  atSource?: AtSource;
  /** Claude's instruction for the next step (get_status nextStep). */
  claude: string;
}

/**
 * The tax withheld at source in the year next to the tax (./source-tax.ts). With TOU
 * in place, compulsory or asked for, the tax withheld counts towards the ordinary tax (LISP art. 4
 * al. 6), as it does for someone no longer taxed at source for the year (RISP art. 10); without
 * TOU it is final (LISP art. 5 al. 4); while TOU is still to decide, or may be compulsory, it
 * depends on that: never final then.
 */
export interface AtSource {
  /** Centimes: the tax withheld that is known, everyone together. */
  withheldCentimes: number;
  /** Part of it is estimated from the barème, not read from a document. */
  estimate: boolean;
  /** Every amount withheld is known. */
  complete: boolean;
  /** counts: set against this tax. final: without TOU it is the tax. open: TOU decides. */
  how: 'counts' | 'final' | 'open';
  /** Centimes: the tax less the tax withheld, when it counts and is complete. Below 0: back to you. */
  balanceCentimes?: number;
  /** open, and the deadline to ask has passed: only whether it is compulsory is left. */
  passed?: true;
  /** Outside Geneva, the canton's short name for the ordinary assessment (NOV, TOU): the chat's. */
  short?: string;
  /** Outside Geneva, with a balance: church tax is in the tax withheld, and not in the tax. */
  churchLeftOut?: true;
}

/** The tax withheld at source next to the tax (AtSource), or undefined when nothing was withheld. */
function atSourceOf(ws: Workspace, total: number | null | undefined): AtSource | undefined {
  const st = sourceTaxOf(ws);
  if (!st) return undefined;
  // No longer taxed at source for the year, though tax was taken at source: it counts.
  const credited = st.people.reduce((sum, p) => sum + (p.creditedCentimes ?? 0), 0);
  const tou = st.any ? touView(ws) : undefined;
  const withheld = tou?.withheld?.totalCentimes ?? 0;
  if (!withheld && !credited && !tou?.missingWithheld.length) return undefined;
  const how: AtSource['how'] = !tou?.applies
    ? 'counts'
    : tou.mode === 'in_place' || tou.mode === 'compulsory' || tou.decision?.choice === 'request'
      ? 'counts'
      : tou.mode === 'choice' && (tou.decision?.choice === 'decline' || tou.deadlinePassed)
        ? 'final'
        : 'open';
  // Outside Geneva, nor is the balance said while one of a couple may be taxed at source too.
  const open = sourceTaxLawOf(ws) !== undefined && st.people.some((p) => p.atSource === undefined);
  const complete = !open && !tou?.missingWithheld.length;
  const withheldCentimes = withheld + credited;
  // Outside Geneva, nothing known yet isn't said as an amount: the facts say what would give it.
  if (!withheldCentimes && how !== 'counts' && sourceTaxLawOf(ws)) return undefined;
  return {
    ...shortName(ws),
    withheldCentimes,
    estimate: tou?.withheld?.people.some((p) => p.from === 'tariff') ?? false,
    complete,
    how,
    ...(how === 'open' && tou?.deadlinePassed ? { passed: true as const } : {}),
    ...(how === 'counts' && complete && typeof total === 'number'
      ? {
          balanceCentimes: total - withheldCentimes,
          ...(tou?.assumptions.includes('church_tax_left_out')
            ? { churchLeftOut: true as const }
            : {}),
        }
      : {}),
  };
}

/** The stage of each next step; none for a folder that can't be used. */
export const STAGE_OF: Record<NextId, StageId | null> = {
  folder: null,
  not_supported: 'about',
  start: 'about',
  read: 'documents',
  whose: 'documents',
  canton: 'about',
  prior: 'about',
  questions: 'about',
  confirm: 'documents',
  checks: 'documents',
  identify: 'documents',
  assessment: 'file',
  documents: 'documents',
  income: 'tax',
  stopped: 'tax',
  save: 'save',
  later: 'documents',
  file: 'file',
};

/** The page the dashboard opens on, and whether its tabs show (docs/design/three-pages.md, 4). */
export interface PageView {
  current: PageId;
  /** False only on the Start screen. */
  tabs: boolean;
}

/**
 * Start while the next step is to start (nothing known) or the folder can't be used; otherwise the
 * page of the next step's stage.
 */
export function pageOf(next: Journey['next']): PageView {
  const stage = STAGE_OF[next.id];
  if (next.id === 'start' || next.id === 'folder' || !stage) {
    return { current: 'start', tabs: false };
  }
  return { current: PAGE_OF[stage], tabs: true };
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const chf = (centimes: number) => `CHF ${Math.round(centimes / 100).toLocaleString('en-US')}`;
const about = (centimes: number) => chf(Math.round(centimes / 1000) * 1000);

/** The last day of the tax year: what is paid in by then counts for it. */
const yearEnd = (ws: Workspace) => lastDayOf(ws.taxYear);

/** Documents that give an income: a check on one holds the tax back (journey, tax stage "check"). */
const INCOME_KINDS: ReadonlySet<string> = new Set([
  'salary_certificate',
  'replacement_income_certificate',
  'pension_certificate',
]);

/** The last day to ask for it: a date, or the day they deregister when they leave this year. */
const touBy = (tou: TouView): Pick<Vars, 'date' | 'departure'> => ({
  date: tou.deadline,
  ...(tou.deadlineOn === 'departure' ? { departure: true as const } : {}),
});
/** The same in the chat's words. */
const byDay = (v: Vars): string => (v.departure ? DEREGISTER : (v.date ?? 'its deadline'));

function touFacts(ws: Workspace, planning: ReturnType<typeof planningView> | null): Fact[] {
  if (!planning) return [];
  const atSource = planning.inputs.filter((i) => i.taxedAtSource).map((i) => i.person);
  const couple = planning.inputs.length > 1;
  const who = (): Fact['who'] =>
    couple ? (atSource.length > 1 ? 'both' : (atSource[0] ?? 'p1')) : 'p1';
  const tou = planning.tou;
  if (!tou.applies) return [];
  const law = sourceTaxLawOf(ws);
  const short = shortName(ws);
  // In TOU already (asked for or compulsory in an earlier year): it goes on every year
  // (TOU_FACTS.everyYearAfter). Compulsory: announced by 31 March. Facts, not choices. Why TOU
  // stays is the TOU question's own explanation; why it is compulsory, the dashboard words from
  // the plan's reasons (ui Simple.tsx), whose sources are the fact's.
  if (tou.mode === 'in_place') {
    const explain = ws.snapshot().all.find((s) => s.question.key === 'profile.tou')
      ?.question.explain;
    return [
      {
        id: 'tou_already',
        who: who(),
        vars: { ...short },
        ...(explain ? { why: explain } : {}),
        source: law ? law.facts.everyYearAfter : SOURCE_TAX_FACTS.inPlace,
      },
    ];
  }
  if (tou.mode === 'compulsory') {
    const reasons = tou.reasons.filter((r) => r.status === 'yes').map((r) => r.source);
    return [
      {
        id: 'tou_compulsory',
        who: who(),
        vars: { ...touBy(tou), ...short },
        source: [...reasons, tou.facts.howToRequest].join('; '),
      },
    ];
  }
  if (tou.problem === 'mixed_couple') {
    return [
      {
        id: 'tou_mixed',
        vars: { ...short },
        source: law ? law.facts.mixedCouple : SOURCE_TAX_FACTS.mixedCouple,
      },
    ];
  }
  const decision = standing(tou);
  if (decision) {
    const request = decision.choice === 'request';
    return [
      {
        id: request ? 'tou_chosen_request' : 'tou_chosen_decline',
        vars: { ...touBy(tou), ...short },
        ...(request ? { source: `${tou.facts.deadline}; ${tou.facts.howToRequest}` } : {}),
      },
    ];
  }
  if (tou.deadlinePassed) {
    return [
      {
        id: 'tou_passed',
        vars: { date: tou.deadline, ...short },
        ...(tou.mode === 'choice'
          ? {}
          : { text: passedOpen((l) => dayText(tou.deadline, l), short.short ?? 'TOU') }),
        source: tou.facts.deadline,
      },
    ];
  }
  return [];
}

/**
 * Tax at source as facts (./source-tax.ts): who is taxed at source and why, the barème, the tax
 * withheld or what gives it, each with its source, and what is the same for both of a couple said
 * once. For any year whose rules Taxpresso has, when someone is taxed at source or had tax taken at
 * source in an ordinary year.
 */
function sourceTaxFacts(ws: Workspace): Fact[] {
  const st = sourceTaxOf(ws);
  if (!st || (!st.any && !st.credited)) return [];
  return shortFacts(st).map((f) => ({
    id: 'source_tax' as const,
    ...(st.couple ? { who: f.who } : {}),
    vars: {},
    text: f.text,
    ...(f.why ? { why: f.why } : {}),
    ...(f.source ? { source: f.source } : {}),
    ...(f.estimate ? { estimate: true as const } : {}),
  }));
}

/** The official documents a citation names ("id p. 5; other-id art. 3"), with title and link. */
export function citedIn(ws: Workspace, source: string): FactSource[] {
  const { terms } = ws.canton().canton ?? {};
  return officialLinks(source, { ...SOURCE_TAX_DOCUMENTS, ...terms?.documents }).map((l) => ({
    id: l.id,
    where: l.where,
    ...(l.title ? { title: l.title } : {}),
    ...(l.url ? { url: l.url } : {}),
  }));
}

/** Each fact's sources, one official document each, with its title and link (as the final check). */
const withSources = (ws: Workspace, facts: Fact[]): Fact[] =>
  facts.map((f) => (f.source ? { ...f, sources: citedIn(ws, f.source) } : f));

/** Every citation in the `sources` lists of a page's data, each with the documents it names. */
export function citations(ws: Workspace, data: unknown): Record<string, FactSource[]> {
  const found: Record<string, FactSource[]> = {};
  const walk = (value: unknown, key?: string): void => {
    if (typeof value === 'string') {
      if (key === 'sources') found[value] ??= citedIn(ws, value);
    } else if (Array.isArray(value)) {
      for (const v of value) walk(v, key);
    } else if (value && typeof value === 'object') {
      for (const [k, v] of Object.entries(value)) walk(v, k);
    }
  };
  walk(data);
  return found;
}

/**
 * A question the next step waits for (docs/design/three-pages.md, section 3): the basics and the
 * details. Special cases, deductions and plans are offered on their pages and never hold it, except
 * the details of a special case the household said applies (a special question asked only because
 * of an earlier answer, such as the day of an arrival or a business's questions): the tax can't do
 * without them.
 */
export const waitedFor = (slot: Slot): boolean =>
  slot.question.group === 'basics' ||
  slot.question.group === 'detail' ||
  (slot.question.group === 'special' && slot.question.when !== undefined);

/** How many questions are left, said the same way everywhere: those the tax waits for, and the rest. */
export const questionCount = (answered: number, open: number, optional: number): string =>
  `${answered} answered, ${open} to go${optional ? `, ${optional} optional (offered, never needed)` : ''}`;

export function journey(ws: Workspace): Journey {
  const snap = ws.snapshot();
  const answered = snap.slots.filter((s) => s.value !== undefined).length;
  const open = snap.slots.filter((s) => s.value === undefined && waitedFor(s)).length;
  const canton = ws.canton();
  const vault = ws.vaultInfo();
  const notSupported = ws.notSupported();
  const requirements = ws.requirements();
  const missing = requirements.filter((r) => r.status === 'missing' && !r.optional);
  const documents = ws.activeDocuments();
  const toRead = ws.toRead().length;
  const toConfirm = ws.toConfirm().length;
  const toIdentify = documents.filter((d) => !d.kind).length;
  const whose = documents.filter((d) => d.parse.method === BARCODE_PENDING).length;
  const open_ = ws.checks().filter((c) => !c.resolved);
  const checks = open_.length;
  // A check that sets an income document aside (another year's, a duplicate, the wrong period):
  // the tax can't be shown until it is settled, or it would be a figure without that income.
  const income = new Set(documents.filter((d) => INCOME_KINDS.has(d.kind ?? '')).map((d) => d.id));
  const heldBack = open_.filter((c) => c.documents.some((id) => income.has(id))).length;
  // This year's assessment: one of an earlier year feeds "Last year, reviewed" instead.
  const thisYear = new Set(
    documents
      .filter((d) => d.kind === 'tax_assessment' && (d.taxYear ?? ws.taxYear) === ws.taxYear)
      .map((d) => d.id),
  );
  const assessment = ws.assessments().find((a) => thisYear.has(a.docId) && a.deadlines.length);
  const yearEnded = ws.yearOver();
  // Leaving Geneva: this year's return is due before they leave, so its documents are too
  // (ge-2025-guide-declaration-pp p. 54; no document gives it for another canton yet).
  const leaving =
    canton.canton?.code === 'GE' &&
    movedKind(snap.answers.get('profile.moved|household')) === 'departure';
  const documentsDue = yearEnded || leaving;
  const lastYearIn =
    ws.lastYear('en') !== undefined ||
    documents.some((d) => d.kind === 'prior_declaration' || d.kind === 'tax_assessment');
  const figures = hasFigures(ws);
  const incomeGiven = ws.incomeGiven();
  // The income is given and the tax still can't be worked out: what stops it, never "no income".
  const stopped = stoppedReasons(ws);
  const why = stopped?.map((x) => x.en).join(' ') ?? '';
  // Once the year is over: TOU while it is still open, and no saving (./planning.ts).
  const planning = planningView(ws);
  const savings = savingsTotal(ws) ?? null;
  const tou = planning?.tou;
  const touChoice = Boolean(
    planning &&
    tou?.applies &&
    tou.mode !== 'in_place' &&
    tou.mode !== 'compulsory' &&
    !tou.deadlinePassed &&
    tou.problem !== 'mixed_couple' &&
    !standing(tou),
  );
  const documentsIn =
    missing.length === 0 &&
    toRead === 0 &&
    toConfirm === 0 &&
    checks === 0 &&
    toIdentify === 0 &&
    whose === 0 &&
    open === 0 &&
    documents.length > 0;

  // --- The next step: the first rule that holds (docs/design/simple.md, section 3).
  const step = (): { id: NextId; vars: Vars } => {
    if (vault.problem) return { id: 'folder', vars: {} };
    if (notSupported.length) return { id: 'not_supported', vars: {} };
    if (answered === 0 && documents.length === 0 && !hasSuggestions(snap))
      return { id: 'start', vars: {} };
    if (toRead > 0) return { id: 'read', vars: { n: toRead } };
    if (whose > 0) return { id: 'whose', vars: { n: whose } };
    if (!canton.answer) return { id: 'canton', vars: {} };
    if (
      canton.canton?.code === 'GE' &&
      open > 0 &&
      snap.slots.every((s) => s.value === undefined || s.question.key === 'profile.canton') &&
      !lastYearIn
    ) {
      return { id: 'prior', vars: {} };
    }
    if (open > 0) return { id: 'questions', vars: { n: open } };
    if (toConfirm > 0) return { id: 'confirm', vars: { n: toConfirm } };
    if (checks > 0) return { id: 'checks', vars: { n: checks } };
    if (toIdentify > 0) return { id: 'identify', vars: { n: toIdentify } };
    if (assessment) return { id: 'assessment', vars: {} };
    if (missing.length && documentsDue) return { id: 'documents', vars: { n: missing.length } };
    if (stopped && !documentsIn) return { id: 'stopped', vars: { why, n: missing.length } };
    if (!stopped && !figures && ws.estimate().result) return { id: 'income', vars: {} };
    if (savings) {
      const short = savings.onlyWithTou ? shortName(ws) : {};
      return {
        id: 'save',
        vars: {
          amount: savings.totalCentimes,
          ...(savings.atLeast ? { bound: 'least' as const } : {}),
          date: yearEnd(ws),
          ...short,
        },
      };
    }
    if (touChoice && tou) {
      const where = touStanding(tou);
      return {
        id: 'save',
        vars: { ...touBy(tou), ...(where ? { tou: where } : {}), ...shortName(ws) },
      };
    }
    if (missing.length) return { id: 'later', vars: { n: missing.length, year: ws.taxYear } };
    return { id: 'file', vars: {} };
  };
  const { id, vars } = step();

  // --- The stages, each in one line.
  const aboutStage: StageView =
    notSupported.length > 0
      ? { id: 'about', status: 'not_supported', vars: {} }
      : answered === 0
        ? { id: 'about', status: 'start', vars: {} }
        : open > 0
          ? { id: 'about', status: 'open', vars: { n: open } }
          : { id: 'about', status: 'done', vars: { n: answered } };
  const docStage: StageView =
    answered === 0 && documents.length === 0
      ? { id: 'documents', status: 'empty', vars: {} }
      : toRead > 0
        ? { id: 'documents', status: 'read', vars: { n: toRead } }
        : whose > 0
          ? { id: 'documents', status: 'whose', vars: { n: whose } }
          : toConfirm > 0
            ? { id: 'documents', status: 'confirm', vars: { n: toConfirm } }
            : checks > 0
              ? { id: 'documents', status: 'checks', vars: { n: checks } }
              : toIdentify > 0
                ? { id: 'documents', status: 'identify', vars: { n: toIdentify } }
                : missing.length > 0
                  ? {
                      id: 'documents',
                      status: documentsDue ? 'missing' : 'later',
                      vars: { n: missing.length, year: ws.taxYear },
                    }
                  : documents.length
                    ? { id: 'documents', status: 'done', vars: { n: documents.length } }
                    : { id: 'documents', status: 'empty', vars: {} };
  const result = ws.estimate().result;
  const atSource = figures ? atSourceOf(ws, result?.total) : undefined;
  const taxStage: StageView =
    heldBack > 0 && result
      ? { id: 'tax', status: 'check', vars: { n: heldBack } }
      : figures && result?.total !== null && result?.total !== undefined
        ? {
            id: 'tax',
            status:
              result.estimates.length || !result.complete || result.ceiling?.length
                ? 'estimate'
                : 'computed',
            vars: {
              amount: result.total,
              ...(boundOf(result) ? { bound: boundOf(result) } : {}),
              // The tax on a lump sum of pension capital: its own line, never in the total.
              ...(result.capital?.total ? { capital: result.capital.total.amount } : {}),
            },
          }
        : stopped
          ? // One more answer and it shows, while the question is still open.
            { id: 'tax', status: open > 0 && asksOnly(stopped) ? 'asks' : 'stopped', vars: {} }
          : // Without an income figure it waits for one; with one, for the answers still open.
            { id: 'tax', status: incomeGiven && open > 0 ? 'asks' : 'waiting', vars: {} };
  const saveStage: StageView = savings
    ? {
        id: 'save',
        status: 'total',
        vars: {
          amount: savings.totalCentimes,
          ...(savings.atLeast ? { bound: 'least' as const } : {}),
          date: yearEnd(ws),
          ...(savings.onlyWithTou ? { only: assessmentName(ws) } : {}),
          ...(notSupported.length
            ? { without: notSupported.map((n) => n.what.en).join('; ') }
            : {}),
        },
      }
    : touChoice && tou
      ? {
          id: 'save',
          status: tou.mode === 'choice' ? 'tou' : 'tou_open',
          vars: { ...touBy(tou), ...shortName(ws) },
        }
      : yearEnded
        ? { id: 'save', status: 'over', vars: { year: ws.taxYear } }
        : { id: 'save', status: 'ask', vars: {} };
  const fileStage: StageView = documentsIn
    ? { id: 'file', status: 'open', vars: {} }
    : { id: 'file', status: 'later', vars: {} };
  const stages = [aboutStage, docStage, taxStage, saveStage, fileStage];

  const stage: StageId =
    STAGE_OF[id] ??
    (stages.find((s) => !['done', 'computed', 'estimate'].includes(s.status))?.id || 'about');
  return {
    next: { id, stage: STAGE_OF[id], vars },
    stage,
    stages,
    about: withSources(
      ws,
      uniqueFacts([
        // A year of arrival or departure first: it frames every other figure (./part-year.ts).
        ...partYearFacts(ws).map((f): Fact => ({ ...f, vars: {} })),
        ...returnDueFacts(ws).map((f): Fact => ({ ...f, vars: {} })),
        ...sourceTaxFacts(ws),
        ...touFacts(ws, planning),
        ...abroadFacts(ws).map((f): Fact => ({ ...f, vars: {} })),
        ...propertyFacts(ws).map((f): Fact => ({ ...f, vars: {} })),
      ]),
    ),
    hasFigures: figures,
    incomeGiven,
    savings,
    touChoice,
    documentsIn,
    ...(atSource ? { atSource } : {}),
    claude: claudeStep(ws, id, vars, {
      canton: canton.canton ?? canton.notOffered,
      notSupported: notSupported.map((n) => n.what.en),
      problem: vault.problem,
      suggestions: ws.lastYear('en')?.suggestions !== undefined || hasSuggestions(snap),
      savings,
      touChoice,
      then: () => {
        // What comes after the savings, for when the user doesn't want to look at them now.
        if (missing.length) return 'later';
        return 'file';
      },
    }),
  };
}

/**
 * The facts, with a property abroad's reason left out when a year of arrival or departure already
 * says it (a reason can concern both: a property abroad in the year of an arrival).
 */
function uniqueFacts(facts: Fact[]): Fact[] {
  const said = new Set(facts.filter((f) => f.id === 'part_year').map((f) => f.text?.en));
  return facts.filter((f) => f.id !== 'abroad' || !said.has(f.text?.en));
}

/** The ordinary assessment someone taxed at source needs, by its name in the canton. */
const assessmentName = (ws: Workspace): string =>
  ws.canton().canton?.terms?.sourceTaxAssessment ?? 'TOU (taxation ordinaire ultérieure)';

/** Its short name outside Geneva, for a sentence; Geneva's (TOU) is what the sentences say. */
function shortName(ws: Workspace): Pick<Vars, 'short'> {
  const law = sourceTaxLawOf(ws);
  return law ? { short: law.names.short } : {};
}

const hasSuggestions = (snap: ReturnType<Workspace['snapshot']>) =>
  snap.slots.some((s) => s.value === undefined && s.suggested !== undefined);

interface StepContext {
  canton: CantonEntry | undefined;
  notSupported: string[];
  problem: string | undefined;
  suggestions: boolean;
  savings: SavingsTotal | null;
  touChoice: boolean;
  then: () => NextId;
}

/** Someone works for themselves in a canton whose rules read a business (the simple case). */
function selfEmployed(ws: Workspace): boolean {
  if (!readsBusiness(ws.canton().canton)) return false;
  const answers = ws.snapshot().answers;
  return (['p1', 'p2'] as const).some((p) => {
    const sources = answers.get(`profile.income_sources|${p}`);
    return Array.isArray(sources) && sources.includes('self_employment');
  });
}

/**
 * A lump sum from a pension fund or pillar 3a whose attestation isn't read yet: the questions only
 * ask who received which; a rough amount gives an estimate, and the attestation the final figures.
 */
function capitalHint(ws: Workspace): string {
  const canton = ws.canton().canton;
  const geneva = canton?.code === 'GE';
  if (!geneva && !canton?.rules.lumpSum) return '';
  const answers = ws.snapshot().answers;
  const received = (['p1', 'p2'] as const).some((p) => {
    const which = answers.get(`profile.pension_capital|${p}`);
    return Array.isArray(which) && which.length > 0;
  });
  if (!received || (ws.estimate().result?.capital?.amount.amount ?? 0) > 0) return '';
  const rough = askRoughLumpSum(ws);
  return `${rough && ` ${rough}`} For the lump sum from a pension fund or pillar 3a, ask for the institution's attestation: its amount, date and reason${geneva ? ' (motif du versement)' : ''} are read from it.`;
}

/**
 * Someone in the household has benefits or a pension: their rough yearly figure has its own key,
 * used until the attestation is in (the rough salary's way).
 */
function roughOtherIncome(ws: Workspace): string {
  // An earlier year takes its documents' figures: rough income is refused there.
  if (!ws.takesRoughIncome()) return '';
  const answers = ws.snapshot().answers;
  const has = (source: string) =>
    (['p1', 'p2'] as const).some((p) => {
      const sources = answers.get(`profile.income_sources|${p}`);
      return Array.isArray(sources) && sources.includes(source);
    });
  const benefits = has('replacement_income');
  const pension = has('pension');
  if (!benefits && !pension) return '';
  const keys = [
    ...(benefits ? ['benefits (unemployment, sickness, accident) as plan.replacement_income'] : []),
    ...(pension ? ['a pension as plan.pension_income'] : []),
  ];
  return ` Save ${keys.join(' and ')}, estimates too, never as a salary.`;
}

/** What a document of the household's situation needs when Claude reads it. */
function readingHint(ws: Workspace): string {
  return [
    selfEmployed(ws)
      ? " The business's accounts (business_accounts): each line as printed; the person's own AVS contributions come from the compensation fund's statement (avs_contributions), never from the accounts' charges."
      : '',
    ownsPropertyAbroad(ws)
      ? ' The property abroad’s documents: each amount as printed, with its currency.'
      : '',
    propertyReadingHint(ws),
  ].join('');
}

/** Claude's instruction for each next step: short, in English (C6). */
function claudeStep(ws: Workspace, id: NextId, vars: Vars, c: StepContext): string {
  const software = c.canton
    ? `${c.canton.software} (${ownSoftware(c.canton)})`
    : "their canton's free tax software";
  const n = vars.n ?? 0;
  const suggestion =
    " When a question comes with a suggestion (last year's declaration, tax bill or answers), ask the user whether it is still right, then save their answer with answer_question.";
  switch (id) {
    case 'folder':
      return c.problem ?? '';
    case 'not_supported':
      return `Tell the user plainly that Taxpresso can't prepare this yet: ${c.notSupported.join('; ')}. Suggest ${software} or a fiduciary. Don't work around it.`;
    case 'start':
      return 'Nothing yet. In a sentence or two, say they can drop what they have (last year’s declaration or tax bill, this year’s documents) into their Taxpresso folder or the dashboard (open_dashboard), or just tell you about themselves. When they add files, call ingest_vault. When they’d rather talk, start with where the user lived on 31 December (next_questions).';
    case 'read':
      return `${plural(n, 'document')} not read yet. Reading sends a document’s content to you, so ask the user first, once for all of them. Then read each (get_document_for_review) and propose what it shows with propose_extraction: an assessment (avis de taxation) also proposes the household answers it prints, each with its page.${readingHint(ws)} Then sum up what you found in a few plain lines. The user can also say what each one is in the dashboard.`;
    case 'whose':
      return `${n} certificate${n === 1 ? ' was' : 's were'} read from the barcode; ask the user whose ${n === 1 ? 'it is' : 'each one is'} (theirs or their partner’s). They choose it in the dashboard (Your tax), or tell you and you save it with set_document_owner; then the values fill in.`;
    case 'canton':
      return `Ask the first question: where the user lived on 31 December (next_questions). That canton taxes the whole year, and it decides the questions and the tax. Taxpresso prepares ${cantonNames(SUPPORTED_CANTONS, 'and')} returns so far.${c.suggestions ? suggestion : ''}`;
    case 'prior':
      return "Before the next question, ask the user for last year's Geneva tax declaration (the PDF from GeTax, the online declaration or their tax software) or last year's tax bill (avis de taxation): Taxpresso suggests most answers from it for them to confirm. They drop it in the dashboard (open_dashboard) or in their Taxpresso folder, then call ingest_vault. If they don't have it, ask the next questions: call next_questions.";
    case 'questions':
      return `Sum up what Taxpresso knows in a few plain lines (as Your tax shows it), then ask only what is still unknown, a few at a time (next_questions with limit 3), in plain words, and save each answer with answer_question. Never ask for a technical figure (tariff, tax withheld) or whether someone is taxed at source: Taxpresso reads, works out or estimates those.${c.suggestions ? suggestion : ''} If the user doesn't know an answer, call skip_question.`;
    case 'confirm':
      return `${n} value${n === 1 ? '' : 's'} read from documents need the user's OK. Ask them to check each one in the dashboard (Your tax), or to confirm in the chat; then save with set_fact.`;
    case 'checks':
      return 'Go through the "Check this" items with the user. Each is settled by replacing the document in the dashboard, or with a short note from the user (set_fact, key check.note, instance = the item id). Never settle one on your own.';
    case 'identify':
      return 'Ask the user to say what each new document is, in the dashboard (open_dashboard).';
    case 'assessment':
      return 'The assessment is in: go through the differences with the user in the dashboard ("Your assessment"). The deadline to object is in the card, with its legal source; the date printed on the assessment wins. Taxpresso never sends the objection.';
    case 'documents':
      return `Ask for the missing documents. The user drops them in the dashboard or puts them in their Taxpresso folder; then call ingest_vault.${capitalHint(ws)}${abroadHint(ws)}${partYearHint(ws)}${propertyHint(ws)}`;
    case 'income':
      return `There is no income figure yet, so there is no tax to show. Ask, in plain words, roughly what the user (and their partner) earn this year and save it with set_fact (plan.gross_salary, an estimate); or they add a salary certificate.${roughOtherIncome(ws)}${selfEmployed(ws) ? " For a business of their own, ask roughly what profit (bénéfice net) it makes this year, after their own AVS contributions, and save it with set_fact (plan.business_profit); or they add the business's accounts." : ''}${capitalHint(ws)}${abroadHint(ws)}${partYearHint(ws)}${propertyHint(ws)} Then call compute_tax.`;
    case 'stopped':
      return `Their income is saved, and Taxpresso still can't work out this household's tax. Say which part and why, plainly: ${vars.why ?? ''} Never ask for the income again, and never estimate the tax or a saving yourself. Everything else goes on: the questions, their documents${n ? ` (${n} still missing)` : ''} and the values for the form (get_form_values). For the tax itself, suggest ${software} or a fiduciary.`;
    case 'save': {
      const then = c.then() === 'later' ? 'their documents come after 31 December' : 'file';
      const name = assessmentName(ws);
      if (!c.savings && vars.tou === 'settle') {
        return `Give the tax (compute_tax) in a line. ${name} may be compulsory for them: list_optimizations says what is open and what to ask. Offer it once, as one question: "Want to settle whether you need to file an ordinary return?" Until it is settled, never call it their choice, and never call the tax at source final. If they don't want to now, move on: ${then}.`;
      }
      if (!c.savings && vars.tou === 'costs_more') {
        return `Give the tax (compute_tax) in a line. A choice is open until ${byDay(vars)}: ${name}. By the estimate it doesn't lower their tax (list_optimizations has the comparison): say so in a line, and never offer it as a way to pay less. Then move on: ${then}.`;
      }
      if (!c.savings && vars.tou === 'open') {
        return `Give the tax (compute_tax) in a line. A choice is open until ${byDay(vars)}: ${name}. Whether it pays depends on how their pay came. Offer it once, as one question: "Want to see whether it pays for you?" If yes, call list_optimizations and go through it. If not, move on: ${then}.`;
      }
      const what = c.savings
        ? `Taxpresso works out ${c.savings.atLeast ? 'at least ' : ''}about ${about(c.savings.totalCentimes)} of savings before 31 December ${ws.taxYear}${c.savings.onlyWithTou ? `, only with ${assessmentName(ws)}${c.savings.touCostCentimes ? ` and net of what ${shortName(ws).short ?? 'TOU'} costs more than the tax at source` : ''}` : ''}, an estimate.`
        : `A choice is open: ${name}.`;
      // Without a saving it is TOU, open until its own day, also after the year's end.
      const when = c.savings ? '31 December' : byDay(vars);
      return `Give the tax (compute_tax) in a line. ${what} Offer it once, as one question: "Want to see how to lower this before ${when}?" If yes, call list_optimizations and go through it. If not, move on: ${then}.`;
    }
    case 'later':
      return `Nothing to do now: the ${ws.taxYear} documents still missing (${n}) come after 31 December. Tell the user to add them when they arrive (dashboard or Taxpresso folder, then ingest_vault). Meanwhile, compute_tax gives the tax so far.${capitalHint(ws)}${abroadHint(ws)}${partYearHint(ws)}${propertyHint(ws)}`;
    case 'file':
      return 'Everything is collected for now. Call compute_tax and give the user the tax it computes, with what is an estimate; then call final_check and go through it before they fill in the official form.';
  }
}

// --- For Claude: the pages, their stages in one line each (get_status) ---------------------------

/** The tax on pension capital, said apart from the total. */
const apart = (s: StageView) =>
  s.vars.capital !== undefined
    ? `; the tax on pension capital, apart from it: ${chf(s.vars.capital)}`
    : '';

/** On "Your tax", what each of its stages' lines is about: the tax first, as the page shows it. */
const PART: Partial<Record<StageId, string>> = {
  tax: 'tax',
  about: 'questions',
  documents: 'documents',
};

function stageLine(s: StageView): string {
  const n = s.vars.n ?? 0;
  switch (`${s.id}.${s.status}`) {
    case 'about.start':
      return 'nothing yet';
    case 'about.open':
      return `${plural(n, 'question')} left`;
    case 'about.done':
      return 'done';
    case 'about.not_supported':
      return 'part of it is not supported';
    case 'documents.read':
      return `${n} to read`;
    case 'documents.whose':
      return `${n} waiting for whose`;
    case 'documents.confirm':
      return `${plural(n, 'value')} to check`;
    case 'documents.checks':
      return `${n} to check`;
    case 'documents.identify':
      return `${n} to identify`;
    case 'documents.missing':
      return `${n} missing`;
    case 'documents.later':
      return `${plural(n, 'document')} to add after 31 December ${s.vars.year}`;
    case 'documents.done':
      return 'all here';
    case 'documents.empty':
      return 'none yet';
    case 'tax.estimate':
      return `${s.vars.bound ? `at ${s.vars.bound}` : 'about'} ${chf(s.vars.amount ?? 0)} (estimate)${apart(s)}`;
    case 'tax.computed':
      return `${chf(s.vars.amount ?? 0)}${apart(s)}`;
    case 'tax.waiting':
      return 'no income figure yet';
    case 'tax.asks':
      return 'shows once the open questions are answered';
    case 'tax.stopped':
      return 'not worked out for their situation yet (compute_tax says why)';
    case 'tax.check':
      return 'not shown until the check on an income document is settled (Check this, above)';
    case 'save.total':
      return `${s.vars.bound === 'least' ? 'at least ' : ''}about ${about(s.vars.amount ?? 0)} if paid in by 31 December${s.vars.only ? `, only with ${s.vars.only}` : ''} (estimate${s.vars.without ? `, without what isn't supported: ${s.vars.without}` : ''})`;
    case 'save.tou':
      return `${s.vars.short ?? 'TOU'} choice open until ${byDay(s.vars)}`;
    case 'save.tou_open':
      return `${s.vars.short ?? 'TOU'} may be compulsory: still open, by ${byDay(s.vars)}`;
    case 'save.ask':
      return 'nothing worked out yet';
    case 'save.over':
      return `${s.vars.year} is over`;
    case 'file.open':
      return 'ready to check';
    case 'file.later':
      return 'later';
    default:
      return s.status;
  }
}

/**
 * A fact Taxpresso words itself (tax at source, a property abroad, a part year), for Claude: its
 * sentence and why, once for both of a couple, with its sources.
 */
const said = (f: Fact) =>
  `${f.text?.en ?? ''}${f.why ? ` ${f.why.en}` : ''}${f.estimate ? ' (an estimate)' : ''}${f.source ? ` [${f.source}]` : ''}`;

const FACT_TEXT: Record<Fact['id'], (f: Fact) => string> = {
  tou_already: (f) =>
    `${f.who === 'both' ? 'Both are' : f.who === 'p2' ? 'The partner is' : 'The user is'} taxed at source and already in ${f.vars.short ?? 'TOU'}: an ordinary declaration is filed, nothing to decide.`,
  tou_compulsory: (f) =>
    f.vars.short
      ? `The ${f.vars.short} is compulsory, by ${byDay(f.vars)}: an ordinary declaration is filed (list_optimizations says how). Nothing to decide.`
      : `TOU is compulsory: announce it with the DRIS/TOU form by ${byDay(f.vars)}, then an ordinary declaration is filed. Nothing to decide.`,
  tou_chosen_request: (f) =>
    f.vars.short
      ? `The user chose to ask for the ${f.vars.short}: they send the request themselves by ${byDay(f.vars)} (list_optimizations says how).`
      : `The user chose to ask for TOU: they send the DRIS/TOU form by ${byDay(f.vars)}.`,
  tou_chosen_decline: (f) =>
    `The user chose no ${f.vars.short ?? 'TOU'} this year: the tax withheld at source is final.`,
  tou_passed: (f) =>
    f.text ? said(f) : `The ${f.vars.short ?? 'TOU'} deadline (${f.vars.date}) has passed.`,
  tou_mixed: (f) =>
    `Only one of the couple is taxed at source: no ${f.vars.short ?? 'TOU'} comparison; suggest the ${f.vars.short ? 'tax office' : 'AFC'}.`,
  source_tax: said,
  abroad: said,
  part_year: said,
  return_due: said,
  property: said,
};

/** get_status's lines for the journey: the stages and the facts, concise. */
export function journeyText(j: Journey): string[] {
  const open = pageOf(j.next).current;
  const pages = (['tax', 'save', 'file'] as const)
    .map((page) => {
      const lines = j.stages.filter((s) => PAGE_OF[s.id] === page);
      const said =
        page === 'tax'
          ? (['tax', 'about', 'documents'] as const)
              .flatMap((id) => lines.filter((s) => s.id === id))
              .map((s) => `${PART[s.id]}: ${stageLine(s)}`)
              .join('; ')
          : lines.map(stageLine).join('; ');
      const text = `${PAGE_NAME[page]}: ${said}`;
      return page === open ? `[${text}]` : text;
    })
    .join(' · ');
  return [
    open === 'start'
      ? `Pages: the Start screen is open (nothing known yet), then ${pages}`
      : `Pages (the open one in brackets): ${pages}`,
    ...(j.about.length ? [`Facts: ${j.about.map((f) => FACT_TEXT[f.id](f)).join(' ')}`] : []),
    ...(j.atSource ? [atSourceText(j.atSource)] : []),
  ];
}

/** The tax withheld at source next to the tax, for Claude: the dashboard says it under the figure. */
export function atSourceText(a: AtSource): string {
  const withheld = `Tax withheld at source: ${a.complete ? '' : 'so far '}${chf(a.withheldCentimes)}${a.estimate ? ` (partly estimated from the ${a.short ? 'tariff' : 'barème'})` : ''}.`;
  const name = a.short ?? 'TOU';
  if (a.how === 'final') {
    return `${withheld} Without ${name} it is the tax for the year; the tax computed is what ${name} would give.`;
  }
  if (a.how === 'open' && a.passed) {
    return `${withheld} The deadline to ask for ${name} has passed; whether ${name} is compulsory for them is still open (list_optimizations), so say what is open, not that this is their tax.`;
  }
  if (a.how === 'open') {
    return `${withheld} Whether it is final or set against the tax computed depends on ${name} (list_optimizations).`;
  }
  if (a.balanceCentimes === undefined) {
    return `${withheld} It is set against the tax; what is left to pay or comes back shows once every amount withheld is known.`;
  }
  const rest =
    a.balanceCentimes < 0
      ? `${chf(-a.balanceCentimes)} comes back to the user`
      : `${chf(a.balanceCentimes)} is left to pay`;
  const church = a.churchLeftOut
    ? ' The tax withheld can include church tax, and this tax does not: whoever pays church tax has that much more to pay.'
    : '';
  return `${withheld} It is set against the tax: ${rest}.${church} Say so with the tax.`;
}

/** The user's sentence for the next step, in English (the dashboard says the same in its language). */
export function nextText(j: Journey, year: number): string {
  const n = j.next.vars.n ?? 0;
  switch (j.next.id) {
    case 'folder':
      return 'Your Taxpresso folder can’t be used.';
    case 'not_supported':
      return 'Taxpresso can’t prepare part of your situation yet.';
    case 'start':
      return `Drop what you have: last year’s declaration or tax bill, this year’s documents. Or just tell ${ASSISTANT} about yourself.`;
    case 'read':
      return n === 1
        ? `Taxpresso has a document to read. Ask ${ASSISTANT} to read it, or say what it is.`
        : `Taxpresso has ${n} documents to read. Ask ${ASSISTANT} to read them, or say what each one is.`;
    case 'whose':
      return `Say whose ${n === 1 ? 'this certificate is' : 'each certificate is'}.`;
    case 'canton':
      return `Where did you live on 31 December ${year}?`;
    case 'prior':
      return 'Add last year’s declaration or tax bill: Taxpresso fills in most answers from it.';
    case 'questions':
      return `Answer ${n === 1 ? 'one more question' : `${n} more questions`}, here or in the chat.`;
    case 'confirm':
      return `Check ${plural(n, 'value')} read from your documents.`;
    case 'checks':
      return `Settle ${n === 1 ? 'one thing' : `${n} things`} to check.`;
    case 'identify':
      return 'Say what each new document is.';
    case 'assessment':
      return 'Compare your assessment with your declaration.';
    case 'documents':
      return `Add your ${plural(n, 'missing document')}.`;
    case 'income':
      return `Tell ${ASSISTANT} roughly what you earn this year, so Taxpresso can estimate your tax.`;
    case 'stopped':
      return `Your tax can’t be worked out yet. ${j.next.vars.why ?? ''}`.trim();
    case 'save':
      return j.savings
        ? j.savings.onlyWithTou
          ? `You could save ${j.savings.atLeast ? 'at least ' : ''}about ${about(j.savings.totalCentimes)} before 31 December, but only if you ask for an ordinary assessment afterwards (${j.next.vars.short ?? 'TOU'}): see how.`
          : `You could save about ${about(j.savings.totalCentimes)} before 31 December: see how.`
        : j.next.vars.tou === 'settle'
          ? `See whether ${j.next.vars.short ? `the ${j.next.vars.short}` : 'TOU'} is compulsory for you: something is still open.`
          : `Decide whether to ask for ${j.next.vars.short ?? 'TOU'}.${j.next.vars.tou === 'costs_more' ? ' By this estimate it doesn’t lower your tax.' : ''}`;
    case 'later':
      return `Your ${year} documents come after 31 December. Add them when they arrive.`;
    case 'file':
      return 'Everything is in: check, then fill in your declaration.';
  }
}
