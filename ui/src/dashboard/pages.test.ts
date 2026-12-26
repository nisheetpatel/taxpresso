// The three pages (docs/design/three-pages.md, section 7), rendered without a DOM: each screen is a
// plain function of the state, expanded here into its element tree; the parts that keep their own
// state (a question being answered, an amount being typed, the reused cards) stay as they are,
// with their props. Synthetic households only.
import { afterEach, describe, expect, it } from 'vitest';
import { setTransport } from './api';
import { AskOne } from './Ask';
import { Assessment } from './Assessment';
import {
  BasicsCard,
  confirmAll,
  confirmEvery,
  filingWrite,
  incomeWrites,
  type Write,
} from './Basics';
import { CheckItem } from './Checks';
import { CopyPanel } from './CopyPanel';
import { ValueCheck, ValueRow } from './DocumentCards';
import { Estimate, type EstimateView } from './Estimate';
import { FilePage, stillToDo } from './File';
import { ReceiptActions, receiptLines } from './Receipt';
import { FinalCheckItems, FinalCheckStep } from './FinalCheck';
import { Holdings } from './Holdings';
import { LastYear } from './LastYear';
import { ReportProblem } from './Menu';
import type { Act, PageProps } from './page-props';
import { costRowsOf, PayLess, saveCards } from './PayLess';
import { CatchUpCard, LppCard, TouCard } from './Planning';
import { Reconcile } from './Reconcile';
import { Review } from './Review';
import { DropZone, Start } from './Start';
import {
  followPage,
  shownPage,
  withCommunes,
  type Confidence,
  type GroupQuestion,
  type Groups,
  type RoughView,
} from './state-adapter';
import { TaxCard, TaxStrip } from './TaxCard';
import type { ApiRequest } from './transport';
import type { State } from './types';
import type { FinalCheckState } from './types-final-check';
import { all, expander, ofType, textOf, type El, type Tree } from './test-tree';
import { AmountInput, AskClaude } from './ui';
import { chipsOf, MakeItExact, Special, YourTax } from './YourTax';

/** Kept as they are, with their props: they hold their own state, or are covered elsewhere. */
const OPAQUE = new Set<unknown>([
  ReceiptActions,
  AskOne,
  AmountInput,
  AskClaude,
  ValueRow,
  CheckItem,
  Holdings,
  LppCard,
  CatchUpCard,
  TouCard,
  CopyPanel,
  Reconcile,
  FinalCheckStep,
  Estimate,
  LastYear,
  Review,
  DropZone,
  Assessment,
]);

const expand = expander(OPAQUE);
const button = (t: Tree[], text: string | RegExp) =>
  all(
    t,
    (e) =>
      e.type === 'button' && (typeof text === 'string' ? textOf(e) === text : text.test(textOf(e))),
  )[0];
const click = (e: El | undefined) => (e!.props.onClick as () => void)();
/** Text with the narrow and normal spaces Intl puts in amounts made plain. */
const plain = (s: string) => s.replace(/[\u00a0\u202f’]/g, (c) => (c === '’' ? "'" : ' '));

const q = (id: string, extra: Partial<GroupQuestion> = {}): GroupQuestion => {
  const [questionId = id, person = 'household'] = id.split(':');
  return { id, questionId, person, type: 'choice', text: id, answered: false, ...extra };
};
const opts = (...values: (string | [string, boolean])[]) =>
  values.map((v) => {
    const [value, notSupported] = typeof v === 'string' ? [v, false] : v;
    return { value, label: value, notSupported };
  });

function groups(change: Partial<Groups> = {}): Groups {
  return {
    basics: [
      q('canton', { answered: true, value: 'GE', options: opts('GE', 'ZH', ['other', true]) }),
      q('civil_status', {
        answered: true,
        value: 'single',
        options: opts('single', 'married', 'registered_partnership', 'divorced'),
      }),
      q('children', { type: 'number', answered: true, value: 0, min: 0, max: 12 }),
      q('commune', {
        type: 'commune',
        answered: true,
        value: 'carouge',
        options: [{ value: 'carouge', label: 'Carouge', notSupported: false }],
      }),
      q('income_sources:p1', {
        type: 'multi',
        answered: true,
        value: ['salary'],
        options: opts('salary', 'replacement_income', 'pension', 'alimony', 'self_employment'),
      }),
      q('residence:p1', {
        answered: true,
        value: 'swiss',
        options: opts('swiss', 'permit_c', 'permit_other', 'other'),
      }),
    ],
    special: [
      q('special', {
        type: 'multi',
        options: opts(
          'real_estate',
          'property_abroad',
          ['inheritance_or_gift', true],
          ['foreign_income', true],
          'pension_capital',
        ),
      }),
      q('moved', { options: opts('no', 'within_geneva', 'from_abroad') }),
    ],
    deduction: [
      q('commute:p1', { options: opts('public_transport', 'car', 'mostly_home') }),
      q('payments', {
        type: 'multi',
        options: opts('medical_costs', 'donations', 'loan_interest', 'alimony_paid'),
      }),
    ],
    plan: [q('pillar3a:p1', { type: 'yesno' })],
    detail: [q('employers:p1', { type: 'number', min: 1, max: 9 })],
    ...change,
  };
}

/** The rough income view: Geneva's four kinds, each person's latest figure counted. */
function rough(
  people: {
    person: 'p1' | 'p2';
    amount: number | null;
    kind: RoughView['kinds'][number]['kind'] | null;
  }[],
  open = true,
): RoughView {
  return {
    open,
    kinds: [
      { kind: 'salary', key: 'plan.gross_salary', field: 'gross' },
      { kind: 'replacement_income', key: 'plan.replacement_income', field: 'benefits' },
      { kind: 'pension', key: 'plan.pension_income', field: 'pension' },
      { kind: 'self_employment', key: 'plan.business_profit', field: 'business' },
    ],
    people: people.map((x) => ({
      ...x,
      figures: x.amount !== null && x.kind ? [{ kind: x.kind, amount: x.amount, used: true }] : [],
    })),
    moved: null,
  };
}
const pagesOf = (state: State) => withCommunes(state, undefined);

/** A made-up single person in Carouge with a rough salary of CHF 95,000. */
function household(change: Record<string, unknown> = {}): State {
  return {
    version: '0.0.0-test',
    taxYear: 2026,
    years: [{ year: 2026, open: true, over: false, cantons: [{ code: 'GE', name: 'Geneva' }] }],
    yearOver: null,
    canton: { code: 'GE', name: 'Geneva', from: 'answer', because: [] },
    lang: 'en',
    csrf: 'token',
    vault: { path: '/tmp/Taxpresso/2026', exists: true },
    people: [{ id: 'p1', label: 'You' }],
    progress: { answered: 6, total: 12 },
    question: null,
    chips: [],
    answers: [],
    documents: [],
    kinds: [
      { value: 'salary_certificate', label: 'Salary certificate' },
      { value: 'health_premiums', label: 'Health insurance premiums' },
      { value: 'prior_declaration', label: 'Last year’s declaration' },
    ],
    requirements: [],
    cards: [],
    replaced: [],
    checks: [],
    assessments: [],
    toConfirm: 0,
    journey: {
      next: { id: 'questions', stage: 'about', vars: { n: 6 } },
      stage: 'about',
      stages: [{ id: 'tax', status: 'estimate', vars: { amount: 890_000 } }],
      about: [],
      hasFigures: true,
      savings: {
        totalCentimes: 182_000,
        cantonalCentimes: 120_000,
        federalCentimes: 62_000,
        parts: ['pillar3a'],
        onlyWithTou: false,
        assumptions: [],
        sources: [],
      },
      touChoice: false,
      documentsIn: false,
      yearEnded: false,
    },
    estimate: {
      computed: true,
      taxYear: 2026,
      total: 890_000,
      estimate: true,
      rows: [],
      parts: [],
      taxable: { icc: null, ifd: null, wealth: null },
      items: [],
      estimates: [],
      needsOk: 0,
      notes: [],
      complete: true,
      lastYear: [],
    },
    plan: {
      inputs: [
        {
          person: 'p1',
          gross: 9_500_000,
          net: null,
          hasPensionFund: true,
          paid: 0,
          paidFromDocuments: false,
        },
      ],
      result: {
        people: [
          {
            person: 'p1',
            capCentimes: 725_800,
            capIsMaximum: false,
            paidCentimes: 0,
            roomCentimes: 725_800,
          },
        ],
        roomCentimes: 725_800,
        saving: { totalCentimes: 182_000, cantonalCentimes: 120_000, federalCentimes: 62_000 },
        assumptions: [],
        sources: ['ch-na-law-opp3'],
      },
    },
    planning: {
      inputs: [
        {
          person: 'p1',
          lppCapacity: null,
          lppAmount: null,
          paid2025: null,
          withheld: null,
          tariff: null,
          taxedAtSource: false,
        },
      ],
      otherIncome: null,
      taxableWealth: null,
      tariffs: [],
      lpp: {
        people: [],
        amountCentimes: 0,
        capacityUnknown: true,
        assumptions: [],
        facts: {},
        sources: [],
      },
      catchUp: {
        people: [{ person: 'p1', status: 'no_gap', isMaximum: false, catchUpCentimes: 0 }],
        catchUpCentimes: 0,
        capInYearCentimes: 725_800,
        assumptions: [],
        facts: {},
        sources: [],
      },
      tou: {
        applies: false,
        compulsory: 'no',
        reasons: [],
        missingWithheld: [],
        deadline: '2027-03-31',
        deadlinePassed: false,
        thresholds: {
          grossCentimes: 0,
          otherIncomeCentimes: 0,
          wealthFree: { single: 0, coupleOrSingleParent: 0, perDependant: 0 },
        },
        assumptions: [],
        facts: {},
        sources: [],
      },
      needsTou: false,
    },
    notSupported: [],
    notSupportedMessage: 'Taxpresso can’t prepare this part yet.',
    copyPanel: {
      taxYear: 2026,
      formYear: 2026,
      provisional: false,
      sections: [],
      entered: 0,
      total: 0,
      pending: 0,
      unplaced: [],
      couple: false,
      waiting: [],
    },
    activity: [],
    page: { current: 'tax', tabs: true },
    confidence: 'rough',
    groups: groups(),
    carried: [],
    rough: rough([{ person: 'p1', amount: 9_500_000, kind: 'salary' }]),
    ...change,
  } as unknown as State;
}

const noAct: Act = async (fn) => (await fn(), true);

function props(state: State, change: Partial<PageProps> = {}): PageProps {
  return {
    state,
    pages: pagesOf(state),
    lang: 'en',
    busy: false,
    embedded: false,
    act: noAct,
    flags: new Set(),
    setFlag: () => undefined,
    go: () => undefined,
    openBasics: () => undefined,
    add: () => undefined,
    ...change,
  };
}

/** Records what the page asks the extension, through a stand-in transport. */
function recorder(state: State): ApiRequest[] {
  const seen: ApiRequest[] = [];
  setTransport({
    send: (req) => {
      seen.push(req);
      return Promise.resolve(state);
    },
  });
  return seen;
}

afterEach(() => {
  setTransport({ send: () => Promise.reject(new Error('no transport in this test')) });
});

describe('Start', () => {
  it('shows only while nothing is known', () => {
    const start = { current: 'start', tabs: false } as const;
    expect(shownPage(start, null)).toBe('start');
    // A tab chosen earlier doesn't bring the pages back while nothing is known.
    expect(shownPage(start, 'save')).toBe('start');
    expect(shownPage({ current: 'tax', tabs: true }, null)).toBe('tax');
  });

  it('has two doors: in Claude Desktop the folder opens, in the browser a drop zone', () => {
    let opened = 0;
    let basics = 0;
    const render = (embedded: boolean) =>
      expand(
        Start({
          ...props(household(), {
            embedded,
            add: () => void opened++,
            openBasics: () => void basics++,
          }),
          onFiles: () => undefined,
          onChoose: () => undefined,
        }),
      );
    const inside = render(true);
    expect(ofType(inside, 'DropZone')).toHaveLength(0);
    click(button(inside, 'Open my Taxpresso folder'));
    expect(opened).toBe(1);
    const browser = render(false);
    expect(ofType(browser, 'DropZone')).toHaveLength(1);
    expect(button(browser, 'Open my Taxpresso folder')).toBeUndefined();
    click(button(browser, 'Start with rough numbers'));
    expect(basics).toBe(1);
    expect(textOf(browser)).toContain('Let’s do your 2026 taxes.');
  });

  it('suggests only the documents the canton has', () => {
    const tree = expand(
      Start({ ...props(household()), onFiles: () => undefined, onChoose: () => undefined }),
    );
    const list = all(tree, (e) => e.props.class === 'helps-list');
    expect(ofType(list, 'li').map(textOf)).toEqual([
      'Salary certificate',
      'Health insurance premiums',
      'Last year’s return',
    ]);
  });

  it('opened from a year that is over, keeps that year in view: what stays, and the way back', () => {
    const years = [
      { year: 2026, open: true, over: false, cantons: [{ code: 'GE', name: 'Geneva' }] },
      { year: 2025, open: false, over: true, cantons: [{ code: 'GE', name: 'Geneva' }] },
    ];
    const state = household({ years });
    const seen = recorder(state);
    const render = (flags: string[]) =>
      expand(
        Start({
          ...props(state, { flags: new Set(flags) }),
          onFiles: () => undefined,
          onChoose: () => undefined,
        }),
      );
    // Opened by the year switch, nothing to recall.
    expect(textOf(render([]))).not.toContain('2025');
    // Opened by "Open 2026 and its plans" on 2025's Pay less.
    const tree = render(['from:2025']);
    expect(plain(textOf(tree))).toContain(
      'Your 2025 return stays as it is. To plan 2026, start with rough numbers below.',
    );
    click(button(tree, 'Back to 2025'));
    expect(seen.map((r) => [r.path, r.body])).toEqual([['/year', { year: 2025 }]]);
    // A flag naming the open year (the switch failed) says nothing.
    expect(textOf(render(['from:2026']))).not.toContain('stays as it is');
  });
});

describe('the basics card', () => {
  const sources = (value?: string[]) =>
    q('income_sources:p1', {
      type: 'multi',
      answered: value !== undefined,
      ...(value ? { value } : {}),
      options: opts('salary', 'replacement_income', 'pension', 'self_employment'),
    });

  const kinds = rough([]).kinds;

  it.each([
    ['salary', 'gross'],
    ['replacement_income', 'benefits'],
    ['pension', 'pension'],
    ['self_employment', 'business'],
  ] as const)('writes %s as the income source and its rough field %s', (kind, field) => {
    const writes = incomeWrites({
      person: 'p1',
      kind,
      francs: 60_000,
      rough: undefined,
      sources: sources(),
      kinds,
    });
    expect(writes).toEqual([
      { answer: { id: 'income_sources:p1', value: [kind] } },
      { plan: { person: 'p1', field, value: 60_000 } },
    ]);
  });

  it('moves a rough figure to the new kind: 0 to the old field, then the amount to the new one', () => {
    const writes = incomeWrites({
      person: 'p1',
      kind: 'pension',
      francs: null,
      rough: rough([{ person: 'p1', amount: 4_000_000, kind: 'salary' }]).people[0],
      sources: sources(['salary', 'alimony']),
      kinds,
    });
    expect(writes).toEqual([
      { answer: { id: 'income_sources:p1', value: ['alimony', 'pension'] } },
      { plan: { person: 'p1', field: 'gross', value: 0 } },
      { plan: { person: 'p1', field: 'pension', value: 40_000 } },
    ]);
    // Only the kind, with no amount yet: the source alone.
    expect(
      incomeWrites({
        person: 'p1',
        kind: 'replacement_income',
        francs: null,
        rough: undefined,
        sources: sources(),
        kinds,
      }),
    ).toEqual([{ answer: { id: 'income_sources:p1', value: ['replacement_income'] } }]);
    // A kind the canton doesn't take writes no figure (a business, where its rules don't read one).
    expect(
      incomeWrites({
        person: 'p1',
        kind: 'self_employment',
        francs: 50_000,
        rough: undefined,
        sources: undefined,
        kinds: kinds.filter((k) => k.kind !== 'self_employment'),
      }),
    ).toEqual([]);
  });

  it('says "Just me" or "Me and my partner", keeping a status that already fits', () => {
    const civil = (value?: string) =>
      q('civil_status', { answered: value !== undefined, ...(value ? { value } : {}) });
    expect(filingWrite(civil(), 'couple')).toEqual({
      answer: { id: 'civil_status', value: 'married' },
    });
    expect(filingWrite(civil(), 'single')).toEqual({
      answer: { id: 'civil_status', value: 'single' },
    });
    expect(filingWrite(civil('divorced'), 'single')).toBeNull();
    expect(filingWrite(civil('registered_partnership'), 'couple')).toBeNull();
    expect(filingWrite(civil('divorced'), 'couple')).toEqual({
      answer: { id: 'civil_status', value: 'married' },
    });
  });

  const card = (state: State) => {
    const writes: Write[][] = [];
    const tree = expand(
      BasicsCard({
        state,
        pages: pagesOf(state),
        lang: 'en',
        busy: false,
        actions: {
          write: (w) => void writes.push(w),
          confirmAll: () => void writes.push(confirmAll(pagesOf(state).groups.basics)),
          close: () => undefined,
        },
      }),
    );
    return { tree, writes };
  };
  const segmented = (tree: Tree[], label: string) => {
    const group = all(
      tree,
      (e) => e.props.role === 'group' && e.props['aria-labelledby'] === label,
    )[0];
    return group ? ofType([group], 'button') : [];
  };

  it('one yes keeps going while an answer brings up the next suggestion', async () => {
    const canton = q('canton', { answered: false, suggested: 'GE' });
    const commune = q('commune', { answered: false, suggested: 'Lancy' });
    const after = (basics: GroupQuestion[]): State => {
      const s = household();
      return { ...s, groups: { ...s.groups, basics } };
    };
    const runs: Write[][] = [];
    const listed = [
      { id: 'canton', label: 'Canton', says: 'Canton of Geneva' },
      { id: 'commune', label: 'Commune', says: 'Lancy' },
    ];
    const last = await confirmEvery([canton], listed, (writes) => {
      runs.push(writes);
      // The commune is asked only once the canton is known; it stays suggested to the end here, as
      // when the server refuses it: it is never sent twice.
      return Promise.resolve(after([{ ...canton, answered: true, value: 'GE' }, commune]));
    });
    expect(runs).toEqual([
      [{ answer: { id: 'canton', value: 'GE' } }],
      [{ answer: { id: 'commune', value: 'Lancy' } }],
    ]);
    expect(last?.groups.basics).toHaveLength(2);
    expect(
      await confirmEvery([], listed, () => Promise.reject(new Error('nothing to send'))),
    ).toBeUndefined();
    // What the note never listed waits for its own yes.
    runs.length = 0;
    await confirmEvery([canton], [], (writes) => {
      runs.push(writes);
      return Promise.resolve(after([commune]));
    });
    expect(runs).toEqual([[{ answer: { id: 'canton', value: 'GE' } }]]);
  });

  it('answers with each tap: who is filing, the children, the permit', () => {
    const { tree, writes } = card(household());
    const who = segmented(tree, 'b-who');
    expect(who.map(textOf)).toEqual(['Just me', 'Me and my partner']);
    expect(who[0]!.props['aria-pressed']).toBe(true);
    click(who[1]);
    const children = all(tree, (e) => e.props['aria-label'] === 'One more child')[0];
    click(children);
    const permit = segmented(tree, 'b-res');
    expect(permit.map(textOf)).toEqual(['Swiss', 'C permit', 'Other permit']);
    click(permit[2]);
    expect(writes).toEqual([
      [{ answer: { id: 'civil_status', value: 'married' } }],
      [{ answer: { id: 'children', value: 1 } }],
      [{ answer: { id: 'residence:p1', value: 'permit_other' } }],
    ]);
    // The amount is typed into its own field, which saves through the same writes.
    const amount = ofType(tree, 'AmountInput')[0]!;
    (amount.props.onSave as (f: number) => void)(80_000);
    expect(writes.at(-1)).toEqual([{ plan: { person: 'p1', field: 'gross', value: 80_000 } }]);
  });

  it('asks where each person works with a list of communes, outside the canton last', () => {
    const work = q('work_commune:p1', {
      type: 'commune',
      text: 'In which commune do you work?',
      options: [
        { value: 'carouge', label: 'Carouge', notSupported: false },
        { value: 'geneve', label: 'Genève', notSupported: false },
        { value: 'outside_geneva', label: 'Outside the canton of Geneva', notSupported: false },
      ],
    });
    const state = household({ groups: groups({ basics: [...groups().basics, work] }) });
    const { tree, writes } = card(state);
    const select = all(
      tree,
      (e) => e.type === 'select' && e.props['aria-labelledby'] === 'b-work_commune-p1',
    )[0]!;
    expect(ofType([select], 'option').map(textOf)).toEqual([
      'Choose your commune',
      'Carouge',
      'Genève',
      'Outside the canton of Geneva',
    ]);
    (select.props.onChange as (e: { target: { value: string } }) => void)({
      target: { value: 'geneve' },
    });
    expect(writes).toEqual([[{ answer: { id: 'work_commune:p1', value: 'geneve' } }]]);
  });

  it('shows a field only when its question applies; the partner’s rows only for a couple', () => {
    const before = household({
      groups: groups({ basics: [q('canton', { options: opts('GE', 'ZH') }), q('civil_status')] }),
      people: [{ id: 'p1', label: 'You' }],
    });
    const first = card(before).tree;
    expect(ofType(first, 'select')).toHaveLength(1); // the canton, no commune yet
    expect(segmented(first, 'b-res')).toHaveLength(0);
    const couple = household({
      people: [
        { id: 'p1', label: 'You' },
        { id: 'p2', label: 'Your spouse or partner' },
      ],
      rough: rough([
        { person: 'p1', amount: 9_500_000, kind: 'salary' },
        { person: 'p2', amount: null, kind: null },
      ]),
    });
    const two = card(couple).tree;
    expect(ofType(two, 'select')).toHaveLength(2); // the canton, then the commune
    expect(ofType(two, 'AmountInput').map((a) => a.props.label)).toEqual([
      'Yearly income of You, in CHF',
      'Yearly income of Your partner, in CHF',
    ]);
  });

  it('asks no rough income for a year that is over: the documents give it', () => {
    const { tree } = card(
      household({
        yearOver: { year: 2025, plansIn: 2026, paidInYear: 'x' },
        rough: rough([{ person: 'p1', amount: null, kind: null }], false),
      }),
    );
    expect(ofType(tree, 'AmountInput')).toHaveLength(0);
    expect(textOf(tree)).toContain('Add your documents: they give the exact figures.');
  });

  it('opens with last year’s answers to confirm, all at once', () => {
    const basics = [
      q('civil_status', { suggested: 'married', options: opts('single', 'married') }),
      q('children', { type: 'number', suggested: 2 }),
    ];
    const { tree, writes } = card(household({ groups: groups({ basics }) }));
    expect(confirmAll(basics)).toEqual([
      { answer: { id: 'civil_status', value: 'married' } },
      { answer: { id: 'children', value: 2 } },
    ]);
    click(button(tree, 'Yes, all still right'));
    expect(writes).toEqual([confirmAll(basics)]);
  });
});

describe('tabs and the page opened', () => {
  it('opens the page of the next step, or the tab you chose', () => {
    expect(shownPage({ current: 'save', tabs: true }, null)).toBe('save');
    expect(shownPage({ current: 'save', tabs: true }, 'file')).toBe('file');
  });

  it('follows the next step only while you are on its page', () => {
    expect(followPage(null, null, 'tax')).toBe('tax');
    expect(followPage('tax', 'tax', 'save')).toBe('save');
    expect(followPage('file', 'tax', 'save')).toBe('file');
  });

  it('stays where you clicked: only the chat turns the page', () => {
    expect(followPage('tax', 'tax', 'file', true)).toBe('tax');
    expect(followPage(null, 'start', 'tax', true)).toBe('tax');
  });

  it('offers the next page once everything on Your tax is checked', () => {
    const at = (current: 'tax' | 'file') => {
      const p = props(household());
      const pages = { ...p.pages, page: { ...p.pages.page, current } };
      return textOf(expand(YourTax({ ...p, pages })));
    };
    expect(at('file')).toContain('Everything is checked.Go to File');
    expect(at('tax')).not.toContain('Everything is checked.');
  });
});

describe('the number', () => {
  const card = (confidence: Confidence | null, change: Record<string, unknown> = {}) =>
    expand(TaxCard(props(household({ confidence, ...change }))));

  it.each([
    ['rough', 'Rough estimate', 'about CHF 8,900'],
    ['close', 'Getting close', 'about CHF 8,900'],
    ['exact', 'Exact', 'CHF 8,900'],
  ] as const)('says how sure in words: %s', (confidence, word, amount) => {
    const tree = card(confidence);
    const meter = all(tree, (e) => e.props.class === 'meter')[0]!;
    expect(meter.props['data-sure']).toBe(confidence);
    expect(textOf(all([meter], (e) => e.props.class === 'meter-word'))).toBe(word);
    const shown = plain(textOf(all(tree, (e) => e.props.class === 'hero-amount')));
    expect(shown.replace(/'/g, ',')).toBe(amount);
  });

  it('says part of it is still an estimate when the tax is close and the breakdown flags one', () => {
    const line = "Part of it is still an estimate. See how it's worked out, below.";
    const flagged = {
      ...household().estimate,
      estimates: ['Geneva has not published two of its 2026 amounts yet.'],
    };
    expect(plain(textOf(card('close', { estimate: flagged })))).toContain(line);
    // Nothing flagged (a value waits for your OK, a document is missing): no such line.
    expect(plain(textOf(card('close')))).not.toContain(line);
    // "Rough estimate" says it already, and an exact tax has none.
    expect(plain(textOf(card('rough', { estimate: flagged })))).not.toContain(line);
    expect(plain(textOf(card('exact')))).not.toContain(line);
  });

  it('lists what it counts until you answer, and nothing once you have', () => {
    const taken = ['No commune yet: the rate of the city of Geneva is counted.'];
    const text = (estimate: Record<string, unknown>) =>
      plain(textOf(card('rough', { estimate: { ...household().estimate, ...estimate } })));
    expect(text({ taken })).toContain('Counted until you answer (1)No commune yet');
    expect(text({ taken: [] })).not.toContain('Counted until you answer');
    // No figure, nothing counted.
    expect(text({ taken, total: null })).not.toContain('Counted until you answer');
  });

  it('says when the balance leaves out church tax (not Geneva)', () => {
    const card = (atSource: Record<string, unknown>, law?: { short: string; name: string }) => {
      const base = household();
      const state = household({
        journey: {
          ...base.journey,
          atSource: {
            withheldCentimes: 1_808_400,
            estimate: true,
            complete: true,
            how: 'counts',
            balanceCentimes: 518_900,
            ...atSource,
          },
        },
        planning: { ...base.planning, ...(law ? { law } : {}) },
      });
      return plain(textOf(expand(TaxCard(props(state)))));
    };
    const nov = { short: 'NOV', name: 'nachträgliche ordentliche Veranlagung' };
    const church = 'If you pay church tax, you’ll have that much more to pay'.replace('’', "'");
    expect(card({ churchLeftOut: true }, nov)).toContain(church);
    expect(card({}, nov)).not.toMatch(/church/);
    expect(card({ churchLeftOut: true })).not.toMatch(/church/);
  });

  it('sets the tax withheld at source against the tax, and says what is left or comes back', () => {
    const withAt = (atSource: Record<string, unknown>, confidence: Confidence = 'exact') => {
      const state = household({ confidence, journey: { ...household().journey, atSource } });
      return {
        card: plain(textOf(expand(TaxCard(props(state))))),
        strip: plain(textOf(expand(TaxStrip({ state, pages: pagesOf(state), lang: 'en' })))),
      };
    };
    const known = { withheldCentimes: 1_079_400, estimate: false, complete: true };
    const back = withAt({ ...known, how: 'counts', balanceCentimes: -190_040 });
    expect(back.card).toContain(
      "Already withheld at source: CHF 10'794. You should get CHF 1'900 back.",
    );
    // On the other pages too, next to the tax.
    expect(back.strip).toContain("CHF 1'900 back");
    // Not exact yet, or withheld estimated from the barème: about.
    expect(withAt({ ...known, how: 'counts', balanceCentimes: -190_040 }, 'close').card).toContain(
      "You should get about CHF 1'900 back.",
    );
    expect(
      withAt({ ...known, estimate: true, how: 'counts', balanceCentimes: 120_000 }).card,
    ).toContain("Already withheld at source: about CHF 10'800. Still to pay: about CHF 1'200.");
    expect(withAt({ ...known, complete: false, how: 'counts' }).card).toContain(
      "Withheld at source so far: CHF 10'794. What you still owe or get back shows once every amount withheld is in.",
    );
    expect(withAt({ ...known, how: 'final' }).card).toContain(
      "Without TOU (taxation ordinaire ultérieure), the tax withheld at source is your tax for 2026: CHF 10'794. The figure above is what TOU would give.",
    );
    expect(withAt({ ...known, how: 'open' }).card).toContain(
      "Already withheld at source: CHF 10'794. Whether you get some back or owe more depends on TOU (taxation ordinaire ultérieure): see Pay less.",
    );
    // Nobody taxed at source: nothing about it.
    expect(plain(textOf(card('exact')))).not.toMatch(/withheld/i);
  });

  it('shows no figure and no breakdown with nothing to count, or while a check holds the tax back', () => {
    // No income: no "How it's worked out" with a total of CHF 0.00 either.
    const none = expand(
      TaxCard(
        props(
          household({ confidence: null, journey: { ...household().journey, hasFigures: false } }),
        ),
      ),
    );
    expect(plain(textOf(none))).not.toContain("How it's worked out");
    // A check sets the salary certificate aside: no figure, no bar, the reason instead.
    const held = household({
      confidence: null,
      journey: {
        ...household().journey,
        stages: [{ id: 'tax', status: 'check', vars: { n: 1 } }],
      },
    });
    const tree = expand(TaxCard(props(held)));
    expect(all(tree, (e) => e.props.class === 'hero-amount')).toHaveLength(0);
    expect(all(tree, (e) => e.props.class === 'meter')).toHaveLength(0);
    expect(plain(textOf(tree))).toContain(
      'Your tax shows once you settle what’s to check below. It would leave out an income otherwise.'.replace(
        '’',
        "'",
      ),
    );
    expect(plain(textOf(tree))).not.toContain("How it's worked out");
    expect(button(tree, 'Add a rough income')).toBeUndefined();
    const strip = plain(
      textOf(expand(TaxStrip({ state: held, pages: pagesOf(held), lang: 'en' }))),
    );
    expect(strip).not.toMatch(/CHF/);
    expect(strip).toContain("After what's to check on Your tax");
  });

  it('with a document still to read, says Claude reads it first; the rough income comes second', () => {
    let opened = 0;
    const waiting = household({
      confidence: null,
      journey: { ...household().journey, hasFigures: false },
      documents: [
        {
          id: 'u',
          filename: 'dupont-certificat-salaire-2026.pdf',
          bytes: 1,
          addedAt: '',
          status: 'unknown',
        },
      ],
    });
    const tree = expand(TaxCard(props(waiting, { openBasics: () => void opened++ })));
    expect(textOf(tree)).toContain('Your tax shows once Claude has read your document.');
    const ask = ofType(tree, 'AskClaude')[0]!;
    expect(ask.props).toMatchObject({ label: 'Ask Claude to read it', primary: true });
    expect(button(tree, 'Add a rough income')).toBeUndefined();
    click(button(tree, 'Or type a rough income instead'));
    expect(opened).toBe(1);
  });

  it('asks for a rough income instead of showing CHF 0', () => {
    let opened = 0;
    const tree = expand(
      TaxCard(
        props(
          household({ confidence: null, journey: { ...household().journey, hasFigures: false } }),
          { openBasics: () => void opened++ },
        ),
      ),
    );
    expect(textOf(tree)).toContain('Add a rough income to see your tax.');
    expect(all(tree, (e) => e.props.class === 'meter')).toHaveLength(0);
    click(button(tree, 'Add a rough income'));
    expect(opened).toBe(1);
  });

  it('says why no tax is worked out for a situation, never "add an income"', () => {
    const base = household();
    const why = 'You arrived from abroad during the year.';
    const state = household({
      estimate: { ...base.estimate!, computed: true, total: null, stopped: [why] },
      journey: { ...base.journey, hasFigures: false, savings: null, stages: [] },
    });
    const card = expand(TaxCard(props(state)));
    expect(textOf(card)).toContain(why);
    expect(textOf(card)).not.toMatch(/rough income/i);
    const strip = expand(TaxStrip({ state, pages: pagesOf(state), lang: 'en' }));
    expect(textOf(strip)).toContain('Not worked out for your situation yet');
  });

  it('with an income and no commune yet, asks for the commune, never for the income again', () => {
    const base = household();
    const state = household({
      estimate: {
        ...base.estimate!,
        computed: false,
        total: null,
        missing: ['your commune on 31 December'],
      },
      journey: {
        ...base.journey,
        hasFigures: false,
        incomeGiven: true,
        savings: null,
        stages: [],
      },
      confidence: null,
    });
    const card = expand(TaxCard(props(state)));
    expect(textOf(card)).toContain('Taxpresso first needs your commune on 31 December.');
    expect(textOf(card)).not.toMatch(/income/i);
    expect(button(card, 'Add it')).toBeTruthy();
  });

  it('with one answer missing, says so and shows the question right there', () => {
    const base = household();
    const state = household({
      estimate: {
        ...base.estimate!,
        computed: true,
        total: null,
        asks: ['Say how much you work.'],
      },
      journey: { ...base.journey, hasFigures: false, savings: null, stages: [] },
      confidence: null,
      groups: groups({ detail: [q('work_rate:p1', { text: 'What was your work rate?' })] }),
    });
    const tree = expand(YourTax(props(state)));
    const page = textOf(tree);
    expect(page).toContain('One more answer and your tax shows here.');
    const heads = all(tree, (e) => e.type === 'AskOne' || e.type === 'h2').map((e) =>
      e.type === 'AskOne' ? (e.props.q as { id: string }).id : textOf(e),
    );
    // The card, then at once the question, before the documents.
    expect(heads.slice(0, 3)).toEqual([
      'Your 2026 tax',
      'A few more questions (1)',
      'work_rate:p1',
    ]);
    expect(page).not.toMatch(/Not worked out|Say how much you work/);
    const strip = expand(TaxStrip({ state, pages: pagesOf(state), lang: 'en' }));
    expect(textOf(strip)).toContain('One more answer first');
    // Nothing left to ask on the page (skipped for good): the reason itself says what to give.
    const bare = household({ ...state, groups: groups({ detail: [] }) });
    expect(textOf(expand(TaxCard(props(bare))))).toContain('Say how much you work.');
  });

  it('says "at most" and what is left out when only a deduction is missing', () => {
    const base = household();
    const why = 'Travel to work (code 140) is left out.';
    const state = household({
      estimate: { ...base.estimate!, computed: true, bound: 'most', leftOut: [why] },
    });
    const card = plain(textOf(expand(TaxCard(props(state)))));
    expect(card).toContain('at most CHF');
    expect(card).toContain(why);
  });

  it('says "about" when the tax can still go up and come down', () => {
    // An amount is known in part (up) and the mortgage isn't in (down): neither bound holds.
    const state = household({
      estimate: {
        ...household().estimate!,
        computed: true,
        complete: false,
        leftOut: ['Mortgage.'],
      },
    });
    const card = plain(textOf(expand(TaxCard(props(state)))));
    expect(card).toContain('about CHF');
    expect(card).not.toContain('at least');
  });

  it('says what it rests on, and how much the documents moved it', () => {
    const told = plain(textOf(card('rough')));
    expect(told).toMatch(/From what you said: about CHF 95.000 in salary, just you, Carouge\./);
    const tree = expand(
      TaxCard(
        props(
          household({
            confidence: 'close',
            estimate: { ...household().estimate, total: 824_000 },
            documents: [
              {
                id: 'd1',
                filename: 'c.pdf',
                bytes: 1,
                addedAt: '',
                kind: 'salary_certificate',
                status: 'done',
              },
            ],
            // The extension noted CHF 8,900 when the certificate replaced the rough salary.
            rough: {
              ...rough([{ person: 'p1', amount: 9_500_000, kind: 'salary' }]),
              moved: -66_000,
            },
          }),
        ),
      ),
    );
    const said = plain(textOf(tree));
    expect(said).toContain('From your documents and what you said.');
    expect(said).toMatch(/CHF 660 less than your rough numbers said\./);
  });
});

describe('the breakdown', () => {
  const row = { id: 'icc', label: 'Cantonal and communal tax (ICC)', amount: 600_455 };
  const view = (estimate: boolean) =>
    ({
      computed: true,
      canton: 'GE',
      taxYear: 2026,
      total: 890_355,
      complete: true,
      estimate,
      rows: [{ ...row, estimate, needsOk: true }],
      parts: [],
      items: [],
      lastYear: [],
      taxable: { icc: 0, ifd: 0, wealth: 0 },
      estimates: [],
      needsOk: 7,
      notes: [],
    }) as unknown as EstimateView;
  const said = (sure: Confidence, toConfirm: number, figure = '') =>
    textOf(
      expand(Estimate({ view: view(sure !== 'exact'), sure, figure, toConfirm, lang: 'en' })),
    ).replace(/\u00a0/g, ' ');

  it('says how sure in the words of the number on top, and never to the centime while rough', () => {
    const rough = said('rough', 2, 'about CHF 8’900');
    expect(rough).toContain('Rough estimate');
    expect(rough).toContain('about CHF 8’900');
    expect(rough).toContain('about CHF 6’000');
    expect(rough).not.toContain('8’903.55');
  });

  it('counts only the values you can say yes to', () => {
    expect(said('close', 2)).toContain('2 values read from your documents still need your OK');
    expect(said('exact', 0)).not.toContain('need your OK');
    expect(said('exact', 0)).toContain('CHF 8’903.55');
  });

  it('never calls an exact tax an estimate', () => {
    expect(said('exact', 0)).not.toMatch(/estimate/i);
  });
});

/** A made-up canton's words on the ordinary assessment after tax at source. */
const X = { en: 'x', fr: 'x' };
const cantonLaw = (place: string) => ({
  place: { en: place, fr: place },
  tax: 'Quellensteuer',
  name: 'nachträgliche ordentliche Veranlagung',
  short: 'NOV',
  reasons: { gross: X, other_income: X, taxable_wealth: X, previous_tou: X, back_to_source: X },
  noAmount: [],
  noTable: false,
  request: { how: X, url: 'https://www.zh.ch/', label: X, source: 'made-up' },
  compulsory: { how: X, source: 'made-up' },
  notes: [],
});

describe('only what applies', () => {
  const req = (group: string, status: string, change: Record<string, unknown> = {}) => ({
    id: group,
    label: group,
    reason: `${group} reason`,
    group,
    status,
    have: 0,
    need: 1,
    optional: false,
    person: 'household',
    kind: group,
    ...change,
  });

  it('Make it exact lists only the documents still useful, five at a time', () => {
    const requirements = [
      req('salary_certificate', 'estimated'),
      req('health_premiums', 'missing'),
      req('pillar3a', 'satisfied'),
      req('banks', 'waived'),
      ...['a', 'b', 'c', 'd', 'e'].map((g) => req(g, 'missing', { optional: true })),
    ];
    const state = household({ requirements });
    const page = (amount: number | null) => {
      const p = props(state);
      const typed = rough([{ person: 'p1', amount, kind: 'salary' }]);
      return expand(MakeItExact({ ...p, pages: { ...p.pages, rough: typed } }));
    };
    const tree = page(null);
    const shown = all(tree, (e) => e.props.class === 'row-title').map(textOf);
    expect(shown).toEqual(['salary_certificate', 'health_premiums', 'a', 'b', 'c', 'd', 'e']);
    expect(textOf(ofType(tree, 'summary'))).toBe('Show 2 more');
    const offer = 'No document yet? Type a rough amount instead.';
    expect(textOf(tree)).toContain(offer);
    // Not right after typing one.
    expect(textOf(page(9_500_000))).not.toContain(offer);
  });

  it('says what each file turned out to be', () => {
    const documents = [
      {
        id: 'b',
        filename: 'b.pdf',
        bytes: 1,
        addedAt: '',
        kind: 'salary_certificate',
        kindLabel: 'Salary certificate',
        barcode: 'read',
        status: 'barcode',
      },
      { id: 'u', filename: 'IMG_0412.jpg', bytes: 1, addedAt: '', status: 'unknown' },
      {
        id: 'c',
        filename: 'c.pdf',
        bytes: 1,
        addedAt: '',
        kind: 'health_premiums',
        kindLabel: 'Health insurance premiums',
        status: 'confirm',
      },
      // Nothing to read in it, so no card: done, as the extension says, never "to read".
      {
        id: 'o',
        filename: 'o.pdf',
        bytes: 1,
        addedAt: '',
        kind: 'other',
        kindLabel: 'Something else',
        status: 'done',
      },
    ];
    const cards = [
      {
        docId: 'c',
        filename: 'c.pdf',
        read: true,
        enterable: true,
        toConfirm: 1,
        entered: 0,
        total: 1,
        values: [
          {
            factId: 'f',
            key: 'health.premiums',
            person: 'p1',
            label: 'Premiums',
            type: 'money',
            centimes: 984_000,
            copy: '9840',
            status: 'extracted',
            entered: false,
          },
        ],
      },
    ];
    const tree = expand(MakeItExact(props(household({ documents, cards }))));
    // One isn't known yet: nothing says it was sorted.
    expect(textOf(ofType(tree, 'h2'))).toBe('4 documents in your folder');
    const rows = all(
      tree,
      (e) =>
        typeof e.props.class === 'string' && e.props.class.startsWith('row') && e.type === 'li',
    );
    // Something to OK first, then what isn't known, then what is done.
    expect(rows.map((r) => textOf(all([r], (e) => e.props.class === 'row-title')))).toEqual([
      'Health insurance premiums',
      'IMG_0412.jpg',
      'Salary certificate',
      'Something else',
    ]);
    expect(ofType([rows[0]!], 'ValueRow')).toHaveLength(1);
    // Not identified yet: Claude reads it, with the button to ask; or you say what it is.
    expect(textOf(rows[1]!)).toContain('Not read yet.');
    expect(ofType([rows[1]!], 'AskClaude')[0]!.props.label).toBe('Ask Claude to read it');
    expect(textOf(rows[1]!)).toContain('Say what it is');
    // Everything known: "sorted".
    const known = documents.filter((d) => d.status !== 'unknown');
    expect(
      textOf(ofType(expand(MakeItExact(props(household({ documents: known, cards })))), 'h2')),
    ).toBe('Taxpresso sorted 3 documents');
    expect(textOf(rows[2]!)).toContain('Read on its own, nothing to check');
    expect(textOf(rows[3]!)).toContain('Read and checked');
    expect(textOf(rows[3]!)).not.toContain('Claude reads this one with you.');
  });

  it('asks whose a barcode certificate is, with one button per person', () => {
    const state = household({
      people: [
        { id: 'p1', label: 'You' },
        { id: 'p2', label: 'Your spouse or partner' },
      ],
      documents: [
        {
          id: 'w',
          filename: 'w.pdf',
          bytes: 1,
          addedAt: '',
          kind: 'salary_certificate',
          kindLabel: 'Salary certificate',
          barcode: 'pending',
          status: 'whose',
        },
      ],
    });
    const seen = recorder(state);
    const tree = expand(MakeItExact(props(state)));
    const people = all(
      tree,
      (e) => e.props.role === 'group' && e.props['aria-labelledby'] === 'whose-w',
    )[0]!;
    expect(ofType([people], 'button').map(textOf)).toEqual(['You', 'Partner']);
    click(ofType([people], 'button')[1]);
    expect(seen[0]).toMatchObject({
      path: '/documents/kind',
      body: { id: 'w', kind: 'salary_certificate', person: 'p2' },
    });
  });

  it('asks where you moved once, when its chip is tapped', () => {
    const tree = expand(Special(props(household(), { flags: new Set(['open:moved']) })));
    const asked = ofType(tree, 'AskOne').map((e) => (e.props.q as GroupQuestion).id);
    expect(asked).toEqual(['moved']);
  });

  it('shows only the chips the canton asks about, and says plainly what isn’t supported', () => {
    expect(chipsOf(pagesOf(household())).map((c) => c.id)).toEqual([
      'home',
      'abroad',
      'self',
      'moved',
      'capital',
    ]);
    const zurich = household({
      groups: groups({
        special: [
          q('special', { type: 'multi', options: opts(['real_estate', true], 'pension_capital') }),
        ],
        basics: groups().basics.filter((x) => x.questionId !== 'income_sources'),
      }),
    });
    const chips = chipsOf(pagesOf(zurich));
    expect(chips.map((c) => [c.id, c.unsupported])).toEqual([
      ['home', true],
      ['capital', false],
    ]);
    const flags = new Set<string>();
    const tree = expand(
      Special(props(zurich, { setFlag: (f, on) => void (on ? flags.add(f) : flags.delete(f)) })),
    );
    click(button(tree, 'I own my home'));
    expect([...flags]).toEqual(['unsupported:home']);
    const told = expand(Special(props(zurich, { flags })));
    expect(textOf(told)).toContain('Taxpresso can’t prepare this part yet.');
    expect(Special(props(household({ groups: groups({ special: [] }) })))).not.toBeNull();
    expect(
      Special(
        props(
          household({
            groups: groups({
              special: [],
              basics: groups().basics.filter((x) => x.questionId !== 'income_sources'),
            }),
          }),
        ),
      ),
    ).toBeNull();
  });

  it('a chip answers its question', () => {
    const state = household();
    const seen = recorder(state);
    const tree = expand(Special(props(state)));
    click(button(tree, 'Pension payout'));
    click(button(tree, 'Nothing special'));
    expect(seen.map((r) => r.body)).toEqual([
      { id: 'special', value: ['pension_capital'] },
      { id: 'special', value: [] },
      { id: 'moved', value: 'no' },
    ]);
  });

  it('Pay less lists the costs that apply, one tap each', () => {
    const rows = costRowsOf(pagesOf(household()));
    expect(rows.map((r) => r.id)).toEqual([
      'commute',
      'medical_costs',
      'donations',
      'loan_interest',
      'alimony_paid',
    ]);
    const none = costRowsOf(pagesOf(household({ groups: groups({ deduction: [] }) })));
    expect(none).toEqual([]);
    const state = household();
    const seen = recorder(state);
    const tree = expand(PayLess(props(state)));
    click(button(tree, /^Donations/));
    expect(seen[0]).toMatchObject({
      path: '/answer',
      body: { id: 'payments', value: ['donations'] },
    });
  });

  it('Pay less shows TOU only when it is a real choice, and the catch-up only with a gap', () => {
    const ids = (state: State) => saveCards(props(state) as never).map((c) => c.id);
    expect(ids(household())).toEqual(['pillar3a', 'lpp']);
    const choice = household({
      journey: { ...household().journey, touChoice: true },
      planning: {
        ...household().planning,
        tou: {
          ...household().planning!.tou,
          applies: true,
          mode: 'choice',
          differenceCentimes: 300_000,
        },
        catchUp: {
          ...household().planning!.catchUp,
          people: [{ person: 'p1', status: 'possible', isMaximum: false, catchUpCentimes: 50_000 }],
        },
      },
    });
    // Biggest saving first: TOU's 3,000 before the 3a's 1,820.
    expect(ids(choice)).toEqual(['tou', 'pillar3a', 'lpp', 'catchup']);
  });

  it('Pay less offers no buy-in when nobody has a pension fund at work', () => {
    const base = household();
    const own = household({
      planning: { ...base.planning, lpp: { ...base.planning!.lpp, noFund: true } },
    });
    expect(saveCards(props(own) as never).map((c) => c.id)).toEqual(['pillar3a']);
  });

  it('Pay less offers nothing to pay in once they have left Switzerland, and says why', () => {
    const base = household();
    const { people, roomCentimes, sources } = base.plan!.result;
    const left = household({
      plan: {
        ...base.plan!,
        result: { people, roomCentimes, assumptions: [], sources, held: 'left' },
      },
    });
    expect(saveCards(props(left) as never).map((c) => c.id)).toEqual(['pillar3a']);
    const page = textOf(expand(PayLess(props(left))));
    expect(page).toContain(
      'You have left Switzerland: this year’s return stops at the day you left',
    );
    expect(page).not.toMatch(/You can still pay in|You’d save/);
  });

  it('Pay less says what a smaller 3a payment saves, unless the saving needs TOU', () => {
    const base = household();
    const withSmaller = (needsTou: boolean) =>
      household({
        planning: { ...base.planning!, needsTou },
        plan: {
          ...base.plan!,
          result: {
            ...base.plan!.result,
            saving: {
              ...base.plan!.result.saving!,
              smaller: [
                { paidInCentimes: 100_000, savingCentimes: 28_740 },
                { paidInCentimes: 300_000, savingCentimes: 86_210 },
              ],
            },
          },
        },
      });
    const page = (needsTou: boolean) => textOf(expand(PayLess(props(withSmaller(needsTou)))));
    expect(page(false)).toMatch(
      /Paying in less counts too: CHF.1’000 saves about CHF.290, CHF.3’000 saves about CHF.860\./,
    );
    expect(page(true)).not.toContain('Paying in less');
  });

  it('Pay less says why there is no 3a saving, once, and what a saving needs at source', () => {
    const base = household();
    const { people, roomCentimes, sources } = base.plan!.result;
    const result = { people, roomCentimes, assumptions: [], sources };
    const without = household({
      plan: { ...base.plan!, result: { ...result, assumptions: ['part_year_no_tax'] } },
    });
    const page = textOf(expand(PayLess(props(without))));
    expect(page).toContain('only part of your year is taxed here');
    expect(page.match(/only part of your year is taxed here/g)).toHaveLength(1);
    expect(page).not.toContain('Add a rough income to see what you could save');

    const known = household({ plan: { ...base.plan!, result: { ...result, notComputed: [] } } });
    expect(textOf(expand(PayLess(props(known))))).toContain('can’t work out your tax yet');

    const atSource = household({
      planning: {
        ...base.planning!,
        needsTou: true,
        law: cantonLaw('Zurich'),
      },
    });
    const text = textOf(expand(PayLess(props(atSource))));
    expect(text).toContain('only with an ordinary assessment afterwards (NOV, nachträgliche');
  });

  it('Pay less takes what was paid into 3a from the attestations, and asks only without one', () => {
    const paidInput = (tree: Tree[]) =>
      ofType(tree, 'AmountInput').filter((e) => e.props.id === 'p3a-paid-p1');
    // No attestation: the user says what they paid; the room and what it saves show.
    let tree = expand(PayLess(props(household())));
    expect(paidInput(tree)).toHaveLength(1);
    expect(plain(textOf(tree))).toContain("You can still pay in up to CHF 7'258");
    expect(plain(textOf(tree))).toContain("You'd save about CHF 1'820");
    // This year's attestations say it is paid in full: a fact, nothing to type, no saving of zero.
    const base = household();
    const full = household({
      journey: { ...base.journey, savings: null },
      plan: {
        inputs: [
          {
            person: 'p1',
            gross: null,
            net: 8_420_000,
            hasPensionFund: true,
            paid: 725_800,
            paidFromDocuments: true,
          },
        ],
        result: {
          ...base.plan!.result,
          people: [{ ...base.plan!.result.people[0]!, paidCentimes: 725_800, roomCentimes: 0 }],
          roomCentimes: 0,
          saving: { totalCentimes: 0, cantonalCentimes: 0, federalCentimes: 0 },
        },
      },
    });
    tree = expand(PayLess(props(full)));
    const text = plain(textOf(tree));
    expect(paidInput(tree)).toHaveLength(0);
    expect(text).toContain('Your pillar 3a is full for 2026.');
    expect(text).toContain("Already paid in 2026: CHF 7'258, from your documents.");
    expect(text).not.toContain('You can still pay in');
    expect(text).not.toContain("You'd save");
    expect(text).not.toContain('Add a rough income');
  });

  it('Pay less, for a year that is over, points to the year whose plans apply', () => {
    const over = household({
      yearOver: { year: 2025, plansIn: 2026, paidInYear: 'x' },
      plan: null,
      planning: null,
    });
    const tree = expand(PayLess(props(over)));
    expect(plain(textOf(tree))).toContain('Plans before 31 December are for 2026.');
    expect(all(tree, (e) => e.props.class?.toString().includes('save-card') ?? false)).toHaveLength(
      0,
    );
    expect(textOf(tree)).not.toContain('isn’t lost');
  });

  it('Pay less says that a pillar 3a year paid in part, or not at all, is not lost', () => {
    const missed = (open: ('p1' | 'p2')[]) =>
      plain(
        textOf(
          expand(
            PayLess(
              props(
                household({
                  yearOver: {
                    year: 2026,
                    plansIn: 2027,
                    paidInYear: 'x',
                    catchUp: { sources: ['x'], open, until: 2036 },
                  },
                  plan: null,
                  planning: null,
                }),
              ),
            ),
          ),
        ),
      );
    expect(missed(['p1'])).toContain("It isn't lost: you can make it up until 2036");
    expect(missed(['p1'])).toMatch(/OPP\s3, art\.\s7a/);
  });

  it('Pay less, from 1 January, says what was paid and what a payment made now counts for', () => {
    const over = household({
      yearOver: {
        year: 2026,
        plansIn: 2027,
        plansPrepared: false,
        paid: [{ person: 'p1', centimes: 300_000, fromDocuments: false }],
        paidInYear: 'x',
      },
      plan: null,
      planning: null,
    });
    const text = plain(textOf(expand(PayLess(props(over)))));
    expect(text).toContain(
      '2026 is over. What you pay now into pillar 3a or a pension fund counts for 2027.',
    );
    expect(text).toContain("Paid into pillar 3a in 2026: CHF 3'000.");
    // Taxpresso doesn't prepare 2027 yet: nothing to open, and no saving to get anymore.
    expect(text).not.toMatch(/Open 2027|save about|before 31 December/i);
  });

  it('Pay less, for a year that is over, opens the next year and remembers where you came from', () => {
    const over = household({
      taxYear: 2025,
      years: [
        { year: 2026, open: false, over: false, cantons: [{ code: 'GE', name: 'Geneva' }] },
        { year: 2025, open: true, over: true, cantons: [{ code: 'GE', name: 'Geneva' }] },
      ],
      yearOver: { year: 2025, plansIn: 2026, paidInYear: 'x' },
      plan: null,
      planning: null,
    });
    const seen = recorder(over);
    const flags: string[] = [];
    const tree = expand(
      PayLess(props(over, { setFlag: (flag, on) => void (on && flags.push(flag)) })),
    );
    click(button(tree, 'Open 2026 and its plans'));
    expect(flags).toEqual(['from:2025']);
    expect(seen.map((r) => r.body)).toEqual([{ year: 2026 }]);
  });
});

describe('File', () => {
  it('before the documents are in: one line, and what is still to do', () => {
    const state = household({
      toConfirm: 2,
      requirements: [
        {
          id: 'h',
          label: 'Health insurance premiums',
          reason: '',
          group: 'h',
          status: 'missing',
          have: 0,
          need: 1,
          optional: false,
          person: 'p1',
        },
        {
          id: 'p',
          label: 'Last year’s declaration',
          reason: '',
          group: 'p',
          status: 'missing',
          have: 0,
          need: 1,
          optional: true,
          person: 'household',
        },
      ],
    });
    const tree = expand(FilePage(props(state)));
    expect(textOf(tree)).toContain('Filing opens when your documents are in.');
    expect(ofType(tree, 'li').map(textOf)).toEqual(stillToDo(state, pagesOf(state), 'en'));
    // Anything special, the costs and the plans are still open, but never in the way of filing.
    expect(stillToDo(state, pagesOf(state), 'en')).toEqual([
      'Answer one more question',
      'Check 2 values read from your documents',
      'Add: Health insurance premiums',
    ]);
    expect(ofType(tree, 'FinalCheckStep')).toHaveLength(0);
    // The details of a special case said to apply are: the day of an arrival, with the details.
    const arrived = household({
      groups: groups({
        special: [
          ...groups().special.map((x) =>
            x.questionId === 'moved' ? { ...x, answered: true, value: 'from_abroad' } : x,
          ),
          q('arrival_date:p1', { type: 'date' }),
        ],
      }),
    });
    expect(stillToDo(arrived, pagesOf(arrived), 'en')).toEqual(['Answer 2 more questions']);
  });

  const check: FinalCheckState = {
    taxYear: 2026,
    verdict: 'not_ready',
    fix: [
      { id: 'a', kind: 'needs_ok', title: 'A value to OK', detail: 'Premiums', sources: [] },
      { id: 'b', kind: 'official_pdf', title: 'The PDF', detail: 'Check it', sources: [] },
    ],
    know: [],
    margin: { shareBp: 0, min: 0 },
  };

  it('once in: check, fill in, send it yourself; Taxpresso never sends', () => {
    const done = household({
      journey: { ...household().journey, documentsIn: true },
      finalCheck: check,
    });
    const tree = expand(FilePage(props(done)));
    expect(
      all(tree, (e) => e.props.class?.toString().startsWith('step-head') ?? false).map(textOf),
    ).toEqual(['1Check 2 things', '2Fill in your declaration', '3Send it yourself']);
    expect(ofType(tree, 'FinalCheckStep')[0]!.props.view).toBe(check);
    const copy = all(
      tree,
      (e) => e.type === 'details' && textOf(ofType([e], 'summary')) === 'Copy values',
    )[0]!;
    expect(ofType([copy], 'CopyPanel')).toHaveLength(1);
    // Under "Copy values", the panel doesn't say step 2's title again; its progress stays.
    const panel = expand(
      CopyPanel({
        state: {
          ...done,
          copyPanel: { ...done.copyPanel, total: 3, entered: 1, waiting: [{ label: 'Premiums' }] },
        },
        lang: 'en',
        act: noAct,
      }),
    );
    expect(all(panel, (e) => /^h\d$/.test(e.type))).toHaveLength(0);
    expect(textOf(panel)).not.toContain('Fill in your declaration');
    expect(textOf(panel)).toContain('1 of 3 entered');
    expect(ofType(tree, 'Reconcile')).toHaveLength(1);
    expect(textOf(tree)).toContain('You press Transmettre. Taxpresso never sends anything.');
    const zurich = household({
      canton: { code: 'ZH', name: 'Zurich', from: 'answer', because: [] },
      journey: { ...household().journey, documentsIn: true },
      finalCheck: { ...check, verdict: 'ready', fix: [] },
    });
    const zh = expand(FilePage(props(zurich)));
    expect(textOf(zh)).toContain('You send it from your canton’s tax software.');
    // Nothing to fix: step 1 is ticked, in words too ("Check", then the final check's verdict).
    const first = all(zh, (e) => e.props.class === 'step-num step-done');
    expect(first).toHaveLength(1);
    expect(ofType(first, 'svg')).toHaveLength(1);
  });

  it('says "Ready to file" only when the final check has nothing to fix', () => {
    const heading = (s: State) => {
      const tree = expand(FilePage(props(s)));
      return {
        h1: textOf(ofType(tree, 'h1')),
        lead: textOf(all(tree, (e) => e.props.class === 'lead')),
      };
    };
    const docsIn = { ...household().journey, documentsIn: true };
    // The PDF of the declaration differs on 17 lines: one thing to fix, not ready.
    expect(heading(household({ journey: docsIn, finalCheck: check }))).toEqual({
      h1: 'Almost ready to file',
      lead: 'Fix what step 1 shows first, then fill in and send.',
    });
    expect(
      heading(household({ journey: docsIn, finalCheck: { ...check, verdict: 'ready', fix: [] } })),
    ).toEqual({ h1: 'Ready to file', lead: 'Three steps.' });
  });

  it('File says it waits for the tax office when that is all that is left', () => {
    const rule = { id: 'r', kind: 'estimate_rule', title: 'x', detail: 'x', sources: [] } as const;
    const missing = { ...rule, id: 'm', kind: 'document' } as const;
    const shown = (fix: readonly unknown[]) => {
      const base = household();
      const s = household({
        journey: { ...base.journey, documentsIn: true },
        finalCheck: {
          taxYear: base.taxYear,
          verdict: 'not_ready',
          fix,
          know: [],
          margin: { shareBp: 300, min: 1 },
        },
      });
      return textOf(expand(FilePage(props(s))));
    };
    const waits = shown([rule]);
    expect(waits).toContain('You’ve done your part. The rest comes from the tax office.');
    expect(waits).toContain('Waiting for the tax office');
    expect(waits).not.toMatch(/Fix what step 1 shows|thing to check/);
    expect(shown([rule, missing])).toContain('Fix what step 1 shows first');
  });

  it('gives a receipt once there is nothing to fix, without any figure of the return', () => {
    const docsIn = { ...household().journey, documentsIn: true };
    const receipt = (s: State) =>
      all(expand(FilePage(props(s))), (e) => e.props.class === 'receipt');
    expect(receipt(household({ journey: docsIn, finalCheck: check }))).toHaveLength(0);
    const ready = household({
      journey: docsIn,
      finalCheck: { ...check, verdict: 'ready', fix: [] },
    });
    const paper = receipt(ready);
    expect(paper).toHaveLength(1);
    const text = plain(textOf(paper));
    expect(text).toContain('Tax year 2026');
    expect(text).toContain('1 tax returnready');
    // The one amount on it is what Taxpresso costs.
    expect(text.match(/CHF|\d+['’.,]\d+/g)).toEqual(['CHF', '0.00']);
    // All that is left is an amount the canton hasn't published: the user's own part is done.
    const rule = { id: 'r', kind: 'estimate_rule', title: 'x', detail: 'x', sources: [] } as const;
    const waiting = receipt(household({ journey: docsIn, finalCheck: { ...check, fix: [rule] } }));
    expect(textOf(waiting)).toContain('1 tax returnalmost ready');
    expect(textOf(waiting)).toContain('Your part is done.');
    // The picture says the same as the page, in every language.
    for (const lang of ['en', 'fr', 'de', 'it'] as const) {
      const lines = receiptLines(ready, lang);
      expect(lines.fee[1]).toBe('CHF 0.00');
      expect(lines.rows).toHaveLength(ready.documents.length ? 2 : 1);
    }
  });

  it('before the documents are in, gives the real reason filing waits', () => {
    const lead = (s: State) =>
      textOf(all(expand(FilePage(props(s))), (e) => e.props.id === 'file-wait'));
    // Every document in; only two values wait for your OK.
    expect(lead(household({ toConfirm: 2, groups: groups({ detail: [] }) }))).toBe(
      'Almost there: do what’s below, then you can file.',
    );
    // A document you need is still missing: that is the reason.
    const missing = household({
      requirements: [
        {
          id: 'h',
          label: 'Health insurance premiums',
          reason: '',
          group: 'h',
          status: 'missing',
          have: 0,
          need: 1,
          optional: false,
          person: 'p1',
        },
      ],
    });
    expect(lead(missing)).toBe(
      'Filing opens when your documents are in. Most arrive in January and February.',
    );
  });

  it('step 1 shows the final check one item at a time', () => {
    let at = -1;
    let went = 0;
    const render = (index: number) =>
      expand(
        FinalCheckItems({
          view: check,
          index,
          lang: 'en',
          canton: 'GE',
          onIndex: (i) => void (at = i),
          onGo: () => void went++,
        }),
      );
    const first = render(0);
    expect(textOf(first)).toContain('1 of 2');
    expect(textOf(first)).toContain('A value to OK');
    expect(textOf(first)).not.toContain('The PDF');
    click(button(first, 'Next'));
    expect(at).toBe(1);
    click(button(first, 'Go to Your tax'));
    expect(went).toBe(1);
    const second = render(1);
    expect(textOf(second)).toContain('The PDF');
    expect(button(second, 'Go to Your tax')).toBeUndefined();
    const ready = expand(
      FinalCheckItems({
        view: { ...check, verdict: 'ready', fix: [] },
        index: 0,
        lang: 'en',
        canton: 'GE',
        onIndex: () => undefined,
        onGo: () => undefined,
      }),
    );
    expect(textOf(ready)).toContain('Nothing to fix. Good to go.');
  });
});

describe('the commune', () => {
  it('gets its options from GET /question: the state leaves them out', () => {
    const basics = [
      q('canton', { answered: true, value: 'GE' }),
      q('commune', { type: 'commune', answered: true, value: 'carouge' }),
    ];
    const state = household({ groups: groups({ basics }) });
    expect(withCommunes(state, undefined).groups.basics[1]!.options).toBeUndefined();
    const options = [{ value: 'carouge', label: 'Carouge', notSupported: false }];
    const pages = withCommunes(state, options);
    expect(pages.groups.basics[1]!.options).toEqual(options);
    // The rest of the state as GET /state gives it.
    expect(pages.page).toBe(state.page);
    expect(pages.rough).toBe(state.rough);
  });

  it('gives the commune where each person works the same communes, then its own choices', () => {
    const outside = { value: 'outside_geneva', label: 'Outside the canton', notSupported: false };
    const basics = [
      q('canton', { answered: true, value: 'GE' }),
      q('commune', { type: 'commune', answered: true, value: 'carouge' }),
      q('work_commune:p1', { type: 'commune', options: [outside] }),
    ];
    const state = household({ groups: groups({ basics }) });
    // Before the list is in: only its own choices, as the state keeps them.
    expect(withCommunes(state, undefined).groups.basics[2]!.options).toEqual([outside]);
    const options = [{ value: 'carouge', label: 'Carouge', notSupported: false }];
    const pages = withCommunes(state, options);
    expect(pages.groups.basics[1]!.options).toEqual(options);
    expect(pages.groups.basics[2]!.options).toEqual([...options, outside]);
  });
});

describe('values read from a document, to check', () => {
  const value = (factId: string, label: string, centimes: number, page = 1) => ({
    factId,
    key: factId,
    person: 'p1',
    label,
    type: 'money',
    centimes,
    copy: String(centimes / 100),
    page,
    status: 'extracted' as const,
    entered: false,
  });
  const card = (values: ReturnType<typeof value>[]) => ({
    docId: 'c',
    filename: 'releve-banque.pdf',
    kind: 'bank_attestation',
    kindLabel: 'Bank statement',
    read: true,
    enterable: true,
    toConfirm: values.length,
    entered: 0,
    total: values.length,
    values: [...values, { ...value('done', 'Already OK', 100), status: 'stated' as const }],
  });

  it('shows every value waiting for your OK before the one button that says they are right', () => {
    const seen = recorder(household());
    const values = [
      value('a', 'Balance on 31 December', 1_250_000),
      value('b', 'Interest', 18_000, 2),
      value('c', 'Withholding tax', 6_300, 2),
    ];
    const tree = expand(ValueCheck({ card: card(values), lang: 'en', act: noAct }));
    const rows = ofType(tree, 'ValueRow');
    // All three are on screen (the one already OK isn't asked again), each with its page.
    expect(rows.map((r) => (r.props.value as { label: string }).label)).toEqual([
      'Balance on 31 December',
      'Interest',
      'Withholding tax',
    ]);
    expect(rows.every((r) => r.props.single === false)).toBe(true);
    // One button confirms exactly what is listed.
    click(button(tree, 'Yes, these 3 are right'));
    expect(seen[0]).toMatchObject({ path: '/documents/confirm', body: { id: 'c' } });
    // The document itself opens, to compare.
    click(button(tree, 'See the document'));
    expect(seen[1]).toMatchObject({ path: '/documents/open', body: { id: 'c' } });
    // A single value: its row asks "Yes" or "Fix it" itself, no button for the whole document.
    const one = expand(ValueCheck({ card: card(values.slice(0, 1)), lang: 'en', act: noAct }));
    expect(button(one, /are right/)).toBeUndefined();
    expect(ofType(one, 'ValueRow')[0]!.props.single).toBe(true);
  });
});

describe('the menu', () => {
  it('says how to report a problem: where, the version, and never your documents or figures', () => {
    const tree = expand(ReportProblem({ version: '0.2.2', lang: 'en' }));
    const said = plain(textOf(tree));
    expect(said).toContain('Report a problem');
    expect(said).toContain('hello@taxpresso.ch');
    expect(said).toContain('Taxpresso 0.2.2');
    expect(said).toContain('Never send your documents or tax figures');
    const link = ofType(tree, 'a')[0]!;
    expect(link.props).toMatchObject({
      href: 'https://github.com/nisheetpatel/taxpresso/issues/new',
      target: '_blank',
      rel: 'noopener noreferrer',
    });
    expect(plain(textOf(expand(ReportProblem({ version: '0.2.2', lang: 'fr' }))))).toContain(
      'Signaler un problème',
    );
  });
});
