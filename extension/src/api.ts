// The dashboard's API (/api/*). Same state and same rules as the MCP tools: answering here or in
// the chat with Claude is the same thing (SPEC.md section 6).
import path from 'node:path';
import { DOCUMENT_KINDS, LedgerError, VaultError } from '@taxpresso/ledger';
import { NBSP, QuestionnaireError } from '@taxpresso/questionnaire';
import { displayPath, isUiLanguage } from './config.js';
import { say, type UiLang as Lang } from './lang.js';
import * as z from 'zod/v4';
import { copyPanelView, setRowEntered } from './copy-panel.js';
import type { ApiRequest, ApiResponse } from './dashboard.js';
import { documentCards, documentChecks, assessmentCards } from './document-views.js';
import { BARCODE_PENDING, isBarcodeDocument } from './barcode.js';
import { estimateView } from './estimate.js';
import { ExtractionError } from './extraction.js';
import { documentPerson, holdingsView, saveHolding } from './holdings.js';
import { ownsPropertyAbroad } from './abroad.js';
import { ABROAD_KINDS, KIND_LABELS, PROPERTY_KINDS } from './kinds.js';
import { ownsProperty } from './property.js';
import { reviewOf } from './last-year-review.js';
import {
  decide,
  DecisionInput,
  PLANNING_FIELDS,
  PlanningInput,
  pillar3aView,
  planningView,
  yearOverView,
} from './planning.js';
import type { Slot } from '@taxpresso/questionnaire';
import { exportFolder, exportView } from './export.js';
import { declarationCheckReady, declarationCheckView } from './reconcile.js';
import { finalCheckView } from './final-check.js';
import { WorkspaceError, type PlanKey, type Workspace } from './workspace.js';
import { CANTONS, readsBusiness } from './cantons.js';
import { returnDue } from './return-due.js';
import { TaxYears } from './years.js';
import { citations, journey, pageOf } from './journey.js';
import { documentStatus, pagesState, ROUGH_INCOME } from './pages.js';
import { type FolderOpener, VIEWABLE } from './open-folder.js';

const Answer = z.object({
  id: z.string().max(80),
  value: z.union([
    z.string().max(200),
    z.number(),
    z.boolean(),
    z.array(z.string().max(80)).max(20),
  ]),
});
const Id = z.object({ id: z.string().max(80) });
const Year = z.object({ year: z.number().int().min(2000).max(2100) });

/** The page showed another year than the open one: in the page's language. */
function yearChanged(shown: number, open: number, lang: Lang): string {
  return {
    en: `This page showed ${shown}, but ${open} is open now (it was changed in the chat). Here is ${open}: check, then try again.`,
    fr: `Cette page montrait ${shown}, mais ${open} est ouverte maintenant (changée dans le chat). Voici ${open}${NBSP}: vérifiez, puis réessayez.`,
    de: `Diese Seite zeigte ${shown}, aber jetzt ist ${open} offen (im Chat gewechselt). Hier ist ${open}: Prüf es und versuch es nochmals.`,
    it: `Questa pagina mostrava il ${shown}, ma ora è aperto il ${open} (cambiato nella chat). Ecco il ${open}: controlla, poi riprova.`,
  }[lang];
}
export const PLAN_FIELD = {
  gross: 'plan.gross_salary',
  net: 'plan.net_salary',
  pensionFund: 'plan.has_pension_fund',
  paid: 'plan.pillar3a_paid',
  // The basics card's rough income besides a salary, one field per kind (./pages.ts, ROUGH_INCOME).
  benefits: 'plan.replacement_income',
  pension: 'plan.pension_income',
  business: 'plan.business_profit',
} as const satisfies Record<string, PlanKey> &
  Record<(typeof ROUGH_INCOME)[number]['field'], PlanKey>;
const Plan = z.object({
  person: z.enum(['p1', 'p2']),
  field: z.enum(Object.keys(PLAN_FIELD) as [keyof typeof PLAN_FIELD]),
  value: z.union([z.number().min(0).max(10_000_000), z.boolean()]),
});

/** Where to open a folder by hand, on the systems whose file manager has a name everyone knows. */
const FILE_MANAGER_IN: Partial<Record<NodeJS.Platform, Record<Lang, string>>> = {
  darwin: { en: ' in Finder', fr: ' dans le Finder', de: ' im Finder', it: ' nel Finder' },
  win32: {
    en: ' in File Explorer',
    fr: ' dans l’Explorateur de fichiers',
    de: ' im Datei-Explorer',
    it: ' in Esplora file',
  },
};

/** A document "See the document" won't or couldn't open: where it is, to open it by hand. */
export function documentNotOpened(file: string, lang: Lang, viewable: boolean): string {
  const where = displayPath(file);
  return viewable
    ? {
        en: `Taxpresso couldn’t open this document. Open it yourself: ${where}`,
        fr: `Taxpresso n’a pas pu ouvrir ce document. Ouvrez-le vous-même${NBSP}: ${where}`,
        de: `Taxpresso konnte dieses Dokument nicht öffnen. Öffne es selbst: ${where}`,
        it: `Taxpresso non è riuscito ad aprire questo documento. Aprilo tu: ${where}`,
      }[lang]
    : {
        en: `Taxpresso opens only PDFs and pictures. This one is in your folder: ${where}`,
        fr: `Taxpresso n’ouvre que les PDF et les images. Celui-ci est dans votre dossier${NBSP}: ${where}`,
        de: `Taxpresso öffnet nur PDFs und Bilder. Dieses liegt in deinem Ordner: ${where}`,
        it: `Taxpresso apre solo PDF e immagini. Questo è nella tua cartella: ${where}`,
      }[lang];
}

/** The folder couldn't be opened: where it is, to open it by hand, in the page's language. */
export function folderNotOpened(dir: string, lang: Lang, platform = process.platform): string {
  const where = displayPath(dir);
  const app = FILE_MANAGER_IN[platform]?.[lang] ?? '';
  return {
    en: `Taxpresso couldn’t open your folder. Open it yourself${app}: ${where}`,
    fr: `Taxpresso n’a pas pu ouvrir votre dossier. Ouvrez-le vous-même${app}${NBSP}: ${where}`,
    de: `Taxpresso konnte deinen Ordner nicht öffnen. Öffne ihn selbst${app}: ${where}`,
    it: `Taxpresso non è riuscito ad aprire la tua cartella. Aprila tu${app}: ${where}`,
  }[lang];
}

export interface ApiOptions {
  /**
   * Opens a folder in the system's file manager (./open-folder.ts): POST /folder/open. Given only
   * by the extension's entry point; tests give a stub, so no window ever opens.
   */
  openFolder?: FolderOpener;
}
const Waive = z.object({ id: z.string().max(80), waived: z.boolean().default(true) });
const Kind = z.object({
  id: z.string().max(80),
  kind: z.enum(DOCUMENT_KINDS),
  person: z.enum(['p1', 'p2', 'household']).optional(),
});
const FactEdit = z.object({
  id: z.string().max(80),
  value: z.union([z.string().max(60), z.boolean()]),
});
const Entered = z.object({ id: z.string().max(80), entered: z.boolean() });
const RowEntered = z.object({ id: z.string().max(240), entered: z.boolean() });
const Replace = z.object({ id: z.string().max(80), by: z.string().max(80) });
const Resolve = z.object({ id: z.string().max(120), note: z.string().max(500) });
// "Your securities and accounts" (./holdings.ts): an official value, or whose a line is.
const Official = z.object({
  id: z.string().max(64),
  value: z.string().max(40),
  from: z.string().max(200),
});
const LineOwnerChange = z.object({
  id: z.string().max(80),
  origin: z.enum(['broker_export', 'document', 'you']),
  owner: z.enum(['p1', 'p2', 'joint', 'children']),
});
/** "Something else" last in the list of kinds. */
const KIND_ORDER = [...DOCUMENT_KINDS.filter((k) => k !== 'other'), 'other' as const];
/** The documents of a business, where the canton's rules read one: self-employment, the simple case. */
const BUSINESS_KINDS: ReadonlySet<string> = new Set(['business_accounts', 'avs_contributions']);
/** Kinds only Geneva reads so far: a property abroad and one let in Geneva (SPEC.md section 1). */
const GENEVA_ONLY: ReadonlySet<string> = new Set([...ABROAD_KINDS, 'property_rent_statement']);

/** Where a question's suggestion comes from: last year's declaration, its year and page, or the
 * user's own answer for the year before (Workspace.suggestFrom). */
function suggestedFrom(ws: Workspace, slot: Slot) {
  const source = slot.suggestion?.source;
  if (source?.taxYear) return { suggestedFrom: { year: source.taxYear } };
  if (!source?.docId) return {};
  const doc = ws.documents.find((d) => d.id === source.docId);
  return {
    suggestedFrom: {
      ...(doc?.kind ? { kind: doc.kind } : {}),
      ...(doc?.taxYear ? { year: doc.taxYear } : {}),
      ...(source.page ? { page: source.page } : {}),
    },
  };
}

export function dashboardState(
  ws: Workspace,
  lang: Lang,
  csrf: string,
  years: TaxYears = TaxYears.of(ws),
) {
  const snap = ws.snapshot();
  const people = ws.engine.file.people;
  const who = (person: string) =>
    snap.people.length > 1 && (person === 'p1' || person === 'p2')
      ? say(people[person], lang)
      : undefined;
  const next = ws.next();
  const canton = ws.canton();
  // One next step and the stages, the same as get_status's (./journey.ts, docs/design/simple.md).
  const j = journey(ws);
  const saidAbove = new Set([
    ...(j.about.some((f) => f.id === 'source_tax') ? ['profile.taxed_at_source'] : []),
    ...(j.about.some((f) => f.id === 'tou_already') ? ['profile.tou'] : []),
  ]);
  const status = documentStatus(ws);
  // "Your assessment" compares this year's assessment; an earlier year's feeds the review.
  const otherYear = new Set(
    ws.documents
      .filter((d) => d.taxYear !== undefined && d.taxYear !== ws.taxYear)
      .map((d) => d.id),
  );
  const due = returnDue(ws);
  const page = {
    journey: {
      next: j.next,
      stage: j.stage,
      stages: j.stages,
      about: j.about,
      hasFigures: j.hasFigures,
      incomeGiven: j.incomeGiven,
      savings: j.savings,
      touChoice: j.touChoice,
      documentsIn: j.documentsIn,
      ...(j.atSource ? { atSource: j.atSource } : {}),
      // Before 31 December of the year, its documents mostly don't exist yet.
      yearEnded: ws.yearOver(),
    },
    // The three pages (docs/design/three-pages.md, section 4): the page the next step belongs to,
    // how sure the tax is, the questions by where they are asked, and the rough income per person.
    page: pageOf(j.next),
    ...pagesState(ws, j, lang),
    version: ws.config.version,
    taxYear: ws.taxYear,
    // The year switch: every year Taxpresso prepares, with its cantons (./years.ts).
    years: years.list().map((y) => ({
      year: y.year,
      open: y.year === ws.taxYear,
      over: y.over,
      cantons: y.cantons.map((c) => ({ code: c, name: say(CANTONS[c].name, lang) })),
    })),
    // A year that is over: what replaces the plans before 31 December (./planning.ts).
    yearOver: yearOverView(ws) ?? null,
    // When the return is due, said on "File".
    ...(due ? { filingDeadline: say(due.text, lang) } : {}),
    // The canton of the return (./cantons.ts): null until the user says where they lived.
    canton: canton.canton
      ? {
          code: canton.canton.code,
          name: say(canton.canton.name, lang),
          from: canton.from,
          because: canton.because.map((b) => say(b, lang)),
        }
      : null,
    lang,
    csrf,
    vault: ws.vaultInfo(),
    people: snap.people.map((p) => ({ id: p, label: say(people[p as 'p1' | 'p2'], lang) })),
    progress: {
      answered: snap.slots.filter((s) => s.value !== undefined).length,
      total: snap.slots.length,
    },
    question: next
      ? {
          ...ws.render(next, lang),
          skipped: ws.skipped.includes(next.id),
          ...suggestedFrom(ws, next),
        }
      : null,
    // The answers in short, without those a fact of "About you" just above already says: who is
    // taxed at source, and TOU already in place. They stay in "Edit answers".
    chips: ws.engine.chips(snap, lang, (s) => saidAbove.has(s.question.key)),
    answers: snap.slots
      .filter((s) => s.value !== undefined)
      .map((s) => ({
        id: s.id,
        question: ws.render(s, lang).text,
        answer: ws.engine.describe(s, lang),
        ...(who(s.person) ? { who: who(s.person) } : {}),
        // Taken from other answers (a return started before the canton question).
        ...(s.assumed ? { assumed: true } : {}),
      })),
    // Each with what it turned out to be, as Make it exact says it (./pages.ts).
    documents: ws.activeDocuments().map((d) => ({
      id: d.id,
      filename: d.filename,
      bytes: d.bytes,
      addedAt: d.addedAt,
      ...(d.kind ? { kind: d.kind, kindLabel: say(KIND_LABELS[d.kind], lang) } : {}),
      ...(d.kindSource ? { kindSource: d.kindSource } : {}),
      ...(d.person ? { person: d.person } : {}),
      // Read from its barcode; "pending" while whose it is isn't known (./barcode.ts).
      ...(isBarcodeDocument(d)
        ? { barcode: d.parse.method === BARCODE_PENDING ? 'pending' : 'read' }
        : {}),
      status: status(d),
    })),
    // A property's documents only for a household that has one (simple first).
    kinds: KIND_ORDER.filter(
      (k) =>
        (canton.canton?.code === 'GE' || !GENEVA_ONLY.has(k)) &&
        (!BUSINESS_KINDS.has(k) || readsBusiness(canton.canton)) &&
        (!ABROAD_KINDS.has(k) || ownsPropertyAbroad(ws)) &&
        (!PROPERTY_KINDS.has(k) || ownsProperty(ws)),
    ).map((k) => ({ value: k, label: say(KIND_LABELS[k], lang) })),
    // Values read from documents, the "Check this" items and the assessment (SPEC.md 5.5, 5.8,
    // 10.5 second view, 10.8): ./document-views.ts.
    cards: documentCards(ws, lang),
    replaced: ws.documents
      .filter((d) => d.replacedBy)
      .map((d) => ({ id: d.id, filename: d.filename, by: d.replacedBy! })),
    checks: documentChecks(ws, lang),
    assessments: assessmentCards(ws, lang).filter((a) => !otherYear.has(a.docId)),
    // The values to type into the official declaration, in the form's order (SPEC.md 10.5).
    copyPanel: copyPanelView(ws, lang),
    // "Check before you transmit": this year's declaration PDF against them (SPEC.md 10.4).
    declarationCheck: declarationCheckView(ws, lang),
    // "A copy of your folder": the ZIP made last, if any (./export.ts).
    folderExport: exportView(ws),
    // "Final check" before filling in the official form (SPEC.md 10.0, ./final-check.ts).
    finalCheck: finalCheckView(ws, lang),
    toConfirm: ws.toConfirm().length,
    requirements: ws.requirements().map((r) => ({
      id: r.id,
      label: say(r.label, lang),
      reason: say(r.reason, lang),
      ...(r.explain ? { explain: say(r.explain, lang) } : {}),
      ...(r.learnMore
        ? { learnMore: { url: r.learnMore.url, label: say(r.learnMore.label, lang) } }
        : {}),
      group: r.id.split(':')[0] ?? r.id,
      status: r.status,
      have: r.have,
      need: 'count' in r.expects ? r.expects.count : 1,
      kind: 'kinds' in r.expects ? r.expects.kinds[0] : undefined,
      person: r.person,
      optional: r.optional === true,
      ...(who(r.person) ? { who: who(r.person) } : {}),
    })),
    // The plans before 31 December: none for a year that is over (yearOver says whose they are).
    plan: ws.yearOver()
      ? null
      : {
          // The figures the plan runs on: this year's documents where they exist, else the user's.
          inputs: ws.planHousehold().h.people.map((p) => ({
            person: p.person,
            gross: p.grossCentimes ?? null,
            net: p.netCentimes ?? null,
            hasPensionFund: p.hasPensionFund,
            ...(p.noFundAssumed ? { noFundAssumed: true } : {}),
            paid: p.paidCentimes,
            /** What was paid comes from this year's 3a attestations: shown, not typed. */
            paidFromDocuments: ws.planHousehold().paidFromDocuments.includes(p.person),
          })),
          result: pillar3aView(ws),
        },
    // Pension fund buy-in, 3a catch-up and TOU (SPEC.md section 8, groups B and C): ./planning.ts.
    // After 31 December only while TOU is still open, without a saving nobody can get anymore.
    planning: planningView(ws),
    notSupported: ws.notSupported().map((n) => say(n.what, lang)),
    securities: ws.securities(lang) ?? null,
    // The tax from the rules engine (./estimate.ts).
    estimate: estimateView(ws, lang),
    holdings: holdingsView(ws, lang) ?? null,
    // Last year's declaration: main figures to compare, never filed (SPEC.md 5.4).
    lastYear: ws.lastYear(lang) ?? null,
    // Last year's return, reviewed (./last-year-review.ts): read-only, never this year's tax.
    review: reviewOf(ws),
    notSupportedMessage: ws.engine.notSupportedMessage(lang),
    activity: ws.activity().map((a) => {
      if (a.what === 'answer' && a.detail) {
        const slot = snap.slots.find((s) => s.id === a.detail);
        if (!slot) return { ...a, detail: '' };
        const def = ws.keys[slot.question.key];
        const label = def ? say(def.label, lang) : undefined;
        const answer = ws.engine.describe(slot, lang);
        return {
          ...a,
          detail: label ? `${label}${lang === 'fr' ? `${NBSP}: ` : ': '}${answer}` : answer,
        };
      }
      if (a.what === 'kind' && a.detail && a.detail in KIND_LABELS) {
        return { ...a, detail: say(KIND_LABELS[a.detail as keyof typeof KIND_LABELS], lang) };
      }
      return a;
    }),
  };
  // What the plans, the review and the assessment cite, by title: ui/src/dashboard/Sources.tsx.
  const { plan, planning, review, assessments } = page;
  return { ...page, cited: citations(ws, { plan, planning, review, assessments }) };
}

export type DashboardState = ReturnType<typeof dashboardState>;

const parse = <T>(schema: z.ZodType<T>, body: Buffer): T => {
  try {
    return schema.parse(JSON.parse(body.toString('utf8') || '{}'));
  } catch {
    throw new WorkspaceError('The request is not valid.');
  }
};

export function createApi(
  given: Workspace | TaxYears,
  options: ApiOptions = {},
): (req: ApiRequest) => Promise<ApiResponse> {
  const years = TaxYears.of(given);
  return async (req) => {
    // The open year's workspace, taken once for the whole request (./years.ts).
    let ws = years.current;
    const asked = req.query.get('lang');
    // The page's own choice, then the one made at install, then the app's or browser's language.
    const preferred = ws.config.languageChosen ? null : req.query.get('prefer');
    const lang: Lang =
      [asked, preferred].find((l): l is Lang => isUiLanguage(l)) ?? ws.config.uiLanguage;
    const state = () => ({ status: 200, body: dashboardState(ws, lang, req.csrf, years) });
    try {
      // A change made on a page that still shows another year (the user switched in the chat
      // meanwhile) would land in the wrong year: refused, and the page shows the open year.
      const shown = req.query.get('year');
      if (
        req.method === 'POST' &&
        req.path !== '/year' &&
        shown !== null &&
        shown !== String(ws.taxYear)
      ) {
        return { status: 409, body: { error: yearChanged(Number(shown), ws.taxYear, lang) } };
      }
      if (req.method === 'POST' && req.path === '/year') {
        const { year } = parse(Year, req.body);
        ws = await years.open(year, 'dashboard');
      }
      await ws.ready();
      await declarationCheckReady(ws); // reads this year's declaration PDF once, never throws
      if (req.method === 'GET') {
        if (req.path === '/state') return state();
        if (req.path === '/question') {
          const slot = ws.snapshot().slots.find((s) => s.id === req.query.get('id'));
          if (!slot) return { status: 404, body: { error: 'This question doesn’t apply now.' } };
          return { status: 200, body: ws.render(slot, lang) };
        }
        return { status: 404, body: { error: 'Not found.' } };
      }
      switch (req.path) {
        case '/answer': {
          const { id, value } = parse(Answer, req.body);
          await ws.answer(id, value, 'dashboard');
          return state();
        }
        case '/skip':
          await ws.skip(parse(Id, req.body).id);
          return state();
        case '/waive': {
          const { id, waived } = parse(Waive, req.body);
          await ws.waive(id, waived);
          return state();
        }
        case '/plan': {
          const { person, field, value } = parse(Plan, req.body);
          await ws.setPlan(person, PLAN_FIELD[field], value, 'dashboard');
          return state();
        }
        case '/planning': {
          const { person, field, value } = parse(PlanningInput, req.body);
          await ws.setPlan(person, PLANNING_FIELDS[field], value, 'dashboard');
          return state();
        }
        case '/decide':
          await decide(ws, parse(DecisionInput, req.body), 'dashboard');
          return state();
        case '/scan':
          await ws.scan('you');
          return state();
        case '/folder/open': {
          // "Open my Taxpresso folder": the open year's folder, made if it isn't there yet, in
          // Finder, Explorer or the desktop's file manager. Nothing else is run.
          await ws.ensureFolder();
          try {
            if (!options.openFolder) throw new Error('No file manager here.');
            await options.openFolder(ws.vault.dir);
          } catch {
            return { status: 400, body: { error: folderNotOpened(ws.vault.dir, lang) } };
          }
          return state();
        }
        case '/documents': {
          const raw = req.headers['x-filename'];
          const name =
            decodeURIComponent(Array.isArray(raw) ? (raw[0] ?? '') : (raw ?? '')) || 'document';
          const { document } = await ws.addDocument(req.body, name, 'dashboard');
          // Uploaded to replace another document (a "Check this" item or a card).
          const replace = req.query.get('replace');
          if (replace && replace !== document.id) await ws.replaceDocument(replace, document.id);
          // Uploaded from a "still missing" row: the user already said what it is.
          const kind = Kind.shape.kind.safeParse(req.query.get('kind'));
          const person = Kind.shape.person.safeParse(req.query.get('person') ?? undefined);
          if (kind.success && !document.kind) {
            await ws.setDocumentKind(
              document.id,
              kind.data,
              person.success ? person.data : undefined,
            );
          }
          return state();
        }
        case '/documents/kind': {
          const { id, kind, person } = parse(Kind, req.body);
          await ws.setDocumentKind(id, kind, person);
          return state();
        }
        case '/documents/confirm':
          await ws.confirmDocument(parse(Id, req.body).id, 'dashboard');
          return state();
        case '/documents/open': {
          // "See the document": the file itself in the computer's viewer, to compare the values
          // read from it. Only a document of this year's folder, only a PDF or a picture.
          const { id } = parse(Id, req.body);
          const doc = ws.activeDocuments().find((d) => d.id === id);
          if (!doc) return { status: 400, body: { error: 'This document isn’t in your folder.' } };
          const file = path.resolve(ws.vault.dir, doc.path);
          const inside = !path.relative(ws.vault.dir, file).startsWith('..');
          const viewable = inside && VIEWABLE.has(path.extname(file).toLowerCase());
          try {
            if (!viewable) throw new Error('Not a PDF or a picture.');
            if (!options.openFolder) throw new Error('No viewer here.');
            await options.openFolder(file);
          } catch {
            return { status: 400, body: { error: documentNotOpened(file, lang, viewable) } };
          }
          return state();
        }
        case '/documents/replace': {
          const { id, by } = parse(Replace, req.body);
          await ws.replaceDocument(id, by);
          return state();
        }
        case '/facts/confirm':
          await ws.confirmFact(parse(Id, req.body).id, 'dashboard');
          return state();
        case '/facts/edit': {
          const { id, value } = parse(FactEdit, req.body);
          await ws.editFact(id, value, 'dashboard');
          return state();
        }
        case '/facts/entered': {
          const { id, entered } = parse(Entered, req.body);
          await ws.setEntered(id, entered);
          return state();
        }
        case '/form/entered': {
          const { id, entered } = parse(RowEntered, req.body);
          await setRowEntered(ws, id, entered);
          return state();
        }
        case '/holdings/official': {
          const { id, value, from } = parse(Official, req.body);
          await saveHolding(ws, { security: id, officialValue: value, from }, 'dashboard');
          return state();
        }
        case '/holdings/owner': {
          const { id, origin, owner } = parse(LineOwnerChange, req.body);
          if (origin === 'document') {
            // Lines read from a document belong to whoever the document is for.
            const doc = ws.activeDocuments().find((d) => d.id === id);
            const person = documentPerson(owner);
            if (!doc?.kind || !person) throw new WorkspaceError('This line can’t take that owner.');
            await ws.setDocumentKind(doc.id, doc.kind, person);
          } else {
            await saveHolding(
              ws,
              origin === 'you' ? { item: id, owner } : { security: id, owner },
              'dashboard',
            );
          }
          return state();
        }
        case '/export':
          await exportFolder(ws);
          return state();
        case '/checks/resolve': {
          const { id, note } = parse(Resolve, req.body);
          await ws.resolveCheck(id, note, 'dashboard');
          return state();
        }
        case '/year':
          // Opened above, before reading the year's folder: its state.
          return state();
        default:
          return { status: 404, body: { error: 'Not found.' } };
      }
    } catch (err) {
      if (
        err instanceof WorkspaceError ||
        err instanceof ExtractionError ||
        err instanceof QuestionnaireError ||
        err instanceof VaultError ||
        err instanceof LedgerError ||
        err instanceof URIError
      ) {
        return { status: 400, body: { error: err.message } };
      }
      throw err;
    }
  };
}
