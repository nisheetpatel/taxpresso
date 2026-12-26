// The tax on lump sums from the 2nd pillar and pillar 3a in the cantons other than Geneva, the part
// they share (../src/capital/in-canton.ts and ledger.ts): the lump sums added up, the federal tax
// beside the canton's, what is refused, and that the return's own taxes and total never change. The
// canton here is made up (a tenth of the lump sum, times its multipliers); each canton's own law is
// tested in its package and against the federal calculator. Dupont is made up too.
import type { Fact, VaultDocument } from '@taxpresso/ledger';
import { describe, expect, it } from 'vitest';
import {
  CAPITAL_UNREAD,
  capitalFromFacts,
  LUMP_SUM_REFUSED,
  LUMP_SUM_ROUNDING,
  LUMP_SUM_SAID,
  lumpSumBase,
  lumpSumLevy,
  lumpSumReturn,
  lumpSumView,
  type CapitalBenefitInput,
  type CapitalInput,
  type HouseholdInput,
  type LumpSumLaw,
  type ResultView,
  type TaxResult,
  type Text,
} from '../src/index.js';

const words = (x: string) => ({ en: x, fr: x, de: x, it: x });
const chf = (francs: number) => Math.round(francs * 100);
const line = (amount: number) => ({ amount, label: words('x'), how: words('x'), sources: ['x'] });

const LAW: LumpSumLaw = {
  line: (b) => (b.pillar === 'pillar2' ? '40.2' : '40.1'),
  form: { term: 'Kapitalleistungen aus Vorsorge', source: 'xx-form p. 1' },
  terms: { tax: 'Staats- und Gemeindesteuern', cantonal: 'Staatssteuer' },
  together: 'couple',
  source: 'xx-law § 1',
  within: { refused: LUMP_SUM_REFUSED.openCommune },
  answers: [],
  tax({ amount }) {
    const base = lumpSumBase({
      from: amount,
      amount: amount.amount / 10,
      how: words('a tenth'),
      sources: ['xx-law § 1'],
    });
    const levy = (of: 'cantonal' | 'communal', percent: number) =>
      lumpSumLevy({
        of,
        base: base.line,
        amount: (base.line.amount * percent) / 100,
        rate: () => `${percent} %`,
        what: words('multiplier'),
        rounding: LUMP_SUM_ROUNDING.centime,
        sources: ['xx-rates p. 1'],
      });
    return { steps: [base], levies: [levy('cantonal', 100), levy('communal', 50)] };
  },
};

const seen: HouseholdInput[] = [];
/** A canton whose income tax can be refused while its household's tariff is known. */
const compute =
  (over: Partial<TaxResult> = {}, onIncome: Partial<TaxResult> = {}) =>
  (input: HouseholdInput): TaxResult => {
    seen.push(input);
    const income = input.people.some((p) => p.employments);
    return {
      taxYear: input.taxYear,
      commune: { bfs: 1, name: 'Modèle', rate: 50 },
      icc: { taxes: { total: line(chf(10_000)) }, wealth: { items: [] }, items: [] } as never,
      ifd: {
        scale: input.people.length > 1 ? 'married' : 'single',
        tax: line(chf(1_000)),
      } as never,
      total: chf(11_000),
      estimates: [],
      needsOk: 0,
      complete: true,
      incomplete: [],
      assumptions: [],
      notCounted: [],
      unsupported: [],
      unverifiedRules: [],
      ...over,
      ...(income ? onIncome : {}),
    };
  };

const lump = (more: Partial<CapitalBenefitInput> = {}): CapitalBenefitInput => ({
  person: 'p1',
  pillar: 'pillar2',
  amount: { value: chf(250_000) },
  date: '2026-05-04',
  reason: 'retirement',
  ...more,
});
const household = (
  capital: Partial<CapitalInput> = {},
  more: Partial<HouseholdInput> = {},
): HouseholdInput => ({
  taxYear: 2026,
  commune: 1,
  civilStatus: 'single',
  people: [{ id: 'p1', employments: [{ gross: { value: chf(90_000) } }] }],
  capital: { benefits: [lump()], ...capital },
  ...more,
});
const COUPLE: Partial<HouseholdInput> = {
  civilStatus: 'married',
  people: [{ id: 'p1' }, { id: 'p2' }],
};
const en = (texts: readonly Text[]) => texts.map((t) => t.en);

describe('a lump sum beside the return', () => {
  it('is taxed on its own: the canton’s tax, the federal tax, and never in the total', () => {
    const r = lumpSumReturn(household(), LAW, compute());
    expect(r.total).toBe(chf(11_000));
    expect(r.capital!.amount.amount).toBe(chf(250_000));
    expect(r.capital!.icc!.tax.amount).toBe(chf(37_500));
    // A fifth of the federal scale on 250,000 (the federal calculator, in francs: 3,901).
    expect(r.capital!.ifd!.tax.amount).toBe(chf(3_900.65));
    expect(r.capital!.total!.amount).toBe(chf(41_400.65));
    expect(r.capital!.secondPillar).toBe(true);
    expect(r.capital!.items).toMatchObject([
      { code: '40.2', person: 'p1', amount: chf(250_000), sources: ['xx-form p. 1'] },
    ]);
  });

  it('its tax is given only the canton’s answers it needs, without a cost or a rent', () => {
    const law: LumpSumLaw<{ church?: string; rent?: { value: number }; childcare?: object }> = {
      ...(LAW as LumpSumLaw<object>),
      answers: ['church'],
      settled: { rent: { value: 0 } },
    };
    seen.length = 0;
    lumpSumReturn(
      {
        ...household(),
        children: [{ custody: 'full', livesWithYou: true, childcare: { value: chf(3_000) } }],
        cantonal: { church: 'reformed', childcare: [{ value: chf(3_000) }] },
      },
      law,
      compute() as never,
    );
    expect(seen).toHaveLength(2);
    expect(seen[0]!.cantonal).toMatchObject({ childcare: [{ value: chf(3_000) }] });
    expect(seen[1]!.cantonal).toEqual({ church: 'reformed', rent: { value: 0 } });
    expect(seen[1]!.children).toEqual([{ custody: 'full', livesWithYou: true }]);
  });

  it('the canton’s own rules never see it, nor does its tax see the income', () => {
    seen.length = 0;
    lumpSumReturn(household(), LAW, compute());
    expect(seen).toHaveLength(2);
    expect(seen.every((x) => x.capital === undefined)).toBe(true);
    expect(seen[1]!.people).toEqual([{ id: 'p1' }]);
  });

  it('changes nothing without a lump sum, and nothing for one paid another year but a note', () => {
    const plain = household();
    delete plain.capital;
    expect(lumpSumReturn(plain, LAW, compute())).toEqual(compute()(plain));
    const r = lumpSumReturn(
      household({ benefits: [lump({ date: '2025-12-30' })] }),
      LAW,
      compute(),
    );
    expect(r.capital).toBeUndefined();
    expect(en(r.notCounted)).toEqual([LUMP_SUM_SAID.otherYear('pillar2', '2025-12-30', 2026).en]);
  });

  it('adds up every lump sum of the year, the spouses’ too, in whole francs', () => {
    const r = lumpSumReturn(
      household(
        {
          benefits: [
            lump({ amount: { value: 100_000_50 } }),
            lump({ pillar: 'pillar3a', amount: { value: 50_000_60 } }),
            lump({ person: 'p2', amount: { value: 100_000_00 } }),
          ],
        },
        COUPLE,
      ),
      LAW,
      compute(),
    );
    expect(r.capital!.amount.amount).toBe(chf(250_001));
    expect(r.capital!.ifd!.scale).toBe('married');
    expect(r.capital!.icc!.steps!.map((s) => s.id)).toEqual(['base', 'cantonal', 'communal']);
  });

  it('taxes each spouse apart where the law says so, the federal tax still on both', () => {
    const benefits = [lump(), lump({ person: 'p2', amount: { value: chf(50_000) } })];
    const r = lumpSumReturn(
      household({ benefits }, COUPLE),
      { ...LAW, together: 'person' },
      compute(),
    );
    expect(r.capital!.icc!.steps!.map((s) => s.id)).toEqual([
      'p1.amount',
      'p1.base',
      'p1.cantonal',
      'p1.communal',
      'p2.amount',
      'p2.base',
      'p2.cantonal',
      'p2.communal',
    ]);
    expect(r.capital!.icc!.tax.amount).toBe(chf(45_000));
    expect(r.capital!.ifd!.scaleIncome.amount).toBe(chf(300_000));
    expect(en(r.assumptions)).toContain(LUMP_SUM_SAID.apart.en);
  });

  it('is computed even when the income tax isn’t (a home outside the simple case)', () => {
    const stop = { icc: null, ifd: null, total: null, unsupported: [words('A home bought')] };
    const r = lumpSumReturn(household(), LAW, compute({}, stop));
    expect(r.icc).toBeNull();
    expect(r.capital!.total!.amount).toBe(chf(41_400.65));
    expect(en(r.unsupported)).toEqual(['A home bought']);
  });

  it('says what it assumes when the date or the reason isn’t read', () => {
    const open = lump();
    delete open.date;
    delete open.reason;
    const r = lumpSumReturn(household({ benefits: [open] }), LAW, compute());
    expect(r.capital!.total).not.toBeNull();
    expect(en(r.assumptions)).toEqual([LUMP_SUM_SAID.noDate(2026).en, LUMP_SUM_SAID.noReason.en]);
  });

  it('counts a value that still waits for the user’s OK', () => {
    const waiting = lump({ amount: { value: chf(250_000), status: 'extracted' } });
    const r = lumpSumReturn(household({ benefits: [waiting] }), LAW, compute());
    expect(r.needsOk).toBe(1);
    expect(r.capital!.total!.needsOk).toBe(true);
  });
});

describe('what it refuses', () => {
  const refused = (capital: Partial<CapitalInput>, more: Partial<HouseholdInput> = {}) => {
    const r = lumpSumReturn(household(capital, more), LAW, compute());
    // The return's own taxes stay.
    expect(r.total).toBe(chf(11_000));
    expect(r.capital!.amount.amount).toBeGreaterThan(0);
    expect(r.capital).toMatchObject({ icc: null, total: null });
    return { federal: r.capital!.ifd !== null, why: en(r.unsupported) };
  };

  it.each([
    ['leaving Switzerland', { benefits: [lump({ reason: 'leaving' })] }, LUMP_SUM_REFUSED.leaving],
    ['another reason', { benefits: [lump({ reason: 'other' })] }, LUMP_SUM_REFUSED.other],
    ['an arrival from abroad', { arrivedFromAbroad: true }, LUMP_SUM_REFUSED.arrived],
    ['a departure', { leftSwitzerland: true }, LUMP_SUM_REFUSED.left],
    ['another canton', { moved: 'from_other_canton' }, LUMP_SUM_REFUSED.otherCanton],
    ['a salary taxed at source', { atSource: ['p1'] }, LUMP_SUM_REFUSED.atSource(words(''))],
  ] as [string, Partial<CapitalInput>, Text][])('%s: neither tax', (_what, capital, why) => {
    expect(refused(capital)).toEqual({ federal: false, why: [why.en] });
  });

  it('a spouse taxed at source counts only when the lump sum is theirs', () => {
    const r = lumpSumReturn(household({ atSource: ['p2'] }, COUPLE), LAW, compute());
    expect(r.capital!.total).not.toBeNull();
    const why = refused({ atSource: ['p1'] }, COUPLE).why;
    expect(why[0]).toContain('taxed at source (you)');
  });

  it('a move within the canton: the federal tax only, unless 31 December counts there', () => {
    const moved = { moved: 'within_canton' } as const;
    expect(refused(moved)).toEqual({ federal: true, why: [LUMP_SUM_REFUSED.openCommune.en] });
    const law = { ...LAW, within: { counted: words('31 December counts') } };
    const r = lumpSumReturn(household(moved), law, compute());
    expect(r.capital!.icc!.tax.amount).toBe(chf(37_500));
    expect(en(r.assumptions)).toEqual(['31 December counts']);
  });

  it('a tariff the household’s answers don’t settle, with its reason', () => {
    const open = { icc: null, unsupported: [words('Shared custody')] };
    const r = lumpSumReturn(household(), LAW, compute(open));
    expect(r.capital!.icc).toBeNull();
    expect(r.capital!.ifd).not.toBeNull();
    expect(en(r.unsupported)).toEqual(['Shared custody', LUMP_SUM_REFUSED.household.en]);
  });

  it('a federal tax between 0 and CHF 25: the law doesn’t say if its minimum applies', () => {
    const small = household({ benefits: [lump({ amount: { value: chf(25_000) } })] });
    const r = lumpSumReturn(small, LAW, compute());
    expect(r.capital!.icc).not.toBeNull();
    expect(r.capital!.ifd).toBeNull();
    expect(en(r.unsupported)[0]).toContain('CHF 25');
  });

  it('another tax year', () => {
    const r = lumpSumReturn(
      household({ benefits: [lump({ date: '2025-05-04' })] }, { taxYear: 2025 }),
      LAW,
      compute(),
    );
    expect(en(r.unsupported)).toEqual([LUMP_SUM_REFUSED.year.en]);
  });

  it('the income tax, when the same person bought into a pension fund this year', () => {
    const bought = { pensionBuyIn: { value: chf(5_000) } };
    const r = lumpSumReturn(household({}, { people: [{ id: 'p1', ...bought }] }), LAW, compute());
    expect([r.icc, r.ifd, r.total]).toEqual([null, null, null]);
    expect(r.capital!.total!.amount).toBe(chf(41_400.65));
    expect(en(r.unsupported)).toEqual([LUMP_SUM_REFUSED.buyIn.en]);
    // From the salary (box 10.2) as well; a pillar 3a lump sum or the other spouse's buy-in: no.
    const box = { gross: { value: chf(90_000) }, ...bought };
    expect(
      lumpSumReturn(household({}, { people: [{ id: 'p1', employments: [box] }] }), LAW, compute())
        .total,
    ).toBeNull();
    const pillar3a = { benefits: [lump({ pillar: 'pillar3a' })] };
    expect(
      lumpSumReturn(household(pillar3a, { people: [{ id: 'p1', ...bought }] }), LAW, compute())
        .total,
    ).toBe(chf(11_000));
    const other = { ...COUPLE, people: [{ id: 'p1' as const }, { id: 'p2' as const, ...bought }] };
    expect(lumpSumReturn(household({}, other), LAW, compute()).total).toBe(chf(11_000));
  });
});

describe('how it reads', () => {
  const own = {
    lines: () => [{ id: 'icc.total', line: line(1) }],
    allLines: () => [line(1)],
    detailLines: /total$/,
  } as unknown as ResultView;
  const view = lumpSumView(own, LAW);
  const r = lumpSumReturn(household(), LAW, compute());

  it('its lines follow the return’s, each explained', () => {
    const ids = view.lines(r).map((l) => l.id);
    expect(ids).toEqual([
      'icc.total',
      'capital.amount',
      'capital.base',
      'capital.cantonal',
      'capital.communal',
      'capital.icc',
      'capital.ifd.scaleIncome',
      'capital.ifd.scaleTax',
      'capital.ifd',
      'capital.total',
    ]);
    expect(ids.every((id) => view.detailLines.test(id))).toBe(true);
    expect(view.allLines(r)).toHaveLength(ids.length + 1);
  });

  it('its rows say that they are outside the total', () => {
    const c = view.capital!(r)!;
    expect(c.rows.map((x) => x.id)).toEqual(['capital.icc', 'capital.ifd']);
    expect(c.rows.every((x) => x.label.en.includes('not in the total'))).toBe(true);
    expect(c.amount.label.de).toBe('Kapitalleistungen des Jahres (Kapitalleistungen aus Vorsorge)');
    expect(view.capital!(compute()(household()))).toBeUndefined();
  });
});

describe('the lump sums in the ledger', () => {
  const doc = (id: string, kind: string) =>
    ({ id, kind, status: 'ready', taxYear: 2026 }) as unknown as VaultDocument;
  const fact = (key: string, value: unknown, person = 'p1', instance?: string) =>
    ({
      id: `${key}/${person}/${instance ?? ''}`,
      key,
      person,
      taxYear: 2026,
      value,
      status: 'stated',
      source: { type: 'chat' },
      ...(instance ? { instance } : {}),
    }) as unknown as Fact;

  it('reads one per attestation, with the household’s move', () => {
    const facts = [
      fact('capital.amount', chf(250_000), 'p1', 'a'),
      fact('capital.date', '2026-05-04', 'p1', 'a'),
      fact('capital.reason', 'home', 'p1', 'a'),
      fact('capital.amount', chf(40_000), 'p2', 'b'),
      fact('profile.moved', 'within_modele', 'household'),
    ];
    const documents = [
      doc('a', 'lpp_capital_attestation'),
      doc('b', 'pillar3a_capital_attestation'),
    ];
    const c = capitalFromFacts(2026, facts, documents, ['p1', 'p2'])!;
    expect(c.benefits).toMatchObject([
      { person: 'p1', pillar: 'pillar2', date: '2026-05-04', reason: 'home' },
      { person: 'p2', pillar: 'pillar3a' },
    ]);
    expect(c.moved).toBe('within_canton');
  });

  it('says that an attestation is missing', () => {
    const notes: Text[] = [];
    const facts = [fact('profile.pension_capital', ['pillar2'])];
    expect(capitalFromFacts(2026, facts, [], ['p1'], notes)).toBeUndefined();
    expect(notes).toEqual([CAPITAL_UNREAD]);
  });
});
