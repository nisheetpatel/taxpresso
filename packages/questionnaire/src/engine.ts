// The adaptive questionnaire (SPEC.md section 6). Answers are facts in the ledger (status
// "stated"); everything else here (which questions apply, what is still missing, what is not
// supported) is computed from the ledger and the vault documents, so chat and UI always agree.
import {
  formatMoneyPlain,
  invalidValue,
  parseMoney,
  type Fact,
  type FactSource,
  type FactValue,
  type KeyDef,
  type KeyRegistry,
  type Ledger,
  type Owner,
  type Person,
  type Requirement,
  type VaultDocument,
} from '@taxpresso/ledger';
import { communesNamed, fold } from './commune-names.js';
import {
  NBSP,
  type Condition,
  type Question,
  type QuestionnaireFile,
  type Text,
} from './schema.js';

export type Lang = 'en' | 'fr' | 'de' | 'it';

/** A text in the language asked for. */
export function say(text: Text, lang: Lang): string {
  return text[lang];
}

export interface CommuneOption {
  slug: string;
  name: string;
}

/** One question for one person (or for the household). */
export interface Slot {
  id: string;
  question: Question;
  person: Owner;
  value?: FactValue;
  fact?: Fact;
  /**
   * A value read from a document (status "extracted", e.g. from last year's declaration) that the
   * user hasn't confirmed: shown with the question as a suggestion, never counted as an answer
   * (SPEC.md C7). Answering the question, with this value or another, replaces it.
   */
  suggested?: FactValue;
  suggestion?: Fact;
  /**
   * Not answered, but taken from the user's other answers (the canton of an existing return, from
   * its commune): it counts as the answer until the user answers the question themselves.
   */
  assumed?: boolean;
  /**
   * Never asked: the law settles it from the other answers (the question's `derive`), with why in
   * plain words and the source. The user changes the answers it follows from, not this one.
   */
  derived?: { because: Text; source: string };
}

export interface Snapshot {
  people: Person[];
  /** Questions that apply and are asked, in order, with their current answers. */
  slots: Slot[];
  /** Questions answered from the other answers (Slot.derived), never asked. */
  derived: Slot[];
  /**
   * Questions that can be answered but aren't asked: they wait for the one that settles them
   * (Question.settledBy), are that one, already settled in an older version's words, or may still
   * apply once an open question is answered. People tell their story in their own order: what they
   * say early is kept, and counts as soon as its question applies.
   */
  waiting: Slot[];
  /** The asked and the derived ones, in the questionnaire's order. */
  all: Slot[];
  /** Effective answers: only those of questions that still apply, the derived ones included. */
  answers: ReadonlyMap<string, FactValue>;
}

export interface RenderedQuestion {
  id: string;
  questionId: string;
  person: Owner;
  /** Whose question it is, when the household has two people. */
  who?: string;
  type: Question['type'];
  text: string;
  help?: string;
  explain?: string;
  /** An official page on the topic, in the user's language. */
  learnMore?: { url: string; label: string };
  /** A page of the project, such as the vote for the next canton. */
  link?: { url: string; label: string };
  options?: { value: string; label: string; notSupported: boolean }[];
  none?: string;
  min?: number;
  max?: number;
  /** A date question: the first and last day it takes, YYYY-MM-DD (the tax year). */
  minDate?: string;
  maxDate?: string;
  value?: FactValue;
  /** Not an answer yet: a value read from a document, for the user to confirm or change. */
  suggested?: FactValue;
  /** The value was taken from the user's other answers, not given to this question. */
  assumed?: boolean;
}

export class QuestionnaireError extends Error {}

const YES_NO: Record<Lang, [string, string]> = {
  en: ['Yes', 'No'],
  fr: ['Oui', 'Non'],
  de: ['Ja', 'Nein'],
  it: ['Sì', 'No'],
};
const COUPLE = new Set(['married', 'registered_partnership']);
const slotKey = (key: string, owner: Owner) => `${key}|${owner}`;

export class QuestionnaireEngine {
  readonly file: QuestionnaireFile;
  readonly keys: KeyRegistry;
  readonly communes: readonly CommuneOption[];

  /**
   * The household money keys a condition reads that no question asks (a document's amount, such as
   * the childcare invoices' `childcare.costs`): they stand for what the ledger holds, added up, so a
   * question can wait until the documents show it is needed.
   */
  readonly #held: readonly string[];
  /** The questions each key settles (Question.settledBy). */
  readonly #settles = new Map<string, Question[]>();

  constructor(file: QuestionnaireFile, keys: KeyRegistry, communes: readonly CommuneOption[]) {
    this.file = file;
    this.keys = keys;
    this.communes = communes;
    const problems = this.check();
    if (problems.length) throw new QuestionnaireError(problems.join('\n'));
    const asked = new Set(file.questions.map((q) => q.key));
    const read = new Set<string>();
    const walk = (c: Condition | undefined): void => {
      if (!c) return;
      if (c.key) read.add(c.key);
      c.any?.forEach(walk);
      c.all?.forEach(walk);
    };
    for (const q of file.questions) {
      if (q.settledBy) {
        this.#settles.set(q.settledBy, [...(this.#settles.get(q.settledBy) ?? []), q]);
      }
      walk(q.when);
      q.derive?.forEach((r) => walk(r.when));
    }
    this.#held = [...read].filter(
      (k) => !asked.has(k) && keys[k]?.type === 'money' && !keys[k]?.perPerson,
    );
  }

  get taxYear(): number {
    return this.file.taxYear;
  }

  /** Inconsistencies between the questionnaire and the key registry. Empty when all is well. */
  check(): string[] {
    const problems: string[] = [];
    const ids = new Set<string>();
    const keysSeen = new Set<string>();
    const KIND: Record<Question['type'], KeyDef['type']> = {
      choice: 'enum',
      commune: 'enum',
      yesno: 'boolean',
      number: 'integer',
      money: 'money',
      multi: 'enum_list',
      date: 'date',
    };
    const checkCondition = (c: Condition | undefined, where: string): void => {
      if (!c) return;
      if (c.key && !this.keys[c.key]) problems.push(`${where}: unknown key ${c.key}`);
      c.any?.forEach((x) => checkCondition(x, where));
      c.all?.forEach((x) => checkCondition(x, where));
    };
    for (const q of this.file.questions) {
      if (ids.has(q.id)) problems.push(`duplicate question id ${q.id}`);
      ids.add(q.id);
      if (keysSeen.has(q.key)) problems.push(`${q.id}: key ${q.key} is asked twice`);
      keysSeen.add(q.key);
      const def = this.keys[q.key];
      if (!def) {
        problems.push(`${q.id}: unknown key ${q.key}`);
        continue;
      }
      if (def.type !== KIND[q.type])
        problems.push(`${q.id}: ${q.type} needs a ${KIND[q.type]} key`);
      if (def.perPerson !== (q.perPerson || q.perChild === true))
        problems.push(`${q.id}: perPerson differs from ${q.key}`);
      if (q.perPerson && q.perChild) problems.push(`${q.id}: per person or per child, not both`);
      if (!q.perPerson && 'p1' in q.text)
        problems.push(`${q.id}: per-person text on a household question`);
      // A commune question offers the canton's communes, then its own options, if any.
      const values =
        q.type === 'commune'
          ? [...this.communes.map((c) => c.slug), ...(q.options ?? []).map((o) => o.value)]
          : (q.options ?? []).map((o) => o.value);
      if (q.type === 'choice' || q.type === 'multi' || q.type === 'commune') {
        const expected = [...(def.values ?? [])].sort().join(',');
        if ([...values].sort().join(',') !== expected) {
          problems.push(`${q.id}: options must be exactly the values of ${q.key}`);
        }
      }
      if (q.settledBy) {
        const by = this.file.questions.find((x) => x.key === q.settledBy);
        if (!by || !keysSeen.has(by.key) || by === q)
          problems.push(`${q.id}: settled by ${q.settledBy}, which no earlier question asks`);
        else if (by.perPerson !== q.perPerson || by.perChild !== q.perChild)
          problems.push(`${q.id}: settled by ${q.settledBy}, asked of someone else`);
      }
      if (q.assume) {
        const why = invalidValue(def, q.assume.value);
        if (why) problems.push(`${q.id} assume: ${why}`);
      }
      checkCondition(q.when, q.id);
      for (const [i, rule] of (q.derive ?? []).entries()) {
        checkCondition(rule.when, `${q.id} derive ${i}`);
        const why = invalidValue(def, rule.value);
        if (why) problems.push(`${q.id} derive ${i}: ${why}`);
      }
    }
    for (const r of this.file.requirements) {
      checkCondition(r.when, `requirement ${r.id}`);
      const count = r.expects.countKey;
      if (count && this.keys[count]?.type !== 'integer') {
        problems.push(`requirement ${r.id}: countKey ${count} must be an integer key`);
      }
    }
    return problems;
  }

  /**
   * The questions that apply, with their answers. `assumed` gives answers taken from the user's
   * other answers, or for an estimate (by key for the household's, by slotKey for anyone's): each
   * counts until the question is answered.
   */
  snapshot(ledger: Ledger, assumed: Readonly<Record<string, FactValue>> = {}): Snapshot {
    const answers = new Map<string, FactValue>();
    const held = new Map<string, FactValue>();
    for (const key of this.#held) {
      const facts = ledger
        .view()
        .filter((f) => f.key === key && f.person === 'household' && typeof f.value === 'number');
      if (facts.length)
        held.set(
          key,
          facts.reduce((s, f) => s + (f.value as number), 0),
        );
    }
    const people = (): Person[] =>
      COUPLE.has(String(answers.get(slotKey('profile.civil_status', 'household'))))
        ? ['p1', 'p2']
        : ['p1'];
    // The children of the household, for questions asked per child.
    const children = (): Person[] => {
      const n = Number(answers.get(slotKey('profile.children_count', 'household')) ?? 0);
      return Array.from(
        { length: Number.isInteger(n) && n > 0 ? n : 0 },
        (_, i) => `child${i + 1}` as const,
      );
    };
    const all: Slot[] = [];
    const waiting: Slot[] = [];
    // Still without an answer, and may get one: what a condition can still wait for.
    const open = new Set<string>();
    const wait = (slot: Slot) => {
      waiting.push(slot);
      open.add(slotKey(slot.question.key, slot.person));
    };
    for (const question of this.file.questions) {
      const owners: Owner[] = question.perPerson
        ? people()
        : question.perChild
          ? children()
          : ['household'];
      for (const person of owners) {
        const id =
          question.perPerson || question.perChild ? `${question.id}:${person}` : question.id;
        if (question.when && !this.#holds(question.when, person, answers, people(), held)) {
          if (this.#holds(question.when, person, answers, people(), held, open)) {
            wait({ id, question, person });
          }
          continue;
        }
        // Settled by the law from the answers so far: never asked, whatever was stored before.
        const rule = question.derive?.find((r) =>
          this.#holds(r.when, person, answers, people(), held),
        );
        if (rule) {
          answers.set(slotKey(question.key, person), rule.value);
          all.push({
            id,
            question,
            person,
            value: rule.value,
            derived: { because: rule.because, source: rule.source },
          });
          continue;
        }
        const stored = ledger.get(question.key, person);
        // Answered in the words of a question this one settles, by an older version: not asked.
        if (
          !stored &&
          this.#settles.get(question.key)?.some((q) => ledger.get(q.key, person) !== undefined)
        ) {
          wait({ id, question, person });
          continue;
        }
        // The question that settles this one comes first.
        if (question.settledBy && !stored && !answers.has(slotKey(question.settledBy, person))) {
          wait({ id, question, person });
          continue;
        }
        // An answer the key no longer accepts (an option that was replaced) is asked again.
        const def = this.keys[question.key];
        // An option offered only where its condition holds (a commune's own parishes) no longer
        // answers once the condition fails (the commune changed): it is asked again.
        const hidden =
          stored !== undefined &&
          (question.options ?? []).some(
            (o) =>
              o.when &&
              (Array.isArray(stored.value)
                ? stored.value.includes(o.value)
                : stored.value === o.value) &&
              !this.#holds(o.when, person, answers, people()),
          );
        const fact =
          stored && def && (invalidValue(def, stored.value) || hidden) ? undefined : stored;
        // Read from a document and not confirmed yet: a suggestion, not an answer.
        const suggestion = fact?.status === 'extracted' ? fact : undefined;
        const answer = suggestion ? undefined : fact;
        const other =
          assumed[slotKey(question.key, person)] ??
          (person === 'household' ? assumed[question.key] : undefined);
        const taken =
          !answer && other !== undefined && def && !invalidValue(def, other) ? other : undefined;
        const slot: Slot = {
          id,
          question,
          person,
          ...(answer ? { value: answer.value, fact: answer } : {}),
          ...(taken !== undefined ? { value: taken, assumed: true } : {}),
          ...(suggestion ? { suggested: suggestion.value, suggestion } : {}),
        };
        if (answer) answers.set(slotKey(question.key, person), answer.value);
        else if (taken !== undefined) answers.set(slotKey(question.key, person), taken);
        else open.add(slotKey(question.key, person));
        all.push(slot);
      }
    }
    return {
      people: people(),
      slots: all.filter((s) => !s.derived),
      derived: all.filter((s) => s.derived),
      waiting,
      all,
      answers,
    };
  }

  /**
   * What an estimate takes for the questions still open (Question.assume), given what the user's
   * other answers already say (`from`, as in `snapshot`): the values, with those they settle, and
   * the sentences that tell the user, and the questions themselves (`open`), which take an answer
   * already. A value read from a document, even unconfirmed, comes first.
   */
  assumptions(
    ledger: Ledger,
    from: Readonly<Record<string, FactValue>> = {},
  ): { values: { key: string; person: Owner; value: FactValue }[]; say: Text[]; open: Slot[] } {
    const asked: Slot[] = [];
    const taken: Record<string, FactValue> = { ...from };
    const said = new Map<string, Text>();
    const real = this.snapshot(ledger, from).answers;
    for (;;) {
      const snapshot = this.snapshot(ledger, taken);
      const open = snapshot.slots.filter(
        (s) => s.value === undefined && !s.suggestion && s.question.assume,
      );
      if (!open.length) {
        return {
          values: snapshot.all
            .filter((s) => s.value !== undefined && (s.assumed || s.derived))
            .filter((s) => !real.has(slotKey(s.question.key, s.person)))
            .map((s) => ({ key: s.question.key, person: s.person, value: s.value! })),
          say: [...said.values()],
          open: asked,
        };
      }
      asked.push(...open);
      for (const s of open) {
        const { value, say: text } = s.question.assume!;
        taken[slotKey(s.question.key, s.person)] = value;
        said.set(text.en, text);
      }
    }
  }

  /** The next question: the first unanswered one, skipped ones last. */
  next(snapshot: Snapshot, skipped: readonly string[] = []): Slot | undefined {
    const open = snapshot.slots.filter((s) => s.value === undefined);
    return open.find((s) => !skipped.includes(s.id)) ?? open[0];
  }

  /** Why an answer can't be saved now: whose question it is comes first, or it doesn't apply. */
  #cannot(slotId: string, snapshot: Snapshot): string {
    const [questionId, person] = slotId.split(':');
    const question = this.file.questions.find((q) => q.id === questionId);
    const whose = question?.perChild
      ? 'profile.children_count'
      : question?.perPerson && person === 'p2'
        ? 'profile.civil_status'
        : undefined;
    // Before the canton, only the questions every canton asks are here.
    const canton = snapshot.slots.find((s) => s.question.key === 'profile.canton');
    if (!question && canton && canton.value === undefined) {
      return `${slotId} comes after ${canton.id}: save that one first.`;
    }
    const first = snapshot.slots.find((s) => s.question.key === whose);
    const known =
      question?.perChild && /^child[1-9]\d*$/.test(person ?? '')
        ? Number(first?.value ?? 0) >= Number(person!.slice(5))
        : person === 'p2'
          ? snapshot.people.includes('p2')
          : true;
    return first && !known
      ? `${slotId} comes after ${first.id}: save that one first.`
      : `Question ${slotId} doesn't apply now.`;
  }

  /**
   * Stores an answer as a "stated" fact. The question must apply, or may still apply once an open
   * one is answered (Snapshot.waiting).
   */
  answer(ledger: Ledger, slotId: string, raw: unknown, source: FactSource): Fact {
    const snapshot = this.snapshot(ledger);
    const derived = snapshot.derived.find((s) => s.id === slotId);
    if (derived?.derived) {
      throw new QuestionnaireError(
        `${slotId} follows from the other answers: ${derived.derived.because.en} Change those answers instead.`,
      );
    }
    const slot = [...snapshot.slots, ...snapshot.waiting].find((s) => s.id === slotId);
    if (!slot) throw new QuestionnaireError(this.#cannot(slotId, snapshot));
    const value = this.#coerce(slot.question, raw);
    try {
      return ledger.append({
        key: slot.question.key,
        person: slot.person,
        value,
        status: 'stated',
        source,
      });
    } catch (err) {
      throw new QuestionnaireError((err as Error).message);
    }
  }

  /**
   * An answer to the question of `key` as the questionnaire takes it (an option by its value or
   * label, a commune by its name), without storing it: for a suggestion read from a document.
   */
  coerceAnswer(key: string, raw: unknown): FactValue {
    const question = this.file.questions.find((q) => q.key === key);
    if (!question) throw new QuestionnaireError(`No question asks for ${key}.`);
    return this.#coerce(question, raw);
  }

  /** What the "still missing" list shows, derived from the answers and the documents. */
  requirements(
    snapshot: Snapshot,
    documents: readonly VaultDocument[],
    waived: readonly string[] = [],
  ): Requirement[] {
    const out: Requirement[] = [];
    for (const def of this.file.requirements) {
      const owners: Owner[] = def.perPerson ? snapshot.people : ['household'];
      for (const person of owners) {
        if (def.when && !this.#holds(def.when, person, snapshot.answers, snapshot.people)) continue;
        // One per employer, say: one as soon as the requirement applies, as many as the answer
        // says once it is given.
        const countKey = def.expects.countKey;
        const need = countKey
          ? Number(
              snapshot.answers.get(
                slotKey(countKey, this.keys[countKey]?.perPerson ? person : 'household'),
              ) ?? 1,
            )
          : 1;
        if (need <= 0) continue;
        const have = documents.filter(
          (d) =>
            d.kind !== undefined &&
            def.expects.kinds.includes(d.kind) &&
            (person === 'household' ||
              d.person === person ||
              d.person === 'household' ||
              (d.person === undefined && snapshot.people.length === 1)),
        ).length;
        const id = def.perPerson ? `${def.id}:${person}` : def.id;
        out.push({
          id,
          label: def.label,
          reason: def.reason,
          ...(def.explain ? { explain: def.explain } : {}),
          ...(def.learnMore ? { learnMore: def.learnMore } : {}),
          expects: { kinds: [...def.expects.kinds], count: need },
          person,
          status: have >= need ? 'satisfied' : waived.includes(id) ? 'waived' : 'missing',
          have: Math.min(have, need),
          ...(def.optional ? { optional: true } : {}),
          ...(def.source ? { source: def.source } : {}),
        });
      }
    }
    return out;
  }

  /**
   * Answers that put the return outside what Taxpresso supports (SPEC.md section 1). `waitsFor`:
   * derived from the answers so far, and these open questions can still settle it otherwise (tax at
   * source from one permit, before the spouse's is known: LIFD art. 83 al. 2).
   */
  notSupported(snapshot: Snapshot): { slotId: string; what: Text; waitsFor?: string[] }[] {
    const out: { slotId: string; what: Text; waitsFor?: string[] }[] = [];
    for (const slot of snapshot.all) {
      const q = slot.question;
      if (q.type === 'yesno' && slot.value === true && q.yesNotSupported) {
        const waitsFor = this.#overturnedBy(slot, snapshot);
        out.push({
          slotId: slot.id,
          what: q.yesNotSupported,
          ...(waitsFor.length ? { waitsFor } : {}),
        });
      }
      for (const option of this.#selected(slot)) {
        if (option.notSupported) out.push({ slotId: slot.id, what: option.notSupported });
      }
    }
    return out;
  }

  /** The open questions that an earlier rule than the one that settled this answer reads. */
  #overturnedBy(slot: Slot, snapshot: Snapshot): string[] {
    const rules = slot.question.derive ?? [];
    const at = rules.findIndex((r) => r.because === slot.derived?.because);
    const keys = new Set<string>();
    const read = (c: Condition): void => {
      if (c.key) keys.add(c.key);
      [...(c.any ?? []), ...(c.all ?? [])].forEach(read);
    };
    rules.slice(0, Math.max(at, 0)).forEach((r) => read(r.when));
    return snapshot.slots
      .filter((s) => s.value === undefined && keys.has(s.question.key))
      .map((s) => s.id);
  }

  /**
   * Short summaries of the answers, like the chips on screen 1. `omit`: answers the page already
   * says another way (a fact of "About you"), left out.
   */
  chips(snapshot: Snapshot, lang: Lang, omit?: (slot: Slot) => boolean): string[] {
    const chips: string[] = [];
    for (const slot of snapshot.all) {
      if (slot.value === undefined || omit?.(slot)) continue;
      const q = slot.question;
      let texts: string[] = [];
      if (q.type === 'commune') {
        // One of its own options, by its chip; a commune by its name, in the question's chip if any.
        const [own] = this.#selected(slot);
        const name = this.#communeName(String(slot.value));
        texts = own
          ? [say(own.chip ?? own.label, lang)]
          : [q.chip && 'en' in q.chip ? say(q.chip, lang).replace('{commune}', name) : name];
      } else if (q.type === 'choice' || q.type === 'multi') {
        const selected = this.#selected(slot);
        const anyChips = (q.options ?? []).some((o) => o.chip);
        texts = selected.flatMap((o) =>
          o.chip ? [say(o.chip, lang)] : anyChips ? [] : [say(o.label, lang)],
        );
      } else if (q.type === 'yesno') {
        if (slot.value === true && q.chip && 'en' in q.chip) texts = [say(q.chip, lang)];
      } else if (q.type === 'number' && q.chip && 'one' in q.chip) {
        const n = Number(slot.value);
        const form = n === 0 ? q.chip.zero : n === 1 ? q.chip.one : q.chip.other;
        if (form) texts = [say(form, lang).replace('{n}', String(n))];
      }
      const prefix =
        slot.person === 'p2'
          ? `${say(this.file.people.p2Chip, lang)}${lang === 'fr' ? `${NBSP}: ` : ': '}`
          : '';
      chips.push(...texts.map((t) => prefix + t));
    }
    return chips;
  }

  render(slot: Slot, snapshot: Snapshot, lang: Lang): RenderedQuestion {
    const q = slot.question;
    // A question asked per child: {n} is the child's number.
    const child = /^child(\d+)$/.exec(slot.person)?.[1];
    const each = (s: string) => (child ? s.replaceAll('{n}', child) : s);
    const text = each(
      'p1' in q.text ? say(q.text[slot.person === 'p2' ? 'p2' : 'p1'], lang) : say(q.text, lang),
    );
    const own = (q.options ?? [])
      .filter((o) => !o.when || this.#holds(o.when, slot.person, snapshot.answers, snapshot.people))
      .map((o) => ({
        value: o.value,
        label: say(o.label, lang),
        notSupported: !!o.notSupported,
      }));
    const options =
      q.type === 'commune'
        ? [
            ...this.communes.map((c) => ({ value: c.slug, label: c.name, notSupported: false })),
            ...own,
          ]
        : q.type === 'yesno'
          ? [
              { value: 'yes', label: YES_NO[lang][0], notSupported: !!q.yesNotSupported },
              { value: 'no', label: YES_NO[lang][1], notSupported: false },
            ]
          : q.options
            ? own
            : undefined;
    return {
      id: slot.id,
      questionId: q.id,
      person: slot.person,
      ...(q.perPerson &&
      snapshot.people.length > 1 &&
      (slot.person === 'p1' || slot.person === 'p2')
        ? { who: say(this.file.people[slot.person], lang) }
        : {}),
      ...(child && this.file.people.child ? { who: each(say(this.file.people.child, lang)) } : {}),
      type: q.type,
      text,
      ...(q.help ? { help: each(say(q.help, lang)) } : {}),
      ...(q.explain ? { explain: each(say(q.explain, lang)) } : {}),
      ...(q.learnMore
        ? { learnMore: { url: q.learnMore.url, label: say(q.learnMore.label, lang) } }
        : {}),
      ...(q.link ? { link: { url: q.link.url, label: say(q.link.label, lang) } } : {}),
      ...(options ? { options } : {}),
      ...(q.none ? { none: say(q.none, lang) } : {}),
      ...(q.min !== undefined ? { min: q.min } : {}),
      ...(q.max !== undefined ? { max: q.max } : {}),
      ...(q.type === 'date'
        ? { minDate: `${this.taxYear}-01-01`, maxDate: `${this.taxYear}-12-31` }
        : {}),
      ...(slot.value !== undefined ? { value: slot.value } : {}),
      ...(slot.suggested !== undefined ? { suggested: slot.suggested } : {}),
      ...(slot.assumed ? { assumed: true } : {}),
    };
  }

  /** The answer of a slot in words (or another value of it, such as its suggestion). */
  describe(slot: Slot, lang: Lang, value: FactValue | undefined = slot.value): string {
    const q = slot.question;
    if (value === undefined) return '';
    if (q.type === 'commune') {
      const [own] = this.#selected(slot, value);
      return own ? say(own.label, lang) : this.#communeName(String(value));
    }
    if (q.type === 'yesno') return YES_NO[lang][value ? 0 : 1];
    if (q.type === 'number') return String(value);
    if (q.type === 'money') return typeof value === 'number' ? chfText(value) : String(value);
    if (q.type === 'date') return typeof value === 'string' ? dayText(value, lang) : String(value);
    const labels = this.#selected(slot, value).map((o) => say(o.label, lang));
    return labels.length ? labels.join(', ') : q.none ? say(q.none, lang) : '';
  }

  notSupportedMessage(lang: Lang): string {
    return say(this.file.notSupported, lang);
  }

  #selected(slot: Slot, value: FactValue | undefined = slot.value) {
    const values = Array.isArray(value) ? value : [String(value)];
    return (slot.question.options ?? []).filter(
      (o) => value !== undefined && values.includes(o.value),
    );
  }

  #communeName(slug: string): string {
    return this.communes.find((c) => c.slug === slug)?.name ?? slug;
  }

  #holds(
    c: Condition,
    person: Owner,
    answers: ReadonlyMap<string, FactValue>,
    people: Person[],
    held: ReadonlyMap<string, FactValue> = new Map(),
    open?: ReadonlySet<string>,
  ): boolean {
    if (c.any) return c.any.some((x) => this.#holds(x, person, answers, people, held, open));
    if (c.all) return c.all.every((x) => this.#holds(x, person, answers, people, held, open));
    if (c.person) return person === c.person;
    const key = c.key!;
    const def = this.keys[key];
    if (!def) return false;
    const test = (v: FactValue | undefined): boolean => {
      if (v === undefined) return false;
      if (c.eq !== undefined && v !== c.eq) return false;
      if (c.in && !c.in.includes(String(v))) return false;
      if (c.includes !== undefined && !(Array.isArray(v) && v.includes(c.includes))) return false;
      if (c.includesAny && !(Array.isArray(v) && c.includesAny.some((x) => v.includes(x))))
        return false;
      if (c.gt !== undefined && !(typeof v === 'number' && v > c.gt)) return false;
      if (c.is !== undefined && v !== c.is) return false;
      return true;
    };
    // With `open`: could it hold once the open questions are answered?
    const at = (owner: Owner) => {
      const slot = slotKey(key, owner);
      return (
        (open?.has(slot) ?? false) ||
        test(answers.get(slot) ?? (def.perPerson ? undefined : held.get(key)))
      );
    };
    if (!def.perPerson) return at('household');
    // Anyone in the household: the adults, and the children a question asks about one by one.
    if (c.anyPerson || person === 'household') {
      const n = Number(answers.get(slotKey('profile.children_count', 'household')) ?? 0);
      return (
        people.some(at) ||
        Array.from({ length: n > 0 ? n : 0 }, (_, i) => `child${i + 1}` as const).some(at)
      );
    }
    return at(person);
  }

  #coerce(q: Question, raw: unknown): FactValue {
    const bad = (why: string): never => {
      throw new QuestionnaireError(`${q.id}: ${why}`);
    };
    const option = (input: unknown): string => {
      if (typeof input !== 'string') return bad('expected one of the options');
      const values = (q.options ?? []).map((o) => o.value);
      if (values.includes(input)) return input;
      const f = fold(input);
      const byLabel = (q.options ?? []).find(
        (o) => fold(o.label.en) === f || fold(o.label.fr) === f,
      );
      return byLabel?.value ?? bad(`"${input}" is not one of ${values.join(', ')}`);
    };
    switch (q.type) {
      case 'choice':
        return option(raw);
      case 'multi': {
        const list = Array.isArray(raw)
          ? raw
          : raw === undefined || raw === null || raw === ''
            ? []
            : [raw];
        return [...new Set(list.map(option))];
      }
      case 'commune': {
        if (typeof raw !== 'string') return bad('expected a commune');
        // A choice besides the communes ("Outside the canton"), by its value or its label.
        const extra = (q.options ?? []).find(
          (o) => o.value === raw || [o.label.en, o.label.fr].some((l) => fold(l) === fold(raw)),
        );
        if (extra) return extra.value;
        const f = fold(raw.replace(/^(ville de|commune de|le|la)\s+/i, ''));
        // The name as given first ("Le Chenit", "La Tour-de-Peilz" are names), then without the
        // words before it ("Ville de Lausanne").
        const whole = fold(raw);
        const hit =
          this.communes.find((c) => c.slug === raw || fold(c.name) === whole) ??
          this.communes.find((c) => fold(c.name) === f);
        if (hit) return hit.slug;
        // A commune listed once per part ("Uster, Teil 1 (...)"): its name alone names one part
        // only when it has one; otherwise the user says which.
        const parts = this.communes.filter(
          (c) => c.name.includes(',') && fold(c.name.slice(0, c.name.indexOf(','))) === f,
        );
        if (parts.length === 1) return parts[0]!.slug;
        if (parts.length > 1) {
          return bad(
            `"${raw}" has ${parts.length} parts: ${parts.map((c) => c.name).join('; ')}. Say which.`,
          );
        }
        // Its name in the other language, or the start of a longer name ("Bienne", "Yverdon").
        const named = communesNamed(this.communes, f);
        if (named.length === 1) return named[0]!.slug;
        if (named.length > 1) {
          return bad(
            `"${raw}" can be ${named.length} communes: ${named.map((c) => c.name).join('; ')}. Ask which.`,
          );
        }
        const or = (q.options ?? []).map((o) => `, nor ${o.value} (${o.label.en})`).join('');
        return bad(
          `"${raw}" is not ${this.file.place ? `a ${this.file.place.en}` : 'one of the'} commune${this.file.place ? '' : 's'}${or}`,
        );
      }
      case 'yesno': {
        if (typeof raw === 'boolean') return raw;
        const f = fold(String(raw));
        if (['yes', 'oui', 'si', 'true', 'y'].includes(f)) return true;
        if (['no', 'non', 'false', 'n'].includes(f)) return false;
        return bad('expected yes or no');
      }
      case 'number': {
        const n =
          typeof raw === 'number'
            ? raw
            : typeof raw === 'string' && raw.trim() !== ''
              ? Number(raw)
              : NaN;
        if (!Number.isInteger(n)) return bad('expected a whole number');
        if ((q.min !== undefined && n < q.min) || (q.max !== undefined && n > q.max)) {
          return bad(`expected a number from ${q.min} to ${q.max}`);
        }
        return n;
      }
      case 'money': {
        // Francs as a number (790, 790.5) or as text ("1'250.50", "CHF 790"), never via floats:
        // the text is read digit by digit into centimes.
        const text =
          typeof raw === 'number' && Number.isFinite(raw)
            ? String(raw)
            : typeof raw === 'string'
              ? raw
              : '';
        const parsed = parseMoney(text);
        if (!parsed.ok)
          return bad(`expected an amount in CHF, e.g. 790 or 1'250.50 (${parsed.reason})`);
        if (parsed.value < 0) return bad('expected an amount of zero or more');
        const max = this.keys[q.key]?.max;
        if (max !== undefined && parsed.value > max) return bad(`expected at most ${chfText(max)}`);
        return parsed.value;
      }
      case 'date': {
        // A day of the tax year: 2026-04-01, or as people write it in Switzerland, 1.4.2026.
        const text = typeof raw === 'string' ? raw.trim() : '';
        const swiss = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(text);
        const iso = swiss
          ? `${swiss[3]}-${swiss[2]!.padStart(2, '0')}-${swiss[1]!.padStart(2, '0')}`
          : text;
        const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
        const real =
          m &&
          new Date(`${iso}T00:00:00Z`).toISOString().slice(0, 10) === iso &&
          Number(m[1]) === this.taxYear;
        if (!real) return bad(`expected a day of ${this.taxYear}, e.g. ${this.taxYear}-04-01`);
        return iso;
      }
    }
  }
}

const MONTHS: Record<Lang, readonly string[]> = {
  en: [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ],
  fr: [
    'janvier',
    'février',
    'mars',
    'avril',
    'mai',
    'juin',
    'juillet',
    'août',
    'septembre',
    'octobre',
    'novembre',
    'décembre',
  ],
  de: [
    'Januar',
    'Februar',
    'März',
    'April',
    'Mai',
    'Juni',
    'Juli',
    'August',
    'September',
    'Oktober',
    'November',
    'Dezember',
  ],
  it: [
    'gennaio',
    'febbraio',
    'marzo',
    'aprile',
    'maggio',
    'giugno',
    'luglio',
    'agosto',
    'settembre',
    'ottobre',
    'novembre',
    'dicembre',
  ],
};

/** A day in words: "1 April 2026", "1er avril 2026", "1. April 2026", "1° aprile 2026". */
export function dayText(iso: string, lang: Lang): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return iso;
  const [y, mo, d] = [m[1], Number(m[2]), Number(m[3])];
  const month = MONTHS[lang][mo - 1] ?? '';
  if (lang === 'fr') return `${d === 1 ? '1er' : d} ${month} ${y}`;
  if (lang === 'de') return `${d}. ${month} ${y}`;
  if (lang === 'it') return `${d === 1 ? '1°' : d} ${month} ${y}`;
  return `${d} ${month} ${y}`;
}

/** "CHF 1250.50": centimes as the form writes them, with the currency. */
const chfText = (centimes: number) => `CHF ${formatMoneyPlain(centimes)}`;
