// The number (three-pages.md, principle 1): your tax for the year, big on "Your tax" and a thin
// strip on the other pages, with one "how sure" bar in words (Rough estimate, Getting close,
// Exact). What it rests on in one line; what Taxpresso worked out, last year and the breakdown one
// tap away. Every figure comes from the extension; this only words it.
import type { ComponentChildren, JSX } from 'preact';
import { Estimate } from './Estimate';
import type { Language } from './i18n';
import { isJourneyKey, tj } from './i18n-journey';
import { isSourceTaxKey, tst } from './i18n-source-tax';
import { th } from './i18n-held';
import { pg } from './i18n-pages';
import { day } from './i18n-planning';
import { to } from './i18n-tou-open';
import { LastYear } from './LastYear';
import { aboutFrancs, francs, roughFrancs } from './money';
import type { PageProps } from './page-props';
import { touReasonText } from './Planning';
import { Review } from './Review';
import { SourceList } from './Sources';
import type { Confidence, PagesFields } from './state-adapter';
import type { JourneyVars, State } from './types';
import { AskClaude, Why } from './ui';

/** The tax waits for a check on an income document to be settled (extension/src/journey.ts). */
export const heldBack = (state: State): boolean =>
  state.journey.stages.some((s) => s.id === 'tax' && s.status === 'check');

/** The tax as the card says it: "about CHF 8,900", "at least …", "at most …", or exact francs. */
export function taxFigure(
  state: State,
  confidence: Confidence | null,
  lang: Language,
): { prefix: string; amount: string } | null {
  const est = state.estimate;
  if (!state.journey.hasFigures || !est?.computed || est.total === null) return null;
  // A check sets an income document aside: a figure now would leave that income out.
  if (heldBack(state)) return null;
  const exact = confidence === 'exact';
  return {
    prefix:
      est.bound === 'most'
        ? th(lang, 'atMost')
        : est.bound === 'least'
          ? pg(lang, 'tax.atLeast')
          : exact
            ? ''
            : pg(lang, 'tax.about'),
    amount: exact ? francs(est.total) : roughFrancs(est.total),
  };
}

/**
 * The tax withheld at source next to the tax (extension/src/journey.ts, AtSource), in words: what
 * was withheld, then what comes back or is left to pay when it counts, or why that isn't said.
 * Whole francs when the tax is exact and every amount withheld is read from a document, else about.
 */
export function atSourceLines(
  state: State,
  confidence: Confidence | null,
  lang: Language,
): string[] {
  const a = state.journey.atSource;
  if (!a) return [];
  const exact = confidence === 'exact' && !a.estimate;
  const money = (c: number) => (exact ? francs(c) : roughFrancs(c));
  const withheld = pg(lang, a.estimate ? 'tax.withheldAbout' : 'tax.withheld', {
    amount: a.estimate ? roughFrancs(a.withheldCentimes) : francs(a.withheldCentimes),
  });
  const law = state.planning?.law;
  if (a.how === 'final') {
    const about = { year: state.taxYear, amount: francs(a.withheldCentimes) };
    return [
      law ? tst(lang, 'tax.withheldFinal', law, about) : pg(lang, 'tax.withheldFinal', about),
    ];
  }
  if (a.how === 'open' && a.passed) return [`${withheld} ${to(lang, 'withheldPassed', {}, law)}`];
  if (a.how === 'open') {
    const open = law ? tst(lang, 'tax.withheldOpen', law) : pg(lang, 'tax.withheldOpen');
    return [`${withheld} ${open}`];
  }
  if (a.balanceCentimes === undefined) {
    return [pg(lang, 'tax.withheldSoFar', { amount: francs(a.withheldCentimes) })];
  }
  const b = a.balanceCentimes;
  const rest =
    Math.abs(b) < 100
      ? pg(lang, 'tax.even')
      : b < 0
        ? pg(lang, exact ? 'tax.back' : 'tax.backAbout', { amount: money(-b) })
        : pg(lang, exact ? 'tax.owe' : 'tax.oweAbout', { amount: money(b) });
  return [
    `${withheld} ${rest}`,
    ...(law && a.churchLeftOut ? [tst(lang, 'tax.churchLeftOut', law)] : []),
  ];
}

/** The how-sure bar: three steps and the word, never color alone. */
export function Meter({ confidence, lang }: { confidence: Confidence; lang: Language }) {
  const n = confidence === 'rough' ? 1 : confidence === 'close' ? 2 : 3;
  return (
    <p class="meter" data-sure={confidence}>
      <span class="meter-bars" aria-hidden="true">
        {[1, 2, 3].map((i) => (
          <span key={i} class={i <= n ? 'on' : undefined} />
        ))}
      </span>
      <span class="sr-only">{pg(lang, 'sure.label', { word: '' })}</span>
      <span class="meter-word">{pg(lang, `sure.${confidence}`)}</span>
    </p>
  );
}

/** "From what you told us: about CHF 95,000 in salary, a couple, 1 child, Carouge." */
export function restsOn(state: State, pages: PagesFields, lang: Language): string | null {
  // The rough figures the tax counts now: those no document replaces yet.
  const told = pages.rough.people.flatMap((p) => p.figures.filter((f) => f.used));
  const docs = state.documents.some(
    (d) => d.kind && !['prior_declaration', 'official_declaration', 'other'].includes(d.kind),
  );
  if (docs) return pg(lang, told.length ? 'tax.both' : 'tax.docs');
  if (!told.length) return null;
  const find = (id: string) => pages.groups.basics.find((q) => q.questionId === id);
  const civil = find('civil_status')?.value;
  const children = find('children')?.value;
  const commune = find('commune');
  const place = commune?.options?.find((o) => o.value === commune.value)?.label;
  const facts = [
    ...told.map((f) => pg(lang, `told.${f.kind}`, { amount: francs(f.amount) })),
    ...(typeof civil === 'string'
      ? [
          pg(
            lang,
            civil === 'married' || civil === 'registered_partnership'
              ? 'told.couple'
              : 'told.single',
          ),
        ]
      : []),
    ...(typeof children === 'number' && children > 0
      ? [children === 1 ? pg(lang, 'told.childOne') : pg(lang, 'told.children', { n: children })]
      : []),
    ...(place ? [place] : []),
  ];
  return pg(lang, 'tax.told', { facts: facts.join(', ') });
}

/** Why the canton's engine computes no tax for this household, when that is so. */
export const stoppedBy = (state: State): string[] => state.estimate?.stopped ?? [];

/** What the engine still has to be told before there is a tax, when only that is missing. */
export const askedBy = (state: State): string[] => state.estimate?.asks ?? [];

/** The big card on "Your tax". */
export function TaxCard(p: PageProps): JSX.Element {
  const { state, pages, lang } = p;
  const year = state.taxYear;
  const c = pages.confidence;
  const figure = taxFigure(state, c, lang);
  const est = state.estimate;
  // An earlier year takes its documents' figures: no rough income is asked there.
  const over = !pages.rough.open;
  const capital = state.journey.stages.find((s) => s.id === 'tax')?.vars.capital;
  // How far the documents moved it from what the rough numbers said (the extension notes that).
  const moved = pages.rough.moved ?? 0;
  const rests = restsOn(state, pages, lang);
  const facts = state.journey.about;
  const lastYear = state.lastYear || (state.review && state.review.status !== 'none');
  const held = heldBack(state);
  // Documents the assistant hasn't read yet (not identified, or known but unread).
  const toRead = state.documents.filter(
    (d) => d.status === 'unknown' || d.status === 'read',
  ).length;
  // Situations the canton's engine can't compute yet: the reason, never "add an income".
  const stopped = stoppedBy(state);
  // Only an answer is missing: its question follows the card; skipped for good, the reason says it.
  const asked = askedBy(state);
  /** An income is in, and the tax waits for something else: the commune. */
  const needs = est && !est.computed && state.journey.incomeGiven ? est.missing.join(', ') : '';
  const follows = pages.groups.detail.some((q) => !q.answered);
  // The breakdown only next to a figure: never "Computed, CHF 0.00" with nothing counted.
  const breakdown = Boolean(figure && est?.computed);
  // What the figure counts that nobody said yet: it moves as they answer.
  const taken = figure && est?.computed ? (est.taken ?? []) : [];
  return (
    <>
      <section class="hero" aria-labelledby="tax-title">
        <h2 id="tax-title" class="hero-title">
          {pg(lang, 'tax.title', { year })}
        </h2>
        {figure ? (
          <>
            <p class="hero-amount">
              {figure.prefix ? <span class="hero-about">{figure.prefix} </span> : null}
              <span class="tnum">{figure.amount}</span>
            </p>
            {c ? <Meter confidence={c} lang={lang} /> : null}
            {c === 'close' && est?.computed && est.estimates.length ? (
              // Everything may be in and still not exact: the breakdown says which part.
              <p class="hero-line">{pg(lang, 'tax.estimate')}</p>
            ) : null}
            {(est?.computed ? (est.leftOut ?? []) : []).map((why) => (
              // Why it is "at most" or "at least": what the tax doesn't count, and what it would do.
              <p key={why} class="hero-line">
                {why}
              </p>
            ))}
            {atSourceLines(state, c, lang).map((line) => (
              <p key={line} class="hero-line hero-strong">
                {line}
              </p>
            ))}
            {Math.abs(moved) >= 1000 ? (
              <p class="hero-line">
                {pg(lang, moved < 0 ? 'tax.less' : 'tax.more', {
                  amount: aboutFrancs(Math.abs(moved)),
                })}
              </p>
            ) : null}
            {capital ? (
              <p class="hero-line">{pg(lang, 'tax.capital', { amount: francs(capital) })}</p>
            ) : null}
            <p class="hero-line">
              {rests ? `${rests} ` : null}
              <button type="button" class="hero-link" onClick={p.openBasics}>
                {pg(lang, 'change')}
              </button>
            </p>
          </>
        ) : (
          <>
            <p class="hero-empty">
              {held
                ? pg(lang, 'tax.held')
                : toRead && !over
                  ? pg(lang, toRead === 1 ? 'tax.toReadOne' : 'tax.toRead')
                  : stopped.length
                    ? pg(lang, 'tax.stopped')
                    : asked.length
                      ? pg(lang, follows ? 'tax.asks' : 'tax.asksHere')
                      : needs
                        ? pg(lang, 'tax.needs', { what: needs })
                        : pg(lang, over ? 'tax.over' : 'tax.noIncome')}
            </p>
            {held ? null : asked.length && !toRead ? (
              follows ? null : (
                asked.map((what) => (
                  <p key={what} class="hero-line">
                    {what}
                  </p>
                ))
              )
            ) : over ? null : stopped.length && !toRead ? (
              <>
                {stopped.map((why) => (
                  <p key={why} class="hero-line">
                    {why}
                  </p>
                ))}
                <p class="hero-line">
                  <button type="button" class="hero-link" onClick={p.openBasics}>
                    {pg(lang, 'change')}
                  </button>
                </p>
              </>
            ) : toRead ? (
              // A document waits: the assistant reads it first; a rough income is the other way.
              <div class="hero-actions">
                <AskClaude
                  text={pg(lang, 'doc.readPrompt')}
                  label={pg(lang, 'doc.askRead')}
                  primary
                  lang={lang}
                />
                <button type="button" class="hero-link" onClick={p.openBasics}>
                  {pg(lang, 'tax.orRough')}
                </button>
              </div>
            ) : (
              <button type="button" class="hero-btn" onClick={p.openBasics}>
                {pg(lang, needs ? 'tax.addIt' : 'tax.addIncome')}
              </button>
            )}
          </>
        )}
      </section>
      {facts.length || lastYear || breakdown || taken.length ? (
        <div class="card disclosures">
          {taken.length ? (
            <details class="disclosure">
              <summary>{pg(lang, 'tax.taken', { n: taken.length })}</summary>
              <ul class="facts">
                {taken.map((what) => (
                  <li key={what} class="fact">
                    <p class="fact-text">{what}</p>
                  </li>
                ))}
              </ul>
            </details>
          ) : null}
          {facts.length ? (
            <details class="disclosure">
              <summary>{pg(lang, 'tax.worked', { n: facts.length })}</summary>
              <WorkedOut state={state} lang={lang} />
            </details>
          ) : null}
          {lastYear ? (
            <details class="disclosure">
              <summary>{pg(lang, 'tax.lastYear')}</summary>
              <div class="disclosure-body">
                <LastYear view={state.lastYear} year={year} lang={lang} />
                {state.review && state.review.status !== 'none' ? (
                  <Review view={state.review} taxYear={year} lang={lang} />
                ) : null}
              </div>
            </details>
          ) : null}
          {breakdown && est?.computed ? (
            <details class="disclosure">
              <summary>{pg(lang, 'tax.why')}</summary>
              <div class="disclosure-body">
                <Estimate
                  view={est}
                  sure={c ?? 'rough'}
                  figure={figure ? `${figure.prefix} ${figure.amount}` : ''}
                  toConfirm={state.toConfirm}
                  lang={lang}
                  cantonName={state.canton?.name}
                />
              </div>
            </details>
          ) : null}
        </div>
      ) : null}
    </>
  );
}

/** Under the tax on the strip: "CHF 1,900 back" or "CHF 1,200 to pay", when the tax at source counts. */
function stripBalance(state: State, confidence: Confidence | null, lang: Language): string | null {
  const a = state.journey.atSource;
  const b = a?.balanceCentimes;
  if (!a || a.how !== 'counts' || b === undefined || Math.abs(b) < 100) return null;
  const amount =
    confidence === 'exact' && !a.estimate
      ? francs(Math.abs(b))
      : `${pg(lang, 'tax.about')} ${roughFrancs(Math.abs(b))}`;
  return pg(lang, b < 0 ? 'strip.back' : 'strip.owe', { amount });
}

/** The thin strip on "Pay less" and "File": the tax, and what the page adds to it. */
export function TaxStrip({
  state,
  pages,
  lang,
  children,
}: {
  state: State;
  pages: PagesFields;
  lang: Language;
  children?: ComponentChildren;
}): JSX.Element {
  const figure = taxFigure(state, pages.confidence, lang);
  const balance = figure ? stripBalance(state, pages.confidence, lang) : null;
  return (
    <div class="strip">
      <div class="strip-part">
        <span class="strip-label">{pg(lang, 'tax.title', { year: state.taxYear })}</span>
        <span class="strip-amount">
          {figure ? (
            <>
              {figure.prefix ? <span class="strip-about">{figure.prefix} </span> : null}
              <span class="tnum">{figure.amount}</span>
            </>
          ) : (
            <span class="strip-none">
              {pg(
                lang,
                heldBack(state)
                  ? 'strip.held'
                  : stoppedBy(state).length
                    ? 'tax.stopped'
                    : askedBy(state).length
                      ? 'strip.asks'
                      : 'tax.noIncome',
              )}
            </span>
          )}
        </span>
        {balance ? <span class="strip-sub">{balance}</span> : null}
      </div>
      {children ??
        (figure && pages.confidence ? (
          <span class={`chip ${pages.confidence === 'exact' ? 'chip-verified' : 'chip-estimate'}`}>
            {pg(lang, `sure.${pages.confidence}`)}
          </span>
        ) : null)}
    </div>
  );
}

type Fact = State['journey']['about'][number];

/** A fact's own words in the page's language. */
const inLang = (words: Fact['text'], lang: Language): string => words?.[lang] ?? '';

function vars(v: JourneyVars, lang: Language): Record<string, string | number> {
  return {
    ...(v.n !== undefined ? { n: v.n } : {}),
    ...(v.year !== undefined ? { year: v.year } : {}),
    ...(v.amount !== undefined ? { amount: francs(v.amount) } : {}),
    ...(v.date !== undefined
      ? { date: v.departure ? to(lang, 'departureDay') : day(v.date, lang) }
      : {}),
  };
}

/** A fact in one short sentence: the extension's own words, or the TOU facts worded from their id. */
export function factText(f: Fact, state: State, lang: Language): string {
  const own = inLang(f.text, lang);
  if (own) return own;
  const law = state.planning?.law;
  if (law) {
    const key = f.id === 'tou_already' ? `fact.tou_already.${f.who ?? 'p1'}` : `fact.${f.id}`;
    if (isSourceTaxKey(key)) return tst(lang, key, law, vars(f.vars, lang));
  }
  if (f.id === 'tou_already') return tj(lang, `fact.tou_already.${f.who ?? 'p1'}`);
  const key = `fact.${f.id}`;
  return isJourneyKey(key) ? tj(lang, key, vars(f.vars, lang)) : '';
}

/** Why a fact holds: its own words, or for a compulsory TOU the cases that make it so. */
function whyOf(f: Fact, state: State, lang: Language): string[] {
  if (f.why) return [inLang(f.why, lang)];
  const tou = state.planning?.tou;
  if (f.id !== 'tou_compulsory' || !tou) return [];
  return tou.reasons
    .filter((r) => r.status === 'yes')
    .map((r) => touReasonText(tou, r.id, lang, state.planning?.law));
}

/** "What Taxpresso worked out": each fact one sentence, why and its sources behind "Why?". */
export function WorkedOut({ state, lang }: { state: State; lang: Language }): JSX.Element {
  return (
    <ul class="facts">
      {state.journey.about.map((f, i) => {
        const text = factText(f, state, lang);
        if (!text) return null;
        const why = whyOf(f, state, lang);
        const sources = f.sources ?? [];
        return (
          <li key={`${f.id}-${i}`} class="fact">
            <p class="fact-text">{text}</p>
            {why.length || sources.length ? (
              <Why lang={lang}>
                {why.length > 1 ? (
                  <ul>
                    {why.map((w) => (
                      <li key={w}>{w}</li>
                    ))}
                  </ul>
                ) : why.length ? (
                  <p>{why[0]}</p>
                ) : null}
                {sources.length ? (
                  <>
                    <p class="why-sub">{pg(lang, 'sources')}</p>
                    <SourceList sources={sources} />
                  </>
                ) : null}
              </Why>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}
