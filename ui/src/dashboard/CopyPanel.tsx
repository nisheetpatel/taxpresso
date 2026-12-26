// "Fill in your declaration" (SPEC.md 10.5, docs/design/3b-filing-and-reconciliation.html): the
// values to type into the official declaration, page by page in the form's order. Each value shows
// its official label with the gloss in the page language, its code, the value as the form wants it,
// a copy button and an "Entered" tick kept on this computer. What the form works out itself is
// folded: nothing to type there. A value that still needs the user's OK, or is an estimate, is
// shown as such: no copy, no tick.
import { useState } from 'preact/hooks';
import './copy-panel.css';
import { api } from './api';
import { copyText } from './clipboard';
import { adds, formLang, glossOf, type OfficialLang } from './form-lang';
import type { Language } from './i18n';
import { cck, type CopyMessageKey, tc } from './i18n-copy';
import { chf } from './money';
import type { State } from './types';
import type { CopyPanelRow, CopyPanelSection } from './types-copy';

type Act = (fn: () => Promise<State>, label?: string) => Promise<boolean>;

const NB = String.fromCharCode(0xa0);

/** A person's label inside a sentence: "You" -> "you". */
const inSentence = (label: string) => label.charAt(0).toLowerCase() + label.slice(1);

const STATUS: Record<CopyPanelRow['status'], [string, CopyMessageKey]> = {
  extracted: ['chip-needs-ok', 'statusNeedsOk'],
  stated: ['chip-stated', 'statusConfirmed'],
  verified: ['chip-verified', 'statusVerified'],
  estimate: ['chip-estimate', 'statusEstimate'],
  computed: ['chip-computed', 'statusComputed'],
};

function Chip({ status, lang }: { status: CopyPanelRow['status']; lang: Language }) {
  const [cls, key] = STATUS[status];
  return <span class={`chip ${cls}`}>{tc(lang, key)}</span>;
}

/** Copies the value as typed on the form; where the browser refuses, a field to copy it from. */
export function CopyButton({
  value,
  label,
  lang,
}: {
  value: string;
  label: string;
  lang: Language;
}) {
  const [state, setState] = useState<'idle' | 'done' | 'failed'>('idle');
  return (
    <>
      <button
        type="button"
        class={`cp-copy${state === 'done' ? ' cp-copied' : ''}`}
        aria-label={tc(lang, 'copyLabel', { label })}
        onClick={() => void copyText(value).then((ok) => setState(ok ? 'done' : 'failed'))}
      >
        {tc(lang, state === 'done' ? 'copied' : 'copy')}
      </button>
      {state === 'failed' ? (
        <input
          class="cp-fallback tnum"
          readOnly
          value={value}
          aria-label={tc(lang, 'copyFailed', { value })}
          title={tc(lang, 'copyFailed', { value })}
          onFocus={(e) => (e.target as HTMLInputElement).select()}
        />
      ) : null}
    </>
  );
}

/** The "Entered" tick of one value, kept on this computer. */
export function EnteredTick({ r, lang, act }: { r: CopyPanelRow; lang: Language; act: Act }) {
  return (
    <label class="cp-entered">
      <input
        type="checkbox"
        checked={r.entered}
        onChange={(e) =>
          void act(() => api.setFormEntered(r.id, (e.target as HTMLInputElement).checked, lang))
        }
      />
      {tc(lang, 'entered')}
    </label>
  );
}

const isCheck = (r: CopyPanelRow) => r.role !== 'input';

/**
 * What the user types, line by line: a code whose values differ only by their column (ICC and IFD,
 * Kanton and Bund) is one line with two labelled values, so that one is never typed for the other.
 */
export function typedLines(rows: CopyPanelRow[]): CopyPanelRow[][] {
  const lines: CopyPanelRow[][] = [];
  for (const r of rows.filter((x) => !isCheck(x))) {
    const line = lines.at(-1);
    const last = line?.at(-1);
    const same =
      last !== undefined &&
      last.ref === r.ref &&
      last.label === r.label &&
      last.person === r.person &&
      last.part?.id === r.part?.id &&
      last.columns.length > 0 &&
      r.columns.length > 0 &&
      !last.fields.length &&
      !r.fields.length;
    if (same) line!.push(r);
    else lines.push([r]);
  }
  return lines;
}

const columnsOf = (r: CopyPanelRow) => r.columns.map((c) => c.label).join(' + ');

/** The form being filled in: the language it is printed in, and whether one person files it. */
interface Form {
  lang: OfficialLang;
  alone: boolean;
}

/** The code, the official label with its gloss, and whose part of the form it is. */
function LineLabel({ r, lang, form }: { r: CopyPanelRow; lang: Language; form: Form }) {
  const gloss = glossOf(r.gloss, r.label, { same: form.lang === lang, alone: form.alone });
  return (
    <div class="cp-label">
      <span class="cp-official" lang={form.lang}>
        {r.label}
      </span>
      {gloss ? <span class="cp-gloss">{gloss}</span> : null}
      {r.code || r.part ? (
        <span class="cp-where">
          {r.code ? <span class="cp-code">{tc(lang, 'code', { code: r.ref })}</span> : null}
          {r.part ? (
            <span>
              {r.part.label} ({r.part.gloss})
            </span>
          ) : null}
        </span>
      ) : null}
    </div>
  );
}

const shownValue = (r: CopyPanelRow, lang: Language) =>
  r.format === 'tick' ? tc(lang, 'tick') : r.copy;

/** One value to type: its column, the value, copy, tick. Not final yet: why, and neither. */
function Entry({ r, lang, act }: { r: CopyPanelRow; lang: Language; act: Act }) {
  const value = shownValue(r, lang);
  return (
    <div class={`cp-entry${r.entered ? ' cp-done' : ''}`} data-ref={r.ref}>
      <span class="cp-figure">
        {r.columns.length ? <span class="cp-column">{columnsOf(r)}</span> : null}
        {value !== undefined ? <strong class="cp-amount tnum">{value}</strong> : null}
      </span>
      {r.enterable ? (
        <>
          {r.copy !== undefined ? (
            <CopyButton
              value={r.copy}
              label={[r.code ? r.ref : '', r.label, columnsOf(r)].filter(Boolean).join(' ')}
              lang={lang}
            />
          ) : null}
          <EnteredTick r={r} lang={lang} act={act} />
        </>
      ) : (
        <Chip status={r.status} lang={lang} />
      )}
    </div>
  );
}

function Line({
  line,
  lang,
  form,
  act,
}: {
  line: CopyPanelRow[];
  lang: Language;
  form: Form;
  act: Act;
}) {
  const r = line[0]!;
  const colon = lang === 'fr' ? `${NB}: ` : ': ';
  const files = [...new Set(line.flatMap((x) => x.documents.map((d) => d.filename)))].join(', ');
  const rounded = line.find((x) => x.rounded && x.centimes !== undefined);
  const notes = [
    rounded ? tc(lang, 'rounded', { amount: chf(rounded.centimes!) }) : '',
    files ? tc(lang, 'from', { files }) : '',
  ].filter(Boolean);
  const pending = line.find((x) => !x.final);
  return (
    <li class={`cp-row${pending ? ' cp-row-pending' : ''}`}>
      <LineLabel r={r} lang={lang} form={form} />
      <div class="cp-entries">
        {r.fields.map((f) => (
          <div class="cp-entry" key={f.id}>
            <span class="cp-field-value">
              <span lang={form.lang}>{f.label}</span>
              {colon}
              <strong>{f.value}</strong>
            </span>
            {r.enterable ? <CopyButton value={f.value} label={f.label} lang={lang} /> : null}
          </div>
        ))}
        {line.map((x) => (
          <Entry key={x.id} r={x} lang={lang} act={act} />
        ))}
      </div>
      {r.splitInto ? (
        <p class="cp-note">
          {tc(lang, 'split', {
            parts: r.splitInto.map((x) => `${x.label} (${x.gloss})`).join(', '),
          })}
        </p>
      ) : null}
      {pending ? (
        <p class="cp-note cp-todo">
          {tc(lang, pending.status === 'estimate' ? 'estimateFirst' : 'confirmFirst')}
        </p>
      ) : null}
      {notes.length ? <p class="cp-note muted">{notes.join('. ')}</p> : null}
    </li>
  );
}

/** What the form works out itself: nothing to type, only to compare. */
function Checks({ rows, lang, form }: { rows: CopyPanelRow[]; lang: Language; form: Form }) {
  if (!rows.length) return null;
  return (
    <details class="cp-checks">
      <summary>{tc(lang, 'checks', { n: rows.length })}</summary>
      <p class="cp-note muted">{tc(lang, 'formWorksOut')}</p>
      <ul class="cp-rows">
        {rows.map((r) => (
          <li class="cp-row cp-row-check" key={r.id} data-ref={r.ref}>
            <LineLabel r={r} lang={lang} form={form} />
            <div class="cp-entries">
              <div class="cp-entry">
                {r.columns.length ? <span class="cp-column">{columnsOf(r)}</span> : null}
                <span class="cp-amount tnum">{shownValue(r, lang)}</span>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </details>
  );
}

function Page({
  s,
  lang,
  form,
  act,
}: {
  s: CopyPanelSection;
  lang: Language;
  form: Form;
  act: Act;
}) {
  const done = s.total > 0 && s.entered === s.total && s.pending === 0;
  const checks = s.groups.flatMap((g) => g.rows.filter(isCheck));
  const typed = s.groups
    .map((g) => ({ g, lines: typedLines(g.rows) }))
    .filter(({ lines }) => lines.length);
  return (
    <details class="card cp-page" open={!done && typed.length > 0}>
      <summary class="cp-page-head">
        <span class="cp-page-id" aria-label={tc(lang, 'pageLabel', { page: s.page })}>
          {s.page}
        </span>
        <span class="cp-page-title">
          <span class="cp-official" lang={form.lang}>
            {s.title}
          </span>
          <span class="muted small-text">
            {[
              form.lang !== lang && adds(s.gloss, s.title) ? s.gloss : '',
              typed.length ? '' : `${tc(lang, 'nothing')}.`,
            ]
              .filter(Boolean)
              .join('. ')}
          </span>
        </span>
        <span class="cp-page-side">
          {s.total ? (
            <span
              class={`cp-count tnum${done ? ' cp-count-done' : ''}`}
              role="img"
              aria-label={tc(lang, 'progress', { n: s.entered, total: s.total })}
            >
              {s.entered}/{s.total}
            </span>
          ) : null}
          {s.pending ? (
            <span class="chip chip-needs-ok">{tc(lang, 'pending', { n: s.pending })}</span>
          ) : null}
        </span>
      </summary>
      {typed.length ? (
        <div class="cp-lines">
          {typed.map(({ g, lines }) => (
            <div class="cp-group" key={g.section}>
              <h4 class="cp-group-title">
                <span lang={form.lang}>{g.title}</span>
                {form.lang !== lang && adds(g.gloss, g.title) ? (
                  <span class="muted"> ({g.gloss})</span>
                ) : null}
              </h4>
              <ul class="cp-rows">
                {lines.map((line) => (
                  <Line key={line[0]!.id} line={line} lang={lang} form={form} act={act} />
                ))}
              </ul>
            </div>
          ))}
        </div>
      ) : null}
      <Checks rows={checks} lang={lang} form={form} />
    </details>
  );
}

export function CopyPanel({ state, lang, act }: { state: State; lang: Language; act: Act }) {
  const panel = state.copyPanel;
  if (!panel || (panel.sections.length === 0 && panel.waiting.length === 0)) return null;
  const person = (id: string) => inSentence(state.people.find((p) => p.id === id)?.label ?? id);
  const canton = state.canton?.code;
  const form: Form = { lang: formLang(canton), alone: !panel.couple };
  // Inside step 2, "Fill in your declaration", under "Copy values": no heading of its own.
  return (
    <div class="stack">
      {panel.total ? (
        <div class="cp-progress">
          <span>{tc(lang, 'progress', { n: panel.entered, total: panel.total })}</span>
          <progress value={panel.entered} max={panel.total} aria-hidden="true" />
        </div>
      ) : null}
      <details class="cp-how">
        <summary>{tc(lang, 'howForm')}</summary>
        <p class="muted cp-lead">{tc(lang, cck('lead', canton))}</p>
      </details>
      {panel.provisional && panel.note ? <p class="banner banner-estimate">{panel.note}</p> : null}
      {panel.couple ? (
        <p class="muted small-text cp-lead">
          {tc(lang, cck('couple', canton), { a: person('p1'), b: person('p2') })}
        </p>
      ) : null}
      {panel.waiting.length ? (
        <p class="banner cp-waiting">
          {tc(lang, 'waiting', {
            list: panel.waiting
              .map((w) => (w.filename ? `${w.label} (${w.filename})` : w.label))
              .join('; '),
          })}
        </p>
      ) : null}
      {panel.sections.map((s) => (
        <Page key={s.page} s={s} lang={lang} form={form} act={act} />
      ))}
    </div>
  );
}
