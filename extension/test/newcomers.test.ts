// What someone who arrived from abroad, leaves Switzerland or is taxed at source is told about the
// tax and the plans before 31 December, in every canton (SPEC.md section 2: fail closed). A tax or
// a saving Taxpresso can't work out for them is never shown as if they had been here all year, and
// the reason said is the true one. Synthetic people on a temporary vault, never the real one.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import path from 'node:path';
import { Client } from '@modelcontextprotocol/client';
import { InMemoryTransport } from '@modelcontextprotocol/server';
import { sourceTaxLaw } from '@taxpresso/rules-ch';
import { createApi, type DashboardState } from '../src/api.js';
import { CANTONS } from '../src/cantons.js';
import { type ApiRequest, Dashboard } from '../src/dashboard.js';
import { createTaxpressoServer } from '../src/server.js';
import type { Workspace } from '../src/workspace.js';
import { makeUiDir, makeWorkspace, TEST_DAY } from './helpers.js';

let client: Client;
let dashboard: Dashboard;
let ws: Workspace;
let today = TEST_DAY;

type Result = Awaited<ReturnType<Client['callTool']>>;
const texts = (res: Result) =>
  (res.content as { type: string; text?: string }[]).map((c) => c.text ?? '').join('\n');
const call = (name: string, args: Record<string, unknown> = {}) =>
  client.callTool({ name, arguments: args });

const state = async (lang = 'en'): Promise<DashboardState> => {
  const req: ApiRequest = {
    method: 'GET',
    path: '/state',
    query: new URLSearchParams(`lang=${lang}`),
    headers: {},
    body: Buffer.from('{}'),
    csrf: 'csrf-token',
  };
  const res = await createApi(ws)(req);
  expect(res.status, JSON.stringify(res.body)).toBe(200);
  return res.body as DashboardState;
};

beforeEach(async () => {
  today = TEST_DAY;
  const uiDir = await makeUiDir();
  ws = await makeWorkspace(uiDir, () => today);
  dashboard = new Dashboard({ dir: path.join(uiDir, 'dashboard'), api: createApi(ws) });
  const server = createTaxpressoServer({ workspace: ws, dashboard });
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  await server.connect(serverSide);
  client = new Client({ name: 'test', version: '0' });
  await client.connect(clientSide);
  await ws.ready();
});

afterEach(async () => {
  await client.close();
  await dashboard.stop();
});

/** Every canton whose plans run on its own engine: all but Geneva. */
const OTHERS = Object.values(CANTONS).filter((c) => c.code !== 'GE');
/** Those whose rules compute a year of arrival or departure, and those that don't. */
const PART_YEAR = OTHERS.filter((c) => c.rules.partYear);
const NO_PART_YEAR = OTHERS.filter((c) => !c.rules.partYear);

async function answer(pairs: [string, unknown][]) {
  for (const [id, value] of pairs) {
    const res = await call('answer_question', { id, value });
    expect(res.isError, `${id}: ${texts(res)}`).toBeFalsy();
  }
}

/**
 * What a canton computes no tax without: the rent (Vaud's housing deduction), living alone (Bern),
 * the work rate (Ticino, Basel-Stadt), the reference age (Basel-Stadt).
 */
const NEEDED: Record<string, [string, unknown][]> = {
  VD: [['rent', 0]],
  BE: [['own_household', false]],
  TI: [['work_rate:p1', 100]],
  BS: [
    ['work_rate:p1', 100],
    ['reference_age:p1', false],
  ],
};

/** Noa Exemple, single, one salary: what the chat learns first, plus the answers given. */
async function noa(canton: string, extra: [string, unknown][] = []) {
  const commune = CANTONS[canton as keyof typeof CANTONS].communes(2026)[0]!.slug;
  await answer([
    ['canton', canton],
    ['civil_status', 'single'],
    ['children', 0],
    ['commune', commune],
    ['income_sources:p1', ['salary']],
    ...(NEEDED[canton] ?? []),
    ...extra,
  ]);
  const res = await call('set_fact', { key: 'plan.gross_salary', person: 'p1', value: 80_000 });
  expect(res.isError, texts(res)).toBeFalsy();
}

interface Plans {
  pillar3a: {
    saving?: { totalCentimes: number };
    assumptions: string[];
    roomCentimes: number;
  };
}

describe('a year of arrival from abroad or of departure', () => {
  for (const c of PART_YEAR) {
    for (const [moved, question, day, word] of [
      ['from_abroad', 'arrival_date', '2026-07-01', 'arrived'],
      ['leaving_switzerland', 'departure_date', '2026-06-30', 'left'],
    ] as const) {
      it(`${c.code}, ${moved}: the saving and the tax at the real rate, once the day is known`, async () => {
        // Before the day of departure: once it has passed, 3a is closed.
        today = '2026-06-01';
        // The same 80,000: earned in a whole year, then in the half-year here.
        await noa(c.code, [['moved', 'no']]);
        const whole = (await call('list_optimizations')).structuredContent as Plans;
        const wholeTax = (await call('compute_tax')).structuredContent as { total: number };
        expect(whole.pillar3a.saving!.totalCentimes).toBeGreaterThan(0);

        // Before the day: no saving and no tax, and the day is what is asked for.
        await answer([['moved', moved]]);
        const before = await call('list_optimizations');
        expect((before.structuredContent as Plans).pillar3a.saving).toBeUndefined();
        expect((before.structuredContent as Plans).pillar3a.assumptions).toContain(
          'day_unknown_no_tax',
        );
        expect(texts(before)).toMatch(/No saving shown: [^\n]*the day/);
        const noTax = await call('compute_tax');
        expect((noTax.structuredContent as { total?: unknown }).total ?? null).toBeNull();

        await answer([[`${question}:p1`, day]]);
        const res = await call('list_optimizations');
        const plans = res.structuredContent as Plans;
        expect(plans.pillar3a.roomCentimes).toBe(725_800);
        expect(plans.pillar3a.assumptions).not.toContain('part_year_no_tax');
        // 80,000 in six months is 160,000 a year: each franc of 3a saves more than at 80,000 a year.
        expect(plans.pillar3a.saving, texts(res)).toBeDefined();
        expect(plans.pillar3a.saving!.totalCentimes).not.toBe(whole.pillar3a.saving!.totalCentimes);
        expect(texts(res)).toContain('at the real rate');

        const tax = await call('compute_tax');
        const taxText = texts(tax);
        expect((tax.structuredContent as { total: number }).total, taxText).toBeGreaterThan(
          wholeTax.total,
        );
        expect(taxText).toContain('(180 of 360 days)');
        expect(taxText).toContain(c.rules.partYear!.rateTerm);

        for (const lang of ['en', 'fr', 'de', 'it']) {
          const s = await state(lang);
          // Leaving: their return comes first, before the day; each plan keeps its own saving.
          if (word === 'arrived') expect(s.journey.savings).not.toBeNull();
          else expect(s.journey.savings).toBeNull();
          const fact = s.journey.about.find((f) => f.id === 'part_year');
          expect(fact?.text?.en).toContain(word === 'arrived' ? 'You arrived' : 'You leave');
        }
      });
    }

    it(`${c.code}: a couple who arrived on different days is refused, with the reason`, async () => {
      const commune = c.communes(2026)[0]!.slug;
      await answer([
        ['canton', c.code],
        ['civil_status', 'married'],
        ['children', 0],
        ['commune', commune],
        ['income_sources:p1', ['salary']],
        ['income_sources:p2', ['salary']],
        ['moved', 'from_abroad'],
        ['arrival_date:p1', '2026-03-01'],
        ['arrival_date:p2', '2026-07-01'],
      ]);
      await call('set_fact', { key: 'plan.gross_salary', person: 'p1', value: 80_000 });
      const tax = await call('compute_tax');
      expect((tax.structuredContent as { total: unknown }).total).toBeNull();
      expect(texts(tax)).toMatch(/arrived in Switzerland on different days/);
      const plans = await call('list_optimizations');
      expect((plans.structuredContent as Plans).pillar3a.saving).toBeUndefined();
      expect(texts(plans)).toMatch(/No saving shown: [^\n]*different days/);
    });
  }

  for (const c of NO_PART_YEAR) {
    for (const [moved, word] of [
      ['from_abroad', 'arriv'],
      ['leaving_switzerland', 'leav'],
    ] as const) {
      it(`${c.code}, ${moved}: no whole-year saving and no whole-year tax`, async () => {
        await noa(c.code, [['moved', moved]]);
        const res = await call('list_optimizations');
        const plans = res.structuredContent as Plans;
        const text = texts(res);
        expect(plans.pillar3a.saving, text).toBeUndefined();
        expect(plans.pillar3a.roomCentimes).toBe(725_800);
        expect(plans.pillar3a.assumptions).toContain('part_year_no_tax');
        expect(text).toMatch(/No saving shown: /);
        // The limit is the year's, and Claude can say so with its source.
        expect(text).toContain("the whole year's");
        expect(text).toContain('ch-na-law-opp3 art. 7 al. 1');
        expect(text).not.toMatch(/No salary yet|Estimated tax saving/);

        const tax = await call('compute_tax');
        const taxText = texts(tax);
        expect((tax.structuredContent as { total: unknown }).total, taxText).toBeNull();
        expect(taxText).toMatch(new RegExp(`Not computed: [^\\n]*${word}`, 'i'));
        expect(taxText).not.toMatch(/Total: CHF/);

        for (const lang of ['en', 'fr', 'de', 'it']) {
          const s = await state(lang);
          expect(s.journey.savings).toBeNull();
          expect(s.journey.hasFigures).toBe(false);
        }
      });
    }
  }

  it('Geneva before the day is known: the day is what is missing, not the salary', async () => {
    await noa('GE', [['moved', 'from_abroad']]);
    const text = texts(await call('list_optimizations'));
    expect(text).not.toMatch(/No salary yet|Estimated tax saving/);
    expect(text).toMatch(/No saving shown: [^\n]*the day/);
  });
});

describe('taxed at source in another canton than Geneva', () => {
  for (const c of OTHERS) {
    it(`${c.code}: a saving only counts with the ordinary assessment, and by when`, async () => {
      await noa(c.code, [
        ['moved', 'no'],
        ['residence:p1', 'permit_other'],
      ]);
      const text = texts(await call('list_optimizations'));
      const law = sourceTaxLaw(c.code, 2026)!;
      expect(text).toContain(`(${law.names.assessment}, ${law.names.short})`);
      expect(text).toContain(`Deadline: 2027-03-31 (${law.facts.deadline})`);
      expect((await state()).planning?.needsTou).toBe(true);
      expect((await state()).journey.savings?.onlyWithTou ?? true).toBe(true);
    });
  }

  it('someone with a C permit hears nothing of it', async () => {
    await noa('ZH', [
      ['moved', 'no'],
      ['residence:p1', 'permit_c'],
    ]);
    expect(texts(await call('list_optimizations'))).not.toContain('31 March 2027');
    expect((await state()).planning?.needsTou).toBe(false);
  });
});

describe('why there is no saving', () => {
  it('asks for a salary only when none is known', async () => {
    await answer([
      ['canton', 'ZH'],
      ['civil_status', 'single'],
      ['children', 0],
    ]);
    expect(texts(await call('list_optimizations'))).toMatch(/No salary yet/);
  });

  it('never assumes Geneva while the canton is unknown', async () => {
    const res = await call('set_fact', { key: 'plan.gross_salary', person: 'p1', value: 80_000 });
    expect(res.isError, texts(res)).toBeFalsy();
    const list = await call('list_optimizations');
    expect((list.structuredContent as Plans).pillar3a.saving).toBeUndefined();
    expect(texts(list)).toMatch(/No saving shown: [^\n]*canton/);
    expect(texts(list)).not.toMatch(/City of Geneva|No salary yet/);
    expect((await state()).journey.savings).toBeNull();
  });
});
