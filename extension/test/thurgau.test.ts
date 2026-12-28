// A Thurgau return end to end through the extension (docs/design/cantons.md, "As built: Thurgau"):
// the questions, the documents, the estimate, the values to type, the final check and the plans of
// tax year 2026. Synthetic households on a temporary vault, never the real one: the Muster family
// in Kreuzlingen and Nora Beispiel, single, in Frauenfeld.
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
    Buffer.from(`%PDF-1.7 synthetic Thurgau document ${n}`),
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
 * The Muster family of Kreuzlingen: two salaries, two children (16, an apprentice, and 9) living
 * with them, after-school care for the younger, their premiums, savings, donations.
 */
async function muster() {
  await answer([
    ['canton', 'TG'],
    ['civil_status', 'married'],
    ['children', 2],
    ['children_custody', 'with_household'],
    ['child_age:child1', 16],
    ['child_band:child1', 'minor_training'],
    ['child_age:child2', 9],
    ['childcare', 'creche_or_daycare'],
    ['child_care:child2', 9_000],
    ['commune', 'Kreuzlingen'],
    ['moved', 'no'],
    ['church:p1', 'reformed'],
    ['church:p2', 'catholic'],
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
    ['bank.balance', "480'000.00"],
    ['bank.interest_gross', "1'000.00"],
  ]);
  await confirmed('childcare_invoice', 'household', [['childcare.costs', "9'000.00"]]);
  await confirmed('donation_receipt', 'household', [['donation.amount', "1'500.00"]]);
}

/** Nora Beispiel, single, in Frauenfeld, in no church: one salary, 3a, premiums. */
async function nora() {
  await answer([
    ['canton', 'TG'],
    ['civil_status', 'single'],
    ['children', 0],
    ['commune', 'Frauenfeld'],
    ['moved', 'no'],
    ['church:p1', 'none'],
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
    simpleIncome: number;
    simpleWealth: number;
    cantonalIncome: number;
    communalIncome: number;
    cantonalWealth: number;
    communalWealth: number;
    church: number | null;
    childCredit: number | null;
    taxableIncome: number;
    taxableWealth: number;
    splitting: boolean;
  } | null;
  ifd: { tax: number; taxableIncome: number; scale: string } | null;
  unverifiedRules: string[];
  unsupported: string[];
  notSupported: string[];
}

describe('a Thurgau return, tax year 2026', () => {
  it('asks Thurgau’s questions, then computes the tax with each multiplier', async () => {
    await muster();
    const status = await call('get_status');
    expect(status.structuredContent).toMatchObject({ canton: 'TG' });
    expect(texts(status)).toMatch(/tax year 2026, Thurgau/);
    expect(ws.snapshot().slots.filter((s) => s.value === undefined)).toEqual([]);

    const res = await call('compute_tax');
    const out = res.structuredContent as TaxOut;
    expect(out).toMatchObject({ computed: true, canton: 'TG' });
    expect(out.unsupported).toEqual([]);
    expect(out.notSupported).toEqual([]);
    expect(out.commune).toEqual({ bfs: 4671, name: 'Kreuzlingen', rate: 13_600 });
    // By hand: 134,000 less 900 and 700 (travel), 3,000 (200 lunches), 2,640 and 2,000 (other
    // costs, 3 % and at least 2,000), 7,000 (3a), 9,000 (premiums, the most for spouses with two
    // children), 6,750 (75 % of the childcare), 1,500 (donations), 8,500 and 7,400 (the children).
    expect(out.icc).toMatchObject({
      taxableIncome: 8_461_000,
      // The annex of the tax law at 84,600, spouses: 3,272.00 (tg-2026-tariff-einfache-steuer).
      simpleIncome: 327_200,
      splitting: true,
      // 480,000 less 200,000 for the couple and 100,000 a child, at 1.1 per mille.
      taxableWealth: 8_000_000,
      simpleWealth: 8_800,
      cantonalIncome: 356_650, // x 109 %
      communalIncome: 444_990, // x 136 %
      cantonalWealth: 9_590,
      communalWealth: 11_970,
      // One Evangelical, one Catholic: half of the simple tax each (StV § 56), x 16 % and 15 %.
      church: 26_880 + 25_200,
      // CHF 100 a minor child (StG § 188a).
      childCredit: -20_000,
      total: 356_650 + 444_990 + 9_590 + 11_970 + 52_080 - 20_000,
    });
    expect(out.ifd!.scale).toBe('married');
    expect(out.total).toBe(out.icc!.total + out.ifd!.tax);
    const text = texts(res);
    expect(text).toMatch(/canton of Thurgau, commune Kreuzlingen/);
    expect(text).toMatch(/church tax \(Kirchensteuer\) CHF 520\.80/);
    expect(text).not.toMatch(/undefined|NaN/);
    // What isn't final yet is named once, without every sum that rests on it.
    const open = /Not final: .*/.exec(text)?.[0] ?? '';
    expect(open).toMatch(/Income from accounts and securities/);
    expect(open).not.toMatch(/Total|Simple tax|Steuerfuss/);
  });

  it('follows the canton’s printed table for a single employee in no church', async () => {
    await nora();
    const out = (await call('compute_tax')).structuredContent as TaxOut;
    // Net salary 75,000; 3a 3,000; travel 900, 180 lunches 2,700, other costs 3 % = 2,250;
    // premiums 3,500 (the most for one person): 62,650, taxed on whole hundreds.
    expect(out.icc!.taxableIncome).toBe(6_265_000);
    // The annex of the tax law at 62,600 for a person alone: 3,057.00.
    expect(out.icc!.simpleIncome).toBe(305_700);
    expect(out.icc!.cantonalIncome).toBe(333_215); // x 109 %, to 5 centimes
    expect(out.icc!.communalIncome).toBe(434_095); // Frauenfeld with its schools, x 142 %
    expect(out.icc!.church).toBeNull();
    expect(out.icc!.childCredit).toBeNull();
  });

  it('shows the estimate in the dashboard in the user’s language, without this program’s names', async () => {
    await muster();
    for (const [lang, name, label] of [
      ['en', 'Thurgau', /cantonal, communal and church/i],
      ['fr', 'Thurgovie', /cantonal, communal et ecclésiastique/],
      ['de', 'Thurgau', /Staats-, Gemeinde- und Kirchensteuer/],
      ['it', 'Turgovia', /cantonale, comunale e di culto/],
    ] as const) {
      const s = await state(lang);
      expect(s.canton).toMatchObject({ code: 'TG', name });
      const est = s.estimate as (DashboardState['estimate'] & { canton?: string }) | undefined;
      if (!est?.computed) throw new Error(`${lang}: no estimate`);
      expect(est.canton).toBe('TG');
      expect(est.total).toBeGreaterThan(0);
      expect(est.rows[0]?.label, lang).toMatch(label);
      expect(est.parts.map((p) => p.id)).toEqual([
        'cantonalIncome',
        'communalIncome',
        'cantonalWealth',
        'communalWealth',
        'church',
        'childCredit',
      ]);
      // The return's numbers aren't known, so no code is shown anywhere.
      expect(est.items.map((i) => i.code)).toEqual(est.items.map(() => ''));
      expect(s.copyPanel.unplaced).toEqual([]);
      const rows = s.copyPanel.sections.flatMap((x) => x.groups.flatMap((g) => g.rows));
      expect(rows.length).toBeGreaterThanOrEqual(15);
      expect(rows.filter((r) => r.code)).toEqual([]);
    }
  });

  it('gives the values to type by their German terms, and says there are no numbers', async () => {
    await muster();
    const list = await call('get_form_values');
    const out = list.structuredContent as { sections: { page: string }[]; provisional: boolean };
    expect(out.sections.map((s) => s.page)).toEqual(['E', 'A', 'V']);
    expect(out.provisional).toBe(true);
    expect(texts(list)).toMatch(/type them in eFisc/);
    expect(texts(list)).toMatch(/Never read it out as a number of the return/);
    expect(texts(list)).toMatch(/couldn’t get Thurgau’s 2026 return/);
    const deductions = texts(await call('get_form_values', { section: 'A' }));
    expect(deductions).toMatch(/Drittbetreuungskosten .*: 6750/);
    expect(deductions).toMatch(/Versicherungsprämien und Zinsen von Sparkapitalien .*: 9000/);
    expect(deductions).toMatch(/Kinder- und Ausbildungsabzug .*: 15900/);
    expect(deductions).toMatch(/Steuerbares Einkommen .*: 84610\. the form works this out/);
    // The PDF check is Geneva's only: said plainly.
    const pdf = await call('reconcile_official_pdf');
    expect(texts(pdf)).toMatch(/reads Geneva declarations only/);
    expect(texts(pdf)).toMatch(/eFisc/);
  });

  it('runs the final check, every tax computed, in Thurgau’s terms and without codes', async () => {
    await muster();
    const res = await call('final_check');
    const out = res.structuredContent as FinalCheckState;
    expect(out.fix.some((i) => i.kind === 'not_computed')).toBe(false);
    expect(texts(res)).not.toMatch(
      /GeTax|VaudTax|FriTax|ZHprivateTax|TaxMe|E-Tax|Clic&Tax|undefined|NaN|saeule3a-p|versicherung /,
    );
    const items = [...out.fix, ...out.know];
    expect(items.filter((i) => i.code)).toEqual([]);
    const cap = out.know.find((i) => i.kind === 'limit' && /Versicherungsprämien/.test(i.title));
    expect(cap?.title).toMatch(/^Insurance premiums and savings interest/);
    expect(out.know.some((i) => i.kind === 'form_provisional')).toBe(true);
    for (const i of items)
      for (const src of i.sources)
        if (src.id.startsWith('tg-')) expect(src.url, src.id).toMatch(/^https:\/\//);
  });

  it('says when the return is due and how to have more time', async () => {
    await answer([['canton', 'TG']]);
    expect((await state('en')).filingDeadline).toMatch(
      /due by 30 April 2027.*Gemeindesteueramt.*Fristerstreckung.*first request is free/,
    );
    expect((await state('de')).filingDeadline).toMatch(/30\. April 2027.*Gemeindesteueramt/);
  });

  it('plans 3a, a buy-in and the 3a catch-up on the 2026 tax', async () => {
    await nora();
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
    };
    expect(out.pillar3a.roomCentimes).toBe(725_800 - 300_000);
    expect(out.pillar3a.saving?.totalCentimes).toBeGreaterThan(0);
    expect(out.pillar3a.assumptions).toContain('tg_preview');
    expect(out.pillar3a.sources.join(' ')).toMatch(/tg-/);
    expect(out.lppBuyIn.problem).toBeUndefined();
    expect(out.lppBuyIn.saving?.cantonalCentimes).toBeGreaterThan(0);
    expect(out.lppBuyIn.saving?.federalCentimes).toBeGreaterThan(0);
    const text = texts(res);
    expect(text).toMatch(/room left CHF 4,258/);
    expect(text).toMatch(/3a catch-up \(Einkauf in die Säule 3a/);
    expect(text).not.toMatch(/No saving shown|undefined|NaN/);
    expect(text).toMatch(/The rules Thurgau’s documents don’t spell out/);
  });

  it('asks Thurgau’s own questions only where they apply', async () => {
    await answer([
      ['canton', 'TG'],
      ['civil_status', 'divorced'],
      ['children', 1],
      ['children_custody', 'shared'],
    ]);
    const open = () =>
      ws
        .snapshot()
        .slots.filter((s) => s.value === undefined)
        .map((s) => s.id);
    // Shared custody without child support: which parent has the child more, and their income.
    await answer([['child_support', 'none_i_earn_more']]);
    expect(open()).toContain('shared_children');
    await answer([
      ['shared_children', 'apart_less'],
      ['child_age:child1', 6],
      ['childcare', 'none'],
      ['commune', 'Amriswil'],
      ['moved', 'from_other_canton'],
      ['church:p1', 'none'],
    ]);
    expect(ws.ledger.get('profile.commune')?.value).toBe('4461');
    expect(ws.snapshot().answers.get('tg.child_band|child1')).toBe('under16');
    // The AHV deduction is only for people with a pension or benefits.
    expect(open()).not.toContain('old_age:p1');
    await answer([['income_sources:p1', ['pension']]]);
    expect(open()).toContain('old_age:p1');
    // A move from another canton: Thurgau taxes the whole year, so nothing is left out.
    const status = await call('get_status');
    expect((status.structuredContent as { notSupported: string[] }).notSupported).toEqual([]);
  });
});
