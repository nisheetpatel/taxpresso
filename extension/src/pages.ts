// What the three pages need from the workspace (docs/design/three-pages.md, section 4), beside the
// page itself (./journey.ts, pageOf): how sure the tax is, the questions by where they are asked,
// and each person's rough income for the basics card. Derived on every read, never stored; the
// same rules engine result, requirements and questions as everything else.
import { invalidValue, type Fact, type VaultDocument } from '@taxpresso/ledger';
import {
  QUESTION_GROUPS,
  type Lang,
  type QuestionGroup,
  type RenderedQuestion,
} from '@taxpresso/questionnaire';
import { isSupportedCanton } from '@taxpresso/rules-ch';
import { BARCODE_PENDING, isBarcodeDocument } from './barcode.js';
import { CANTONS } from './cantons.js';
import type { Journey } from './journey.js';
import type { PlanKey, Workspace } from './workspace.js';

/**
 * The kinds of income the basics card takes a rough yearly figure for: the income source it is
 * (profile.income_sources), the key set_fact saves it under, and POST /plan's field for it. A
 * business's profit is Geneva's only (its key exists in Geneva's keys alone).
 */
export const ROUGH_INCOME = [
  { kind: 'salary', key: 'plan.gross_salary', field: 'gross' },
  { kind: 'replacement_income', key: 'plan.replacement_income', field: 'benefits' },
  { kind: 'pension', key: 'plan.pension_income', field: 'pension' },
  { kind: 'self_employment', key: 'plan.business_profit', field: 'business' },
] as const satisfies readonly { kind: string; key: PlanKey; field: string }[];

export type RoughKind = (typeof ROUGH_INCOME)[number]['kind'];
/** The keys a rough income is saved under: a net salary has no field, the chat saves it. */
const ROUGH_KEYS = [...ROUGH_INCOME.map((r) => r.key), 'plan.net_salary'] as const;
const isRough = (key: string) => (ROUGH_KEYS as readonly string[]).includes(key);

/** How sure the tax is, in words on the "how sure" bar: Rough estimate, Getting close, Exact. */
export type Confidence = 'rough' | 'close' | 'exact';

/** The fact ids the tax rests on, and whether a figure the user gave as an estimate is among them. */
function taxInputs(ws: Workspace): { used: ReadonlySet<string>; estimate: boolean } {
  const e = ws.estimate();
  if (!e.result || !e.entry) return { used: new Set(), estimate: false };
  const lines = e.entry.view.allLines(e.result);
  return {
    used: new Set(lines.flatMap((l) => l.facts ?? [])),
    estimate: lines.some((l) => l.estimates?.includes('input-estimate')),
  };
}

/** The tax while it rests on a rough income figure: its total, those figures, and what it counts. */
export interface RoughBasis {
  /** Centimes. */
  total: number;
  rough: Fact[];
  used: ReadonlySet<string>;
}

/**
 * The tax as the rough income figures make it, while it rests on one of them; nothing to compute
 * when no rough income figure is given (Workspace notes it before each change).
 */
export function roughBasis(ws: Workspace): RoughBasis | undefined {
  const given = ROUGH_KEYS.flatMap((key) =>
    (['p1', 'p2'] as const).flatMap((p) => {
      const fact = ws.ledger.get(key, p);
      return fact && typeof fact.value === 'number' && fact.value > 0 ? [fact] : [];
    }),
  );
  if (!given.length) return undefined;
  const total = ws.estimate().result?.total;
  if (total === null || total === undefined) return undefined;
  const { used } = taxInputs(ws);
  const rough = given.filter((f) => used.has(f.id));
  return rough.length ? { total, rough, used } : undefined;
}

/**
 * After a change: a document replaced a rough income figure the tax rested on before. That figure
 * is still given but no longer counted, and a value read from a document now counts instead (not
 * a person gone from the household, nor a figure taken back).
 */
export function replacedByDocument(ws: Workspace, before: RoughBasis): boolean {
  const { used } = taxInputs(ws);
  const dropped = before.rough.some(
    (f) => ws.ledger.get(f.key, f.person)?.id === f.id && !used.has(f.id),
  );
  return (
    dropped &&
    ws
      .countedFacts()
      .some((f) => f.source.docId !== undefined && used.has(f.id) && !before.used.has(f.id))
  );
}

/**
 * Null when there is no tax (the tax stage waits for an income). Rough when an income figure comes
 * from a rough plan figure. Exact when the tax itself is no estimate (no input is one, no amount
 * it rests on is one the canton has not published yet, none is known only in part), no value waits
 * for the user's OK and no required document is missing. Otherwise close.
 */
export function confidenceOf(ws: Workspace, j: Journey, inputs = taxInputs(ws)): Confidence | null {
  // The tax stage shows a tax (estimate or computed), or waits: for an income figure, or for a
  // check on an income document to be settled.
  const tax = j.stages.find((s) => s.id === 'tax');
  if (!tax || (tax.status !== 'estimate' && tax.status !== 'computed')) return null;
  const rough = ws.countedFacts().some((f) => isRough(f.key) && inputs.used.has(f.id));
  if (rough) return 'rough';
  // What the breakdown flags as an estimate, the bar never calls exact (SPEC.md section 9): the
  // tax stage is "estimate" for every reason the result gives, an input or Geneva's 2026 amounts
  // that come with the guide in January 2027 (section 7).
  const estimate = inputs.estimate || tax.status === 'estimate';
  const waiting = ws.toConfirm().length > 0;
  const missing = ws.requirements().some((r) => r.status === 'missing' && !r.optional);
  return !estimate && !waiting && !missing ? 'exact' : 'close';
}

/**
 * A question as the pages ask it: rendered in the page's language (Workspace.render), with whether
 * it is answered. A commune question comes without its options, the canton's hundreds of communes,
 * the same at every read: GET /question?id=<id> gives the question with them.
 */
export type GroupQuestion = RenderedQuestion & {
  answered: boolean;
  /** The user skipped it for now ("I don't know"): asked again last. */
  skipped?: true;
};

/**
 * The questions that apply and are asked (never the derived ones), by where the pages ask them, in
 * the questionnaire's order within each group, each with its current value or suggestion.
 */
export function groupsOf(ws: Workspace, lang: Lang): Record<QuestionGroup, GroupQuestion[]> {
  const snap = ws.snapshot();
  const groups = Object.fromEntries(
    QUESTION_GROUPS.map((g) => [g, [] as GroupQuestion[]]),
  ) as Record<QuestionGroup, GroupQuestion[]>;
  for (const slot of snap.slots) {
    const rendered = ws.render(slot, lang, snap);
    // The state is read every second: the long list of communes stays with GET /question. A
    // commune question's own choices besides the communes (outside the canton) stay.
    if (rendered.type === 'commune') {
      const own = new Set((slot.question.options ?? []).map((o) => o.value));
      const kept = rendered.options?.filter((o) => own.has(o.value)) ?? [];
      if (kept.length) rendered.options = kept;
      else delete rendered.options;
    }
    groups[slot.question.group].push({
      ...rendered,
      answered: slot.value !== undefined,
      ...(ws.skipped.includes(slot.id) ? { skipped: true as const } : {}),
    });
  }
  return groups;
}

/** An answer carried over from the year before, in words, waiting for the user's yes. */
export interface CarriedAnswer {
  id: string;
  label: string;
  /** Whose it is, when both of a couple have one. */
  who?: string;
  says: string;
}

/**
 * Everything one yes confirms when a year starts from the one before (Workspace.suggestFrom): each
 * answer still waiting, those whose question comes up only once another is confirmed included (the
 * commune after the canton), so nothing is confirmed that the page didn't show.
 */
export function carriedOf(ws: Workspace, lang: Lang): CarriedAnswer[] {
  const waiting = ws.ledger
    .view()
    .filter((f) => f.status === 'extracted' && f.source.method === 'earlier_year');
  if (!waiting.length) return [];
  // The canton the user gave, or else the one that waits: its questions say what the values mean.
  const suggested = waiting.find((f) => f.key === 'profile.canton')?.value;
  const canton =
    ws.canton().canton ??
    (isSupportedCanton(suggested) && ws.cantons.offered.includes(suggested)
      ? CANTONS[suggested]
      : undefined);
  const engine = ws.cantons.engine(canton);
  const both = waiting.some((f) => f.person === 'p2');
  return engine.file.questions.flatMap((question) =>
    waiting
      .filter((f) => f.key === question.key)
      .flatMap((f): CarriedAnswer[] => {
        const def = engine.keys[f.key];
        if (!def || invalidValue(def, f.value)) return [];
        const id = question.perPerson ? `${question.id}:${f.person}` : question.id;
        const says = engine.describe({ id, question, person: f.person }, lang, f.value);
        return [
          {
            id,
            label: def.label[lang] ?? def.label.en,
            ...(both && (f.person === 'p1' || f.person === 'p2')
              ? { who: engine.file.people[f.person][lang] ?? engine.file.people[f.person].en }
              : {}),
            says,
          },
        ];
      }),
  );
}

/** One rough income figure of one person. */
export interface RoughFigure {
  kind: RoughKind;
  /** Centimes. */
  amount: number;
  /** The tax shown now counts it: that person has no document for this income yet. */
  used: boolean;
}

export interface RoughView {
  /** Rough income can be given: false for a year that is over, whose documents give the figures. */
  open: boolean;
  /** The kinds this canton takes, in the card's order: the key for set_fact, the field for /plan. */
  kinds: { kind: RoughKind; key: PlanKey; field: (typeof ROUGH_INCOME)[number]['field'] }[];
  people: {
    person: 'p1' | 'p2';
    /** The figure the card shows: the latest one given, in centimes; null when none. */
    amount: number | null;
    kind: RoughKind | null;
    /** Every rough income figure of this person, in the card's order (Claude may give several). */
    figures: RoughFigure[];
  }[];
  /**
   * How far the documents moved the tax from what the rough numbers said, in centimes (below zero:
   * less), once a document replaced a rough figure (Workspace.roughTaxNoted) and the tax no longer
   * rests on one; null otherwise. "CHF 660 less than your rough numbers said."
   */
  moved: number | null;
}

/** Each person's rough income and its kind, for the basics card ("Yearly income, roughly"). */
export function roughOf(
  ws: Workspace,
  inputs = taxInputs(ws),
  confidence: Confidence | null = null,
): RoughView {
  const kinds = ROUGH_INCOME.filter((r) => ws.keys[r.key]);
  const people = ws
    .snapshot()
    .people.filter((p): p is 'p1' | 'p2' => p === 'p1' || p === 'p2')
    .map((person) => {
      const given = kinds.flatMap((r) => {
        const fact = ws.ledger.get(r.key, person);
        return fact && typeof fact.value === 'number' && fact.value > 0
          ? [
              {
                kind: r.kind,
                amount: fact.value,
                used: inputs.used.has(fact.id),
                at: fact.createdAt,
              },
            ]
          : [];
      });
      // The latest given is what the card shows: a kind changed there is the newest figure.
      const latest = given.reduce<(typeof given)[number] | undefined>(
        (best, g) => (!best || g.at > best.at ? g : best),
        undefined,
      );
      return {
        person,
        amount: latest?.amount ?? null,
        kind: latest?.kind ?? null,
        figures: given.map(({ kind, amount, used }) => ({ kind, amount, used })),
      };
    });
  const noted = ws.roughTaxNoted();
  const total = ws.estimate().result?.total;
  const moved =
    noted !== undefined &&
    (confidence === 'close' || confidence === 'exact') &&
    total !== null &&
    total !== undefined
      ? total - noted
      : null;
  return {
    open: ws.takesRoughIncome(),
    kinds: kinds.map(({ kind, key, field }) => ({ kind, key, field })),
    people,
    moved,
  };
}

/**
 * What a file turned out to be, as "Make it exact" says it (docs/design/three-pages.md, A4): whose
 * a certificate read from its barcode is, still to say; not identified yet; values that wait for
 * the user's OK; to read (Claude reads it, once the user agrees); read on its own from its
 * barcode; or done. From the same counts as the next step (./journey.ts).
 */
export type DocumentStatus = 'whose' | 'unknown' | 'confirm' | 'read' | 'barcode' | 'done';

/** Each document's status, for GET /state's documents. */
export function documentStatus(ws: Workspace): (doc: VaultDocument) => DocumentStatus {
  const toRead = new Set(ws.toRead().map((d) => d.id));
  const toConfirm = new Set(ws.toConfirm().flatMap((f) => f.source.docId ?? []));
  return (d) =>
    d.parse.method === BARCODE_PENDING
      ? 'whose'
      : !d.kind
        ? 'unknown'
        : toConfirm.has(d.id)
          ? 'confirm'
          : isBarcodeDocument(d)
            ? 'barcode'
            : toRead.has(d.id)
              ? 'read'
              : 'done';
}

/** The three pages' state, computed once from the journey (./api.ts, GET /state). */
export function pagesState(ws: Workspace, j: Journey, lang: Lang) {
  const inputs = taxInputs(ws);
  const confidence = confidenceOf(ws, j, inputs);
  return {
    confidence,
    groups: groupsOf(ws, lang),
    carried: carriedOf(ws, lang),
    rough: roughOf(ws, inputs, confidence),
  };
}
