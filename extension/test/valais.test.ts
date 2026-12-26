// A Valais return end to end through the extension (docs/design/cantons.md, "As built: Valais"): the
// questions, the documents, the estimate, the values to type, the final check and the plans of tax
// year 2026. Synthetic households on a temporary vault, never the real one: the Rey family in Martigny
// and Nora Zufferey, single, in Sion.
import path from 'node:path';
import { Client } from '@modelcontextprotocol/client';
import { InMemoryTransport } from '@modelcontextprotocol/server';
import type { DocumentKind } from '@taxpresso/ledger';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { FinalCheckState } from '../../ui/src/dashboard/types-final-check.js';
import { createApi, type DashboardState } from '../src/api.js';
import { type ApiRequest, Dashboard } from '../src/dashboard.js';
import { createTaxpressoServer } from '../src/server.js';
import type { Workspace } from '../src/workspace.js';
import { makeUiDir, makeWorkspace } from './helpers.js';

let client: Client;
let dashboard: Dashboard;
let ws: Workspace;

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
  const uiDir = await makeUiDir();
  ws = await makeWorkspace(uiDir);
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

let n = 0;
/** A document of the user's with the values they confirmed (synthetic bytes). */
async function confirmed(
  kind: DocumentKind,
  person: 'p1' | 'p2' | 'household',
  values: [string, string][],
) {
  n += 1;
  const { document } = await ws.addDocument(
    Buffer.from(`%PDF-1.7 synthetic Valais document ${n}`),
    `${kind}-${n}.pdf`,
    'dashboard',
  );
  await ws.proposeExtraction(
    document.id,
    { kind, person },
    values.map(([key, value]) => ({ key, value, page: 1 })),
  );
  await ws.confirmDocument(document.id, 'dashboard');
}

async function answer(pairs: [string, unknown][]) {
  for (const [id, value] of pairs) {
    const res = await call('answer_question', { id, value });
    expect(res.isError, `${id}: ${texts(res)}`).toBeFalsy();
  }
}

const salary = (base: string, social: string, fund: string): [string, string][] => [
  ['salary.base', base],
  ['salary.gross', base],
  ['salary.social_contributions', social],
  ['salary.lpp_ordinary', fund],
];

/** The Rey family of Martigny: two salaries, two children (15 and 9), a crèche, savings, donations. */
async function rey() {
  await answer([
    ['canton', 'VS'],
    ['civil_status', 'married'],
    ['children', 2],
    ['children_custody', 'with_household'],
    ['child_age:child1', 15],
    ['child_age:child2', 9],
    ['childcare', 'creche_or_daycare'],
    ['child_care:child2', 6_000],
    ['own_childcare', false],
    ['commune', 'Martigny'],
    ['moved', 'no'],
    ['income_sources:p1', ['salary']],
    ['employers:p1', 1],
    ['residence:p1', 'swiss'],
    ['income_sources:p2', ['salary']],
    ['employers:p2', 1],
    ['commute:p1', 'public_transport'],
    ['commute_transit_cost:p1', 900],
    ['meal_days:p1', 200],
    ['commute:p2', 'bike'],
    ['meal_days:p2', 0],
    ['banks', 0],
    ['crypto', false],
    ['pillar3a:p1', true],
    ['pillar3a:p2', false],
    ['lpp_buyin:p1', false],
    ['lpp_buyin:p2', false],
    ['payments', ['donations']],
    ['special', []],
  ]);
  await confirmed('salary_certificate', 'p1', salary("112'000.00", "7'170.00", "6'800.00"));
  await confirmed('salary_certificate', 'p2', salary("52'000.00", "3'330.00", "2'100.00"));
  await confirmed('pillar3a_attestation', 'p1', [['pillar3a.paid', "7'258.00"]]);
  await confirmed('childcare_invoice', 'household', [['childcare.costs', "6'000.00"]]);
  await confirmed('health_premiums', 'household', [['health.premiums', "12'000.00"]]);
  await confirmed('donation_receipt', 'household', [['donation.amount', "1'500.00"]]);
}

/** Nora Zufferey, single, in Sion: one salary, a 3a, Roman Catholic. */
async function zufferey(church: 'catholic' | 'none' = 'catholic') {
  await answer([
    ['canton', 'VS'],
    ['civil_status', 'single'],
    ['living', 'alone'],
    ['children', 0],
    ['commune', 'Sitten'],
    ['moved', 'no'],
    ['church:p1', church],
    ['income_sources:p1', ['salary']],
    ['employers:p1', 1],
    ['residence:p1', 'swiss'],
    ['commute:p1', 'walk'],
    ['meal_days:p1', 0],
    ['banks', 0],
    ['crypto', false],
    ['pillar3a:p1', true],
    ['lpp_buyin:p1', false],
    ['payments', []],
    ['special', []],
  ]);
  await confirmed('salary_certificate', 'p1', salary("85'000.00", "5'440.00", "4'250.00"));
  await confirmed('pillar3a_attestation', 'p1', [['pillar3a.paid', "3'000.00"]]);
}

interface TaxOut {
  computed: boolean;
  commune: { bfs: number | null; name: string; rate: number | null };
  total: number | null;
  icc: {
    total: number;
    cantonalIncome: number;
    communalIncome: number;
    cantonalWealth: number;
    communalWealth: number;
    church: number | null;
    taxableIncome: number;
  } | null;
  ifd: { tax: number; taxableIncome: number; scale: string } | null;
  unsupported: string[];
  notSupported: string[];
}

describe('a Valais return, tax year 2026', () => {
  it('asks Valais’s questions, then computes the tax of the canton, the commune and the Confederation', async () => {
    await rey();
    const status = await call('get_status');
    expect(status.structuredContent).toMatchObject({ canton: 'VS' });
    expect(texts(status)).toMatch(/tax year 2026, Valais/);
    expect(ws.snapshot().slots.filter((s) => s.value === undefined)).toEqual([]);

    const res = await call('compute_tax');
    const out = res.structuredContent as TaxOut;
    expect(out).toMatchObject({ computed: true, canton: 'VS' });
    expect(out.commune).toMatchObject({ bfs: 6136, name: 'Martigny' });
    expect(out.unsupported).toEqual([]);
    expect(out.notSupported).toEqual([]);
    const icc = out.icc!;
    expect(icc.cantonalIncome).toBeGreaterThan(0);
    expect(icc.communalIncome).toBeGreaterThan(0);
    expect(icc.church ?? 0).toBe(0);
    expect(out.ifd!.scale).toBe('married');
    expect(out.total).toBe(icc.total + out.ifd!.tax);
    const text = texts(res);
    // The commune's coefficient and the scale it indexes itself, both said.
    expect(text).toMatch(
      /canton of Valais, commune Martigny \(BFS 6136; communal coefficient 1\.\d\d, scale indexed at 1\d\d %\)/,
    );
    expect(text).toMatch(/personal tax \(impôt personnel\)/);
    expect(text).toMatch(/Total:/);
    expect(text).not.toMatch(/undefined|NaN/);
  });

  it('counts the church tax in Sion, asked there only, by either name of the commune', async () => {
    await zufferey();
    const out = (await call('compute_tax')).structuredContent as TaxOut;
    expect(out.commune).toMatchObject({ bfs: 6266, name: 'Sion' });
    // 3 % of the communal tax on income (no wealth here).
    expect(Math.abs(out.icc!.church! - out.icc!.communalIncome * 0.03)).toBeLessThanOrEqual(5);
    expect(ws.snapshot().slots.map((s) => s.id)).toContain('church:p1');
    await answer([['commune', 'Sierre']]);
    expect(ws.snapshot().slots.map((s) => s.id)).not.toContain('church:p1');
  });

  it('shows the estimate in the dashboard in the user’s language', async () => {
    await rey();
    for (const [lang, label, name] of [
      ['en', /cantonal and communal/i, 'Valais'],
      ['fr', /^Impôts cantonal et communal$/, 'Valais'],
      ['de', /^Kantons- und Gemeindesteuern \(impôts cantonal et communal\)$/, 'Wallis'],
      ['it', /^Imposta cantonale e comunale \(impôts cantonal et communal\)$/, 'Vallese'],
    ] as const) {
      const s = await state(lang);
      expect(s.canton).toMatchObject({ code: 'VS', name });
      const est = s.estimate as (DashboardState['estimate'] & { canton?: string }) | undefined;
      if (!est?.computed) throw new Error(`${lang}: no estimate`);
      expect(est.canton).toBe('VS');
      expect(est.total).toBeGreaterThan(0);
      expect(est.rows[0]?.label, lang).toMatch(label);
    }
  });

  it('gives the values to type in VSTax, code by code, flagged provisional', async () => {
    await rey();
    const list = await call('get_form_values');
    const out = list.structuredContent as {
      sections: { page: string; id?: string }[];
      provisional: boolean;
    };
    expect(out.provisional).toBe(true);
    expect(texts(list)).toMatch(/VSTax/);
    const all: string[] = [];
    for (const s of out.sections)
      all.push(texts(await call('get_form_values', { section: s.page })));
    const form = all.join('\n');
    // Net salaries: 112,000 less 13,970; 52,000 less 5,430.
    expect(form).toMatch(/\b310 .*: 98030\b/);
    expect(form).toMatch(/\b310a .*: 46570\b/);
    // The 3a and the crèche of the younger child, at what was paid.
    expect(form).toMatch(/: 7258\b/);
    expect(form).toMatch(/\b2512 .*: 6000\b/);
    expect(form).not.toMatch(/undefined|NaN/);
    const panel = (await state('fr')).copyPanel;
    expect(panel.unplaced).toEqual([]);
    // Typed: three costs of the first salary, two of the second, the 3a, the crèche, the donation; the
    // form or VSTax works out the rest.
    expect(panel.total).toBe(8);
    const pdf = await call('reconcile_official_pdf');
    expect(texts(pdf)).toMatch(/reads Geneva declarations only/);
    expect(texts(pdf)).toMatch(/VSTax/);
  });

  it('runs the final check, every tax computed, with Valais’s own words and documents', async () => {
    await rey();
    const res = await call('final_check');
    const out = res.structuredContent as FinalCheckState;
    expect(out.fix.some((i) => i.kind === 'not_computed')).toBe(false);
    expect(texts(res)).not.toMatch(
      /GeTax|ZHprivateTax|TaxMe|E-Tax|eTax\.zug|eSteuern|FriTax|eTAX AARGAU/,
    );
    expect(out.know.some((i) => i.kind === 'limit' && /3a/.test(i.title))).toBe(true);
    expect(out.know.some((i) => i.kind === 'form_provisional')).toBe(true);
    for (const i of [...out.fix, ...out.know]) {
      for (const src of i.sources) {
        if (src.id.startsWith('vs-')) expect(src.url, src.id).toMatch(/^https:\/\//);
      }
    }
  });

  it('plans 3a, a buy-in and the 3a catch-up on the 2026 tax', async () => {
    await zufferey('none');
    await ws.setPlan('p1', 'plan.gross_salary', 85_000, 'chat');
    await ws.setPlan('p1', 'plan.pillar3a_paid', 3_000, 'chat');
    await ws.setPlan('p1', 'plan.lpp_buyin_amount', 10_000, 'chat');
    await ws.setPlan('p1', 'plan.lpp_buyin_capacity', 40_000, 'chat');
    await ws.setPlan('p1', 'plan.pillar3a_paid_2025', 2_000, 'chat');
    const res = await call('list_optimizations');
    const out = res.structuredContent as {
      pillar3a: {
        saving?: { totalCentimes: number };
        assumptions: string[];
        roomCentimes: number;
        sources: string[];
      };
      lppBuyIn: {
        saving?: { cantonalCentimes: number; federalCentimes: number };
        problem?: string;
      };
      pillar3aCatchUp: { assumptions: string[] };
    };
    expect(out.pillar3a.roomCentimes).toBe(725_800 - 300_000);
    expect(out.pillar3a.saving?.totalCentimes).toBeGreaterThan(0);
    expect(out.pillar3a.assumptions).toContain('vs_preview');
    expect(out.pillar3a.sources.join(' ')).toMatch(/vs-2026-/);
    expect(out.lppBuyIn.problem).toBeUndefined();
    expect(out.lppBuyIn.saving?.cantonalCentimes).toBeGreaterThan(0);
    expect(out.lppBuyIn.saving?.federalCentimes).toBeGreaterThan(0);
    expect(texts(res)).toMatch(/room left CHF 4,258/);
    expect(texts(res)).not.toMatch(/No saving shown/);
  });

  it('never shows that a deduction saves nothing because who you live with is open', async () => {
    // Under CHF 35,470 of net income the canton takes more off, but not from a couple living
    // together unmarried (LF art. 32 al. 3 let. b and c): the payment itself brings the income there.
    await answer([
      ['canton', 'VS'],
      ['civil_status', 'single'],
      ['children', 0],
      ['commune', 'Martigny'],
    ]);
    for (const gross of [44_000, 46_000, 48_000, 50_000, 52_000]) {
      await ws.setPlan('p1', 'plan.gross_salary', gross, 'chat');
      await ws.setPlan('p1', 'plan.pillar3a_paid', 0, 'chat');
      const plan = (await call('list_optimizations')).structuredContent as {
        pillar3a: { saving?: { totalCentimes: number } };
      };
      expect(plan.pillar3a.saving?.totalCentimes ?? 0, String(gross)).toBeGreaterThan(50_000);
    }
  });

  it('says when the return is due and how to have more time', async () => {
    await zufferey('none');
    const s = await state('en');
    expect(JSON.stringify(s)).toMatch(/2027-03-31|31 March 2027/);
  });

  it('gives no tax where the cut of the taxes on wealth against the income may apply', async () => {
    await zufferey('none');
    await answer([['banks', 1]]);
    await confirmed('bank_attestation', 'p1', [
      ['bank.balance', "5'000'000.00"],
      ['bank.interest_gross', "1'000.00"],
    ]);
    const out = (await call('compute_tax')).structuredContent as TaxOut;
    expect(out.total).toBeNull();
    expect(out.unsupported.join(' ')).toMatch(/Your taxes on wealth may be cut/);
  });
});
