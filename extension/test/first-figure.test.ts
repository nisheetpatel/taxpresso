// The first figure (docs/design/simple.md, "The first figure"): what people say in their first
// message (canton, alone or a couple, children, pay) is enough for an estimate in every canton.
// What is still open is assumed in its ordinary form, said in one sentence, never saved, never
// part of the return, and gone once answered.
import { describe, expect, it } from 'vitest';
import { pillar3aView } from '../src/planning.js';
import { connect } from './source-tax-households.js';
import type { Workspace } from '../src/workspace.js';
import { makeWorkspace } from './helpers.js';

const TOWNS = {
  GE: 'Genève',
  VD: 'Lausanne',
  ZH: 'Zürich',
  BE: 'Bern',
  AG: 'Aarau',
  ZG: 'Zug',
  BS: 'Basel',
  BL: 'Liestal',
  SG: 'St. Gallen',
  LU: 'Luzern',
  FR: 'Fribourg',
  TI: 'Lugano',
  JU: 'Delémont',
  NE: 'Neuchâtel',
  VS: 'Sion',
  SO: 'Solothurn',
  TG: 'Frauenfeld',
} as const;
type Canton = keyof typeof TOWNS;
/** As the sentence says it. */
const SAID: Partial<Record<keyof typeof TOWNS, string>> = {
  GE: 'Geneva',
  ZH: 'Zurich',
  LU: 'Lucerne',
};
const CANTONS = Object.keys(TOWNS) as Canton[];

const HOUSEHOLDS = [
  ['someone single', 'single', 0, undefined],
  ['a couple with two pays', 'married', 0, 'salary'],
  ['a couple with two children', 'married', 2, 'salary'],
  ['a single parent', 'single', 1, undefined],
  ['a couple with one pay and a child', 'married', 1, undefined],
  ['a couple, one of them self-employed', 'married', 1, 'business'],
] as const;

async function household(
  canton: Canton,
  status: string,
  children: number,
  spouse?: 'salary' | 'business',
): Promise<Workspace> {
  const ws = await makeWorkspace();
  await ws.answer('canton', canton, 'chat');
  await ws.answer('civil_status', status, 'chat');
  await ws.answer('children', children, 'chat');
  await ws.setPlan('p1', 'plan.gross_salary', 92_000, 'chat');
  if (spouse === 'salary') await ws.setPlan('p2', 'plan.gross_salary', 48_000, 'chat');
  if (spouse === 'business') {
    await ws.answer('income_sources:p2', ['self_employment'], 'chat');
    await ws.setPlan('p2', 'plan.business_profit', 78_000, 'chat');
  }
  return ws;
}
const open = (ws: Workspace) =>
  ws
    .snapshot()
    .slots.filter((s) => s.value === undefined)
    .map((s) => s.id);
const notes = (ws: Workspace) =>
  ws
    .estimate()
    .taken.map((n) => n.en)
    .join('\n');

describe.each(CANTONS)('in %s, a first figure from the first message', (canton) => {
  it.each(HOUSEHOLDS)('for %s', async (_, status, children, spouse) => {
    const ws = await household(canton, status, children, spouse);
    const saved = JSON.stringify(ws.ledger.view());
    const e = ws.estimate();
    expect(e.missing.map((m) => m.en)).toEqual([]);
    expect(e.result?.unsupported.map((m) => m.en)).toEqual([]);
    expect(e.result?.total).toBeGreaterThan(10_000);
    // Said, in the four languages; the commune's in every canton.
    expect(notes(ws)).toContain(SAID[canton] ?? TOWNS[canton]);
    for (const n of e.taken) {
      expect([n.en, n.fr, n.de, n.it].every((t) => t.length > 10 && !/[–—{}]/.test(t))).toBe(true);
    }
    // Never saved, still asked, and no part of the return.
    expect(JSON.stringify(ws.ledger.view())).toBe(saved);
    expect(open(ws)).toContain('commune');
    expect(ws.knownEstimate().result?.total ?? null).toBeNull();
    // It is that town's own rate: the same figure once they say they live there.
    const total = e.result!.total;
    await ws.answer('commune', TOWNS[canton], 'chat');
    expect(ws.estimate().result!.total).toBe(total);
  });
});

describe('what is assumed', () => {
  it('goes once it is answered, and the figure moves with the answer', async () => {
    const ws = await household('AG', 'married', 2, 'salary');
    const first = ws.estimate().result!.total!;
    expect(notes(ws)).toMatch(/No ages yet: each child is counted as 10 years old/);
    await ws.answer('commune', 'Aarau', 'chat');
    await ws.answer('children_custody', 'with_household', 'chat');
    await ws.answer('child_age:child1', 7, 'chat');
    await ws.answer('child_age:child2', 4, 'chat');
    expect(ws.estimate().result!.total).toBe(first);
    expect(notes(ws)).not.toMatch(/No ages yet|No commune yet/);
    await ws.answer('child_age:child1', 16, 'chat');
    expect(ws.estimate().result!.total).not.toBe(first);
  });

  // Fribourg's documents differ without child support, and Ticino's say nothing when you pay it:
  // answered so, there is no tax there (their NOTES.md). Everywhere else, a figure at once.
  it.each(CANTONS)('covers a parent alone, whatever the custody, in %s', async (canton) => {
    for (const status of ['single', 'divorced', 'widowed']) {
      for (const custody of ['with_household', 'shared', 'elsewhere']) {
        const ws = await household(canton, status, 1);
        await ws.answer('children_custody', custody, 'chat');
        const e = ws.estimate();
        expect(
          e.result?.unsupported.map((m) => m.en),
          `${status} ${custody}`,
        ).toEqual([]);
        expect(e.result?.total).toBeGreaterThan(10_000);
      }
    }
  });

  it('is said in one sentence for a business, and never covers an answer outside the simple case', async () => {
    const ws = await household('TI', 'married', 1, 'business');
    expect(notes(ws).match(/in its simple form/g)).toHaveLength(1);
    await ws.answer('business_form:p2', 'partnership', 'chat');
    expect(ws.estimate().result?.total ?? null).toBeNull();
  });

  it('can only make the tax look too high where it is about a deduction', async () => {
    const vaud = await household('VD', 'single', 0);
    await vaud.setPlan('p1', 'plan.gross_salary', 45_000, 'chat');
    const most = vaud.estimate().result!.total!;
    expect(notes(vaud)).toMatch(/No rent yet: .*can only be lower/);
    await vaud.answer('commune', 'Lausanne', 'chat');
    await vaud.answer('rent', 15_000, 'chat');
    expect(vaud.estimate().result!.total!).toBeLessThan(most);
    const bern = await household('BE', 'single', 0);
    const shared = bern.estimate().result!.total!;
    await bern.answer('commune', 'Bern', 'chat');
    await bern.answer('own_household', true, 'chat');
    expect(bern.estimate().result!.total!).toBeLessThan(shared);
  });

  it.each(CANTONS)('is what the savings are worked out from too, in %s', async (canton) => {
    const ws = await household(canton, 'married', 2, 'salary');
    const saving = pillar3aView(ws).saving?.totalCentimes;
    expect(saving).toBeGreaterThan(100_000);
    await ws.answer('commune', TOWNS[canton], 'chat');
    expect(pillar3aView(ws).saving?.totalCentimes).toBe(saving);
  });
});

describe('a smaller 3a payment', () => {
  it.each(CANTONS)(
    'has its own saving, in %s, from a canton and a salary alone',
    async (canton) => {
      const t = await connect();
      try {
        await t.call('answer_question', { id: 'canton', value: canton });
        await t.fact('plan.gross_salary', 92_000);
        const { text } = await t.call('list_optimizations');
        expect(text).toMatch(
          /A smaller payment counts too: CHF 1,000 saves about CHF [\d,]+, CHF 3,000 about CHF [\d,]+, CHF 5,000 about CHF [\d,]+\./,
        );
        // The figure moves as they answer: the reason is there to give.
        expect(text).toMatch(/When the saving is no longer the one you told them/);
      } finally {
        await t.close();
      }
    },
  );
});

describe('how the first figure is told', () => {
  it.each(['ZH', 'GE', 'TI'])(
    'in %s: about so much, and what it counts for now',
    async (canton) => {
      const t = await connect();
      try {
        for (const [id, value] of Object.entries({ canton, civil_status: 'married', children: 1 }))
          await t.call('answer_question', { id, value });
        await t.fact('plan.gross_salary', 92_000);
        const { text, structured } = await t.call('compute_tax');
        // Whole francs: centimes on an estimate read as if it were exact.
        expect(text).toMatch(/^Total: about CHF [\d’]+ \(an estimate/m);
        expect(text).toMatch(
          /^Counted for now, until they say: .*No commune yet: .*No health premiums/m,
        );
        expect(structured.countedForNow).toContainEqual(expect.stringMatching(/^No commune yet/));
        // Whatever they say next is saved at once, without asking for its question first.
        expect(text).toMatch(
          /^answer_question takes these already, in any order: .*children_custody \(with_household \| shared \| elsewhere\).*; commune.*\.$/m,
        );
        // The rules only a specialist would ask about wait until they do.
        expect(text).not.toContain('Say so once');
        if (canton !== 'GE') expect(text).toContain('say them only if they ask');
        for (const lang of ['en', 'fr', 'de', 'it']) {
          const { estimate } = await t.state(lang);
          expect(estimate).toMatchObject({ computed: true });
          const view = estimate as unknown as { taken: string[]; assumptions?: string[] };
          expect(view.taken.length).toBeGreaterThan(2);
          expect(view.assumptions ?? []).not.toContain(view.taken[0]);
        }
      } finally {
        await t.close();
      }
    },
  );
});

describe('the age of each child, asked once', () => {
  const settled = async (canton: Canton, age: number) => {
    const ws = await household(canton, 'married', 1, 'salary');
    await ws.answer('children_custody', 'with_household', 'chat');
    expect(open(ws)).toContain('child_age:child1');
    await ws.answer('child_age:child1', age, 'chat');
    return {
      ws,
      derived: Object.fromEntries(ws.snapshot().derived.map((s) => [s.question.key, s.value])),
    };
  };
  it.each([
    ['ZG', 14, { 'zg.child_under15': true }],
    ['ZG', 15, { 'zg.child_under15': false, 'zg.child_minor': true }],
    ['ZG', 18, { 'zg.child_under15': false, 'zg.child_minor': false }],
    ['AG', 13, { 'ag.child_band': 'under14' }],
    ['AG', 17, { 'ag.child_band': 'under18' }],
    ['AG', 18, { 'ag.child_band': 'adult' }],
    ['LU', 13, { 'lu.child_under14': true }],
    ['LU', 14, { 'lu.child_under14': false }],
    ['SG', 3, { 'sg.child_stage': 'preschool' }],
    ['SG', 5, { 'sg.child_stage': 'school', 'sg.child_minor': true }],
    ['SG', 18, { 'sg.child_stage': 'school', 'sg.child_minor': false }],
    ['BS', 17, { 'bs.child_minor': true }],
    ['BS', 18, { 'bs.child_minor': false }],
    ['TI', 17, { 'ti.child_minor': true }],
    ['FR', 13, { 'fr.child_age': 'under14' }],
    ['FR', 17, { 'fr.child_age': 'minor' }],
    ['FR', 25, { 'fr.child_age': 'young' }],
    ['JU', 13, { 'ju.child_age': 'under14' }],
    ['JU', 17, { 'ju.child_age': 'minor' }],
    ['JU', 25, { 'ju.child_age': 'young' }],
    ['NE', 3, { 'ne.child_age': 'under4' }],
    ['NE', 13, { 'ne.child_age': 'under14' }],
    ['NE', 14, { 'ne.child_age': 'from14' }],
    ['VS', 5, { 'vs.child_age': 'under6' }],
    ['VS', 13, { 'vs.child_age': 'from6' }],
    ['VS', 16, { 'vs.child_age': 'from16' }],
    ['SO', 13, { 'so.child_age': 'under14' }],
    ['SO', 14, { 'so.child_age': 'under16' }],
    ['SO', 16, { 'so.child_age': 'under18' }],
    ['SO', 18, { 'so.child_age': 'adult' }],
    ['TG', 15, { 'tg.child_band': 'under16' }],
    ['TG', 19, { 'tg.child_band': 'training' }],
    ['TG', 20, { 'tg.child_band': 'training_20' }],
  ] as const)('in %s, at %i', async (canton, age, want) => {
    const { ws, derived } = await settled(canton, age);
    if (canton === 'LU') await ws.answer('child_lives_with_you:child1', true, 'chat');
    const now = Object.fromEntries(ws.snapshot().derived.map((s) => [s.question.key, s.value]));
    expect({ ...derived, ...now }).toMatchObject(want);
    // The engine reads it: no total held back over an age.
    expect(ws.estimate().result?.unsupported.map((m) => m.en)).toEqual([]);
  });

  // People say "a girl of 12" in their first message, long before the question comes.
  it.each(['AG', 'ZG', 'SG', 'LU', 'FR', 'BS', 'TI', 'JU', 'NE', 'VS', 'SO', 'TG'] as const)(
    'said before its question comes, is kept and counted in %s',
    async (canton) => {
      const early = await household(canton, 'married', 1, 'salary');
      expect(open(early)).not.toContain('child_age:child1');
      await early.answer('child_age:child1', 16, 'chat');
      expect(notes(early)).not.toMatch(/No ages yet/);
      const late = await household(canton, 'married', 1, 'salary');
      await late.answer('children_custody', 'with_household', 'chat');
      await late.answer('child_age:child1', 16, 'chat');
      expect(early.estimate().result!.total).toBe(late.estimate().result!.total);
      await early.answer('children_custody', 'with_household', 'chat');
      expect(open(early)).not.toContain('child_age:child1');
    },
  );

  it.each(['AG', 'ZG', 'SG', 'LU', 'FR', 'BS', 'TI', 'JU', 'NE', 'TG'] as const)(
    'in %s, no childcare is asked for a child of 15: it counts until the 14th birthday',
    async (canton) => {
      const ws = await household(canton, 'married', 2, 'salary');
      await ws.answer('children_custody', 'with_household', 'chat');
      await ws.answer('child_age:child1', 15, 'chat');
      await ws.answer('child_age:child2', 14, 'chat');
      await ws.answer('childcare', 'creche_or_daycare', 'chat');
      expect(open(ws)).not.toContain('child_care:child1');
      // 14 during the year: what was paid before the birthday counts.
      expect(open(ws)).toContain('child_care:child2');
    },
  );

  it('at 4 in St Gallen, school starts by birthday: asked', async () => {
    const { ws } = await settled('SG', 4);
    expect(open(ws)).toContain('child_stage:child1');
  });

  it('at 16 in Thurgau, in training counts for more: asked', async () => {
    const { ws } = await settled('TG', 16);
    expect(open(ws)).toContain('child_band:child1');
    expect(notes(ws)).toMatch(/in training, the deduction is higher/);
    const before = ws.estimate().result!.total!;
    await ws.answer('child_band:child1', 'minor_training', 'chat');
    expect(ws.estimate().result!.total).toBeLessThan(before);
  });

  it('is not asked where no rule needs it', async () => {
    for (const canton of ['GE', 'ZH', 'VD', 'BE', 'BL'] as const) {
      const ws = await household(canton, 'married', 1, 'salary');
      await ws.answer('children_custody', 'with_household', 'chat');
      expect(open(ws)).not.toContain('child_age:child1');
    }
  });

  it('keeps an answer an older version saved in the canton’s own words', async () => {
    const ws = await household('ZG', 'married', 1, 'salary');
    await ws.answer('commune', 'Zug', 'chat');
    ws.ledger.append({
      key: 'zg.child_under15',
      person: 'child1',
      value: false,
      status: 'stated',
      source: { method: 'user', via: 'chat' },
    });
    ws.ledger.append({
      key: 'zg.child_minor',
      person: 'child1',
      value: true,
      status: 'stated',
      source: { method: 'user', via: 'chat' },
    });
    const old = ws.estimate().result!.total;
    expect(notes(ws)).not.toMatch(/No ages yet/);
    await ws.answer('children_custody', 'with_household', 'chat');
    await ws.answer('child_age:child1', 16, 'chat');
    expect(ws.estimate().result!.total).toBe(old);
  });
});

describe('an answer that comes before its question', () => {
  it('waits for the canton where only the canton knows the question', async () => {
    const ws = await makeWorkspace();
    await expect(ws.answer('commune', 'Zug', 'chat')).rejects.toThrow(
      /commune comes after canton: save that one first/,
    );
  });

  it('is refused once another answer rules it out', async () => {
    const ws = await household('ZG', 'married', 0, 'salary');
    await expect(ws.answer('child_age:child1', 7, 'chat')).rejects.toThrow(
      /child_age:child1 comes after children: save that one first/,
    );
    await expect(ws.answer('children_custody', 'shared', 'chat')).rejects.toThrow(
      /Question children_custody doesn't apply now/,
    );
  });

  it('counts for nothing if its question never comes', async () => {
    const ws = await household('ZG', 'married', 1, 'salary');
    const before = ws.estimate().result!.total;
    await ws.answer('child_age:child1', 10, 'chat');
    await ws.answer('children', 0, 'chat');
    const none = await household('ZG', 'married', 0, 'salary');
    expect(ws.estimate().result!.total).toBe(none.estimate().result!.total);
    expect(before).not.toBe(none.estimate().result!.total);
  });
});
