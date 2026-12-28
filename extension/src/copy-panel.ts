// The copy panel (SPEC.md 10.5) for the dashboard and for Claude: the values to type into the
// official declaration, in the form's order. Items come from the ledger (values read from
// documents and answers, through @taxpresso/filing-ge's routes); the rubrics the tax engine
// computes (flat deductions, two-earner, insurance limits, family and wealth deductions, net and
// taxable income) come from the engine and take over rubric by rubric (mergeItems). Derived on every read; only the "Entered"
// ticks are stored, in entered.json in the vault, never in the ledger.
import type { FactStatus, Owner } from '@taxpresso/ledger';
import {
  annexBItems,
  annexDItems,
  buildCopyPanel,
  COMMUNE_CODES_2025,
  ENGINE_RUBRICS_2026,
  enteredValue,
  filing as genevaFiling,
  itemsFromLedger,
  mergeItems,
  selfEmployed3a,
  type CopyPanel,
  type CopyRow,
  type FormColumn,
  type FormItem,
} from '@taxpresso/filing-ge';
import type { Line } from '@taxpresso/rules-ch';
import type { CommuneSlug } from '@taxpresso/rules-ge';
import { CANTONS, ownSoftware } from './cantons.js';
import { hasFigures } from './estimate.js';
import { holdings } from './holdings.js';
import { say, type UiLang as Lang } from './lang.js';
import { WorkspaceError, type Workspace } from './workspace.js';

/** Rubrics the engine computes, by the column they fill (@taxpresso/filing-ge, cited there). */
const ENGINE_RUBRICS = {
  icc: new Set<string>(ENGINE_RUBRICS_2026.icc),
  ifd: new Set<string>(ENGINE_RUBRICS_2026.ifd),
  info: new Set<string>(ENGINE_RUBRICS_2026.info),
};

/** The engine's values for the rubrics it computes (SPEC.md section 7), as form items. */
export function engineItems(ws: Workspace): FormItem[] {
  const r = ws.taxEstimate(ws.knownEstimate()).result;
  // No income and no wealth: the engine's lines would be computed from nothing.
  if (!r || !hasFigures(ws)) return [];
  const status = (l: Line): FactStatus =>
    l.needsOk ? 'extracted' : l.estimates?.length || l.incomplete ? 'estimate' : 'computed';
  const out: FormItem[] = [];
  // Deductions are negative in the engine and typed as positive amounts; a total keeps its sign.
  const add = (
    code: string,
    person: Owner,
    l: Line,
    column?: FormColumn,
    amount = l.amount,
    signed = false,
    extra: Pick<FormItem, 'gloss' | 'noCheck'> = {},
  ) =>
    out.push({
      code,
      person,
      ...(column ? { column } : {}),
      amount: signed ? amount : Math.abs(amount),
      status: status(l),
      source: { ...(l.facts ? { facts: l.facts } : {}), rule: l.sources.join('; ') },
      ...extra,
    });
  const icc = r.icc;
  const ifd = r.ifd;
  // A year of arrival or departure: 95.00 is the net income for the rate, a full year's (the form's
  // "le cas échéant, revenu net pour le taux"), 97.00 the part not taxed here, 99.00 the period's.
  // How the form computes those two for part of a year isn't documented: never compared with the
  // official PDF (noCheck).
  const part = r.partYear;
  const rateGloss = {
    gloss: {
      en: 'Net income for the rate: your income converted to a full year (revenu net pour le taux)',
      fr: 'Revenu net pour le taux\u00a0: votre revenu converti sur une année entière',
      de: 'Reineinkommen für den Satz: dein Einkommen auf ein ganzes Jahr umgerechnet (revenu net pour le taux)',
      it: 'Reddito netto per l’aliquota: il tuo reddito convertito su un anno intero (revenu net pour le taux)',
    },
    noCheck: true,
  };
  const notTaxedGloss = {
    gloss: {
      en: 'The part of a full year’s income not taxed here: the time you didn’t live in Switzerland',
      fr: 'La part du revenu annuel non imposable ici\u00a0: la période où vous ne viviez pas en Suisse',
      de: 'Der Teil des Einkommens eines ganzen Jahres, der hier nicht besteuert wird: die Zeit, in der du nicht in der Schweiz gelebt hast',
      it: 'La parte del reddito di un anno intero non tassata qui: il periodo in cui non hai abitato in Svizzera',
    },
    noCheck: true,
  };
  for (const i of icc?.items ?? [])
    if (ENGINE_RUBRICS.icc.has(i.code)) add(i.code, i.person, i, 'icc');
  for (const i of ifd?.items ?? [])
    if (ENGINE_RUBRICS.ifd.has(i.code)) add(i.code, i.person, i, 'ifd');
  if (icc) {
    const life = icc.items.find((i) => i.code === '52.15');
    if (life) add('52.15', 'household', life);
    const insurance = icc.items.filter((i) => i.code === '52.15' || i.code === '52.21');
    if (insurance.length) {
      add(
        '52.00',
        'household',
        insurance[0]!,
        'icc',
        insurance.reduce((s, i) => s + i.amount, 0),
      );
    }
    if (part?.icc) {
      add('95.00', 'household', part.icc.rateTotal, 'icc', undefined, true, rateGloss);
      add('97.00', 'household', part.icc.notTaxed, 'icc', undefined, false, notTaxedGloss);
    } else {
      add('95.00', 'household', icc.totalIncome, 'icc', icc.totalIncome.amount, true);
    }
    // With a property abroad, the share of the income not taxed in Geneva (97.00).
    if (icc.exemptIncome) add('97.00', 'household', icc.exemptIncome, 'icc');
    add('99.00', 'household', icc.taxableIncome, 'icc', icc.taxableIncome.amount, true);
    // The wealth page only when there is wealth to declare.
    if (icc.wealth.grossWealth.amount > 0) {
      add('51.50', 'household', icc.wealth.socialDeduction, 'wealth');
      add(
        '95.00',
        'household',
        icc.wealth.rateWealth ?? icc.wealth.taxableWealth,
        'wealth',
        undefined,
        true,
      );
      if (icc.wealth.exemptWealth) add('97.00', 'household', icc.wealth.exemptWealth, 'wealth');
      add('99.00', 'household', icc.wealth.taxableWealth, 'wealth', undefined, true);
    }
  }
  if (ifd) {
    const insurance = ifd.items.find((i) => i.code === '52.00');
    if (insurance) add('52.00', 'household', insurance, 'ifd');
    if (part?.ifd) {
      add('95.00', 'household', part.ifd.rateTotal, 'ifd', undefined, true, rateGloss);
      add('97.00', 'household', part.ifd.notTaxed, 'ifd', undefined, false, notTaxedGloss);
    } else {
      add('95.00', 'household', ifd.totalIncome, 'ifd', ifd.totalIncome.amount, true);
    }
    if (ifd.exemptIncome) add('97.00', 'household', ifd.exemptIncome, 'ifd');
    add('99.00', 'household', ifd.taxableIncome, 'ifd', ifd.taxableIncome.amount, true);
  }
  // The lump sums from the 2nd pillar and pillar 3a counted for the year (98.12, one amount for
  // the household: the spouses' add up in its box).
  for (const i of r.capital?.items ?? [])
    if (ENGINE_RUBRICS.info.has(i.code)) add(i.code, i.person, i, 'amount');
  // Annexe B, one sheet per self-employed person (@taxpresso/filing-ge, annex-b.ts).
  if (r.business?.length) {
    const commune = ws.snapshot().answers.get('profile.commune|household');
    out.push(
      ...annexBItems({
        sheets: r.business,
        facts: ws.countedFacts(),
        ...(typeof commune === 'string' ? { commune: commune as CommuneSlug } : {}),
        status,
      }),
    );
  }
  // A property abroad or in Geneva: annexe D, their totals, and a loan abroad in another currency
  // on E1 55.20 (@taxpresso/filing-ge, annex-d.ts). A Geneva property's line gives the commune's
  // code (Code lieu: the commune where the household lives) and the parcel read on the avis de
  // taxation immobilier.
  if (r.abroad || r.property) {
    const commune = ws.snapshot().answers.get('profile.commune|household');
    const code =
      typeof commune === 'string' ? COMMUNE_CODES_2025[commune as CommuneSlug] : undefined;
    const parcel = r.property
      ? ws.countedFacts().find((f) => f.key === 'property.parcel' && typeof f.value === 'string')
      : undefined;
    out.push(
      ...annexDItems({
        ...(r.abroad ? { abroad: r.abroad } : {}),
        ...(r.property ? { property: r.property } : {}),
        ...(r.property && code ? { communeCode: code } : {}),
        ...(parcel ? { parcel: parcel.value as string } : {}),
        debts: holdings(ws).other,
        status,
      }),
    );
  }
  return out;
}

/** The people whose pillar 3a the engine puts on annexe B (32.40): self-employed without a salary. */
function on32_40(ws: Workspace): Set<'p1' | 'p2'> {
  const r = ws.taxEstimate(ws.knownEstimate()).result;
  const people = [...(r?.icc?.items ?? []), ...(r?.ifd?.items ?? [])]
    .filter((i) => i.code === '32.40')
    .map((i) => i.person);
  return new Set(people.filter((p): p is 'p1' | 'p2' => p === 'p1' || p === 'p2'));
}

export type CopyPanelRowView = Omit<CopyRow, 'documents'> & {
  documents: { id: string; filename: string }[];
};

export interface CopyPanelView extends Omit<CopyPanel, 'sections'> {
  sections: (Omit<CopyPanel['sections'][number], 'groups'> & {
    groups: (Omit<CopyPanel['sections'][number]['groups'][number], 'rows'> & {
      rows: CopyPanelRowView[];
    })[];
  })[];
  couple: boolean;
  /** Values read from documents that can't be placed yet, and why (the user says what they are). */
  waiting: { label: string; filename?: string }[];
}

/** The documents each value was read from, through the facts behind it. */
function withDocuments(ws: Workspace, items: FormItem[]): FormItem[] {
  const docOf = new Map(ws.countedFacts().map((f) => [f.id, f.source.docId]));
  return items.map((i) => {
    const documents = [
      ...new Set((i.source?.facts ?? []).map((id) => docOf.get(id)).filter((d) => d !== undefined)),
    ];
    return documents.length ? { ...i, source: { ...i.source, documents } } : i;
  });
}

function panel(ws: Workspace, lang: Lang): { panel: CopyPanel; waiting: CopyPanelView['waiting'] } {
  // A canton Taxpresso covers, but not for this year: no form, nothing to type (fail closed).
  if (ws.canton().notOffered) {
    const empty: CopyPanel = {
      taxYear: ws.taxYear,
      formYear: ws.taxYear,
      provisional: false,
      sections: [],
      entered: 0,
      total: 0,
      pending: 0,
      unplaced: [],
    };
    return { panel: empty, waiting: [] };
  }
  // A canton whose filing package gives the values to type from its engine (Zurich's,
  // @taxpresso/filing-zh): every value from its result, on its form.
  const filing = ws.canton().canton?.filing;
  if (filing?.formValues) {
    const result = ws.knownEstimate().result;
    return {
      panel: buildCopyPanel({
        form: filing.formMap(ws.engine.taxYear),
        items: result ? withDocuments(ws, [...filing.formValues(result)]) : [],
        lang,
        entered: (id) => ws.formEntered(id),
        ...(filing.labels ? { labels: filing.labels } : {}),
      }),
      waiting: [],
    };
  }
  const people = ws.snapshot().people.filter((p): p is 'p1' | 'p2' => p === 'p1' || p === 'p2');
  const { items, unplaced } = itemsFromLedger({
    facts: ws.countedFacts(),
    documents: ws.activeDocuments(),
    people,
    taxYear: ws.engine.taxYear,
  });
  // The form of the year (@taxpresso/filing-ge, FORMS): none for another year (fail closed).
  const form = genevaFiling.formMap(ws.taxYear);
  const built = buildCopyPanel({
    form,
    items: mergeItems(engineItems(ws), selfEmployed3a(items, on32_40(ws))),
    lang,
    entered: (id) => ws.formEntered(id),
  });
  const names = new Map(ws.documents.map((d) => [d.id, d.filename]));
  const waiting = unplaced.map((u) => {
    const filename = u.docId ? names.get(u.docId) : undefined;
    const def = ws.keys[u.key];
    return { label: def ? say(def.label, lang) : u.key, ...(filename ? { filename } : {}) };
  });
  return { panel: built, waiting };
}

/** The copy panel for the dashboard, in the page's language. */
export function copyPanelView(ws: Workspace, lang: Lang): CopyPanelView {
  const { panel: p, waiting } = panel(ws, lang);
  const names = new Map(ws.documents.map((d) => [d.id, d.filename]));
  // The note on the previous year's form matters when the form is filled in, after the year ends.
  const { note, ...rest } = p;
  const filling = ws.yearOver();
  return {
    ...rest,
    ...(note !== undefined && filling ? { note } : {}),
    sections: p.sections.map((s) => ({
      ...s,
      groups: s.groups.map((g) => ({
        ...g,
        rows: g.rows.map((r) => ({
          ...r,
          documents: r.documents.map((id) => ({ id, filename: names.get(id) ?? id })),
        })),
      })),
    })),
    couple: ws.snapshot().people.length > 1,
    waiting,
  };
}

/** The user ticks (or unticks) a row as entered. Only a final value the user types can be ticked. */
export async function setRowEntered(ws: Workspace, rowId: string, entered: boolean): Promise<void> {
  await ws.ready();
  if (!entered) return ws.setFormEntered(rowId, undefined);
  const row = panel(ws, 'en')
    .panel.sections.flatMap((s) => s.groups.flatMap((g) => g.rows))
    .find((r) => r.id === rowId);
  if (!row) throw new WorkspaceError('This value is no longer there. Reload the dashboard.');
  if (!row.enterable) {
    throw new WorkspaceError(
      row.final
        ? 'The form works this one out: there is nothing to type.'
        : 'Confirm this value first: it still needs your OK or is an estimate.',
    );
  }
  return ws.setFormEntered(rowId, enteredValue(row));
}

// --- For Claude: concise text, section by section (C6) ----------------------------------------

const STATUS: Record<FactStatus, string> = {
  verified: 'Verified',
  extracted: 'Needs your OK',
  stated: 'Confirmed by you',
  estimate: 'Estimate',
  computed: 'Computed',
};

const chf = (centimes: number) => {
  const abs = Math.abs(centimes);
  return `CHF ${(centimes < 0 ? '-' : '') + String((abs - (abs % 100)) / 100).replace(/\B(?=(\d{3})+$)/g, "'")}.${String(abs % 100).padStart(2, '0')}`;
};

/** `unnumbered`: the form's lines have no numbers here, so the reference is only for mark_entered. */
function rowText(r: CopyRow, couple: boolean, unnumbered: boolean): string {
  const where = [
    r.part && (couple || r.part.id !== 'A') ? r.part.label : '',
    r.columns.map((c) => c.label).join(' + '),
  ]
    .filter(Boolean)
    .join(', ');
  const value =
    r.format === 'tick'
      ? 'tick the box'
      : r.copy !== undefined
        ? `${r.copy}${r.rounded && r.centimes !== undefined ? ` (from ${chf(r.centimes)}, rounded to the franc)` : ''}`
        : '';
  const fields = r.fields.map((f) => `${f.label}: ${f.value}`).join('; ');
  const state =
    r.role === 'total' || r.role === 'report' || r.role === 'computed'
      ? 'the form works this out: check it shows this'
      : !r.final
        ? `${STATUS[r.status]}: not final, the user resolves it before typing it`
        : `${STATUS[r.status]}${r.entered ? ', entered' : ''}`;
  const said = `${r.label} (${r.gloss})${where ? ` [${where}]` : ''}: ${value}${fields ? `; ${fields}` : ''}. ${state}.`;
  return unnumbered ? `- ${said} (ref ${r.ref})` : `- ${r.ref} ${said}`;
}

export interface FormValuesResult {
  text: string;
  structured: {
    provisional: boolean;
    entered: number;
    total: number;
    pending: number;
    sections: { page: string; title: string; entered: number; total: number; pending: number }[];
    rows?: {
      ref: string;
      label: string;
      copy?: string;
      status: string;
      final: boolean;
      role: string;
      entered: boolean;
    }[];
  };
}

/** The panel for get_form_values: sections with progress, or one section's values. */
export function formValues(ws: Workspace, section?: string): FormValuesResult {
  const notOffered = ws.canton().notOffered;
  if (notOffered) {
    throw new WorkspaceError(
      `Taxpresso can't prepare a ${ws.taxYear} return in ${notOffered.name.en} yet, so there is nothing to type. Suggest ${notOffered.software}, ${ownSoftware(notOffered)}.`,
    );
  }
  const { panel: p, waiting } = panel(ws, 'en');
  const couple = ws.snapshot().people.length > 1;
  // Before the canton is known, Geneva's form (the defaults).
  const { words, unnumbered = false } = (ws.canton().canton ?? CANTONS.GE).filing;
  const sections = p.sections.map((s) => ({
    page: s.page,
    title: s.title,
    entered: s.entered,
    total: s.total,
    pending: s.pending,
  }));
  const head = [
    `Values to type into the official declaration, in the form's order (dashboard: "Fill in your declaration"). Amounts in whole francs, no separators, as the form asks${words.amounts}.${p.provisional ? ` ${p.note ?? ''}` : ''}`,
    `Entered: ${p.entered} of ${p.total}${p.pending ? `; ${p.pending} not final yet (need the user's OK or are estimates)` : ''}.`,
  ];
  if (waiting.length) {
    head.push(
      `Waiting for what they are: ${waiting.map((w) => `${w.label}${w.filename ? ` (${w.filename})` : ''}`).join('; ')}.`,
    );
  }
  // The canton's form and software: said once the canton is known (Geneva's form is the default).
  if (words.guide && ws.canton().canton) head.push(words.guide);
  if (couple) head.push(words.persons);
  const structured: FormValuesResult['structured'] = {
    provisional: p.provisional,
    entered: p.entered,
    total: p.total,
    pending: p.pending,
    sections,
  };
  if (!section) {
    const lines = p.sections.length
      ? p.sections.map(
          (s) =>
            `- ${s.page} ${s.title} (${s.gloss}): ${s.entered} of ${s.total} entered${s.pending ? `, ${s.pending} not final` : ''}`,
        )
      : [
          'Nothing to type yet: values come from the documents the user confirmed and their answers.',
        ];
    // How Claude walks the user through it, once, with the list of sections.
    const walk = p.sections.length
      ? [
          `Go through final_check with the user first. Then walk them through one section at a time, in the form's order: each value with its ${unnumbered ? 'official term exactly as given here (a ref is only for mark_entered, never said to the user)' : 'code and official label exactly as given here'}. When they say they typed values, tick them with mark_entered.${(ws.canton().canton ?? CANTONS.GE).filing.checksPdf ? ' Before they transmit, they add the PDF of their declaration and you check it with reconcile_official_pdf.' : ''}`,
        ]
      : [];
    return {
      text: [
        ...head,
        'Sections:',
        ...lines,
        `Call again with section (e.g. "${words.example}") for its values.`,
        ...walk,
      ].join('\n'),
      structured,
    };
  }
  const s = p.sections.find((x) => x.page.toLowerCase() === section.trim().toLowerCase());
  if (!s) {
    throw new WorkspaceError(
      `Nothing to type on ${section}. Sections with values: ${p.sections.map((x) => x.page).join(', ') || 'none yet'}.`,
    );
  }
  const rows = s.groups.flatMap((g) => g.rows);
  structured.rows = rows.map((r) => ({
    ref: r.ref,
    label: r.label,
    ...(r.copy !== undefined ? { copy: r.copy } : {}),
    status: r.status,
    final: r.final,
    role: r.role,
    entered: r.entered,
  }));
  const lines = [
    `${s.page} ${s.title} (${s.gloss}): ${s.entered} of ${s.total} entered.`,
    ...s.groups.flatMap((g) => [
      `${g.title} (${g.gloss})`,
      ...g.rows.map((r) => rowText(r, couple, unnumbered)),
    ]),
  ];
  return { text: [...head.slice(0, 1), ...lines].join('\n'), structured };
}
