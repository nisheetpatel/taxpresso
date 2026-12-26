// A Jura return end to end through the extension (docs/design/cantons.md, "As built: Jura"): the
// questions, the documents, the estimate, the values to type, the final check and the plans of tax
// year 2026. Synthetic households on a temporary vault, never the real one: the Frossard family in
// Moutier, which belongs to Jura since 2026, and Zoé Rebetez, single, in Delémont.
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

async function connect() {
  const uiDir = await makeUiDir();
  ws = await makeWorkspace(uiDir);
  dashboard = new Dashboard({ dir: path.join(uiDir, 'dashboard'), api: createApi(ws) });
  const server = createTaxpressoServer({ workspace: ws, dashboard });
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  await server.connect(serverSide);
  client = new Client({ name: 'test', version: '0' });
  await client.connect(clientSide);
  await ws.ready();
}

beforeEach(connect);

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
    Buffer.from(`%PDF-1.7 synthetic Jura document ${n}`),
    `${kind}-${n}.pdf`,
    'dashboard',
  );
  await ws.proposeExtraction(
    document.id,
    { kind, taxYear: 2026, person },
    values.map(([key, value]) => ({ key, value, page: 1 })),
  );
  await ws.confirmDocument(document.id, 'dashboard');
  return document;
}

async function answer(pairs: [string, unknown][]) {
  for (const [id, value] of pairs) {
    const res = await call('answer_question', { id, value });
    expect(res.isError, `${id}: ${texts(res)}`).toBeFalsy();
  }
}

/**
 * The Frossard family of Moutier: two salaries, two children (15 and 9) living with them, a crèche
 * for the younger, both Roman Catholic, a life insurance, donations.
 */
async function frossard() {
  await answer([
    ['canton', 'JU'],
    ['civil_status', 'married'],
    ['children', 2],
    ['children_custody', 'with_household'],
    ['child_age:child1', 15],
    ['child_age:child2', 9],
    ['childcare', 'creche_or_daycare'],
    ['child_care:child2', 9_000],
    ['commune', 'Moutier'],
    ['moved', 'no'],
    ['church:p1', 'catholic'],
    ['church:p2', 'catholic'],
    ['income_sources:p1', ['salary']],
    ['employers:p1', 1],
    ['work_rate:p1', 100],
    ['residence:p1', 'swiss'],
    ['income_sources:p2', ['salary']],
    ['employers:p2', 1],
    ['work_rate:p2', 60],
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
  await confirmed('salary_certificate', 'p1', [
    ['salary.base', "112'000.00"],
    ['salary.gross', "112'000.00"],
    ['salary.social_contributions', "7'170.00"],
    ['salary.lpp_ordinary', "6'800.00"],
    ['salary.net', "98'030.00"],
  ]);
  await confirmed('salary_certificate', 'p2', [
    ['salary.base', "52'000.00"],
    ['salary.gross', "52'000.00"],
    ['salary.social_contributions', "3'330.00"],
    ['salary.lpp_ordinary', "2'100.00"],
    ['salary.net', "46'570.00"],
  ]);
  await confirmed('pillar3a_attestation', 'p1', [['pillar3a.paid', "7'258.00"]]);
  await confirmed('childcare_invoice', 'household', [['childcare.costs', "9'000.00"]]);
  await confirmed('health_premiums', 'p1', [['health.premiums', "9'600.00"]]);
  await confirmed('donation_receipt', 'household', [['donation.amount', "1'500.00"]]);
}

/** Zoé Rebetez, single, in Delémont: one salary, 3a, no church. */
async function rebetez() {
  await answer([
    ['canton', 'JU'],
    ['civil_status', 'single'],
    ['children', 0],
    ['commune', 'Delémont'],
    ['moved', 'no'],
    ['church:p1', 'none'],
    ['income_sources:p1', ['salary']],
    ['employers:p1', 1],
    ['work_rate:p1', 100],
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
    ['salary.social_contributions', "5'440.00"],
    ['salary.lpp_ordinary', "4'250.00"],
    ['salary.net', "75'310.00"],
  ]);
  await confirmed('pillar3a_attestation', 'p1', [['pillar3a.paid', "3'000.00"]]);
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
    church: number | null;
    taxableIncome: number;
    taxableWealth: number;
  } | null;
  ifd: { tax: number; taxableIncome: number; scale: string } | null;
  unsupported: string[];
  notSupported: string[];
}

describe('a Jura return, tax year 2026', () => {
  it('asks Jura’s questions, then computes the tax of a family in Moutier', async () => {
    await frossard();
    const status = await call('get_status');
    expect(status.structuredContent).toMatchObject({ canton: 'JU' });
    expect(texts(status)).toMatch(/tax year 2026, Jura/);
    // The older child's childcare isn't asked: it counts until the 14th birthday.
    expect(ws.snapshot().slots.filter((s) => s.value === undefined)).toEqual([]);
    expect(texts(status)).toMatch(/until 30 June, or until 31 July if sent online/);

    const res = await call('compute_tax');
    const out = res.structuredContent as TaxOut;
    expect(out).toMatchObject({ computed: true, canton: 'JU' });
    expect(out.commune).toEqual({ bfs: 6831, name: 'Moutier', rate: 230 });
    expect(out.unsupported).toEqual([]);
    expect(out.notSupported).toEqual([]);
    // Canton: 98,030 + 46,570 = 144,600. Costs 900 + 3,000 + 2,000 = 5,900, and the flat 4,100;
    // both spouses work 2,700; 3a 7,258; premiums 9,600, at most 6,800 + 2 x 1,020 = 8,840;
    // childcare 9,000: 106,802. Donations 1,500, children 2 x 5,700, married 3,700: 90,202, 90,200.
    // Federal: costs 900 + 3,000 + 3 % of 98,030 = 6,841, and 700 + 2,000; 3a 7,258; premiums
    // 3,700 + 2 x 700 = 5,100; childcare 9,000; both spouses work, half of 43,870, at most 14,100;
    // donations 1,500; children 2 x 6,800, married 2,800: 81,701.
    const icc = out.icc!;
    expect(icc.taxableIncome).toBe(9_020_000);
    expect(icc.taxableWealth).toBe(0);
    expect(out.ifd).toMatchObject({ taxableIncome: 8_170_100, scale: 'married' });
    // Moutier's 2.30 and the State's 2.85 multiply the same unit tax; the Catholic church tax is
    // 9.04 % of the State's (ju-2026-communal-rates).
    expect(Math.abs(icc.communalIncome - (icc.cantonalIncome * 2.3) / 2.85)).toBeLessThanOrEqual(5);
    expect(Math.abs(icc.church! - icc.cantonalIncome * 0.0904)).toBeLessThanOrEqual(5);
    expect(icc.total).toBe(icc.cantonalIncome + icc.communalIncome + icc.church!);
    expect(out.total).toBe(icc.total + out.ifd!.tax);
    const text = texts(res);
    expect(text).toMatch(
      /canton of Jura, commune Moutier \(BFS 6831; quotité 2\.30, the State’s 2\.85\)/,
    );
    expect(text).toMatch(/impôts d’Etat et communal/);
    expect(text).not.toMatch(/not published yet|undefined|NaN/);
  });

  it('shows the estimate in the dashboard in the user’s language', async () => {
    await frossard();
    for (const [lang, name, label] of [
      ['en', 'Jura', /cantonal and communal/i],
      ['fr', 'Jura', /^Impôts d’Etat et communal$/],
      ['de', 'Jura', /^Kantons- und Gemeindesteuern \(impôts d’Etat et communal\)$/],
      ['it', 'Giura', /\(impôts d’Etat et communal\)$/],
    ] as const) {
      const s = await state(lang);
      expect(s.canton).toMatchObject({ code: 'JU', name });
      const est = s.estimate;
      if (!est?.computed) throw new Error(`${lang}: no estimate`);
      expect(est.total).toBeGreaterThan(0);
      expect(est.rows[0]?.label, lang).toMatch(label);
      expect(est.parts.map((r) => r.id)).toEqual([
        'cantonalIncome',
        'communalIncome',
        'cantonalWealth',
        'communalWealth',
        'church',
      ]);
    }
  });

  it('gives the values to type, code by code, flagged provisional', async () => {
    await frossard();
    const list = await call('get_form_values');
    const out = list.structuredContent as { sections: { page: string }[]; provisional: boolean };
    // No account and no wealth: nothing on page 4.
    expect(out.sections.map((s) => s.page)).toEqual(['P2', 'P3']);
    expect(out.provisional).toBe(true);
    expect(texts(list)).toMatch(/JuraTax Online/);
    expect(texts(list)).toMatch(/2026 return and JuraTax 2026 are not published yet/);
    const income = texts(await call('get_form_values', { section: 'P2' }));
    expect(income).toMatch(/^- 100 Salaire net .*: 98030\./m);
    expect(income).toMatch(/^- 100C Salaire net .*: 46570\./m);
    const deductions = texts(await call('get_form_values', { section: 'P3' }));
    for (const line of [
      /^- 500 Frais d’obtention .*: 5900\./m,
      /^- 500C Frais d’obtention .*: 4100\./m,
      /^- 5250 Primes .*: 9600\./m,
      /^- 525 Total déductible .*: 8840\./m,
      /^- 555 Frais de garde .*: 9000\./m,
      /^- 690 Revenu imposable .*: 90200\./m,
    ]) {
      expect(deductions).toMatch(line);
    }
    expect((await state('fr')).copyPanel.unplaced).toEqual([]);
    // The PDF check is Geneva's only: said plainly, in this canton's words.
    const pdf = texts(await call('reconcile_official_pdf'));
    expect(pdf).toMatch(/reads Geneva declarations only/);
    expect(pdf).toMatch(/JuraTax/);
    expect(pdf).not.toMatch(/GeTax/);
  });

  it('runs the final check, every tax computed, each document with its link', async () => {
    await frossard();
    const res = await call('final_check');
    const out = res.structuredContent as FinalCheckState;
    expect(out.fix.some((i) => i.kind === 'not_computed')).toBe(false);
    expect(texts(res)).not.toMatch(/GeTax|FriTax|VaudTax|undefined|NaN/);
    expect(out.know.some((i) => i.kind === 'limit' && i.code === '520')).toBe(true);
    expect(out.know.some((i) => i.kind === 'limit' && i.code === '525')).toBe(true);
    expect(out.know.some((i) => i.kind === 'form_provisional')).toBe(true);
    for (const i of [...out.fix, ...out.know]) {
      for (const src of i.sources) {
        if (src.id.startsWith('ju-')) expect(src.url, src.id).toMatch(/^https:\/\//);
      }
    }
  });

  it('plans 3a, a buy-in and the 3a catch-up on Jura’s tax', async () => {
    await rebetez();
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
    expect(out.pillar3a.assumptions).toContain('ju_preview');
    expect(out.pillar3a.sources.join(' ')).toMatch(/ju-2026-/);
    expect(out.lppBuyIn.problem).toBeUndefined();
    expect(out.lppBuyIn.saving?.cantonalCentimes).toBeGreaterThan(0);
    expect(out.lppBuyIn.saving?.federalCentimes).toBeGreaterThan(0);
    const text = texts(res);
    expect(text).toMatch(/room left CHF 4,258/);
    expect(text).not.toMatch(/No saving shown|undefined|NaN/);
  });

  it('asks Jura’s own questions only where they apply', async () => {
    await answer([
      ['canton', 'JU'],
      ['civil_status', 'married'],
      ['children', 1],
      ['children_custody', 'with_household'],
    ]);
    expect(ws.next()?.id).toBe('child_age:child1');
    await answer([
      ['child_age:child1', 20],
      ['childcare', 'none'],
      ['commune', 'Porrentruy'],
      ['moved', 'no'],
      ['church:p1', 'reformed'],
      ['church:p2', 'none'],
    ]);
    expect(ws.ledger.get('profile.commune')?.value).toBe('6800');
    expect(ws.snapshot().answers.get('ju.child_age|child1')).toBe('young');
    // A move within the canton: the commune of 31 December taxes the whole year.
    await answer([['moved', 'within_ju']]);
    const status = await call('get_status');
    expect((status.structuredContent as { notSupported: string[] }).notSupported).toEqual([]);
  });
});
