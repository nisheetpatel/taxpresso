// "Before 31 December" beyond the 3a room, and the TOU decision (SPEC.md section 8, groups B and
// C; docs/design/2-optimizations.html): a pension fund buy-in, the 3a catch-up, and for people
// taxed at source the comparison, the deadline, the irreversibility and an explicit decision.
// Every figure comes from the extension (extension/src/planning.ts); this page only shows them.
import './planning.css';
import { useState } from 'preact/hooks';
import type { JSX } from 'preact';
import { documentsOf } from './cited';
import { SourceList } from './Sources';
import { api } from './api';
import { t, type Language } from './i18n';
import { tj } from './i18n-journey';
import {
  assumption,
  assumptionList,
  day,
  onlyWith,
  pck,
  type PlanningMessageKey,
  touDay,
  tp,
} from './i18n-planning';
import { to } from './i18n-tou-open';
import { pg } from './i18n-pages';
import { isSourceTaxKey, lawText, tst } from './i18n-source-tax';
import { aboutFrancs, francs } from './money';
import { t3a } from './i18n-pillar3a';
import type { PlannedState, State } from './types';
import type { Estimate, ExtraPay, LawView, PlanningField, PlanningState } from './types-planning';

type Act = (fn: () => Promise<State>, label?: string) => Promise<boolean>;
/** A year that is over keeps its TOU choice, without the plans before 31 December. */
type WithPlanning = State & { planning: PlanningState };

interface Props {
  /** A year whose plans before 31 December apply (types.ts, isPlanned). */
  state: PlannedState;
  lang: Language;
  act: Act;
}

/** "1 200", "1'200", "95k" -> CHF; empty -> undefined. */
function parseChf(text: string): number | undefined {
  const s = text
    .trim()
    .toLowerCase()
    .replace(/[’'\s,]/g, '')
    .replace(/^chf/, '');
  if (s === '') return undefined;
  const k = s.endsWith('k');
  const n = Number(k ? s.slice(0, -1) : s);
  return Number.isFinite(n) && n >= 0 ? Math.round(k ? n * 1000 : n) : undefined;
}

/** A CHF field that saves on blur or Enter. Emptying it clears the figure. */
function MoneyField(p: {
  id: string;
  label: string;
  hint?: string;
  centimes: number | null;
  onSave: (chf: number) => void;
}) {
  const [text, setText] = useState(p.centimes === null ? '' : String(Math.round(p.centimes / 100)));
  const save = () => {
    const value = parseChf(text);
    if (value === undefined) {
      if (text.trim() === '' && p.centimes !== null) p.onSave(0);
      return;
    }
    if (p.centimes === null || value * 100 !== p.centimes) p.onSave(value);
  };
  return (
    <div class="pl-field">
      <label for={p.id}>{p.label}</label>
      <input
        id={p.id}
        class="tnum"
        inputMode="numeric"
        placeholder="CHF"
        value={text}
        aria-describedby={p.hint ? `${p.id}-hint` : undefined}
        onInput={(e) => setText((e.target as HTMLInputElement).value)}
        onBlur={save}
        onKeyDown={(e) => e.key === 'Enter' && save()}
      />
      {p.hint ? (
        <span id={`${p.id}-hint`} class="pl-hint">
          {p.hint}
        </span>
      ) : null}
    </div>
  );
}

function Saving({
  saving,
  lang,
  canton,
}: {
  saving: Estimate;
  lang: Language;
  canton: string | undefined;
}) {
  return (
    <div class="pl-figure pl-figure-good">
      <span>{tp(lang, 'saving')}</span>
      <strong class="tnum">{aboutFrancs(saving.totalCentimes)}</strong>
      <span class="pl-hint tnum">
        {tp(lang, pck('split', canton), {
          icc: francs(saving.cantonalCentimes),
          ifd: francs(saving.federalCentimes),
        })}
      </span>
    </div>
  );
}

/** Church tax is taken at source, and Taxpresso has none for the ordinary tax (packages/optimizer). */
const CHURCH_LEFT_OUT = 'church_tax_left_out';

function How({
  assumptions,
  sources,
  lang,
  law,
}: {
  assumptions: string[];
  sources: string[];
  lang: Language;
  law?: LawView | undefined;
}) {
  // Only assumptions that have words: never an empty bullet.
  const how = assumptionList(lang, assumptions, law);
  return (
    <details class="pl-how">
      <summary>{tp(lang, 'how')}</summary>
      {how.length ? (
        <ul>
          {how.map((a) => (
            <li key={a}>{a}</li>
          ))}
        </ul>
      ) : null}
      <p>{tp(lang, 'sources')}</p>
      <SourceList sources={documentsOf(sources)} />
    </details>
  );
}

const whoLabel = (person: string, couple: boolean, lang: Language) =>
  couple ? t(lang, person === 'p2' ? 'p2Short' : 'p1Short') : undefined;

function useSave(lang: Language, act: Act) {
  return (person: string, field: PlanningField, value: number | boolean | string) =>
    void act(() => api.planning(person, field, value, lang));
}

/**
 * A case that makes TOU compulsory, in words, with its threshold: on the TOU card, and as why a
 * compulsory TOU is one in "About you" (Simple.tsx). Another canton's cases come with its law.
 */
export function touReasonText(
  tou: PlanningState['tou'],
  id: string,
  lang: Language,
  law?: LawView,
): string {
  const own = law?.reasons[id as keyof LawView['reasons']];
  if (own) return lawText(own, lang);
  const free = tou.thresholds.wealthFree;
  return tp(lang, `reason.${id}` as PlanningMessageKey, {
    amount: francs(
      id === 'gross' ? tou.thresholds.grossCentimes : (tou.thresholds.otherIncomeCentimes ?? 0),
    ),
    single: francs(free?.single ?? 0),
    couple: francs(free?.coupleOrSingleParent ?? 0),
    child: francs(free?.perDependant ?? 0),
  });
}

/** A text of the card: the canton's own words for it when it has a law, else Geneva's. */
const touText = (
  lang: Language,
  law: LawView | undefined,
  key: PlanningMessageKey,
  vars: Record<string, string> = {},
): string =>
  law && isSourceTaxKey(key)
    ? tst(lang, key, law, { place: lawText(law.place, lang), ...vars })
    : tp(lang, key, vars);

type Open = NonNullable<PlanningState['tou']['open']>;

/** What the comparison gives while how the pay came is open: a side when both ends are on it. */
export function openDifference(
  { lowCentimes: low, highCentimes: high }: Open,
  lang: Language,
): { text: string; hint?: string; good?: true } {
  const amounts = {
    low: aboutFrancs(Math.abs(low)),
    high: high === undefined ? '' : aboutFrancs(Math.abs(high)),
  };
  if (low >= 1000) {
    return {
      text: to(lang, high === undefined ? 'atLeastBack' : 'betweenBack', amounts),
      good: true,
    };
  }
  if (high !== undefined && high <= -1000) return { text: to(lang, 'betweenMore', amounts) };
  const side = (c: number) =>
    Math.abs(c) < 1000
      ? tp(lang, 'touSame')
      : tp(lang, c > 0 ? 'touBack' : 'touMore', { amount: aboutFrancs(Math.abs(c)) });
  return {
    text: to(lang, 'notSettled'),
    hint:
      high === undefined
        ? to(lang, 'sameEachMonth', { low: side(low) })
        : to(lang, 'fromTo', { low: side(low), high: side(high) }),
  };
}

const EXTRA_PAY = ['none', 'thirteenth', 'bonus'] as const satisfies readonly ExtraPay[];

/** How the pay came: two short questions at the most, only while they can change the comparison. */
function PayQuestions({
  planning,
  year,
  couple,
  lang,
  save,
}: {
  planning: PlanningState;
  year: string;
  couple: boolean;
  lang: Language;
  save: ReturnType<typeof useSave>;
}): JSX.Element | null {
  const people = planning.inputs.filter((i) => i.ask.length);
  if (!people.length) return null;
  return (
    <div class="pl-questions">
      {planning.touSettles ? <p class="small-text">{lawText(planning.touSettles, lang)}</p> : null}
      {people.map((i) => (
        <fieldset class="pl-person" key={i.person}>
          {couple ? <legend>{whoLabel(i.person, couple, lang)}</legend> : null}
          {i.ask.includes('months') ? (
            <div class="pl-field">
              <label for={`tou-months-${i.person}`}>{to(lang, 'monthsWorked', { year })}</label>
              <select
                id={`tou-months-${i.person}`}
                class="select"
                value={i.monthsWorked === null ? '' : String(i.monthsWorked)}
                onChange={(e) =>
                  save(i.person, 'monthsWorked', Number((e.target as HTMLSelectElement).value))
                }
              >
                <option value="" disabled>
                  {to(lang, 'monthsNone')}
                </option>
                {Array.from({ length: 12 }, (_, n) => 12 - n).map((n) => (
                  <option key={n} value={String(n)}>
                    {n}
                  </option>
                ))}
              </select>
            </div>
          ) : null}
          {i.ask.includes('extra_pay') ? (
            <div class="pl-field">
              <label for={`tou-extra-${i.person}`}>{to(lang, 'extraPay')}</label>
              <select
                id={`tou-extra-${i.person}`}
                class="select"
                value={i.extraPay ?? ''}
                onChange={(e) => save(i.person, 'extraPay', (e.target as HTMLSelectElement).value)}
              >
                <option value="" disabled>
                  {to(lang, 'monthsNone')}
                </option>
                {EXTRA_PAY.map((x) => (
                  <option key={x} value={x}>
                    {to(lang, `extra.${x}`)}
                  </option>
                ))}
              </select>
            </div>
          ) : null}
        </fieldset>
      ))}
    </div>
  );
}

/**
 * The TOU choice, inside its card of "Pay less" (three-pages.md, A5) when it is a real choice: the
 * comparison, the deadline, that it can't be undone, and an explicit decision.
 */
/** TOU outlives its year (open until 31 March of the next one): a year that is over shows it too. */
export function TouCard({
  state,
  lang,
  act,
}: Omit<Props, 'state'> & { state: WithPlanning }): JSX.Element | null {
  const planning: PlanningState = state.planning;
  const tou = planning.tou;
  // The year the question is about: it stays open until 31 March of the next one.
  const year = String(state.taxYear);
  const [understood, setUnderstood] = useState(false);
  const [changing, setChanging] = useState(false);
  const save = useSave(lang, act);
  if (!tou.applies) return null;
  const couple = state.people.length > 1;
  const deadline = touDay(tou, lang);
  const diff = tou.differenceCentimes;
  const open = tou.open ? openDifference(tou.open, lang) : undefined;
  const compulsory = tou.mode === 'in_place' || tou.mode === 'compulsory';
  // It may be compulsory: they can still ask for it, but not asking is no choice (./tou-open.ts).
  const check = tou.mode === 'check';
  const recorded =
    tou.decision?.choice === 'request' || tou.mode === 'choice' ? tou.decision : undefined;
  const reasons = tou.reasons.filter((r) => r.status === (compulsory ? 'yes' : 'check'));
  const law = planning.law;
  const reasonText = (id: string) => touReasonText(tou, id, lang, law);
  const say = (key: PlanningMessageKey, vars?: Record<string, string>) =>
    touText(lang, law, key, vars);
  // What to do, in the canton's words, and its page or form.
  const howTo = (kind: 'request' | 'compulsory'): Record<string, string> =>
    law ? { how: lawText(law[kind].how, lang) } : {};
  const link = law ? (
    <p class="small-text">
      <a href={law.request.url} target="_blank" rel="noopener noreferrer">
        {lawText(law.request.label, lang)}
      </a>
    </p>
  ) : null;
  const decide = async (choice: 'request' | 'decline') => {
    if (await act(() => api.decide(choice, understood, lang))) {
      setChanging(false);
      setUnderstood(false);
    }
  };
  const atSource = planning.inputs.filter((i) => i.taxedAtSource);
  const churchLeftOut = tou.assumptions.includes(CHURCH_LEFT_OUT);

  // TOU already in place or compulsory is a fact ("About you"), never a choice (docs/design/simple.md).
  const fact = compulsory;
  let decision: JSX.Element;
  if (fact) {
    decision = (
      <>
        <p class="pl-next">
          {say('touNextCompulsory', { date: deadline, ...howTo('compulsory') })}
        </p>
        {link}
      </>
    );
  } else if (tou.deadlinePassed) {
    decision = <></>;
  } else if (tou.mode === 'unknown' && !recorded) {
    // Whether TOU is compulsory isn't known yet: the questions below come first.
    decision = <p class="muted small-text">{say('touAnswerFirst')}</p>;
  } else if (recorded && !changing) {
    const date = day(recorded.decidedAt, lang);
    decision = (
      <div class="pl-decided">
        <p>
          <strong>
            {say(recorded.choice === 'request' ? 'touChosenRequest' : 'touChosenDecline', {
              date,
            })}
          </strong>
        </p>
        {recorded.choice === 'request' ? (
          <>
            <p class="pl-next">{say('touNextRequest', { date: deadline, ...howTo('request') })}</p>
            {link}
          </>
        ) : null}
        <button type="button" class="link" onClick={() => setChanging(true)}>
          {tp(lang, 'touChange')}
        </button>
      </div>
    );
  } else if (diff === undefined && !open) {
    decision = <p class="muted small-text">{tp(lang, 'touNeedComparison')}</p>;
  } else {
    decision = (
      <div class="pl-decide">
        {check ? <p class="small-text">{to(lang, 'requestOnly')}</p> : null}
        <label class="pl-check">
          <input
            type="checkbox"
            checked={understood}
            onChange={(e) => setUnderstood((e.target as HTMLInputElement).checked)}
          />
          <span>{say('touUnderstand')}</span>
        </label>
        <div class="pl-buttons">
          <button
            type="button"
            class="primary"
            disabled={!understood}
            onClick={() => void decide('request')}
          >
            {say('touRequest')}
          </button>
          {check ? null : (
            <button type="button" class="ghost" onClick={() => void decide('decline')}>
              {tp(lang, 'touDecline', { year })}
            </button>
          )}
        </div>
        {link}
      </div>
    );
  }

  return (
    <div class="pl-body pl-tou">
      <div class="pl-tou-head">
        <div class="pl-tou-intro">
          <p class="muted">
            <i>{say('touOfficial')}</i>.{' '}
            {tou.mode === 'choice' ? tp(lang, 'touLead') : to(lang, 'with')}
          </p>
        </div>
        <span class={`chip ${tou.deadlinePassed ? 'chip-fix' : 'chip-estimate'}`}>
          {tp(lang, tou.deadlinePassed ? 'touDeadlinePassed' : 'touDeadline', { date: deadline })}
        </span>
      </div>

      {fact || check ? (
        <div class={`banner ${fact ? 'banner-estimate' : 'banner-fix'}`}>
          <strong>
            {say(fact ? 'touCompulsoryYes' : 'touCompulsoryCheck', { date: deadline })}
          </strong>
          <ul class="pl-reasons">
            {reasons.map((r) => (
              <li key={r.id}>
                {reasonText(r.id)} <span class="pl-source tnum">({r.source})</span>
                {check && planning.touWhy?.[r.id] ? (
                  <p class="small-text">{lawText(planning.touWhy[r.id]!, lang)}</p>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {tou.problem && tou.problem !== 'no_income' ? (
        <p class="banner banner-fix">
          {tou.problem === 'property_not_counted'
            ? to(lang, 'property')
            : say(
                tou.problem === 'mixed_couple'
                  ? 'touMixed'
                  : tou.problem === 'benefits_unknown'
                    ? 'touBenefitsUnknown'
                    : 'touIncomeNotCounted',
              )}
        </p>
      ) : (
        <div class="pl-figures">
          <div class="pl-figure">
            <span>{tp(lang, 'touWithheld')}</span>
            <strong class="tnum">
              {tou.withheld ? francs(tou.withheld.totalCentimes) : tp(lang, 'touNotKnown')}
            </strong>
            {tou.withheld ? (
              <span class="pl-hint">
                {tou.withheld.people
                  .map(
                    (p) =>
                      `${couple ? `${whoLabel(p.person, couple, lang)}${lang === 'fr' ? ' : ' : ': '}` : ''}${tp(
                        lang,
                        `from.${p.from}`,
                        { tariff: p.tariff ?? '' },
                      )}`,
                  )
                  .join(' · ')}
              </span>
            ) : null}
          </div>
          <div class="pl-figure">
            <span>{tp(lang, 'touOrdinary')}</span>
            {tou.ordinary ? (
              <strong class="tnum">{aboutFrancs(tou.ordinary.totalCentimes)}</strong>
            ) : (
              <span class="pl-hint">{tp(lang, 'touNeedSalary')}</span>
            )}
          </div>
          <div
            class={`pl-figure${(diff !== undefined && diff > 0) || open?.good ? ' pl-figure-good' : ''}`}
          >
            <span>{tp(lang, 'touDifference')}</span>
            {diff !== undefined || open ? (
              <span class="chip chip-estimate">{tp(lang, 'estimate')}</span>
            ) : null}
            {diff !== undefined ? (
              <strong class="tnum">
                {Math.abs(diff) < 1000
                  ? tp(lang, 'touSame')
                  : tp(lang, diff > 0 ? 'touBack' : 'touMore', {
                      amount: aboutFrancs(Math.abs(diff)),
                    })}
              </strong>
            ) : open ? (
              <>
                <strong class="tnum">{open.text}</strong>
                {open.hint ? <span class="pl-hint tnum">{open.hint}</span> : null}
              </>
            ) : (
              <span class="pl-hint">{tp(lang, 'touNotKnown')}</span>
            )}
          </div>
        </div>
      )}

      {tou.plannedBuyInCentimes && (diff !== undefined || open) ? (
        <p class="small-text">
          {to(lang, 'plannedBuyIn', { amount: francs(tou.plannedBuyInCentimes) })}
        </p>
      ) : null}

      <PayQuestions planning={planning} year={year} couple={couple} lang={lang} save={save} />

      {churchLeftOut && (diff !== undefined || open) ? (
        // It changes the figure just above, so it isn't kept behind "How is this calculated?".
        <p class="small-text">{assumptionList(lang, [CHURCH_LEFT_OUT], law)[0]}</p>
      ) : null}

      {tou.missingWithheld.length ? (
        <p class="small-text muted">
          {law?.noTable
            ? tst(lang, 'touNoTable', law, { place: lawText(law.place, lang) })
            : tp(lang, 'touWithheldLater')}
        </p>
      ) : null}

      {atSource.some(
        (i) => tou.withheld?.people.find((w) => w.person === i.person)?.from !== 'certificate',
      ) ? (
        // The tax withheld and the tariff come from documents or the chat; corrections here.
        <details class="change">
          <summary>{tj(lang, 'change')}</summary>
          <div class="pl-inputs">
            {tou.missingWithheld.length ? (
              <p class="small-text">{tp(lang, 'touNeedWithheld', { year })}</p>
            ) : null}
            {atSource.map((i) =>
              tou.withheld?.people.find((w) => w.person === i.person)?.from ===
              'certificate' ? null : (
                <fieldset class="pl-person" key={i.person}>
                  {couple ? <legend>{whoLabel(i.person, couple, lang)}</legend> : null}
                  <MoneyField
                    key={`w-${i.withheld ?? ''}`}
                    id={`tou-withheld-${i.person}`}
                    label={tp(lang, 'touWithheldLabel')}
                    centimes={i.withheld}
                    onSave={(v) => save(i.person, 'withheld', v)}
                  />
                  {law?.noTable ? null : (
                    <div class="pl-field">
                      <label for={`tou-tariff-${i.person}`}>{say('touTariffLabel')}</label>
                      <select
                        id={`tou-tariff-${i.person}`}
                        class="select"
                        value={i.tariff ?? ''}
                        onChange={(e) =>
                          save(i.person, 'tariff', (e.target as HTMLSelectElement).value)
                        }
                      >
                        <option value="" disabled>
                          {tp(lang, 'touTariffNone')}
                        </option>
                        {planning.tariffs.map((code) => (
                          <option key={code} value={code}>
                            {code}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </fieldset>
              ),
            )}
          </div>
        </details>
      ) : null}

      {!fact ? (
        <div class="pl-questions">
          {tou.mode === 'unknown' ? <p class="small-text">{say('touCompulsoryUnknown')}</p> : null}
          {(
            [
              ['other_income', 'otherIncome', planning.otherIncome],
              ['taxable_wealth', 'taxableWealth', planning.taxableWealth],
            ] as const
          ).map(([id, field, value]) => (
            <div class="pl-question" key={id}>
              <span id={`tou-q-${id}`}>{reasonText(id)}</span>
              <div class="pl-toggle" role="group" aria-labelledby={`tou-q-${id}`}>
                {[true, false].map((v) => (
                  <button
                    type="button"
                    key={String(v)}
                    aria-pressed={value === v}
                    onClick={() => value !== v && save('p1', field, v)}
                  >
                    {tp(lang, v ? 'yes' : 'no')}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : null}

      <p class="banner banner-fix pl-warn" role="note">
        <strong>{tp(lang, 'touIrrevocable')}</strong>
      </p>

      {decision}

      {law?.notes.length ? (
        <ul class="pl-facts">
          {law.notes.map((n) => (
            <li key={n.source}>{lawText(n.text, lang)}</li>
          ))}
        </ul>
      ) : null}

      <How
        assumptions={tou.assumptions.filter((a) => a !== CHURCH_LEFT_OUT)}
        sources={tou.sources}
        lang={lang}
        law={law}
      />
    </div>
  );
}

export function LppCard({ state, lang, act }: Props) {
  const { lpp, inputs, needsTou } = state.planning;
  const canton = state.canton?.code;
  const save = useSave(lang, act);
  const couple = inputs.length > 1;
  const year = state.taxYear;
  const over = lpp.people.find((p) => p.overCapacity);
  return (
    <div class="pl-body">
      <p class="muted small-text">{tp(lang, 'lppLead')}</p>
      <details class="change">
        <summary>{tj(lang, 'change')}</summary>
        {inputs.map((i) => (
          <fieldset class="pl-person" key={i.person}>
            {couple ? <legend>{whoLabel(i.person, couple, lang)}</legend> : null}
            <MoneyField
              key={`c-${i.lppCapacity ?? ''}`}
              id={`lpp-cap-${i.person}`}
              label={tp(lang, 'lppCapacity')}
              hint={tp(lang, 'lppCapacityHint')}
              centimes={i.lppCapacity}
              onSave={(v) => save(i.person, 'lppCapacity', v)}
            />
            <MoneyField
              key={`a-${i.lppAmount ?? ''}`}
              id={`lpp-amount-${i.person}`}
              label={tp(lang, 'lppAmount')}
              centimes={i.lppAmount}
              onSave={(v) => save(i.person, 'lppAmount', v)}
            />
          </fieldset>
        ))}
      </details>
      {over ? (
        <p class="banner banner-fix">
          {tp(lang, 'lppOver', { cap: francs(over.capacityCentimes ?? 0) })}
        </p>
      ) : lpp.saving ? (
        <Saving saving={lpp.saving} lang={lang} canton={canton} />
      ) : lpp.held === 'tou_costs_more' || lpp.held === 'tou_open' ? null : (
        <p class="pl-hint">
          {lpp.problem === 'no_tax'
            ? lpp.assumptions.map((a) => assumption(lang, a)).join(' ')
            : lpp.problem === 'not_computed' || lpp.held
              ? pg(lang, 'save.notComputed')
              : tp(lang, lpp.problem === 'no_income' ? 'lppNoSalary' : 'lppNoAmount')}
        </p>
      )}
      {lpp.capacityUnknown && !over ? (
        <p class="small-text">{tp(lang, 'lppCapacityUnknown')}</p>
      ) : null}
      {needsTou ? <p class="banner banner-estimate">{onlyWith(lang, state.planning)}</p> : null}
      <ul class="pl-facts">
        <li>
          <strong>{tp(lang, 'lppThreeYears')}</strong>
        </li>
        <li>{tp(lang, 'lppPaidInYear', { year })}</li>
        <li>{tp(lang, 'lppHome')}</li>
        <li>{tp(lang, pck('lppAttestation', canton))}</li>
      </ul>
      <How assumptions={lpp.assumptions} sources={lpp.sources} lang={lang} />
    </div>
  );
}

export function CatchUpCard({ state, lang, act }: Props) {
  const canton = state.canton?.code;
  const { catchUp, inputs, needsTou } = state.planning;
  const save = useSave(lang, act);
  const couple = inputs.length > 1;
  const cap = francs(catchUp.capInYearCentimes);
  return (
    <div class="pl-body">
      <p class="muted small-text">{tp(lang, 'cuLead')}</p>
      <ul class="pl-statuses small-text">
        {inputs.map((i) => {
          const r = catchUp.people.find((p) => p.person === i.person);
          const amount = francs(r?.catchUpCentimes ?? 0);
          const status =
            !r || r.status === 'unknown'
              ? tp(lang, 'cuUnknown')
              : r.status === 'not_allowed'
                ? t3a(lang, 'catchUpNotAllowed')
                : r.status === 'no_gap'
                  ? tp(lang, 'cuNoGap')
                  : tp(lang, r.isMaximum ? 'cuPossibleMax' : 'cuPossible', { amount });
          return (
            <li key={i.person}>
              {couple ? <strong>{whoLabel(i.person, couple, lang)}: </strong> : null}
              {status}
              {r?.status === 'pay_this_year_first' ? ` ${tp(lang, 'cuFirst')}` : ''}
            </li>
          );
        })}
      </ul>
      <details class="change">
        <summary>{tj(lang, 'change')}</summary>
        {inputs.map((i) => (
          <fieldset class="pl-person" key={i.person}>
            {couple ? <legend>{whoLabel(i.person, couple, lang)}</legend> : null}
            <MoneyField
              key={`p-${i.paid2025 ?? ''}`}
              id={`cu-paid-${i.person}`}
              label={tp(lang, 'cuPaid2025')}
              hint={tp(lang, 'cuPaid2025Hint')}
              centimes={i.paid2025}
              onSave={(v) => save(i.person, 'paid2025', v)}
            />
          </fieldset>
        ))}
      </details>
      {catchUp.saving ? <Saving saving={catchUp.saving} lang={lang} canton={canton} /> : null}
      {needsTou && catchUp.catchUpCentimes > 0 ? (
        <p class="banner banner-estimate">{onlyWith(lang, state.planning)}</p>
      ) : null}
      <ul class="pl-facts">
        <li>{tp(lang, 'cuRuleGaps', { cap })}</li>
        <li>{tp(lang, pck('cuRuleIncome', canton))}</li>
        <li>{tp(lang, 'cuRuleOnce')}</li>
        <li>{tp(lang, 'cuRuleAsk')}</li>
      </ul>
      <How assumptions={catchUp.assumptions} sources={catchUp.sources} lang={lang} />
    </div>
  );
}
