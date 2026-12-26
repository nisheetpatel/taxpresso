// What changes on 1 January (../src/year-over.ts): what had to be paid before 31 December can't be
// paid anymore, so no plan offers it; the estimate of the year goes on working, rough incomes
// included; and the ordinary assessment of someone taxed at source stays open until 31 March. The
// day is given, never the computer's. Synthetic people on a temporary vault, never the real one.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import path from 'node:path';
import { Client } from '@modelcontextprotocol/client';
import { InMemoryTransport } from '@modelcontextprotocol/server';
import { createApi, type DashboardState } from '../src/api.js';
import { type ApiRequest, Dashboard } from '../src/dashboard.js';
import { createTaxpressoServer } from '../src/server.js';
import type { Workspace } from '../src/workspace.js';
import { payingYear } from '../src/year-over.js';
import { makeUiDir, makeWorkspace } from './helpers.js';

let client: Client;
let dashboard: Dashboard;
let ws: Workspace;
let today = '2026-11-16';

type Result = Awaited<ReturnType<Client['callTool']>>;
const texts = (res: Result) =>
  (res.content as { type: string; text?: string }[]).map((c) => c.text ?? '').join('\n');
const call = (name: string, args: Record<string, unknown> = {}) =>
  client.callTool({ name, arguments: args });
const said = async (name: string, args: Record<string, unknown> = {}) =>
  texts(await call(name, args));

const state = async (): Promise<DashboardState> => {
  const req: ApiRequest = {
    method: 'GET',
    path: '/state',
    query: new URLSearchParams('lang=en'),
    headers: {},
    body: Buffer.from('{}'),
    csrf: 'csrf-token',
  };
  const res = await createApi(ws)(req);
  expect(res.status, JSON.stringify(res.body)).toBe(200);
  return res.body as DashboardState;
};

beforeEach(async () => {
  today = '2026-11-16';
  const uiDir = await makeUiDir();
  ws = await makeWorkspace(uiDir);
  ws.config.today = () => today;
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

async function answer(answers: Record<string, unknown>) {
  for (const [id, value] of Object.entries(answers)) {
    const res = await call('answer_question', { id, value });
    expect(res.isError, `${id}: ${texts(res)}`).toBeFalsy();
  }
}
async function fact(key: string, value: number) {
  const res = await call('set_fact', { key, person: 'p1', value });
  expect(res.isError, texts(res)).toBeFalsy();
}

/** Noa Exemple, single in Geneva on one salary, who paid CHF 3,000 into 3a. */
async function noa(more: Record<string, unknown> = {}) {
  await answer({
    canton: 'GE',
    civil_status: 'single',
    children: 0,
    commune: 'Carouge',
    'income_sources:p1': ['salary'],
    ...more,
  });
  await fact('plan.gross_salary', 90_000);
  await fact('plan.pillar3a_paid', 3_000);
}

const BEFORE =
  /Before 31 December|paid in by 31 December|before 31 December 2026|room left|You could save/;

describe('from 1 January, for the year that has just ended', () => {
  it('knows the last day of the year from the first of the next', async () => {
    await noa();
    today = '2026-12-31';
    expect(ws.yearOver()).toBe(false);
    expect(await said('list_optimizations')).toMatch(/Before 31 December 2026: pillar 3a/);
    today = '2027-01-01';
    expect(ws.yearOver()).toBe(true);
    expect(payingYear(today)).toBe(2027);
    expect(await said('list_optimizations')).not.toMatch(BEFORE);
  });

  it('says what was paid and that a payment made now counts for the new year', async () => {
    await noa();
    today = '2027-01-05';
    const text = await said('list_optimizations');
    expect(text).toMatch(/what is paid now counts for 2027/);
    expect(text).toMatch(/Paid into 3a in 2026: you CHF 3,000 \(what the user said/);
    expect(text).toMatch(/which this version of Taxpresso doesn't prepare yet: give no limit/);
    expect(text).not.toMatch(/open_tax_year/);
    expect(await said('get_status')).toMatch(
      /Tax year 2026 is open \(it is over: what is paid into 3a or a pension fund now counts for 2027, which this version doesn't prepare yet\)/,
    );
  });

  it('knows who can still make up the 3a they did not pay, and until when (OPP 3 art. 7a)', async () => {
    await noa();
    today = '2027-01-05';
    expect((await state()).yearOver?.catchUp).toMatchObject({ open: ['p1'], until: 2036 });
    expect(await said('list_optimizations')).toMatch(/isn’t lost.*until 2036/);
    // Paid in full: nothing to make up.
    await fact('plan.pillar3a_paid', 7_258);
    expect((await state()).yearOver?.catchUp).toBeUndefined();
    expect(await said('list_optimizations')).not.toMatch(/isn’t lost/);
  });

  it('offers no saving as the next step, in the chat or on the dashboard', async () => {
    await noa();
    today = '2027-01-05';
    expect(await said('get_status')).not.toMatch(BEFORE);
    const s = await state();
    expect(s.journey.savings).toBeNull();
    expect(s.journey.next.id).not.toBe('save');
    expect(s.journey.stages.find((x) => x.id === 'save')?.status).toBe('over');
    expect(s.plan).toBeNull();
    expect(s.planning).toBeNull();
    expect(s.yearOver).toMatchObject({
      year: 2026,
      plansIn: 2027,
      plansPrepared: false,
      paid: [{ person: 'p1', centimes: 300_000, fromDocuments: false }],
    });
  });

  it('goes on estimating the year, from a rough income too, and never takes a plan too late', async () => {
    await noa();
    const before = await said('compute_tax');
    today = '2027-01-05';
    expect(await said('compute_tax')).toBe(before);
    expect((await state()).rough.open).toBe(true);
    await fact('plan.gross_salary', 100_000);
    expect(await said('compute_tax')).not.toBe(before);
    await fact('plan.pillar3a_paid', 7_258);
    for (const key of [
      'plan.lpp_buyin_amount',
      'plan.lpp_buyin_capacity',
      'plan.pillar3a_paid_2025',
    ]) {
      const res = await call('set_fact', { key, person: 'p1', value: 5_000 });
      expect(res.isError, key).toBe(true);
      expect(texts(res)).toMatch(/counts for 2027, not 2026.*doesn't prepare 2027 yet/);
    }
  });

  it('keeps the TOU choice open until 31 March, without a buy-in that was only planned', async () => {
    await noa({
      'work_commune:p1': 'Carouge',
      'residence:p1': 'permit_other',
      'employer_in_switzerland:p1': true,
      'tou:p1': 'no',
    });
    const facts: [string, boolean | number][] = [
      ['plan.tou_other_income', false],
      ['plan.tou_taxable_wealth', false],
      ['plan.months_worked', 12],
    ];
    for (const [key, value] of facts) await call('set_fact', { key, value });
    await fact('plan.lpp_buyin_amount', 20_000);
    const difference = async () => (await state()).planning?.tou.differenceCentimes ?? NaN;
    const planned = await difference();
    today = '2027-01-05';
    const s = await state();
    expect(s.planning?.tou).toMatchObject({ deadline: '2027-03-31', deadlinePassed: false });
    expect(s.planning?.lpp.saving).toBeUndefined();
    expect(s.journey.touChoice).toBe(true);
    // CHF 20,000 never paid in lowers nothing: TOU gives less back than the plan said.
    expect(await difference()).toBeLessThan(planned);
    const text = await said('list_optimizations');
    expect(text).toMatch(/Deadline: 2027-03-31/);
    expect(text).not.toMatch(BEFORE);
    const res = await call('decide_optimization', {
      id: 'tou',
      choice: 'decline',
      confirmed: true,
    });
    expect(res.isError, texts(res)).toBeFalsy();
    // From 1 April it is too late.
    today = '2027-04-01';
    expect((await state()).planning).toBeNull();
    expect(await said('list_optimizations')).toMatch(/by 2027-03-31 .*, which has passed/);
    const late = await call('decide_optimization', {
      id: 'tou',
      choice: 'decline',
      confirmed: true,
    });
    expect(texts(late)).toMatch(/2026 is over/);
  });

  it('tells someone taxed at source in another canton until when to ask', async () => {
    await answer({
      canton: 'ZH',
      civil_status: 'single',
      children: 0,
      commune: 'Winterthur',
      'income_sources:p1': ['salary'],
      'residence:p1': 'permit_other',
    });
    await fact('plan.gross_salary', 90_000);
    today = '2027-01-05';
    expect(await said('list_optimizations')).toMatch(
      /\(nachträgliche ordentliche Veranlagung, NOV\)[^]*Deadline: 2027-03-31 \(zh-na-source-tax-/,
    );
    today = '2027-04-01';
    expect(await said('list_optimizations')).toMatch(/by 2027-03-31 .*which has passed/);
  });
});
