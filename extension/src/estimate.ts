// The tax estimate, for Claude (compute_tax) and for the dashboard ("Your estimate"), for any
// canton. Every figure comes from the canton's rules engine (packages/rules-<c>, with the federal
// tax and the shared shapes of @taxpresso/rules-ch, SPEC.md section 7); the canton's words and
// lines come from its result view (rules-ch, view.ts: rules-ge's, rules-zh's... `view`). Nothing is
// computed here and nothing here is a canton's own. Concise by default (C6), the explanation tree
// with `detail`.
import {
  asksOnly,
  chf,
  type CapitalTax,
  type CapitalView,
  type Item,
  type Line,
  type ResultView,
  type TaxResult,
  type Text,
  type ViewLine,
  type YearComparisonRow,
} from '@taxpresso/rules-ch';
import type { Slot } from '@taxpresso/questionnaire';
import { printedCode, type CantonEntry } from './cantons.js';
import { INCOME_KEYS } from './income-known.js';
import { say, type UiLang } from './lang.js';
import { askRoughLumpSum, lumpSumCode, PILLAR_WORDS } from './lump-sums.js';
import type { Workspace } from './workspace.js';
import { isRough } from './pages.js';
import { partYearGuide } from './part-year.js';
import { homeHint } from './property.js';

/** An amount no one should read as exact: "CHF 9’728". */
const wholeFrancs = (centimes: number) =>
  chf(Math.round(centimes / 100) * 100).replace(/\.00$/, '');

/** A question by its id and what it takes: "children_custody (with_household | shared)". */
const takes = ({ id, question: q }: Slot): string =>
  q.options?.length
    ? `${id} (${q.options.map((o) => o.value).join(' | ')})`
    : `${id}${q.type === 'number' ? ' (a number)' : q.type === 'yesno' ? ' (true | false)' : ''}`;

const WHO: Record<string, Text> = {
  p1: { en: 'you', fr: 'vous', de: 'du', it: 'tu' },
  p2: { en: 'your spouse', fr: 'votre conjoint', de: 'dein Partner', it: 'il tuo coniuge' },
  household: { en: 'household', fr: 'ménage', de: 'Haushalt', it: 'economia domestica' },
};

/** The largest items first, at most `n`, shown in the order of the form. */
function mainItems(items: readonly Item[], n: number): Item[] {
  const top = [...items].sort((a, b) => Math.abs(b.amount) - Math.abs(a.amount)).slice(0, n);
  return items.filter((i) => top.includes(i));
}

const flags = (line: Line) => ({
  ...(line.estimates?.length ? { estimate: true } : {}),
  ...(line.needsOk ? { needsOk: true } : {}),
});

function itemOut(view: ResultView, i: Item, canton: CantonEntry | undefined) {
  return {
    code: printedCode(canton, i.code),
    person: i.person,
    amount: i.amount,
    label: view.term(i),
    how: i.how.en,
    sources: i.sources,
    ...flags(i),
  };
}

function lineOut({ id, line: l }: ViewLine) {
  return {
    id,
    amount: l.amount,
    label: l.label.en,
    how: l.how.en,
    sources: l.sources,
    ...flags(l),
  };
}

const en = (list: readonly Text[]) => list.map((x) => x.en);

const PERSON: Record<YearComparisonRow['person'], Text> = {
  A: { en: 'you', fr: 'vous', de: 'du', it: 'tu' },
  B: { en: 'your spouse', fr: 'votre conjoint', de: 'dein Ehepartner', it: 'il tuo coniuge' },
  household: { en: 'household', fr: 'ménage', de: 'Haushalt', it: 'economia domestica' },
};

/** "CHF 7'258.00" or "-" when a column is not there. */
const money = (n: number | undefined) => (n === undefined ? '-' : chf(n));

/** One row of the comparison, in plain words, for Claude. */
function lastYearText(x: YearComparisonRow): string {
  const col = (k: 'icc' | 'ifd', name: string) =>
    x.lastYear[k] === undefined && x.thisYear[k] === undefined
      ? ''
      : `${name} ${money(x.lastYear[k])} last year, ${money(x.thisYear[k])} now`;
  const cols = [col('icc', 'ICC'), col('ifd', 'IFD')].filter(Boolean).join('; ');
  return `${x.code} ${x.official} (${PERSON[x.person].en}): ${cols}${x.lastYearNeedsOk ? ' [last year read, not checked by the user]' : ''}${x.thisYearProvisional ? ' [this year not final]' : ''}`;
}

/** The lump sums counted, each with the code its form prints ('' when it prints none). */
const lumpSumItems = (ws: Workspace, capital: CapitalTax | undefined) =>
  (capital?.items ?? []).map((i) => ({
    ...i,
    code: lumpSumCode(ws.canton().canton, ws.taxYear, i.code),
  }));

/** The tax on pension capital, for Claude: the amount, each tax, and that it is apart. */
function capitalText(ws: Workspace, c: CapitalView, capital: CapitalTax): string {
  const each = lumpSumItems(ws, capital)
    .map(
      (i) =>
        `${PILLAR_WORDS[i.pillar].en}${i.code ? `, form line ${i.code}` : ''} (${WHO[i.person]?.en ?? i.person}) ${chf(i.amount)}${i.estimates?.length ? ' [estimate]' : ''}${i.needsOk ? " [needs the user's OK]" : ''}`,
    )
    .join('; ');
  const taxes = [
    capital.icc ? `cantonal and communal ${chf(capital.icc.tax.amount)}` : '',
    capital.ifd ? `federal ${chf(capital.ifd.tax.amount)}` : '',
  ]
    .filter(Boolean)
    .join(', ');
  return `${c.amount.label.en}: ${chf(c.amount.line.amount)} (${each}). A tax of its own, apart from the tax on income${ws.canton().canton?.code === 'GE' ? ', at a fifth of the scale' : ''}, never in the total${taxes ? `: ${taxes}` : ': not computed (see "Not computed")'}${c.total ? `; together ${chf(c.total.line.amount)}` : ''}.`;
}

/**
 * What Claude does with the tax on pension capital: say it apart, and ask why a lump sum was paid
 * when its attestation doesn't say (the engine then takes retirement, a home or self-employment).
 */
function capitalGuide(ws: Workspace): string {
  const facts = ws.countedFacts();
  const docs = (key: string) =>
    new Set(facts.filter((f) => f.key === key).map((f) => f.source.docId ?? ''));
  const reasons = docs('capital.reason');
  const unread = [...docs('capital.amount')].some((id) => !reasons.has(id));
  return `Say it is a tax of its own, and never add it to the total.${unread ? " Where the reason wasn't read, ask the user why it was paid: if they left Switzerland, or for another reason, save that reason on the attestation (set_fact, key capital.reason, instance = its id) and say plainly that Taxpresso can't compute its tax yet." : ''}`;
}

/** The canton's result and its view, or why there is none. */
function current(ws: Workspace) {
  const e = ws.estimate();
  return { e, view: e.entry?.view, result: e.result };
}

/**
 * The tax rests on at least one income or wealth figure (items: income and assets positive). Without
 * one there is nothing real to show: no CHF 0.00 estimate, no breakdown of nothing, no copy panel
 * line computed from nothing (docs/design/simple.md). compute_tax itself is unchanged.
 */
export function hasFigures(ws: Workspace): boolean {
  const r = ws.estimate().result;
  if (!r) return false;
  // Not while what they live on is unknown: their home or their bank isn't their tax.
  if (ws.incomeKnown().none) return (r.capital?.amount.amount ?? 0) > 0;
  return (
    (r.icc?.grossIncome.amount ?? 0) > 0 ||
    (r.ifd?.grossIncome.amount ?? 0) > 0 ||
    (r.icc?.wealth.items ?? []).some((i) => i.amount > 0) ||
    // A lump sum of pension capital has its own tax, apart from the total.
    (r.capital?.amount.amount ?? 0) > 0
  );
}

/**
 * Why no tax is shown although the household gave its income: what the canton's engine can't work
 * out, in its own words; undefined when there is a tax, or when no income is given yet. "No income
 * figure yet" is said, and an income asked for, only in that last case.
 */
export function stoppedReasons(ws: Workspace): Text[] | undefined {
  if (ws.outsideCantons()) return ws.notSupported().map((n) => n.what);
  const r = ws.estimate().result;
  if (!r || r.total !== null || !r.unsupported.length) return undefined;
  const { people, answers } = ws.snapshot();
  const given =
    ws
      .countedFacts()
      .some((f) => INCOME_KEYS.has(f.key) && typeof f.value === 'number' && f.value > 0) ||
    // Nobody has a job, a pension or benefits, and what their savings bring in is known: there is
    // no other income to ask for (the tax shield, LIPP art. 60, stops many of them).
    (hasFigures(ws) &&
      people.every((p) => {
        const sources = answers.get(`profile.income_sources|${p}`);
        return Array.isArray(sources) && sources.length === 0;
      }));
  return given ? r.unsupported : undefined;
}

/**
 * How the total stands to the tax to come: at most (only what lowers it is left out: an amount not
 * published yet), at least (only what adds to it is: an amount known in part, a church tax the
 * documents don't settle), undefined when it is neither, or both.
 */
export function boundOf(
  r: Pick<TaxResult, 'total' | 'complete' | 'ceiling'>,
): 'most' | 'least' | undefined {
  if (r.total === null) return undefined;
  const most = Boolean(r.ceiling?.length);
  return most === !r.complete ? undefined : most ? 'most' : 'least';
}

/** compute_tax: text for Claude and the structured result. */
export function computeTaxOutput(ws: Workspace, detail: boolean) {
  const { e, view, result: r } = current(ws);
  const { missing, notes, taken } = e;
  const tag = view?.preview ? { canton: view.canton } : {};
  const notSupported = ws.notSupported().map((n) => n.what.en);
  if (!r || !view) {
    if (ws.outsideCantons()) {
      return {
        text: `No tax computed yet: Taxpresso doesn't prepare returns for their canton. Not supported yet: ${notSupported.join('; ')}. ${ws.engine.notSupportedMessage('en')} Say so plainly: the canton is answered, so don't ask for it again, and never estimate the tax yourself.`,
        structured: {
          taxYear: ws.taxYear,
          computed: false,
          missing: en(missing),
          notSupported,
        } as Record<string, unknown>,
      };
    }
    const text = `No tax computed yet: Taxpresso needs ${missing.map((m) => m.en).join(' and ')}. Ask with next_questions.`;
    return {
      text,
      structured: {
        taxYear: ws.taxYear,
        ...tag,
        computed: false,
        missing: en(missing),
      } as Record<string, unknown>,
    };
  }
  const icc = r.icc;
  const ifd = r.ifd;
  const say: string[] = [];
  const estimated = r.estimates.length > 0;
  const rough = ws.countedFacts().some((f) => isRough(f.key));
  say.push(
    `Tax year ${r.taxYear}, ${view.where(r)}. ${estimated ? 'An estimate: see "Estimates" below.' : 'From official values only.'}${view.previewNote ? ` ${view.previewNote} ${rough ? 'It is a first figure: say them only if they ask how it is worked out.' : 'Say so once, with those rules.'}` : ''}`,
  );
  const notYet = ws.incomeKnown().none && !hasFigures(ws);
  if (notYet) {
    const next = ws.yearOver()
      ? 'Ask for the document that says it (the salary certificate, the pension or benefits attestation).'
      : 'Ask roughly what they earn this year and save it with set_fact (plan.gross_salary, an estimate); a document says it better once it is in.';
    say.push(
      `Not their tax yet: no figure of what they earn is in. Don't give these amounts. ${next}`,
    );
  }
  if (icc) {
    // A church tax left out (floor) is said below, never "nobody is a member".
    const lines = view.cantonal(icc);
    say.push(...(r.floor?.length ? lines.filter((l) => !l.startsWith('No church tax')) : lines));
  }
  if (ifd) {
    say.push(
      `${view.federal.name}: ${chf(ifd.tax.amount)}, on a taxable income of ${chf(ifd.taxableIncome.amount)} (${ifd.scale} scale)${view.federal.from}.`,
    );
  }
  const bound = boundOf(r);
  if (r.total !== null && !notYet) {
    const limit = bound === 'most' ? 'at most ' : bound && r.floor?.length ? 'at least ' : '';
    say.push(
      estimated
        ? `Total: ${limit || 'about '}${wholeFrancs(r.total)} (an estimate: say it as ${limit ? `"${limit.trim()}"` : '"about"'}, in whole francs).`
        : `Total: ${limit}${chf(r.total)}.`,
    );
  }
  if (taken.length && r.total !== null && !notYet) {
    say.push(
      `Counted for now, until they say: ${en(taken).join(' ')} Tell them this with the tax, in one short sentence, and that the figure moves as they answer.`,
    );
    // What they say next is saved at once, whatever question comes first on the list.
    const open = ws.openForNow().filter((s) => s.question.group !== 'special');
    if (open.length)
      say.push(`answer_question takes these already, in any order: ${open.map(takes).join('; ')}.`);
  }
  const capital = view.capital?.(r);
  if (capital && r.capital) say.push(capitalText(ws, capital, r.capital), capitalGuide(ws));
  const lumpSum = askRoughLumpSum(ws);
  if (lumpSum) say.push(lumpSum);
  // A home or land abroad (Geneva, annexe D): exempt here, counted for the rate.
  if ((r as { abroad?: unknown }).abroad) {
    say.push(
      'Property abroad: Taxpresso counts it only to set the rate (exemption avec réserve de progression) and shares the debts, their interest and the deductions with it (97.00). Give these figures as they are, and say the rules it lists as not spelled out in the documents.',
    );
  }
  // A property in Geneva (annexe D): the AFC's values, the abattement, the upkeep, the IIC apart.
  const property = (r as { property?: { iic?: Line; use: string } }).property;
  if (property) {
    say.push(
      `Property in Geneva (annexe D): its tax value and ${property.use === 'let' ? 'its rents' : 'rental value'} are the AFC’s or the user’s documents’ for the year (the user’s rough figures count as estimates); Taxpresso applies the abattement, the flat or actual upkeep for each tax (the higher one) and checks the taux d’effort.${property.iic ? ` The impôt immobilier complémentaire (IIC), ${chf(property.iic.amount)}, is a tax of its own, not in the total.` : ''} Give these figures as they are; never state a tax value, a rental value or a rate from your own knowledge.`,
    );
  }
  // The home its owners live in, in the other cantons (rules-ch, property/home.ts).
  const home = r.home;
  if (home) {
    const law = ws.canton().canton?.rules.home;
    say.push(
      `The home they own and live in: its value for the wealth tax${law?.rentalValues || law?.rentalShare ? ' is their papers’, and Taxpresso works its rental value out by the canton’s own rules' : ' and its rental value are their papers’'} (the user’s rough figures count as estimates). Taxpresso deducts the flat or the actual upkeep, and the mortgage interest within its limit.${home.propertyTax ? ` The yearly property tax, ${chf(home.propertyTax.amount)}, is a tax of its own, billed apart and not in the total.` : ''} Give these figures as they are; never state a value or a rate from your own knowledge.${homeHint(ws)}`,
    );
  }
  // A year of arrival from abroad or of departure abroad: the period, at a full year's rate.
  const partYear = partYearGuide(r, ws.canton().canton?.rules.partYear?.rateTerm);
  if (partYear) say.push(partYear);
  const items = icc ? mainItems(icc.items, 8) : [];
  if (items.length) {
    const at = (code: string) => (printedCode(ws.canton().canton, code) ? `${code} ` : '');
    say.push(
      `${view.mainItems}: ${items.map((i) => `${at(i.code)}${view.term(i)} (${WHO[i.person]?.en ?? i.person}) ${chf(i.amount)}${i.estimates?.length ? ' [estimate]' : ''}${i.needsOk ? " [needs the user's OK]" : ''}`).join('; ')}.`,
    );
  }
  const lastYear = view.lastYear?.(r, ws.countedFacts()) ?? [];
  if (lastYear.length) {
    say.push(
      'Compared with last year (read from last year’s declaration; comparison only, never part of this year’s calculation):',
      ...lastYear.map((x) => `- ${lastYearText(x)}`),
    );
  }
  if (r.estimates.length) say.push(`Estimates: ${r.estimates.map((x) => x.what.en).join(' ')}`);
  if (!r.complete && (r.incomplete.length || !r.floor?.length)) {
    say.push(
      `Not final: some amounts are known only in part, so these taxes are at least what is shown. ${en(r.incomplete).join(' ')}`,
    );
  }
  if (r.total !== null && r.floor?.length) {
    say.push(
      `Not final: a tax is left out, so the total is at least what is shown. Say so with the tax. ${en(r.floor).join(' ')}`,
    );
  }
  if (r.total !== null && r.ceiling?.length) {
    say.push(
      `Not final: what follows can only lower the tax and isn't in it in full, so ${bound === 'most' ? 'the total is a ceiling (at most what is shown)' : 'on this side the tax can still come down'}. Say so with the tax. ${en(r.ceiling).join(' ')}`,
    );
  }
  if (r.needsOk) {
    say.push(
      `${r.needsOk} item${r.needsOk === 1 ? '' : 's'} rest on values that still need the user's OK (dashboard, Documents).`,
    );
  }
  if (r.unsupported.length) say.push(`Not computed: ${en(r.unsupported).join(' ')}`);
  if (notSupported.length) {
    say.push(`Not supported yet, so left out: ${notSupported.join('; ')}.`);
  }
  if (r.notCounted.length) say.push(`Not counted: ${en(r.notCounted).join(' ')}`);
  if (r.assumptions.length || notes.length) {
    say.push(`Assumptions: ${[...en(r.assumptions), ...en(notes)].join(' ')}`);
  }
  if (r.unverifiedRules.length) {
    say.push(`Rules the documents don't spell out: ${en(r.unverifiedRules).join(' ')}`);
  }
  // A canton whose tax can't be computed for the year (its plan's `noTax`; none at present).
  if (ws.canton().canton?.plan?.noTax?.years.includes(r.taxYear)) {
    say.push(
      'Say so plainly; never estimate the tax, a rate or a saving yourself, not even from another year’s.',
    );
  }
  const structured: Record<string, unknown> = {
    taxYear: r.taxYear,
    ...tag,
    commune: r.commune,
    computed: true,
    missing: [],
    total: r.total,
    icc: icc && view.structured(icc),
    ifd: ifd && { tax: ifd.tax.amount, taxableIncome: ifd.taxableIncome.amount, scale: ifd.scale },
    estimates: r.estimates.map((x) => x.what.en),
    countedForNow: en(taken),
    needsOk: r.needsOk,
    notCounted: en(r.notCounted),
    assumptions: [...en(r.assumptions), ...en(notes)],
    unsupported: en(r.unsupported),
    notSupported,
    unverifiedRules: en(r.unverifiedRules),
    ...(capital && r.capital
      ? {
          capital: {
            amount: capital.amount.line.amount,
            items: lumpSumItems(ws, r.capital).map((i) => ({
              code: i.code,
              pillar: i.pillar,
              person: i.person,
              amount: i.amount,
            })),
            icc: r.capital.icc?.tax.amount ?? null,
            ifd: r.capital.ifd?.tax.amount ?? null,
            total: capital.total?.line.amount ?? null,
          },
        }
      : {}),
    complete: r.complete,
    ...(r.incomplete.length ? { incomplete: en(r.incomplete) } : {}),
    ...(r.total !== null && r.floor?.length ? { floor: en(r.floor) } : {}),
    ...(r.total !== null && r.ceiling?.length ? { ceiling: en(r.ceiling) } : {}),
    ...(lastYear.length
      ? {
          lastYear: lastYear.map((x) => ({
            code: x.code,
            form: x.form,
            person: x.person,
            label: x.official,
            lastYear: x.lastYear,
            thisYear: x.thisYear,
            change: x.change,
            lastYearNeedsOk: x.lastYearNeedsOk,
            thisYearProvisional: x.thisYearProvisional,
          })),
        }
      : {}),
  };
  if (detail) {
    const own = ws.canton().canton;
    const printed = (i: Item) => ({ ...i, code: printedCode(own, i.code) });
    const lines = view.lines(r).map(lineOut);
    const wealth = icc ? view.wealthItems(icc) : [];
    structured.detail = {
      iccItems: (icc?.items ?? []).map((i) => itemOut(view, i, own)),
      wealthItems: wealth.map((i) => itemOut(view, i, own)),
      ifdItems: (ifd?.items ?? []).map((i) => itemOut(view, i, own)),
      lines,
    };
    const all = [
      ...(icc ? [...icc.items, ...wealth] : []).map(printed),
      ...(ifd
        ? ifd.items
            .map(printed)
            .map((i) => ({ ...i, code: `${view.ifdCode}${i.code ? ` ${i.code}` : ''}` }))
        : []),
      ...lumpSumItems(ws, r.capital),
    ];
    if (r.capital) {
      (structured.detail as Record<string, unknown>).capitalItems = lumpSumItems(ws, r.capital).map(
        (i) => itemOut(view, i, undefined),
      );
    }
    say.push(
      `Detail, each item with how it was computed and its source${view.detailNote}. Explain a figure from these, in the user's language, with its official term${own?.filing.unnumbered ? '' : ' and code'}:`,
      ...all.map(
        (i) =>
          `- ${i.code ? `${i.code} ` : ''}${view.term(i)} (${WHO[i.person]?.en ?? i.person}): ${chf(i.amount)}. ${i.how.en} [${i.sources.join('; ')}]`,
      ),
      ...lines
        .filter((l) => view.detailLines.test(l.id))
        .map((l) => `- ${l.label}: ${chf(l.amount)}. ${l.how} [${l.sources.join('; ')}]`),
    );
  } else {
    say.push(
      'For how each figure was computed and its source, call compute_tax with detail: true.',
    );
  }
  return { text: say.join('\n'), structured };
}

/** "Your estimate" in the dashboard, in the UI language. */
export function estimateView(ws: Workspace, lang: UiLang) {
  const { e, view, result: r } = current(ws);
  const l = lang;
  if (!r || !view) {
    return {
      computed: false as const,
      missing: e.missing.map((m) => say(m, l)),
      // Another canton, answered: not worked out for them, rather than "add an income".
      ...(ws.outsideCantons() ? { stopped: ws.notSupported().map((n) => say(n.what, l)) } : {}),
    };
  }
  const icc = r.icc;
  const ifd = r.ifd;
  const row = ({ id, label, line }: { id: string; label: Text; line: Line }) => ({
    id,
    label: say(label, l),
    amount: line.amount,
    estimate: Boolean(line.estimates?.length),
    needsOk: Boolean(line.needsOk),
  });
  const couple = ws.snapshot().people.length > 1;
  const capital = view.capital?.(r);
  return {
    computed: true as const,
    ...(view.preview ? { canton: view.canton } : {}),
    taxYear: r.taxYear,
    total: r.total,
    /** No tax for this household: why, the engine's own reasons (the tax card says them). */
    ...(r.total === null && r.unsupported.length && !asksOnly(r.unsupported)
      ? { stopped: r.unsupported.map((n) => say(n, l)) }
      : {}),
    /** No tax yet, and only an answer is missing: what to say. */
    ...(r.total === null && asksOnly(r.unsupported)
      ? { asks: r.unsupported.map((n) => say(n, l)) }
      : {}),
    estimate: r.estimates.length > 0,
    // The tax on pension capital, a tax of its own: its rows follow, each saying it is not in the
    // total (only when there is one).
    rows: [...view.rows(r), ...(capital?.rows ?? [])].map(row),
    parts: view.parts(r).map(row),
    taxable: {
      icc: icc?.taxableIncome.amount ?? null,
      ifd: ifd?.taxableIncome.amount ?? null,
      wealth: icc?.wealth.taxableWealth.amount ?? null,
    },
    // The form's main lines, then each lump sum of pension capital (Geneva: 98.12).
    items: [
      ...(icc
        ? mainItems(icc.items, 8).map((i) => ({
            ...i,
            code: printedCode(ws.canton().canton, i.code),
          }))
        : []),
      ...lumpSumItems(ws, r.capital),
    ].map((i) => ({
      code: i.code,
      label: say(i.label, l),
      who: i.person !== 'household' && couple ? say(WHO[i.person] ?? WHO.household!, l) : '',
      amount: i.amount,
      how: say(i.how, l),
      estimate: Boolean(i.estimates?.length),
      needsOk: Boolean(i.needsOk),
    })),
    estimates: r.estimates.map((x) => say(x.what, l)),
    needsOk: r.needsOk,
    notes: [...r.unsupported, ...r.incomplete, ...r.notCounted].map((n) => say(n, l)),
    complete: r.complete,
    /** What it counts that nobody said yet: the tax card lists it, in every canton. */
    taken: e.taken.map((n) => say(n, l)),
    /** At most, or at least, this tax (boundOf), and what makes it so (the tax card says it). */
    ...(boundOf(r) ? { bound: boundOf(r) } : {}),
    ...(r.total !== null && (r.floor?.length || r.ceiling?.length)
      ? { leftOut: [...(r.ceiling ?? []), ...(r.floor ?? [])].map((n) => say(n, l)) }
      : {}),
    // A preview canton: the rules the documents don't spell out, and what was assumed.
    ...(view.preview
      ? {
          unverified: r.unverifiedRules.map((n) => say(n, l)),
          assumptions: [...r.assumptions, ...e.notes].map((n) => say(n, l)),
        }
      : {}),
    lastYear: (view.lastYear?.(r, ws.countedFacts()) ?? []).map((x) => ({
      code: x.code,
      label: say(x.label, l),
      official: x.official,
      who: couple && x.person !== 'household' ? say(PERSON[x.person], l) : '',
      lastYear: x.lastYear,
      thisYear: x.thisYear,
      provisional: x.lastYearNeedsOk || x.thisYearProvisional,
    })),
  };
}

export type EstimateView = ReturnType<typeof estimateView>;
