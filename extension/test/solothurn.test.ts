// A Solothurn return end to end through the extension (docs/design/cantons.md, "As built:
// Solothurn"): the questions, the documents, the estimate, the values to type, the final check and
// the plans of tax year 2026. Synthetic households on a temporary vault, never the real one: the
// Muster family in the town of Solothurn and Nora Beispiel, single, in Olten.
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
    Buffer.from(`%PDF-1.7 synthetic Solothurn document ${n}`),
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
 * The Muster family of the town of Solothurn: two salaries, he Catholic, she Reformed, two children
 * (15 and 9, both Catholic) living with them, after-school care for the younger, their premiums,
 * savings, donations.
 */
async function muster() {
  await answer([
    ['canton', 'SO'],
    ['civil_status', 'married'],
    ['children', 2],
    ['children_custody', 'with_household'],
    ['child_age:child1', 15],
    ['child_age:child2', 9],
    ['childcare', 'creche_or_daycare'],
    ['child_care:child2', 9_000],
    ['commune', 'Solothurn'],
    ['moved', 'no'],
    ['church:p1', 'catholic'],
    ['church:p2', 'reformed'],
    ['child_church:child1', 'catholic'],
    ['child_church:child2', 'catholic'],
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
    ['bank.balance', "300'000.00"],
    ['bank.interest_gross', "1'000.00"],
  ]);
  await confirmed('childcare_invoice', 'household', [['childcare.costs', "9'000.00"]]);
  await confirmed('donation_receipt', 'household', [['donation.amount', "1'500.00"]]);
}

/** Nora Beispiel, single, in Olten, in no church: one salary, 3a, premiums. */
async function beispiel() {
  await answer([
    ['canton', 'SO'],
    ['civil_status', 'single'],
    ['children', 0],
    ['commune', 'Olten'],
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
    cantonal: number;
    communal: number;
    church: number | null;
    personal: number;
    divisor: number;
    taxableIncome: number;
    taxableWealth: number;
  } | null;
  ifd: { tax: number; taxableIncome: number; scale: string } | null;
  unverifiedRules: string[];
  unsupported: string[];
  notSupported: string[];
}

describe('a Solothurn return, tax year 2026', () => {
  it('asks Solothurn’s questions, then computes the tax with the Steuerfüsse', async () => {
    await muster();
    const status = await call('get_status');
    expect(status.structuredContent).toMatchObject({ canton: 'SO' });
    expect(texts(status)).toMatch(/tax year 2026, Solothurn/);
    expect(ws.snapshot().slots.filter((s) => s.value === undefined)).toEqual([]);

    const res = await call('compute_tax');
    const out = res.structuredContent as TaxOut;
    expect(out).toMatchObject({ computed: true, canton: 'SO' });
    // The town of Solothurn 112 %, the canton 104 %: both multiply the same whole state tax, each to
    // 5 centimes.
    expect(out.commune).toEqual({ bfs: 2601, name: 'Solothurn', rate: 112 });
    expect(out.unsupported).toEqual([]);
    expect(out.notSupported).toEqual([]);
    const icc = out.icc!;
    const simple = icc.simpleIncome + icc.simpleWealth;
    expect(icc.simpleWealth).toBeGreaterThan(0);
    expect(Math.abs(icc.cantonal - simple * 1.04)).toBeLessThanOrEqual(3);
    expect(Math.abs(icc.communal - simple * 1.12)).toBeLessThanOrEqual(3);
    // The church tax: a third each for him, her and the children (StG § 249 Abs. 3), so two thirds at
    // the Catholic parish's 21 % and one at the Reformed one's 16 %.
    expect(Math.abs(icc.church! - (simple * (2 * 0.21 + 0.16)) / 3)).toBeLessThanOrEqual(3);
    expect(icc.divisor).toBe(1.9);
    // The personal tax of each spouse: the canton and the commune 50, his parish 20, hers 10.
    expect(icc.personal).toBe(13_000);
    expect(icc.total).toBe(icc.cantonal + icc.communal + icc.church! + icc.personal);
    // Net salaries 133,000 and interest 1,000; travel 900 and the bike’s 700, meals 200 x 15 = 3,000, other costs 3 % of
    // 88,000 = 2,640 and the least amount 2,000; 3a 7,000; both spouses earn 1,000; care 9,000;
    // premiums 5,200 + 2 x 700; donations 1,500; two children 18,600.
    expect(icc.taxableIncome).toBe(
      (134_000 -
        900 -
        700 -
        3_000 -
        2_640 -
        2_000 -
        7_000 -
        1_000 -
        9_000 -
        6_600 -
        1_500 -
        18_600) *
        100,
    );
    expect(out.ifd!.scale).toBe('married');
    expect(out.total).toBe(icc.total + out.ifd!.tax);
    const text = texts(res);
    expect(text).toMatch(/canton of Solothurn, commune Solothurn/);
    // The federal calculator's multipliers are said to be such.
    expect(text).toMatch(/come from the federal tax administration’s calculator/);
    // The keys of the lines are never shown as if they were numbers of the form.
    expect(text).not.toMatch(/; lohn |: lohn |undefined|NaN/);
    expect(text).toMatch(/Total:/);
  });

  it('follows the 2026 tariff for a single employee, by hand', async () => {
    await beispiel();
    const res = await call('compute_tax', { detail: true });
    const out = res.structuredContent as TaxOut;
    // Net salary 75,000; 3a 3,000; travel 900, meals 180 x 15 = 2,700, other costs 3 % = 2,250;
    // premiums 2,600 (the most): 63,550.
    expect(out.icc!.taxableIncome).toBe(6_355_000);
    // StVO 20 § 1bis: 184.50 + 205 + 201.50 + 168 + 279 + 1,073.50 + 1,550 up to 55,700, then
    // 10.5 % of 7,850 = 824.25: 4,485.75.
    expect(out.icc!.simpleIncome).toBe(448_575);
    expect(out.icc!.cantonal).toBe(466_520); // x 104 %
    expect(out.icc!.communal).toBe(484_460); // x 108 %
    expect(out.icc!.church).toBeNull();
    expect(out.icc!.personal).toBe(8_000);
    expect(texts(res)).not.toMatch(/undefined|NaN/);
  });

  it('shows the estimate in the dashboard in the user’s language', async () => {
    await muster();
    for (const [lang, label] of [
      ['en', /cantonal, communal and church/i],
      ['fr', /cantonal, communal et ecclésiastique/i],
      ['de', /Staats-, Gemeinde- und Kirchensteuern/],
      ['it', /^Imposte cantonale, comunale e di culto/],
    ] as const) {
      const s = await state(lang);
      expect(s.canton).toMatchObject({ code: 'SO' });
      const est = s.estimate as (DashboardState['estimate'] & { canton?: string }) | undefined;
      if (!est?.computed) throw new Error(`${lang}: no estimate`);
      expect(est.canton).toBe('SO');
      expect(est.total).toBeGreaterThan(0);
      expect(est.rows[0]?.label, lang).toMatch(label);
      expect(est.parts.map((p) => p.id)).toEqual(['cantonal', 'communal', 'church', 'personal']);
      // Only the law's terms: no key of ours beside them.
      expect(est.items.every((i) => i.code === '')).toBe(true);
    }
    expect((await state('fr')).canton).toMatchObject({ name: 'Soleure' });
  });

  it('gives the values to type in the law’s terms, without a number, flagged provisional', async () => {
    await muster();
    const list = await call('get_form_values');
    const out = list.structuredContent as { sections: { page: string }[]; provisional: boolean };
    expect(out.sections.map((s) => s.page)).toEqual(['EK', 'AB', 'SO', 'VM']);
    expect(out.provisional).toBe(true);
    expect(texts(list)).toMatch(/eTax Solothurn/);
    expect(texts(list)).toMatch(/a ref is only for mark_entered/);
    const income = texts(await call('get_form_values', { section: 'EK' }));
    expect(income).toMatch(/^- Unselbständige Erwerbstätigkeit .*Person 1.*: 88000/m);
    expect(income).toMatch(/^- Unselbständige Erwerbstätigkeit .*Person 2.*: 45000/m);
    const deductions = texts(await call('get_form_values', { section: 'AB' }));
    expect(deductions).toMatch(/Drittbetreuung von Kindern .*: 9000/);
    expect(deductions).toMatch(/Versicherungsprämien .*: 6600/);
    // The reference ticks the line, the only thing it is for.
    const ticked = await call('mark_entered', { refs: ['saeule3a'], section: 'AB', entered: true });
    expect(ticked.isError, texts(ticked)).toBeFalsy();
    const panel = (await state('fr')).copyPanel;
    expect(panel.unplaced).toEqual([]);
    expect(panel.total).toBeGreaterThanOrEqual(10);
    // The PDF check is Geneva's only: said plainly.
    const pdf = await call('reconcile_official_pdf');
    expect(texts(pdf)).toMatch(/reads Geneva declarations only/);
    expect(texts(pdf)).toMatch(/eTax Solothurn/);
  });

  it('runs the final check, every tax computed, with Solothurn’s terms', async () => {
    await muster();
    const res = await call('final_check');
    const out = res.structuredContent as FinalCheckState;
    expect(out.fix.some((i) => i.kind === 'not_computed')).toBe(false);
    expect(texts(res)).not.toMatch(/GeTax|VaudTax|FriTax|ZHprivateTax|TaxMe|VSTax|undefined|NaN/);
    const limits = out.know.filter((i) => i.kind === 'limit');
    expect(limits.map((i) => i.title).join('\n')).toMatch(/^Insurance premiums/m);
    expect(limits.every((i) => i.code === undefined)).toBe(true);
    expect(out.know.some((i) => i.kind === 'form_provisional')).toBe(true);
    for (const i of [...out.fix, ...out.know])
      for (const src of i.sources)
        if (src.id.startsWith('so-')) expect(src.url, src.id).toMatch(/^https:\/\//);
  });

  it('says when the return is due only as the canton does: 30 days once it is asked for', async () => {
    await answer([['canton', 'SO']]);
    const due = (await state('en')).filingDeadline;
    expect(due).toMatch(/As a rule you have 30 days to file your 2026 return/);
    expect(due).toMatch(/in writing and with your reason \(Fristerstreckung\)/);
    expect((await state('de')).filingDeadline).toMatch(/In der Regel hast du 30 Tage Zeit/);
    expect((await state('fr')).filingDeadline).toMatch(/vous avez 30 jours/);
    expect((await state('it')).filingDeadline).toMatch(/hai 30 giorni/);
  });

  it('plans 3a, a buy-in and the 3a catch-up on the 2026 tax', async () => {
    await beispiel();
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
    expect(out.pillar3a.assumptions).toContain('so_preview');
    expect(out.pillar3a.sources.join(' ')).toMatch(/so-/);
    expect(out.lppBuyIn.problem).toBeUndefined();
    // 10,000 less, at 10 or 10.5 %, x 212 % (the canton 104 and Olten 108): 2,120 to 2,226.
    expect(out.lppBuyIn.saving!.cantonalCentimes).toBeGreaterThanOrEqual(211_990);
    expect(out.lppBuyIn.saving!.cantonalCentimes).toBeLessThanOrEqual(222_610);
    expect(out.lppBuyIn.saving?.federalCentimes).toBeGreaterThan(0);
    const text = texts(res);
    expect(text).toMatch(/room left CHF 4,258/);
    expect(text).not.toMatch(/No saving shown|undefined|NaN/);
    expect(text).toMatch(/The rules Solothurn’s documents don’t spell out/);
  });

  it('asks Solothurn’s own questions only where they apply', async () => {
    await answer([
      ['canton', 'SO'],
      ['civil_status', 'divorced'],
      ['children', 1],
      ['children_custody', 'shared'],
    ]);
    const ids = () => [...ws.snapshot().slots, ...ws.snapshot().waiting].map((s) => s.id);
    await answer([['child_support', 'none_unsure']]);
    // Who bears most of the upkeep decides the divisor (StG § 44 Abs. 2 Bst. b).
    expect(ids()).toContain('main_upkeep');
    await answer([
      ['child_age:child1', 17],
      ['childcare', 'none'],
      ['commune', 'Grenchen'],
      ['moved', 'no'],
    ]);
    expect(ws.ledger.get('profile.commune')?.value).toBe('2546');
    expect(ws.snapshot().answers.get('so.child_age|child1')).toBe('under18');
    // 17: the children's third of the church tax ends at 16.
    expect(ids().filter((id) => /child_church|widowed/.test(id))).toEqual([]);
    // A move between communes of the canton changes nothing: the one of 31 December taxes the year.
    await answer([['moved', 'within_so']]);
    const status = await call('get_status');
    expect((status.structuredContent as { notSupported: string[] }).notSupported).toEqual([]);
  });
});
