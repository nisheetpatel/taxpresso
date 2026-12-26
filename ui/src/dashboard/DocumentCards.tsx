// The values the assistant read in a document, inline in "Make it exact" (three-pages.md, A4): every value
// still waiting for your OK is on screen, each with its page and "Fix it", then one "Yes, these are
// right" for exactly what is listed (SPEC.md 5.5). Never an OK for values you haven't seen. "See
// the document" opens the file itself, to compare.
import type { JSX } from 'preact';
import { useRef, useState } from 'preact/hooks';
import { api, ApiError } from './api';
import type { Language } from './i18n';
import { td } from './i18n-docs';
import { pg } from './i18n-pages';
import type { Act } from './page-props';
import { chf } from './money';
import type { CardValue, DocumentCard } from './types-docs';

export function ValueCheck({
  card,
  lang,
  act,
}: {
  card: DocumentCard;
  lang: Language;
  act: Act;
}): JSX.Element | null {
  const pending = card.values.filter((v) => v.status === 'extracted');
  if (!pending.length) return null;
  const single = pending.length === 1;
  return (
    <div class="value-check">
      {single ? null : (
        <p class="small-text muted value-intro">
          {pg(lang, 'doc.checkEach', { n: pending.length })}
        </p>
      )}
      <ul class="value-list">
        {pending.map((v) => (
          <ValueRow key={v.factId} value={v} single={single} lang={lang} act={act} />
        ))}
      </ul>
      <div class="row-actions">
        {single ? null : (
          <button
            type="button"
            class="primary"
            onClick={() => void act(() => api.confirmDocument(card.docId, lang))}
          >
            {pg(lang, 'doc.allRightN', { n: pending.length })}
          </button>
        )}
        <button
          type="button"
          class="link"
          onClick={() => void act(() => api.openDocument(card.docId, lang))}
        >
          {pg(lang, 'doc.see')}
        </button>
      </div>
    </div>
  );
}

/**
 * One value, its page and "Fix it". On its own (the document's only value left) it also asks "Yes";
 * with others, the one button under the list says they are all right.
 */
export function ValueRow({
  value: v,
  single,
  lang,
  act,
}: {
  value: CardValue;
  single: boolean;
  lang: Language;
  act: Act;
}): JSX.Element {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(v.copy ?? '');
  const [problem, setProblem] = useState('');
  const shown = v.centimes !== undefined ? chf(v.centimes) : (v.text ?? '');
  const numeric = v.centimes !== undefined || v.type === 'date' || v.type === 'integer';
  // Saved here rather than through `act`, so a value Taxpresso can't read is explained next to it.
  const save = async (value: string | boolean) => {
    setProblem('');
    try {
      const next = await api.editFact(v.factId, value, lang);
      await act(() => Promise.resolve(next));
      setEditing(false);
    } catch (err) {
      // The reason starts with the key ("salary.gross: ..."): people don't need it.
      setProblem(
        err instanceof ApiError ? err.message.replace(/^[\w.]+: /, '') : td(lang, 'editFailed'),
      );
    }
  };
  return (
    <li class="value-row">
      <p class="value-line">
        <span>{v.item ? `${v.item} · ${v.label}` : v.label}</span>{' '}
        <strong class={numeric ? 'tnum' : undefined}>{shown}</strong>
        {v.page ? (
          <span class="muted small-text"> · {pg(lang, 'doc.page', { page: v.page })}</span>
        ) : null}
        {single ? <span class="value-ask"> {pg(lang, 'doc.right')}</span> : null}
      </p>
      {editing && v.type === 'boolean' ? (
        <div class="row-actions" role="group" aria-label={v.label}>
          {[true, false].map((b) => (
            <button type="button" class="ghost" key={String(b)} onClick={() => void save(b)}>
              {pg(lang, b ? 'yes' : 'no')}
            </button>
          ))}
          <button type="button" class="link" onClick={() => setEditing(false)}>
            {pg(lang, 'cancel')}
          </button>
        </div>
      ) : editing ? (
        <form
          class="row-actions"
          onSubmit={(e) => {
            e.preventDefault();
            void save(draft);
          }}
        >
          <input
            class="tnum fix-input"
            value={draft}
            aria-label={v.label}
            placeholder={td(lang, 'editHint')}
            onInput={(e) => setDraft((e.target as HTMLInputElement).value)}
          />
          <button type="submit" class="primary">
            {pg(lang, 'save')}
          </button>
          <button type="button" class="link" onClick={() => setEditing(false)}>
            {pg(lang, 'cancel')}
          </button>
        </form>
      ) : (
        <div class="row-actions">
          {single ? (
            <button
              type="button"
              class="primary"
              aria-label={`${pg(lang, 'yes')}: ${v.label} ${shown}`}
              onClick={() => void act(() => api.confirmFact(v.factId, lang))}
            >
              {pg(lang, 'yes')}
            </button>
          ) : null}
          {v.copy !== undefined || v.type === 'boolean' ? (
            <button
              type="button"
              class={single ? 'ghost' : 'link'}
              aria-label={`${pg(lang, 'fix')}: ${v.label}`}
              onClick={() => {
                setDraft(v.copy ?? '');
                setProblem('');
                setEditing(true);
              }}
            >
              {pg(lang, 'fix')}
            </button>
          ) : null}
        </div>
      )}
      {editing && problem ? (
        <p class="small-text problem" role="alert">
          {td(lang, 'editProblem')} <span class="muted">{problem}</span>
        </p>
      ) : null}
    </li>
  );
}

/** A hidden file field that uploads a file in place of another document (the browser page). */
export function useReplace(lang: Language, act: Act) {
  const input = useRef<HTMLInputElement>(null);
  const target = useRef('');
  const pick = (docId: string) => {
    target.current = docId;
    input.current?.click();
  };
  const field = (
    <input
      ref={input}
      type="file"
      hidden
      onChange={(e) => {
        const el = e.target as HTMLInputElement;
        const file = el.files?.[0];
        if (file) {
          void act(() => api.upload(file, lang, undefined, target.current)).then(
            () => (el.value = ''),
          );
        }
      }}
    />
  );
  return { pick, field };
}
