// Made-up people taxed at source, in each canton whose law on it Taxpresso has, for the tests that go
// through the MCP tools and the dashboard API (source-tax-cantons.test.ts, source-tax-open.test.ts).
import path from 'node:path';
import { Client } from '@modelcontextprotocol/client';
import { InMemoryTransport } from '@modelcontextprotocol/server';
import type { SourceTaxCanton } from '@taxpresso/rules-ch';
import { expect } from 'vitest';
import { createApi, type DashboardState } from '../src/api.js';
import { type ApiRequest, Dashboard } from '../src/dashboard.js';
import { createTaxpressoServer } from '../src/server.js';
import { makeUiDir, makeWorkspace } from './helpers.js';

export interface Place {
  /** The commune, as the questionnaire takes it. */
  commune: string;
  /** The church question's answers: who pays church tax, and who doesn't; none where it isn't asked. */
  church?: { yes: unknown; no: unknown };
  /** The canton's engine computes no church tax for that member: the comparison must say so. */
  churchLeftOut?: true;
  /** What the card says about each limit, in English. */
  otherIncome: RegExp;
  wealth: RegExp;
}

export const PLACES: Record<SourceTaxCanton, Place> = {
  TI: {
    commune: 'Bellinzona',
    otherIncome: /of more than CHF 3,000 in the year/,
    wealth: /^Wealth of more than CHF 200,000 on 31 December\. .*before or after debts/,
  },
  FR: {
    commune: 'Fribourg',
    church: { yes: 'catholic', no: 'none' },
    otherIncome: /Fribourg publishes no amount from which it counts/,
    wealth: /^Taxable wealth on 31 December\. Fribourg publishes no amount/,
  },
  JU: {
    commune: 'Delémont',
    church: { yes: 'catholic', no: 'none' },
    otherIncome: /Jura publishes no amount from which it counts/,
    wealth: /^Taxable wealth on 31 December\. Jura publishes no amount/,
  },
  ZG: {
    commune: 'Zug',
    church: { yes: 'catholic', no: 'none' },
    otherIncome: /of CHF 2,000 or more in the year/,
    wealth: /^Taxable wealth of CHF 100,000 or more on 31 December\. That is what is left after/,
  },
  SG: {
    commune: 'St. Gallen',
    church: { yes: 'catholic', no: 'none' },
    otherIncome: /St\. Gallen publishes no amount from which it counts/,
    wealth: /^Taxable wealth on 31 December\. St\. Gallen publishes no amount/,
  },
  LU: {
    commune: 'Luzern',
    church: { yes: 'catholic', no: 'none' },
    otherIncome: /of CHF 2,000 or more in the year/,
    wealth:
      /^Taxable wealth of CHF 62,500 or more on 31 December \(CHF 125,000 or more for a couple\)/,
  },
  AG: {
    commune: 'Aarau',
    church: { yes: 'catholic', no: 'none' },
    otherIncome: /of any amount/,
    wealth:
      /^Net wealth .* of more than CHF 130,000 on 31 December \(more than CHF 260,000 for a couple\)/,
  },
  BL: {
    commune: 'Liestal',
    church: { yes: 'catholic', no: 'none' },
    otherIncome: /of any amount.*Interest and dividends count above CHF 1,700 in the year/,
    wealth:
      /^Net wealth .* of more than CHF 90,000 on 31 December \(more than CHF 180,000 for a couple or a single parent\)/,
  },
  BS: {
    commune: 'Basel',
    church: { yes: true, no: false },
    churchLeftOut: true,
    otherIncome: /of any amount.*Interest and dividends under CHF 500 a year don’t count/,
    wealth:
      /^Net wealth .* of more than CHF 75,000 on 31 December \(more than CHF 150,000 for a couple or a single parent\)\. .*Each minor child adds CHF 15,000/,
  },
  BE: {
    commune: 'Thun',
    church: { yes: 'catholic', no: 'none' },
    otherIncome: /of CHF 3,000 or more in the year.*A property abroad counts too/,
    wealth: /^Taxable wealth of CHF 150,000 or more on 31 December$/,
  },
  ZH: {
    commune: 'Winterthur',
    church: { yes: 'reformed', no: 'none' },
    otherIncome: /of CHF 3,000 or more in the year.*Verrechnungssteuer/,
    wealth:
      /^Taxable wealth of CHF 80,000 or more on 31 December \(CHF 160,000 or more for a couple\)/,
  },
  NE: {
    commune: 'Neuchâtel',
    otherIncome: /of any amount.*owning a property makes it compulsory too/,
    wealth:
      /^Wealth of more than CHF 50,000 on 31 December \(more than CHF 100,000 for a couple\)\. .*movable wealth/,
  },
  TG: {
    commune: 'Frauenfeld',
    church: { yes: 'catholic', no: 'none' },
    otherIncome: /Thurgau publishes no amount from which it counts/,
    wealth: /^Taxable wealth on 31 December\. Thurgau publishes no amount/,
  },
  VS: {
    commune: 'Sierre',
    otherIncome: /of more than CHF 1,000 in the year/,
    wealth:
      /^Taxable wealth of more than CHF 60,000 on 31 December \(more than CHF 120,000 for a couple\)/,
  },
  SO: {
    commune: 'Olten',
    church: { yes: 'catholic', no: 'none' },
    otherIncome: /Solothurn publishes no amount from which it counts/,
    wealth: /^Taxable wealth on 31 December\. Solothurn publishes no amount/,
  },
  VD: {
    commune: 'Lausanne',
    otherIncome: /not taxed at source in the year, of any amount/,
    wealth:
      /^Taxable wealth of CHF 60,000 or more on 31 December \(CHF 120,000 or more for a couple\)\. Debts/,
  },
};
export async function connect({ today }: { today?: () => string } = {}) {
  const uiDir = await makeUiDir();
  const ws = await makeWorkspace(uiDir, today);
  const api = createApi(ws);
  const dashboard = new Dashboard({ dir: path.join(uiDir, 'dashboard'), api });
  const server = createTaxpressoServer({ workspace: ws, dashboard });
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  await server.connect(serverSide);
  const client = new Client({ name: 'test', version: '0' });
  await client.connect(clientSide);
  const call = async (name: string, args: Record<string, unknown> = {}) => {
    const res = await client.callTool({ name, arguments: args });
    return {
      text: (res.content as { text?: string }[]).map((c) => c.text ?? '').join('\n'),
      structured: res.structuredContent as Record<string, unknown>,
      error: res.isError,
    };
  };
  const state = async (lang = 'en'): Promise<DashboardState> => {
    const req: ApiRequest = {
      method: 'GET',
      path: '/state',
      query: new URLSearchParams(`lang=${lang}`),
      headers: {},
      body: Buffer.from('{}'),
      csrf: 'csrf-token',
    };
    return (await api(req)).body as DashboardState;
  };
  const fact = async (key: string, value: unknown, person?: 'p1' | 'p2') => {
    const saved = await call('set_fact', { key, value, ...(person ? { person } : {}) });
    expect(saved.error, `${key}: ${saved.text}`).toBeFalsy();
  };
  /** Answers what Taxpresso asks, in its order; fails on a question the household has no answer to. */
  const answer = async (answers: Record<string, unknown>): Promise<string[]> => {
    const asked: string[] = [];
    for (let i = 0; i < 80; i++) {
      const next = await call('next_questions');
      const q = (next.structured.questions as { id: string }[])[0];
      if (!q) return asked;
      expect(answers, `asked ${q.id} after ${asked.join(' ')}`).toHaveProperty([q.id]);
      asked.push(q.id);
      const saved = await call('answer_question', { id: q.id, value: answers[q.id] });
      expect(saved.error, `${q.id}: ${saved.text}`).toBeFalsy();
    }
    throw new Error('The questions never end');
  };
  return { ws, call, state, fact, answer, close: () => client.close() };
}

/** What every household answers besides its people. */
export const REST = {
  moved: 'no',
  banks: 0,
  crypto: false,
  payments: [],
  special: [],
  // Asked in some cantons only.
  own_household: true,
  contents_high: false,
  savings_interest: 0,
  rent: 0,
  education: false,
  cohabiting: false,
  health_subsidy: 0,
  life_insurance: 0,
  status_change: 'no',
  living: 'alone',
  own_childcare: false,
};

/** A salaried person with a B permit; `p` is p1 or p2. */
export const person = (p: 'p1' | 'p2', church: unknown) => ({
  ...(church === undefined ? {} : { [`church:${p}`]: church }),
  [`income_sources:${p}`]: ['salary'],
  [`employers:${p}`]: 1,
  [`residence:${p}`]: 'permit_other',
  [`tou:${p}`]: 'no',
  [`pillar3a:${p}`]: false,
  [`lpp_buyin:${p}`]: false,
  [`commute:${p}`]: 'walk',
  [`meal_days:${p}`]: 0,
  // Asked in some cantons only.
  [`reference_age:${p}`]: false,
  [`work_rate:${p}`]: 100,
  [`full_year:${p}`]: true,
  [`citizen_of:${p}`]: 'none',
});

export const ribeiro = (canton: SourceTaxCanton, church?: 'yes' | 'no') => ({
  canton,
  civil_status: 'single',
  children: 0,
  commune: PLACES[canton].commune,
  ...REST,
  ...person('p1', PLACES[canton].church?.[church ?? 'no']),
});

/** What some cantons ask per child: two children in primary school. */
const CHILDREN = Object.fromEntries(
  ['child1', 'child2'].flatMap((c) =>
    Object.entries({
      child_age: 9,
      child_away: 'no',
      child_lives_with_you: true,
      child_income: false,
      child_scholarships: 0,
      child_education: 0,
      child_church: 'none',
    }).map(([id, v]) => [`${id}:${c}`, v]),
  ),
);

export const dupont = (canton: SourceTaxCanton) => ({
  canton,
  civil_status: 'married',
  children: 2,
  children_custody: 'with_household',
  childcare: 'none',
  ...CHILDREN,
  commune: PLACES[canton].commune,
  ...REST,
  ...person('p1', PLACES[canton].church?.yes),
  ...person('p2', PLACES[canton].church?.no),
});
