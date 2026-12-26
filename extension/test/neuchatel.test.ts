// A Neuchâtel return end to end through the extension (docs/design/cantons.md, "As built:
// Neuchâtel"): the questions, the documents, the estimate, the values to type, the final check and
// the plans of tax year 2026. Synthetic households on a temporary vault, never the real one: the
// Robert family in La Chaux-de-Fonds and Nora Perret, single, in Neuchâtel.
import path from 'node:path';
import { Client } from '@modelcontextprotocol/client';
import { InMemoryTransport } from '@modelcontextprotocol/server';
import type { DocumentKind } from '@taxpresso/ledger';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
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
  vi.restoreAllMocks();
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
    Buffer.from(`%PDF-1.7 synthetic Neuchâtel document ${n}`),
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

/**
 * The Robert family of La Chaux-de-Fonds: two salaries, two children (15 and 9) living with them,
 * after-school care for the younger, their premiums, savings, donations.
 */
async function robert() {
  await answer([
    ['canton', 'NE'],
    ['civil_status', 'married'],
    ['children', 2],
    ['children_custody', 'with_household'],
    ['child_age:child1', 15],
    ['child_age:child2', 9],
    ['childcare', 'creche_or_daycare'],
    ['child_care:child1', 0],
    ['child_care:child2', 9_000],
    ['commune', 'La Chaux-de-Fonds'],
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
    ['banks', 1],
    ['crypto', false],
    ['pillar3a:p1', true],
    ['pillar3a:p2', false],
    ['lpp_buyin:p1', false],
    ['lpp_buyin:p2', false],
    ['payments', ['donations']],
    ['special', []],
  ]);
  await confirmed('salary_certificate', 'p1', [
    ['salary.base', "100'000.00"],
    ['salary.gross', "100'000.00"],
    ['salary.social_contributions', "6'400.00"],
    ['salary.lpp_ordinary', "5'600.00"],
    ['salary.net', "88'000.00"],
  ]);
  await confirmed('salary_certificate', 'p2', [
    ['salary.base', "50'000.00"],
    ['salary.gross', "50'000.00"],
    ['salary.social_contributions', "3'200.00"],
    ['salary.lpp_ordinary', "1'800.00"],
    ['salary.net', "45'000.00"],
  ]);
  await confirmed('pillar3a_attestation', 'p1', [['pillar3a.paid', "7'000.00"]]);
  await confirmed('health_premiums', 'household', [['health.premiums', "12'000.00"]]);
  await confirmed('bank_attestation', 'household', [
    ['bank.balance', "200'000.00"],
    ['bank.interest_gross', "1'000.00"],
  ]);
  await confirmed('childcare_invoice', 'household', [['childcare.costs', "9'000.00"]]);
  await confirmed('donation_receipt', 'household', [['donation.amount', "1'500.00"]]);
}

/** Nora Perret, single, in Neuchâtel: one salary, 3a, premiums. */
async function perret() {
  await answer([
    ['canton', 'NE'],
    ['civil_status', 'single'],
    ['children', 0],
    ['commune', 'Neuchâtel'],
    ['moved', 'no'],
    ['income_sources:p1', ['salary']],
    ['employers:p1', 1],
    ['residence:p1', 'swiss'],
    ['commute:p1', 'public_transport'],
    ['commute_transit_cost:p1', 900],
    ['meal_days:p1', 180],
    ['banks', 0],
    ['crypto', false],
    ['pillar3a:p1', true],
    ['lpp_buyin:p1', false],
    ['payments', []],
    ['special', []],
  ]);
  await confirmed('salary_certificate', 'p1', [
    ['salary.base', "85'000.00"],
    ['salary.gross', "85'000.00"],
    ['salary.social_contributions', "5'400.00"],
    ['salary.lpp_ordinary', "4'600.00"],
    ['salary.net', "75'000.00"],
  ]);
  await confirmed('pillar3a_attestation', 'p1', [['pillar3a.paid', "3'000.00"]]);
  await confirmed('health_premiums', 'p1', [['health.premiums', "5'000.00"]]);
}

interface TaxOut {
  computed: boolean;
  canton?: string;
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
    taxableWealth: number;
  } | null;
  ifd: { tax: number; taxableIncome: number; scale: string } | null;
  unverifiedRules: string[];
  unsupported: string[];
  notSupported: string[];
}

describe('a Neuchâtel return, tax year 2026', () => {
  it('asks Neuchâtel’s questions, then computes the tax with the commune’s coefficient', async () => {
    await robert();
    const status = await call('get_status');
    expect(status.structuredContent).toMatchObject({ canton: 'NE' });
    expect(texts(status)).toMatch(/tax year 2026, Neuchâtel/);
    expect(ws.snapshot().slots.filter((s) => s.value === undefined)).toEqual([]);

    const res = await call('compute_tax');
    const out = res.structuredContent as TaxOut;
    expect(out).toMatchObject({ computed: true, canton: 'NE' });
    // La Chaux-de-Fonds: 75 % (the canton's page of coefficients), the canton 124 %: both multiply
    // the same base tax, each to 5 centimes. The canton's part is less 200 francs a child, so the
    // communal tax on income is (the cantonal one + 400) x 75 / 124, within 10 centimes.
    expect(out.commune).toEqual({ bfs: 6421, name: 'La Chaux-de-Fonds', rate: 7_500 });
    expect(out.unsupported).toEqual([]);
    expect(out.notSupported).toEqual([]);
    const icc = out.icc!;
    expect(
      Math.abs(icc.communalIncome - ((icc.cantonalIncome + 40_000) * 75) / 124),
    ).toBeLessThanOrEqual(10);
    expect(icc.cantonalWealth).toBeGreaterThan(0);
    // The churches' contribution is voluntary: no church tax, and no question about one.
    expect(icc.church ?? null).toBeNull();
    expect(icc.total).toBe(
      icc.cantonalIncome + icc.communalIncome + icc.cantonalWealth + icc.communalWealth,
    );
    expect(out.ifd!.scale).toBe('married');
    expect(out.total).toBe(icc.total + out.ifd!.tax);
    const text = texts(res);
    expect(text).toMatch(/canton of Neuchâtel, commune La Chaux-de-Fonds/);
    expect(text).toMatch(/No church tax: the churches’ contribution .* is voluntary/);
    expect(text).not.toMatch(/undefined|NaN/);
    expect(text).toMatch(/Total:/);
  });

  it('follows the canton’s printed table for a single employee', async () => {
    await perret();
    const out = (await call('compute_tax')).structuredContent as TaxOut;
    // Net salary 75,000; 3a 3,000; travel 900, meals 180 x 15 = 2,700, other costs 3 % = 2,250;
    // premiums 2,500 (the maximum): 63,650, down to the hundred. No
    // modest deduction at that income.
    expect(out.icc!.taxableIncome).toBe(6_360_000);
    // The canton's table at 63,600 for a person alone: 5,854.00 (ne-2025-tariff-revenu-pp).
    expect(out.icc!.cantonalIncome).toBe(725_895); // x 124 %
    expect(out.icc!.communalIncome).toBe(380_510); // x 65 %
    expect(out.icc!.cantonalWealth).toBe(0);
  });

  it('shows the estimate in the dashboard in the user’s language', async () => {
    await robert();
    for (const [lang, label] of [
      ['en', /cantonal and communal/i],
      ['fr', /cantonal et communal/],
      ['de', /^Kantons- und Gemeindesteuern/],
      ['it', /^Imposta cantonale e comunale/],
    ] as const) {
      const s = await state(lang);
      expect(s.canton).toMatchObject({ code: 'NE' });
      const est = s.estimate as (DashboardState['estimate'] & { canton?: string }) | undefined;
      if (!est?.computed) throw new Error(`${lang}: no estimate`);
      expect(est.canton).toBe('NE');
      expect(est.total).toBeGreaterThan(0);
      expect(est.rows[0]?.label, lang).toMatch(label);
      expect(est.parts.map((p) => p.id)).toEqual([
        'cantonalIncome',
        'communalIncome',
        'cantonalWealth',
        'communalWealth',
      ]);
    }
    expect((await state('de')).canton).toMatchObject({ name: 'Neuenburg' });
  });

  it('gives the values to type, line by line, flagged provisional', async () => {
    await robert();
    const list = await call('get_form_values');
    const out = list.structuredContent as { sections: { page: string }[]; provisional: boolean };
    expect(out.sections.map((s) => s.page)).toEqual(['A1', 'A2', 'P2']);
    expect(out.provisional).toBe(true);
    expect(texts(list)).toMatch(/Clic&Tax is not a web page/);
    const page2 = texts(await call('get_form_values', { section: 'P2' }));
    expect(page2).toMatch(/1\.11 .*Contribuable colonne A.*: 88000/);
    expect(page2).toMatch(/1\.11 .*Contribuable colonne B.*: 45000/);
    // After-school care within the limit; the premiums at the maximum of a couple with two children.
    expect(page2).toMatch(/6\.13 .*: 9000/);
    expect(page2).toMatch(/6\.8 .*: 6500/);
    const panel = (await state('fr')).copyPanel;
    expect(panel.unplaced).toEqual([]);
    expect(panel.total).toBeGreaterThanOrEqual(10);
    // The PDF check is Geneva's only: said plainly.
    const pdf = await call('reconcile_official_pdf');
    expect(texts(pdf)).toMatch(/reads Geneva declarations only/);
    expect(texts(pdf)).toMatch(/Clic&Tax/);
  });

  it('runs the final check, every tax computed, with Neuchâtel’s lines and terms', async () => {
    await robert();
    const res = await call('final_check');
    const out = res.structuredContent as FinalCheckState;
    expect(out.fix.some((i) => i.kind === 'not_computed')).toBe(false);
    expect(texts(res)).not.toMatch(/GeTax|VaudTax|FriTax|ZHprivateTax|TaxMe|E-Tax|undefined|NaN/);
    expect(out.know.some((i) => i.kind === 'limit' && i.code === '6.8')).toBe(true);
    expect(out.know.some((i) => i.kind === 'form_provisional')).toBe(true);
    for (const i of [...out.fix, ...out.know])
      for (const src of i.sources)
        if (src.id.startsWith('ne-')) expect(src.url, src.id).toMatch(/^https:\/\//);
  });

  it('says when the return is due only as the canton does: printed on it', async () => {
    await answer([['canton', 'NE']]);
    const due = (await state('fr')).filingDeadline;
    expect(due).toMatch(/imprimé dessus/);
    expect(due).toMatch(/demandez une prolongation de délai avant cette date/);
    expect((await state('de')).filingDeadline).toMatch(/darauf gedruckt.*prolongation de délai/);
  });

  it('plans 3a, a buy-in and the 3a catch-up on the 2026 tax', async () => {
    await perret();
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
    expect(out.pillar3a.assumptions).toContain('ne_preview');
    expect(out.pillar3a.sources.join(' ')).toMatch(/ne-/);
    expect(out.lppBuyIn.problem).toBeUndefined();
    expect(out.lppBuyIn.saving?.cantonalCentimes).toBeGreaterThan(0);
    expect(out.lppBuyIn.saving?.federalCentimes).toBeGreaterThan(0);
    const text = texts(res);
    expect(text).toMatch(/room left CHF 4,258/);
    expect(text).not.toMatch(/No saving shown|undefined|NaN/);
    expect(text).toMatch(/The rules Neuchâtel’s documents don’t spell out/);
  });

  it('asks Neuchâtel’s own questions only where they apply, and no church', async () => {
    await answer([
      ['canton', 'NE'],
      ['civil_status', 'married'],
      ['children', 1],
      ['children_custody', 'with_household'],
    ]);
    expect(ws.next()?.id).toBe('child_age:child1');
    await answer([
      ['child_age:child1', 3],
      ['childcare', 'creche_or_daycare'],
      ['commune', 'Val-de-Ruz'],
      ['moved', 'no'],
    ]);
    expect(ws.ledger.get('profile.commune')?.value).toBe('6487');
    expect(ws.snapshot().answers.get('ne.child_age|child1')).toBe('under4');
    // One child: the crèche's bills are theirs, not asked per child.
    const ids = [...ws.snapshot().slots, ...ws.snapshot().waiting].map((s) => s.id);
    expect(ids.filter((id) => /church|parish|child_care/.test(id))).toEqual([]);
    // A move between Neuchâtel communes: not supported (the communal tax is shared).
    await answer([['moved', 'within_ne']]);
    const status = await call('get_status');
    expect((status.structuredContent as { notSupported: string[] }).notSupported).toEqual([
      'A move between Neuchâtel communes during the year (the communal tax is shared between them)',
    ]);
  });
});
