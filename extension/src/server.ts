// The MCP surface (SPEC.md section 11). Every tool: narrow description, title, readOnlyHint and
// destructiveHint (C6), concise text plus structuredContent.

import { McpServer } from '@modelcontextprotocol/server';
import { DOCUMENT_KINDS, LedgerError, type FactValue } from '@taxpresso/ledger';
import type { RenderedQuestion, Slot } from '@taxpresso/questionnaire';
import * as z from 'zod/v4';
import { ASSISTANT_APP, KEEP_DASHBOARD_BESIDE } from './config.js';
import { formValues } from './copy-panel.js';
import type { Dashboard } from './dashboard.js';
import { DASHBOARD_VIEW_URI, registerDashboardView } from './dashboard-view.js';
import { DOCUMENT_VALUE_KEYS, ENUM_LABELS, ExtractionError, formValue } from './extraction.js';
import { computeTaxOutput } from './estimate.js';
import { INSTRUCTIONS } from './instructions.js';
import { KIND_LABELS } from './kinds.js';
import { registerHoldingTools } from './holdings-tools.js';
import { registerParityTools } from './parity-tools.js';
import { pillar3aRightText } from './pillar3a-right.js';
import { isRoughLumpSum, lumpSumAnswerHint } from './lump-sums.js';
import {
  cantonAssumptionText,
  leftOn,
  leftText,
  noSavingText,
  payBy,
  pillar3aView,
  decide,
  decidedText,
  DecisionInput,
  planningText,
  planningView,
  touName,
  yearOverText,
  yearOverView,
} from './planning.js';
import { lastYearLines, PRIOR_METHOD, priorStatusText } from './prior.js';
import { registerLastYearTool } from './prior-tool.js';
import { registerDeclarationCheckTool } from './reconcile-tool.js';
import { registerFinalCheckTool } from './final-check.js';
import { registerExportTool } from './export-tool.js';
import { registerReviewTool } from './last-year-review.js';
import { securitiesStatusText } from './securities.js';
import { barcodeNote, BARCODE_PENDING, fromBarcode, isBarcodeDocument } from './barcode.js';
import { reviewDocument } from './review.js';
import { buildStatus, StatusSchema, statusText } from './status.js';
import { questionCount, waitedFor } from './journey.js';
import { CANTONS, FORM_LANGUAGE, readsBusiness } from './cantons.js';
import { PILLAR3A_2026, PILLAR3A_2026_FACTS, dayIn } from '@taxpresso/rules-ch';
import {
  ASSESSMENT_HOUSEHOLD_KEYS,
  PLAN_KEYS,
  WorkspaceError,
  type Workspace,
} from './workspace.js';
import { registerYearTool } from './year-tool.js';
import { DEFAULT_TAX_YEAR, TaxYears } from './years.js';

// MCP Apps: the dashboard in the conversation, and the tool it talks through (./dashboard-view.ts).
export { DASHBOARD_VIEW_URI, MCP_APP_MIME_TYPE } from './dashboard-view.js';

export interface ServerDeps {
  /** The tax years and the open one (./years.ts); or one workspace, whose year opens first. */
  years?: TaxYears;
  workspace?: Workspace;
  dashboard: Dashboard;
}

const RO = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
};
const RW = {
  readOnlyHint: false,
  destructiveHint: false,
  idempotentHint: false,
  openWorldHint: false,
};
const WHO: Record<string, string> = { p1: 'you', p2: 'your spouse or partner' };
const chf = (centimes: number) => `CHF ${Math.round(centimes / 100).toLocaleString('en-US')}`;
const ASSUMPTION_TEXT: Record<string, string> = {
  flat_deductions_only:
    'Deductions the user hasn’t mentioned yet are not counted, and health premiums are an average until the real ones are in, so the real saving may be a little different.',
  home_commune_rate: 'All income is taken as earned in the home commune.',
  work_commune_split:
    'A salary earned in another commune shares the communal part with it, by gross income: no document says which income measures the share.',
  net_from_gross: 'Net salary assumed to be 88 % of the gross; the payslip gives the real figure.',
  commune_default: 'Commune unknown: City of Geneva assumed.',
  no_income_for_some: 'No salary given for one person: counted as zero.',
  no_pension_fund_assumed: 'No pension fund assumed, from the low salary: the 20 % limit applies.',
  household_assumed:
    'Whether they are married or have children is not answered yet: counted as single, without children. Ask it (next_questions) before relying on the figure.',
};

/** A question's words: English, and the language of the canton's forms once it is known. */
const Said = z.object({
  en: z.string(),
  fr: z.string().optional(),
  de: z.string().optional(),
  it: z.string().optional(),
});

const QuestionOut = z.object({
  id: z.string(),
  person: z.string(),
  type: z.string(),
  text: Said,
  help: Said.optional(),
  explain: Said.optional(),
  /** An official page on the topic, to give the user; label in English. */
  learnMore: z.object({ url: z.string(), label: z.string() }).optional(),
  /** A page of the Taxpresso project, such as the vote for the next canton; label in English. */
  link: z.object({ url: z.string(), label: z.string() }).optional(),
  options: z.array(Said.extend({ value: z.string(), notSupported: z.boolean() })).optional(),
  min: z.number().optional(),
  max: z.number().optional(),
  /** A date question: the first and last day it takes, YYYY-MM-DD. */
  minDate: z.string().optional(),
  maxDate: z.string().optional(),
  suggested: z
    .object({
      value: z.union([z.string(), z.number(), z.boolean(), z.array(z.string())]),
      text: Said,
      from: z.string(),
    })
    .optional()
    .describe(
      "A value read from a document (last year's declaration), not an answer: the user confirms or changes it.",
    ),
});
type QuestionOut = z.infer<typeof QuestionOut>;

/** "last year's declaration (2025), page 1": where a suggestion was read. */
function suggestionSource(ws: Workspace, slot: Slot): string {
  const source = slot.suggestion?.source;
  if (source?.taxYear) return `the user's answer for ${source.taxYear}`;
  const doc = ws.documents.find((d) => d.id === source?.docId);
  const what =
    doc?.kind === 'prior_declaration'
      ? `last year's declaration${doc.taxYear ? ` (${doc.taxYear})` : ''}`
      : `“${doc?.filename ?? 'a document'}”`;
  return `${what}${source?.page ? `, page ${source.page}` : ''}`;
}

function questionOut(ws: Workspace, slot: Slot): QuestionOut {
  const en: RenderedQuestion = ws.render(slot, 'en');
  const canton = ws.canton().canton;
  const lang = canton && FORM_LANGUAGE[canton.code];
  const own: RenderedQuestion | undefined = lang && ws.render(slot, lang);
  /** In English, and as the canton's form says it. */
  const said = (english: string, local: string | undefined): z.infer<typeof Said> => ({
    en: english,
    ...(lang && local ? { [lang]: local } : {}),
  });
  // A commune question's own choices besides the communes (outside the canton), never the list.
  const choices = new Set((slot.question.options ?? []).map((o) => o.value));
  const listed = (o: { value: string }) => en.type !== 'commune' || choices.has(o.value);
  return {
    id: slot.id,
    person: slot.person,
    type: en.type,
    text: said(en.text, own?.text),
    ...(en.help ? { help: said(en.help, own?.help) } : {}),
    ...(en.explain ? { explain: said(en.explain, own?.explain) } : {}),
    ...(en.learnMore ? { learnMore: en.learnMore } : {}),
    ...(en.link ? { link: en.link } : {}),
    ...(en.options && (en.type !== 'commune' || en.options.some(listed))
      ? {
          options: en.options
            .map((o, i) => ({
              value: o.value,
              ...said(o.label, own?.options?.[i]?.label),
              notSupported: o.notSupported,
            }))
            .filter(listed),
        }
      : {}),
    ...(en.min !== undefined ? { min: en.min } : {}),
    ...(en.max !== undefined ? { max: en.max } : {}),
    ...(en.minDate ? { minDate: en.minDate, maxDate: en.maxDate } : {}),
    ...(slot.suggested !== undefined
      ? {
          suggested: {
            value: slot.suggested,
            text: said(
              ws.engine.describe(slot, 'en', slot.suggested),
              lang && ws.engine.describe(slot, lang, slot.suggested),
            ),
            from: suggestionSource(ws, slot),
          },
        }
      : {}),
  };
}

/** A value for Claude: money as printed on a form, dates as on Swiss documents, choices in words. */
function shown(ws: Workspace, key: string, value: FactValue): string {
  const def = ws.keys[key];
  if (!def) return String(value);
  if (def.type === 'boolean') return value ? 'yes' : 'no';
  if (def.type === 'enum') return ENUM_LABELS[key]?.[String(value)]?.en ?? String(value);
  return formValue(def, value) ?? String(value);
}

/** Errors the user or Claude can fix, as a tool error with the reason; anything else is a bug. */
function toolError(err: unknown) {
  if (
    err instanceof WorkspaceError ||
    err instanceof ExtractionError ||
    err instanceof LedgerError ||
    (err instanceof Error && /^No such document|replaced by/.test(err.message))
  ) {
    return { content: [{ type: 'text' as const, text: err.message }], isError: true };
  }
  throw err;
}

/**
 * "Tax year 2025: " before what a question or an answer says, when the open year is not the default
 * one: the user may have switched in the dashboard (docs/design/tax-years.md).
 */
const yearOf = (ws: Workspace) =>
  ws.taxYear === DEFAULT_TAX_YEAR ? '' : `Tax year ${ws.taxYear}: `;

/** `place`: the canton's name; `hint`: how its communes are named, when that needs saying. */
function questionText(q: QuestionOut, place = 'Geneva', hint = ''): string {
  const how =
    q.type === 'yesno'
      ? `Answer: yes or no.${q.options?.some((o) => o.value === 'yes' && o.notSupported) ? ' Yes is not supported yet.' : ''}`
      : q.type === 'number'
        ? `Answer: a whole number from ${q.min} to ${q.max}.`
        : q.type === 'money'
          ? 'Answer: an amount in CHF as the user said it, e.g. 790 or "1\'250.50".'
          : q.type === 'commune'
            ? `Answer: the name of the ${place} commune${hint}${(q.options ?? []).map((o) => `, or ${o.value} = ${o.en}${o.notSupported ? ' [not supported yet]' : ''}`).join('')}.`
            : q.type === 'date'
              ? `Answer: the day, YYYY-MM-DD, in ${q.minDate?.slice(0, 4) ?? 'the tax year'}; from the user's words or a document they have (an arrival attestation, a permit, a salary certificate's period), never guessed.`
              : `Answer${q.type === 'multi' ? ' (a list, [] for none)' : ''}: ${q.options
                  ?.map(
                    (o) => `${o.value} = ${o.en}${o.notSupported ? ' [not supported yet]' : ''}`,
                  )
                  .join('; ')}`;
  const who = q.person === 'p2' ? ` (about ${WHO.p2})` : '';
  return [
    `[${q.id}]${who} ${q.text.en}`,
    ...(['fr', 'de', 'it'] as const).flatMap((l) =>
      q.text[l] ? [`${l.toUpperCase()}: ${q.text[l]}`] : [],
    ),
    ...(q.help ? [`Help: ${q.help.en}`] : []),
    ...(q.explain ? [`If the user asks what this means: ${q.explain.en}`] : []),
    ...(q.learnMore ? [`Official page (${q.learnMore.label}): ${q.learnMore.url}`] : []),
    ...(q.link ? [`${q.link.label}: ${q.link.url}`] : []),
    how,
    ...(q.suggested
      ? [
          `Suggested from ${q.suggested.from}: ${q.suggested.text.en || 'none of these'} (${JSON.stringify(q.suggested.value)}). It is not an answer yet: ask whether it is still right this year, then save what the user says with answer_question.`,
        ]
      : []),
  ].join('\n');
}

/**
 * What Claude does with an assessment (avis de taxation) it read: the household answers it prints
 * become suggestions; this year's is compared in the dashboard, with the deadline to object.
 */
function assessmentGuide(
  ws: Workspace,
  doc: { taxYear?: number | undefined },
  values: readonly { key: string }[],
): string[] {
  const out: string[] = [];
  const household = values.some((v) =>
    (ASSESSMENT_HOUSEHOLD_KEYS as readonly string[]).includes(v.key),
  );
  if (!household || !values.some((v) => v.key === 'assessment.notification_date')) {
    out.push(
      'An assessment also gives its date (assessment.notification_date) and the household answers it prints (profile.canton, profile.civil_status, profile.children_count, profile.commune), each with its page: propose the ones you read. They become suggestions in the questions, never answers.',
    );
  }
  out.push(
    (doc.taxYear ?? ws.taxYear) === ws.taxYear
      ? "This year's assessment: the dashboard compares it with the declaration and shows the deadline to object (réclamation) with its legal source. Give that deadline only as Taxpresso shows it, and say the date printed on the assessment wins. Never write or send an objection for the user."
      : 'An earlier year’s assessment feeds the review of that year (review_last_year) and the suggestions.',
  );
  return out;
}

export function createTaxpressoServer(deps: ServerDeps): McpServer {
  const { dashboard } = deps;
  // Every tool takes the open year's workspace once, when it starts (./years.ts).
  const years = deps.years ?? TaxYears.of(deps.workspace!);
  const server = new McpServer(
    { name: 'taxpresso', title: 'Taxpresso', version: years.config.version },
    { instructions: INSTRUCTIONS },
  );
  const status = (ws: Workspace, detail = false) =>
    buildStatus(ws, { dashboardRunning: dashboard.running, detail, years });

  server.registerTool(
    'get_status',
    {
      title: 'Get tax return status',
      // No canton names in the descriptions: the result lists the cantons of each year, and the
      // descriptions stay within the 300 characters a tool's description may have (C6) as cantons come.
      description: `Where the user's tax return stands for the open tax year: year, canton, household, answers, documents, what is missing or not supported, next step, and the cantons and years Taxpresso prepares. Call this first.`,
      inputSchema: z.object({
        detail: z
          .boolean()
          .optional()
          .describe('Also return technical details (Node runtime). Default false.'),
      }),
      outputSchema: StatusSchema,
      annotations: { title: 'Get tax return status', ...RO },
    },
    async ({ detail }) => {
      const ws = years.current;
      await ws.ready();
      ws.record('claude', 'status');
      const s = status(ws, detail === true);
      return { content: [{ type: 'text', text: statusText(s) }], structuredContent: s };
    },
  );

  server.registerTool(
    'next_questions',
    {
      title: 'Get the next questions',
      description: `The next unanswered questions about the user's situation, in English and French, with their options. Ask them one at a time in the user's language, then save each answer with answer_question.`,
      inputSchema: z.object({
        limit: z.number().int().min(1).max(5).optional().describe('How many questions. Default 1.'),
      }),
      outputSchema: z.object({
        questions: z.array(QuestionOut),
        answered: z.number(),
        open: z.number(),
        needed: z.number().describe('Of the open ones, those the tax waits for.'),
      }),
      annotations: { title: 'Get the next questions', ...RO },
    },
    async ({ limit }) => {
      const ws = years.current;
      await ws.ready();
      ws.record('claude', 'questions');
      const snap = ws.snapshot();
      const first = ws.next();
      const open = snap.slots.filter((s) => s.value === undefined);
      const needed = open.filter(waitedFor).length;
      // Questions the user skipped come back last, as in the dashboard (skip_question).
      const rest = open.filter((s) => s.id !== first?.id);
      const later = (s: Slot) => ws.skipped.includes(s.id);
      const ordered = first ? [first, ...rest.filter((s) => !later(s)), ...rest.filter(later)] : [];
      const picked = ordered.slice(0, limit ?? 1);
      const questions = picked.map((slot) => questionOut(ws, slot));
      const answered = snap.slots.length - open.length;
      // A couple's suggestions from last year's declaration: who is A and who is B, said once.
      const fromDeclaration = picked.some(
        (s) =>
          s.suggested !== undefined &&
          ws.documents.find((d) => d.id === s.suggestion?.source.docId)?.kind ===
            'prior_declaration',
      );
      const lastYear = fromDeclaration ? ws.lastYear('en') : undefined;
      const couple =
        lastYear !== undefined &&
        lastYearLines(ws.ledger, lastYear.docId).some((l) => l.person === 'p2');
      const swap = couple
        ? '\n\nTaxpresso takes taxpayer A of last year’s declaration (contribuable A) as the user and B as their spouse or partner. If the user is B, tell them the suggestions for "you" and "your partner" are swapped, and check each one with them.'
        : '';
      const text = questions.length
        ? `${yearOf(ws)}${questionCount(answered, needed, open.length - needed)}.\n\n${questions.map((q) => questionText(q, ws.engine.file.place?.en, ws.canton().canton?.communeHint)).join('\n\n')}${swap}`
        : 'All questions are answered. Call get_status for the next step.';
      return {
        content: [{ type: 'text', text }],
        structuredContent: { questions, answered, open: open.length, needed },
      };
    },
  );

  server.registerTool(
    'answer_question',
    {
      title: 'Save an answer',
      description:
        'Saves what the user answered to one question from next_questions. Use the question id exactly. For choices, the option value or the user’s own words both work.',
      inputSchema: z.object({
        id: z
          .string()
          .describe('The question id from next_questions, e.g. "children" or "employers:p2".'),
        value: z
          .union([z.string(), z.number(), z.boolean(), z.array(z.string())])
          .describe(
            'The answer: an option value, yes/no, a number, a commune name, or a list for multi.',
          ),
      }),
      outputSchema: z.object({
        saved: z.string(),
        newlyMissing: z.array(z.string()),
        notSupported: z.array(z.string()),
        next: QuestionOut.optional(),
      }),
      annotations: { title: 'Save an answer', ...RW },
    },
    async ({ id, value }) => {
      const ws = years.current;
      try {
        await ws.ready();
        // What follows from the answers (taxed at source, from the permit): new consequences of
        // this answer are said with it.
        const derivedBefore = new Set(ws.notSupported().map((n) => n.slotId));
        const { added } = await ws.answer(id, value, 'chat');
        const snap = ws.snapshot();
        const slot = snap.slots.find((s) => s.id === id);
        const saved = slot ? ws.engine.describe(slot, 'en') : String(value);
        const newlyMissing = added.filter((r) => r.status === 'missing').map((r) => r.label.en);
        const derivedIds = new Set(snap.derived.map((s) => s.id));
        const notSupported = ws
          .notSupported()
          .filter(
            (n) => n.slotId === id || (derivedIds.has(n.slotId) && !derivedBefore.has(n.slotId)),
          )
          .map((n) => n.what.en);
        const nextSlot = ws.next();
        const next = nextSlot ? questionOut(ws, nextSlot) : undefined;
        const lines = [`${yearOf(ws)}Saved: ${saved}.`];
        if (newlyMissing.length) lines.push(`Documents now needed: ${newlyMissing.join('; ')}.`);
        if (notSupported.length) {
          lines.push(
            `Not supported yet: ${notSupported.join('; ')}. ${ws.engine.notSupportedMessage('en')}`,
          );
        }
        lines.push(
          next
            ? `\nNext question:\n${questionText(next, ws.engine.file.place?.en, ws.canton().canton?.communeHint)}`
            : '\nAll questions are answered.',
        );
        return {
          content: [{ type: 'text', text: lines.join('\n') }],
          structuredContent: { saved, newlyMissing, notSupported, ...(next ? { next } : {}) },
        };
      } catch (err) {
        return { content: [{ type: 'text', text: (err as Error).message }], isError: true };
      }
    },
  );

  server.registerTool(
    'list_documents',
    {
      title: 'List documents',
      description:
        "The user's documents in their Taxpresso folder, what each one is, and which documents are still missing.",
      outputSchema: z.object({
        documents: z.array(
          z.object({
            id: z.string(),
            filename: z.string(),
            kind: z.string().optional(),
            person: z.string().optional(),
            read: z.boolean(),
            fromBarcode: z
              .boolean()
              .optional()
              .describe('Read from its barcode: its values are verified, nothing to read.'),
            toConfirm: z.number().int(),
          }),
        ),
        missing: z.array(z.string()),
      }),
      annotations: { title: 'List documents', ...RO },
    },
    async () => {
      const ws = years.current;
      await ws.ready();
      const exportNote = (id: string) => {
        const doc = ws.documents.find((d) => d.id === id);
        if (doc?.kind === 'prior_declaration') {
          if (doc.parse.method !== PRIOR_METHOD) return '';
          return doc.parse.ok
            ? ` (${doc.taxYear ?? 'year unknown'}, read by Taxpresso: answers suggested in the questions, figures in get_last_year)`
            : ` (not read by Taxpresso: ${doc.parse.warnings[0] ?? ''})`;
        }
        if (doc?.kind !== 'broker_export') return '';
        const n = doc.parse.warnings.length;
        return ` (${doc.issuer ?? 'not readable'}${n ? `, ${n} warning${n === 1 ? '' : 's'} in the dashboard` : ''})`;
      };
      const pending = ws.toConfirm();
      const documents = ws.activeDocuments().map((d) => ({
        id: d.id,
        filename: d.filename,
        ...(d.kind ? { kind: d.kind } : {}),
        ...(d.person ? { person: d.person } : {}),
        read: d.parse.method !== 'none',
        ...(isBarcodeDocument(d) ? { fromBarcode: true } : {}),
        toConfirm: pending.filter((f) => f.source.docId === d.id).length,
      }));
      const counted = ws.countedFacts();
      const readNote = (id: string) => {
        const doc = ws.documents.find((x) => x.id === id);
        return doc && isBarcodeDocument(doc)
          ? barcodeNote(doc, fromBarcode(counted, id).length)
          : undefined;
      };
      const missing = buildStatus(ws, { dashboardRunning: dashboard.running }).missing;
      const lines = documents.length
        ? documents.map(
            (d) =>
              `- ${d.id} ${d.filename}: ${d.kind ? KIND_LABELS[d.kind].en : 'not identified yet'}${exportNote(d.id)}${d.person ? `, ${WHO[d.person] ?? d.person}` : ''}; ${readNote(d.id) ?? (d.read ? (d.toConfirm ? `${d.toConfirm} value${d.toConfirm === 1 ? ' needs' : 's need'} the user's OK` : 'read') : 'not read yet')}`,
          )
        : ['No documents yet.'];
      const securities = securitiesStatusText(ws.securities('en'));
      if (securities) lines.push(securities);
      const lastYear = priorStatusText(ws.lastYear('en'));
      if (lastYear) lines.push(lastYear);
      lines.push(`Still missing: ${missing.length ? missing.join('; ') : 'nothing'}`);
      return {
        content: [{ type: 'text', text: lines.join('\n') }],
        structuredContent: { documents, missing },
      };
    },
  );

  server.registerTool(
    'ingest_vault',
    {
      title: 'Check the Taxpresso folder',
      description:
        "Looks in the user's Taxpresso folder for files they added themselves and reads them on this computer: barcodes (salary certificates, bank e-tax statements), broker exports (IBKR, DEGIRO) and last year's declaration. Call it when the user says they added files.",
      outputSchema: z.object({ added: z.array(z.string()) }),
      annotations: { title: 'Check the Taxpresso folder', ...RW, idempotentHint: true },
    },
    async () => {
      const ws = years.current;
      const found = await ws.scan('claude');
      const added = found.map((d) => d.filename);
      const counted = ws.countedFacts();
      const named = found.map((d) => {
        if (d.kind === 'broker_export')
          return `${d.filename} (read as a broker export: ${d.issuer})`;
        if (d.kind === 'prior_declaration')
          return `${d.filename} (read as last year's declaration${d.taxYear ? `, ${d.taxYear}` : ''})`;
        if (d.kind === 'official_declaration')
          return `${d.filename} (this year's declaration: reconcile_official_pdf compares it with the values to type)`;
        if (isBarcodeDocument(d) && d.kind) {
          const what = [KIND_LABELS[d.kind].en, d.taxYear, d.issuer].filter(Boolean).join(', ');
          return `${d.filename} (${what}: ${barcodeNote(d, fromBarcode(counted, d.id).length)})`;
        }
        return d.filename;
      });
      const waiting = found.filter((d) => d.parse.method === BARCODE_PENDING).length;
      const toIdentify = found.some((d) => !d.kind);
      // Last year's declaration and broker exports Taxpresso read itself: nothing for Claude to read.
      const readByTaxpresso = found.some(
        (d) =>
          d.parse.ok &&
          (d.kind === 'broker_export' ||
            (d.kind === 'prior_declaration' && d.parse.method === PRIOR_METHOD)),
      );
      const securities = found.some((d) => d.kind === 'broker_export')
        ? securitiesStatusText(ws.securities('en'))
        : undefined;
      const lastYear = found.some((d) => d.kind === 'prior_declaration')
        ? priorStatusText(ws.lastYear('en'))
        : undefined;
      const text = added.length
        ? [
            `Added ${added.length}: ${named.join(', ')}.${toIdentify ? ' Offer to read the new documents (get_document_for_review), or the user says what each one is in the dashboard.' : ''}${waiting ? ' Ask the user whose each certificate read from its barcode is (theirs or their partner’s); they choose it in the dashboard (Your tax).' : ''}${readByTaxpresso ? ' Taxpresso read last year’s declaration and broker exports itself, on this computer, and keeps no name or number from the declaration: don’t read them with get_document_for_review.' : ''}`,
            ...(securities ? [securities] : []),
            ...(lastYear ? [lastYear] : []),
          ].join('\n')
        : `No new files in ${ws.vaultInfo().path}.`;
      return { content: [{ type: 'text', text }], structuredContent: { added } };
    },
  );

  // get_last_year: last year's figures, for comparison only (./prior-tool.ts).
  registerLastYearTool(server, years);
  // review_last_year: last year's return reviewed, read-only (./last-year-review.ts).
  registerReviewTool(server, years);

  server.registerTool(
    'list_optimizations',
    {
      title: 'List tax savings',
      description:
        'Use for any question about pillar 3a (3e pilier A, Säule 3a): how much can go in, by when, what it saves this user in CHF. Also a pension fund buy-in and the 3a catch-up before 31 December, and the ordinary assessment (TOU, NOV) when taxed at source. Estimates, facts with sources.',
      outputSchema: z.object({
        pillar3a: z.record(z.string(), z.unknown()),
        lppBuyIn: z.record(z.string(), z.unknown()),
        pillar3aCatchUp: z.record(z.string(), z.unknown()),
        tou: z.record(z.string(), z.unknown()),
        yearOver: z
          .record(z.string(), z.unknown())
          .optional()
          .describe('A tax year that is over: the plans before 31 December no longer apply.'),
      }),
      annotations: { title: 'List tax savings', ...RO },
    },
    async () => {
      const ws = years.current;
      await ws.ready();
      // A year that is over: nothing can be paid into it anymore (./planning.ts).
      const over = yearOverView(ws);
      const view = planningView(ws);
      if (over) {
        return {
          content: [
            { type: 'text', text: yearOverText(over, ws.canton().canton, view).join('\n') },
          ],
          structuredContent: {
            pillar3a: {},
            lppBuyIn: {},
            pillar3aCatchUp: {},
            tou: { ...over.tou, ...(view?.tou.applies ? view.tou : {}) },
            yearOver: { ...over },
          },
        };
      }
      // They have left Switzerland: the year's return stops there (./planning.ts).
      const left = leftOn(ws);
      if (left) {
        return {
          content: [{ type: 'text', text: leftText(ws, left).join('\n') }],
          structuredContent: { pillar3a: {}, lppBuyIn: {}, pillar3aCatchUp: {}, tou: {} },
        };
      }
      const plan = pillar3aView(ws);
      const planning = view!;
      const canton = ws.canton().canton;
      // What was paid: this year's 3a attestations where there are some, else what the user said.
      const attested = ws.planHousehold().paidFromDocuments;
      const notSupported = ws.notSupported().map((n) => n.what.en);
      const lines = [
        // What isn't supported comes first: the tax leaves it out, and so does every saving.
        ...(notSupported.length
          ? [
              `Not supported yet, so left out of every figure below: ${notSupported.join('; ')}. Say it before any saving.`,
            ]
          : []),
        `Before ${payBy(ws)}: pillar 3a (${canton?.terms?.pillar3a ?? '3e pilier A'})`,
      ];
      for (const p of plan.people) {
        if (p.no3a) continue;
        const cap = p.capIsMaximum
          ? `up to ${chf(p.capCentimes)} (no pension fund: 20 % of earned income)`
          : chf(p.capCentimes);
        lines.push(
          `- ${WHO[p.person]}: room left ${chf(p.roomCentimes)} (limit ${cap}, already paid ${chf(p.paidCentimes)}${attested.includes(p.person) ? ', from this year’s 3a attestations: never ask for it' : ''})`,
        );
      }
      lines.push(...pillar3aRightText(plan, canton, (person) => ws.incomeSources(person)));
      const mayPay = plan.people.some((p) => !p.no3a);
      // The household's tax can't be computed for the year: no saving, and why (fail closed).
      const stopped = noSavingText(plan.assumptions, plan.notComputed, canton);
      if (!mayPay) {
        // Nobody may pay in: said above, nothing to ask.
      } else if (plan.roomCentimes === 0) {
        // Paid in full: there is no room, so no saving to estimate.
        lines.push(`Pillar 3a is full for ${ws.taxYear}: nothing is left to pay in this year.`);
      } else if (plan.saving) {
        const net = 'touNet' in planning ? planning.touNet : undefined;
        lines.push(
          net && net.open && net.paidCentimes < 0
            ? `Only with ${touName(planning)}, and net of what ${touName(planning)} can cost: at least about ${chf(Math.round(net.allCentimes / 1000) * 1000)} less to pay in the end with everything paid in by ${payBy(ws)}, and more when their pay didn’t come evenly (see "Taxed at source" below). Say it is an estimate.`
            : net && net.paidCentimes < 0
              ? `Only with ${touName(planning)}, and net of what ${touName(planning)} costs: about ${chf(Math.round(net.allCentimes / 1000) * 1000)} less to pay in the end with everything paid in by ${payBy(ws)} (see "Taxed at source" below). Say it is an estimate.`
              : `Estimated tax saving if the room is paid in by ${payBy(ws)}: about ${chf(Math.round(plan.saving.totalCentimes / 1000) * 1000)} (cantonal and communal ${chf(plan.saving.cantonalCentimes)}, federal ${chf(plan.saving.federalCentimes)}). Say it is an estimate.`,
        );
        // Net of a TOU cost, a smaller payment can cost more than it saves: said for the whole only.
        if (plan.saving.smaller && !(net && net.paidCentimes < 0)) {
          const each = plan.saving.smaller.map(
            (s, i) =>
              `${chf(s.paidInCentimes)} ${i ? '' : 'saves '}about ${chf(Math.round(s.savingCentimes / 1000) * 1000)}`,
          );
          lines.push(
            `A smaller payment counts too: ${each.join(', ')}. For another amount, say it lies between; never work it out.`,
          );
        }
        lines.push(
          'When the saving is no longer the one you told them, say so and which of their answers since then changed their tax.',
        );
        if (ws.estimate().result?.ceiling?.length) {
          lines.push(
            'It rests on a tax that is itself a ceiling: compute_tax says what is not counted yet.',
          );
        }
      } else if (plan.held === 'tax_not_computed') {
        lines.push(
          `No saving shown: Taxpresso can't work out this household's tax yet, so no saving either. ${(ws.estimate().result?.unsupported ?? []).map((x) => x.en).join(' ')}`.trim(),
        );
      } else if (plan.held) {
        // Taxed at source, and TOU costs more than it saves, or whether it does is open: said below.
        lines.push('No saving shown: see "Taxed at source" below.');
      } else if (stopped) {
        lines.push(stopped);
      } else if (
        plan.people.some((p) => {
          const sources = ws.incomeSources(p.person);
          return !sources || sources.includes('salary') || sources.includes('self_employment');
        })
      ) {
        lines.push(
          'No salary yet: ask for a rough yearly salary and save it with set_fact (plan.gross_salary) to estimate the saving.',
        );
      } else {
        lines.push(
          'No saving shown: the only income is benefits, and Taxpresso works out a saving from an earned income only. Never ask for a salary they don’t have.',
        );
      }
      // Self-employed, where the canton's rules read a business: the year's expected profit counts
      // for the 3a room.
      const answers = ws.snapshot().answers;
      const self = plan.people.filter((p) => {
        const sources = answers.get(`profile.income_sources|${p.person}`);
        return Array.isArray(sources) && sources.includes('self_employment');
      });
      // Asked once: a profit already said, or read from the accounts, is known.
      const ask = self.filter(
        (p) =>
          !ws.ledger
            .view()
            .some(
              (f) =>
                f.person === p.person &&
                (f.key === 'plan.business_profit' || f.key === 'business.turnover'),
            ),
      );
      if (readsBusiness(canton) && self.length) {
        lines.push(
          `Self-employed (${self.map((p) => WHO[p.person]).join(', ')}): without a pension fund the limit is 20 % of what every activity earns, the business's profit after the person's own AVS contributions included (${PILLAR3A_2026.source}). Once the year's accounts are read, Taxpresso takes the profit from them.${ask.length ? ` Before that, ask in plain words roughly what profit (bénéfice net) the business of ${ask.map((p) => WHO[p.person]).join(' and ')} will make this year, after their own AVS contributions, and save it with set_fact (plan.business_profit).` : ''}`,
        );
      }
      // What the saving assumes: nothing to say when there is none.
      if (plan.saving) {
        lines.push(
          `Assumptions: ${plan.assumptions.map((a) => ASSUMPTION_TEXT[a] ?? cantonAssumptionText(a) ?? a).join(' ')}`,
        );
      }
      lines.push(
        `Facts with sources: only payments made in ${ws.taxYear} count (${PILLAR3A_2026_FACTS.paidInYearOnly}); payouts are taxed (${PILLAR3A_2026_FACTS.payoutsTaxable}); missed years since 2025 can be made up from 2026, under conditions (${PILLAR3A_2026_FACTS.catchUpFrom2026}).`,
        "Don't recommend specific 3a providers or investments.",
        // Another canton than those Taxpresso prepares: only what the federal law says above.
        ...(ws.outsideCantons() ? [] : planningText(planning, ws.taxYear, payBy(ws), canton)),
      );
      return {
        content: [{ type: 'text', text: lines.join('\n') }],
        structuredContent: {
          pillar3a: { ...plan },
          lppBuyIn: { ...planning.lpp },
          pillar3aCatchUp: { ...planning.catchUp },
          tou: {
            ...planning.tou,
            needsTou: planning.needsTou,
            ...('touNet' in planning ? { net: planning.touNet } : {}),
          },
        },
      };
    },
  );

  server.registerTool(
    'compute_tax',
    {
      title: 'Compute the tax',
      description:
        "The user's cantonal, communal and federal tax from the rules engine, for the year's canton, each tax named as on its form (Geneva: ICC, IFD): totals, main items by line code, estimates, values to confirm. detail: true explains each line with its source.",
      inputSchema: z.object({
        detail: z
          .boolean()
          .optional()
          .describe('Also return every item and tax line, how it was computed and its source.'),
      }),
      outputSchema: z.looseObject({
        taxYear: z.number(),
        computed: z.boolean(),
        missing: z.array(z.string()),
      }),
      annotations: { title: 'Compute the tax', ...RO },
    },
    async ({ detail }) => {
      const ws = years.current;
      await ws.ready();
      const { text, structured } = computeTaxOutput(ws, detail === true);
      return { content: [{ type: 'text', text }], structuredContent: structured };
    },
  );

  server.registerTool(
    'decide_optimization',
    {
      title: 'Record the user’s TOU decision',
      description:
        "Records the user's own TOU choice (taxation ordinaire ultérieure): ask for it, or not this year. Only once they saw the comparison (list_optimizations), the deadline and that a request can't be withdrawn, and said what they choose. Records only: the user sends the DRIS/TOU form.",
      inputSchema: z.object({
        id: z.literal('tou').describe('The optimization: tou.'),
        choice: z
          .enum(['request', 'decline'])
          .describe(
            'request: the user will ask for TOU. decline: not this year, refused while TOU may be compulsory.',
          ),
        confirmed: z
          .boolean()
          .describe(
            "true only if the user said they understand a TOU request can't be withdrawn, even if the result is worse.",
          ),
      }),
      outputSchema: z.object({
        recorded: z.boolean(),
        choice: z.string(),
        deltaCentimes: z.number().int(),
      }),
      annotations: { title: 'Record the user’s TOU decision', ...RW },
    },
    async (args) => {
      const ws = years.current;
      try {
        const d = await decide(ws, DecisionInput.parse(args), 'chat');
        const text = decidedText(ws, d.choice);
        return {
          content: [{ type: 'text', text }],
          structuredContent: { recorded: true, choice: d.choice, deltaCentimes: d.deltaCentimes },
        };
      } catch (err) {
        return toolError(err);
      }
    },
  );

  server.registerTool(
    'set_fact',
    {
      title: 'Save what the user said',
      description:
        'Saves what the user tells you in the chat: a planning figure for "before 31 December" or TOU (plan.*); a value from a document they confirmed or corrected (instance = document id; confirm: true confirms all its values); or a note settling a "Check this" item (check.note).',
      inputSchema: z.object({
        key: z
          .enum([...PLAN_KEYS, ...DOCUMENT_VALUE_KEYS, 'check.note'])
          .optional()
          .describe('What the value is. Leave out with confirm: true.'),
        person: z
          .enum(['p1', 'p2'])
          .optional()
          .describe('p1 = the user, p2 = their spouse or partner. Default p1.'),
        instance: z
          .string()
          .max(80)
          .optional()
          .describe(
            'For a value from a document: the document id. For check.note: the id of the "Check this" item.',
          ),
        value: z
          .union([z.number().min(0), z.boolean(), z.string().max(500)])
          .optional()
          .describe(
            'plan.*: CHF amount, true/false, the tariff code on the payslip for plan.source_tax_tariff (e.g. "A0"), 1 to 12 for plan.months_worked, none/thirteenth/bonus for plan.extra_pay, or an amount with its currency for plan.abroad_value and plan.abroad_rent (e.g. "250000 EUR"). Document values: money as text as printed, e.g. "85\'000.00". check.note: the user\'s short note.',
          ),
        confirm: z
          .boolean()
          .optional()
          .describe(
            'true with instance = a document id: the user said every value read from that document is right.',
          ),
      }),
      outputSchema: z.object({ saved: z.boolean(), confirmed: z.number().int().optional() }),
      annotations: { title: 'Save what the user said', ...RW },
    },
    async ({ key, person, instance, value, confirm }) => {
      const ws = years.current;
      try {
        if (confirm) {
          if (!instance) throw new WorkspaceError('Give the document id as instance.');
          const confirmed = await ws.confirmDocument(instance, 'chat');
          return {
            content: [
              {
                type: 'text',
                text: `Confirmed ${confirmed} value${confirmed === 1 ? '' : 's'} from that document, as the user said.`,
              },
            ],
            structuredContent: { saved: true, confirmed },
          };
        }
        if (!key || value === undefined) {
          throw new WorkspaceError('Give key and value, or confirm: true with a document id.');
        }
        if ((PLAN_KEYS as readonly string[]).includes(key)) {
          // A property abroad's rough value and rent come with their currency, as the user says.
          const abroad = key === 'plan.abroad_value' || key === 'plan.abroad_rent';
          const word = key === 'plan.source_tax_tariff' || key === 'plan.extra_pay';
          if (typeof value === 'string' && !word && !abroad) {
            throw new WorkspaceError('Give a number or true/false.');
          }
          await ws.setPlan(person ?? 'p1', key as (typeof PLAN_KEYS)[number], value, 'chat');
          // A property in Geneva's rough figures, or rough benefits or pensions: estimates for the
          // return until their documents are in.
          const property = /^plan\.(property|mortgage)_/.test(key);
          const lumpSum = isRoughLumpSum(key);
          const income =
            lumpSum || key === 'plan.replacement_income' || key === 'plan.pension_income';
          return {
            content: [
              {
                type: 'text',
                text: abroad
                  ? 'Saved as an estimate: Taxpresso converts it at the official rate. Call compute_tax for the updated tax.'
                  : property || income
                    ? `Saved as an estimate until its document is in.${lumpSum && value !== 0 ? lumpSumAnswerHint(ws, key, person ?? 'p1') : ''} Call compute_tax for the updated tax.`
                    : `Saved${typeof value === 'number' && key !== 'plan.months_worked' ? ' as an estimate' : ''}. Call list_optimizations for the updated figures.`,
              },
            ],
            structuredContent: { saved: true },
          };
        }
        if (!instance) {
          throw new WorkspaceError(
            key === 'check.note'
              ? 'Give the id of the "Check this" item as instance.'
              : 'Give the document id as instance.',
          );
        }
        if (key === 'check.note') {
          if (typeof value !== 'string') throw new WorkspaceError('Give the note as text.');
          await ws.resolveCheck(instance, value, 'chat');
          return {
            content: [{ type: 'text', text: 'Saved the note: this item is settled.' }],
            structuredContent: { saved: true },
          };
        }
        const fact = await ws.setDocumentValue(instance, key, person, value, 'chat');
        return {
          content: [
            {
              type: 'text',
              text: `Saved as confirmed by the user: ${ws.keys[key]?.label.en} = ${shown(ws, key, fact.value)}.`,
            },
          ],
          structuredContent: { saved: true },
        };
      } catch (err) {
        return toolError(err);
      }
    },
  );

  server.registerTool(
    'get_document_for_review',
    {
      title: 'Read a document',
      description:
        "The content of one of the user's documents for you to read: text page by page, or the image of a photo or scanned page. Extracted on this computer. Ask the user before you read a document; then propose what you read with propose_extraction.",
      inputSchema: z.object({
        id: z.string().max(80).describe('The document id from list_documents.'),
        page: z
          .number()
          .int()
          .min(1)
          .optional()
          .describe('First page to return, for long documents. Default 1.'),
      }),
      outputSchema: z.object({
        id: z.string(),
        filename: z.string(),
        format: z.string(),
        pages: z.number().int(),
        returned: z.array(z.number().int()),
        nextPage: z.number().int().optional(),
        problem: z.string().optional(),
      }),
      annotations: { title: 'Read a document', ...RO },
    },
    async ({ id, page }) => {
      const ws = years.current;
      await ws.ready();
      try {
        const { content, summary } = await reviewDocument(ws, id, page ?? 1);
        return { content, structuredContent: { ...summary } };
      } catch (err) {
        return toolError(err);
      }
    },
  );

  server.registerTool(
    'propose_extraction',
    {
      title: 'Propose values read in a document',
      description:
        'Saves the values you read in one document (get_document_for_review), each with its page and box, and what the document is. They stay "Needs your OK" until the user confirms them. Money exactly as printed. Never guess a value.',
      inputSchema: z.object({
        id: z.string().max(80).describe('The document id.'),
        document: z
          .object({
            kind: z.enum(DOCUMENT_KINDS).optional(),
            person: z
              .enum(['p1', 'p2', 'household'])
              .optional()
              .describe('Whose it is: p1 the user, p2 their spouse or partner, household both.'),
            taxYear: z.number().int().optional().describe('The year it is for, as printed.'),
            periodFrom: z
              .string()
              .max(10)
              .optional()
              .describe('First day it covers, as printed: 2026-01-01 or 01.01.2026.'),
            periodTo: z.string().max(10).optional().describe('Last day it covers.'),
            issuer: z
              .string()
              .max(120)
              .optional()
              .describe('Who issued it: employer, bank, insurer, tax office.'),
          })
          .optional()
          .describe('What the document is, as you read it.'),
        values: z
          .array(
            z.object({
              key: z
                .enum([...DOCUMENT_VALUE_KEYS, ...ASSESSMENT_HOUSEHOLD_KEYS])
                .describe(
                  'A value of the document. An assessment (tax_assessment) may also give the household answers it prints (profile.*): they become suggestions the user confirms.',
                ),
              value: z
                .union([z.string().max(200), z.boolean(), z.number()])
                .describe(
                  'Money as text exactly as printed, e.g. "85\'000.00"; dates as printed; true/false for a ticked box; a choice by its value.',
                ),
              page: z.number().int().min(1).describe('The page you read it on.'),
              box: z
                .string()
                .max(16)
                .optional()
                .describe(
                  'The box (chiffre) or letter on the form, e.g. "8" on a salary certificate.',
                ),
              person: z
                .enum(['p1', 'p2'])
                .optional()
                .describe('Whose value it is, when it differs from the document.'),
            }),
          )
          .max(60)
          .optional(),
      }),
      outputSchema: z.object({
        saved: z.number().int(),
        unchanged: z.number().int(),
        kept: z.array(z.object({ key: z.string(), person: z.string(), value: z.unknown() })),
        toConfirm: z.number().int(),
        checks: z.array(z.string()),
      }),
      annotations: { title: 'Propose values read in a document', ...RW },
    },
    async ({ id, document, values }) => {
      const ws = years.current;
      try {
        const result = await ws.proposeExtraction(id, document ?? {}, values ?? []);
        const doc = result.document;
        const toConfirm = ws.toConfirm().filter((f) => f.source.docId === doc.id).length;
        const checks = ws
          .checks()
          .filter((c) => !c.resolved && c.documents.includes(doc.id))
          .map((c) => `${c.title.en} (${c.id}): ${c.detail.en} ${c.todo.en}`);
        const details = [
          doc.kind ? KIND_LABELS[doc.kind].en : undefined,
          doc.person ? (WHO[doc.person] ?? doc.person) : undefined,
          doc.taxYear ? String(doc.taxYear) : undefined,
          doc.periodFrom && doc.periodTo
            ? `${dayIn(doc.periodFrom, 'en')} to ${dayIn(doc.periodTo, 'en')}`
            : undefined,
          doc.issuer,
        ].filter(Boolean);
        const lines = [
          `Saved ${result.saved} value${result.saved === 1 ? '' : 's'} from “${doc.filename}” as Needs your OK${details.length ? ` (${details.join(', ')})` : ''}.${result.unchanged ? ` ${result.unchanged} already there.` : ''}`,
        ];
        if (result.kept.length) {
          lines.push(
            `Kept what the user already confirmed, which differs from what you read: ${result.kept
              .map((k) => `${k.key} = ${shown(ws, k.key, k.value)}`)
              .join('; ')}. Ask the user which is right; they can change it in the dashboard.`,
          );
        }
        lines.push(
          toConfirm
            ? `${toConfirm} value${toConfirm === 1 ? '' : 's'} from this document need the user's OK: show them what you read, with the pages, and ask them to confirm in the dashboard (Your tax), or confirm here with set_fact once they say it is right.`
            : 'Nothing from this document is waiting for the user’s OK.',
        );
        if (checks.length) lines.push(`Check this, with the user: ${checks.join(' ')}`);
        if (result.later.length) {
          lines.push(
            `Not saved yet: ${result.later.join(', ')}. Its question comes once the canton is answered: propose it again then.`,
          );
        }
        // Household answers an assessment prints wait in their questions, as suggestions.
        const suggested = ws
          .snapshot()
          .slots.filter((s) => s.value === undefined && s.suggestion?.source.docId === doc.id);
        if (suggested.length) {
          lines.push(
            `${suggested.length} answer${suggested.length === 1 ? '' : 's'} suggested from this document wait in the questions: ask whether each is still right this year (next_questions), then save what the user says with answer_question.`,
          );
        }
        if (doc.kind === 'tax_assessment') lines.push(...assessmentGuide(ws, doc, values ?? []));
        return {
          content: [{ type: 'text', text: lines.join('\n') }],
          structuredContent: {
            saved: result.saved,
            unchanged: result.unchanged,
            kept: result.kept,
            toConfirm,
            checks,
          },
        };
      } catch (err) {
        return toolError(err);
      }
    },
  );

  // The securities list (état des titres) and other wealth: get_holdings, set_holding.
  registerHoldingTools(server, years);

  server.registerTool(
    'get_form_values',
    {
      title: 'Get the values to type into the declaration',
      // Each canton's pages come from the list of sections (no section given): named here, they
      // would pass the 300 characters a tool's description may have (C6).
      description: `Values the user types by hand into their canton's official declaration, in the form's order, as in the dashboard's copy panel: line code, official label as printed, value as typed, status. No section: sections with progress. A section (a page of the form): its values.`,
      inputSchema: z.object({
        section: z
          .string()
          .max(4)
          .optional()
          .describe(
            `A page of the form, by its code in the list of sections, e.g. "${CANTONS.GE.filing.words.example}" in Geneva. Default: the list of sections.`,
          ),
      }),
      outputSchema: z.object({
        provisional: z.boolean(),
        entered: z.number().int(),
        total: z.number().int(),
        pending: z.number().int(),
        sections: z.array(
          z.object({
            page: z.string(),
            title: z.string(),
            entered: z.number().int(),
            total: z.number().int(),
            pending: z.number().int(),
          }),
        ),
        rows: z
          .array(
            z.object({
              ref: z.string(),
              label: z.string(),
              copy: z.string().optional(),
              status: z.string(),
              final: z.boolean(),
              role: z.string(),
              entered: z.boolean(),
            }),
          )
          .optional(),
      }),
      annotations: { title: 'Get the values to type into the declaration', ...RO },
    },
    async ({ section }) => {
      const ws = years.current;
      await ws.ready();
      try {
        const { text, structured } = formValues(ws, section);
        return { content: [{ type: 'text', text }], structuredContent: structured };
      } catch (err) {
        return toolError(err);
      }
    },
  );

  server.registerTool(
    'open_dashboard',
    {
      title: 'Open the Taxpresso dashboard',
      description:
        'Shows the Taxpresso dashboard in the chat where the app can, and starts it on this computer (127.0.0.1) if needed. Returns its private link for the browser. Give the link to the user.',
      outputSchema: z.object({ url: z.string(), status: StatusSchema }),
      annotations: { title: 'Open the Taxpresso dashboard', ...RO },
      _meta: { ui: { resourceUri: DASHBOARD_VIEW_URI }, 'ui/resourceUri': DASHBOARD_VIEW_URI },
    },
    async () => {
      const ws = years.current;
      await ws.ready();
      ws.record('claude', 'dashboard');
      const url = await dashboard.start();
      return {
        content: [
          {
            type: 'text',
            text: `Dashboard: ${url}\nIt only works on this computer while ${ASSISTANT_APP} is running. ${KEEP_DASHBOARD_BESIDE} Then guide the user from the chat: the dashboard follows by itself, so don't open it again in this conversation. Its buttons are only shortcuts for what is easier by hand: adding documents, a one-tap confirm, the year switch.`,
          },
        ],
        structuredContent: { url, status: status(ws) },
      };
    },
  );

  // open_tax_year: the year the user prepares, the same choice as the dashboard's year switch.
  registerYearTool(server, years);

  // What the dashboard's buttons do, from the chat: mark_entered, skip_question,
  // waive_requirement, replace_document (./parity-tools.ts).
  registerParityTools(server, years);

  // reconcile_official_pdf: this year's declaration PDF against the values to type (./reconcile.ts).
  registerDeclarationCheckTool(server, years);

  // export_bundle: one ZIP of the tax-year folder, on this computer (./export.ts).
  registerExportTool(server, years);

  // The dashboard view (ui://) and dashboard_api, which only that view calls.
  registerDashboardView(server, years, dashboard);

  // final_check: what to fix before filling in the official form, and what is good to know.
  registerFinalCheckTool(server, years);

  server.registerPrompt(
    'start_geneva_tax_return',
    {
      title: 'Start my tax return',
      description: 'Begin or pick up your Swiss tax return with Taxpresso.',
    },
    () => ({
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text: `I want to work on my tax return for ${years.year} with Taxpresso. Check where I am and tell me the next step.`,
          },
        },
      ],
    }),
  );

  return server;
}
