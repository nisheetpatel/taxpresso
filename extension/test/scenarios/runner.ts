// Walks one made-up person (./people.ts) through the server's tools the way Claude does: the
// questions one by one from next_questions, their rough income with set_fact, their papers read and
// confirmed, then list_optimizations, compute_tax, get_status, get_form_values and final_check. The
// text of every result is kept: ./scenarios.test.ts checks them, and a person can read them.
//
// Always on a fresh temporary folder. Two ways in, the same walk:
// - in this process, on the sources (the default, no build needed);
// - TAXPRESSO_SCENARIOS_DIST=1: the built server (extension/dist, `pnpm build`), started over stdio
//   as Claude Desktop starts it, with the offline test's network guard loaded.
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { Client } from '@modelcontextprotocol/client';
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio';
import { InMemoryTransport } from '@modelcontextprotocol/server';
import { createApi } from '../../src/api.js';
import { readConfig } from '../../src/config.js';
import { Dashboard } from '../../src/dashboard.js';
import { createTaxpressoServer } from '../../src/server.js';
import { TaxYears } from '../../src/years.js';
import { SKIP, type Answer, type Person, type Value, type Vague } from './people.js';

const REPO = path.resolve(import.meta.dirname, '../../..');

/** The day the walks take place: autumn, before 31 December, when the plans matter. */
export const TODAY = '2026-11-16';

export interface Asked {
  id: string;
  /** What Claude reads: the whole question as next_questions words it. */
  text: string;
  options: string[];
  answer: unknown;
  /** What the tool said when the person's own words were refused. */
  refused?: string;
  /** What the tool said when the answer was saved. */
  reply: string;
}

export interface Walk {
  person: Person;
  asked: Asked[];
  /** get_status after the questions, before any income figure. */
  statusBefore: string;
  /** The replies to each rough figure and each paper. */
  saved: { what: string; reply: string; error: boolean }[];
  optimizations: string;
  tax: string;
  status: string;
  /** get_form_values: the list of sections, then each section. */
  form: string;
  formSections: string[];
  finalCheck: string;
  /** What the server says is not supported (get_status). */
  notSupported: string[];
  /** The next step's id, and Claude's instruction with it. */
  next: { id: string; text: string; claude: string };
  structured: {
    optimizations: Record<string, unknown>;
    tax: Record<string, unknown>;
    status: Record<string, unknown>;
  };
}

/** Answers for what a person's story leaves out: the usual, unremarkable ones. */
const USUAL: Record<string, Answer> = {
  moved: 'no',
  church: 'none',
  residence: 'swiss',
  taxed_at_source: false,
  // Never assessed ordinarily after tax at source before; asked only of someone taxed at source.
  tou: 'no',
  employers: 1,
  pillar3a: false,
  lpp_buyin: false,
  commute: 'public_transport',
  commute_transit_cost: 900,
  commute_transit_usable: 'yes',
  commute_transit_equivalent: 900,
  meal_days: 120,
  banks: 1,
  crypto: false,
  payments: [],
  special: [],
  childcare: 'none',
  children_custody: 'with_household',
  work_rate: 100,
  full_year: true,
  contents_high: false,
  savings_interest: 0,
  health_subsidy: 0,
  life_insurance: 0,
  citizen_of: 'none',
  child_income: false,
  child_minor: true,
  own_household: true,
  lives_with_other_parent: false,
  reference_age: false,
  pension_kind: 'ahv',
};

const isVague = (a: Answer): a is Vague => typeof a === 'object' && 'says' in a;
const isSkip = (a: Answer): a is typeof SKIP => a === SKIP;

function answerFor(person: Person, id: string): Answer {
  const base = id.split(':')[0]!;
  if (base === 'canton') return person.answers.canton ?? person.canton;
  const own = person.answers[id] ?? person.answers[base];
  if (own !== undefined) return own;
  const usual = USUAL[base];
  if (usual === undefined) {
    throw new Error(`${person.id} is asked "${id}", which their story doesn't answer (people.ts)`);
  }
  return usual;
}

type ToolResult = Awaited<ReturnType<Client['callTool']>>;

interface Session {
  call: (name: string, args?: Record<string, unknown>) => Promise<ToolResult>;
  /** The Taxpresso folder: temporary, and gone at the end. */
  vault: string;
  close: () => Promise<void>;
}

const words = (res: ToolResult) =>
  (res.content as { type: string; text?: string }[]).map((c) => c.text ?? '').join('\n');
const data = (res: ToolResult) => (res.structuredContent ?? {}) as Record<string, unknown>;

/** The built server over stdio, as Claude Desktop starts it, with a fixed day. */
async function overStdio(vault: string, today: string): Promise<Session> {
  const server = path.join(REPO, 'extension/dist/server/index.mjs');
  if (!existsSync(server)) throw new Error('No built server: run `pnpm build` first.');
  const guard = pathToFileURL(path.join(REPO, 'test/offline/net-guard.mjs')).href;
  const clock = `const D=Date,t=D.now(),at=D.parse('${today}T09:00:00Z');globalThis.Date=class extends D{constructor(...a){a.length?super(...a):super(at+D.now()-t)}static now(){return at+D.now()-t}};`;
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [
      '--import',
      guard,
      '--import',
      `data:text/javascript,${encodeURIComponent(clock)}`,
      server,
    ],
    env: {
      ...(process.env as Record<string, string>),
      TAXPRESSO_VAULT_PATH: vault,
      TAXPRESSO_UI_LANGUAGE: 'en',
      TAXPRESSO_NET_GUARD_LOG: path.join(path.dirname(vault), 'net-guard.log'),
    },
    stderr: 'inherit',
  });
  const client = new Client({ name: 'taxpresso-scenarios', version: '0' });
  await client.connect(transport);
  return {
    vault,
    call: (name, args = {}) => client.callTool({ name, arguments: args }),
    close: () => client.close(),
  };
}

/** The same server from the sources, in this process. */
async function inProcess(vault: string, today: string): Promise<Session> {
  const years = new TaxYears({
    ...readConfig({ TAXPRESSO_VAULT_PATH: vault }),
    today: () => today,
  });
  const dashboard = new Dashboard({ dir: path.dirname(vault), api: createApi(years) });
  const server = createTaxpressoServer({ years, dashboard });
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  await server.connect(serverSide);
  const client = new Client({ name: 'taxpresso-scenarios', version: '0' });
  await client.connect(clientSide);
  return {
    vault,
    call: (name, args = {}) => client.callTool({ name, arguments: args }),
    close: async () => {
      await client.close();
      await dashboard.stop();
    },
  };
}

interface QuestionShown {
  id: string;
  options?: { value: string }[];
}

export async function walk(person: Person, today = TODAY): Promise<Walk> {
  const root = await mkdtemp(path.join(os.tmpdir(), 'taxpresso-ws-'));
  const vault = path.join(root, 'Taxpresso');
  const session = await (process.env.TAXPRESSO_SCENARIOS_DIST === '1' ? overStdio : inProcess)(
    vault,
    today,
  );
  const { call } = session;
  try {
    if (person.year) await call('open_tax_year', { year: person.year });
    await call('get_status');

    // --- The questions, one at a time, until nothing is left (a skipped one comes back last).
    const asked: Asked[] = [];
    const skipped = new Set<string>();
    for (let guard = 0; guard < 120; guard++) {
      const res = await call('next_questions', { limit: 1 });
      const q = (data(res).questions as QuestionShown[] | undefined)?.[0];
      if (!q || skipped.has(q.id)) break;
      const planned = answerFor(person, q.id);
      const entry: Asked = {
        id: q.id,
        text: words(res),
        options: (q.options ?? []).map((o) => o.value),
        answer: planned,
        reply: '',
      };
      let value: Value;
      if (isSkip(planned)) {
        skipped.add(q.id);
        entry.reply = words(await call('skip_question', { id: q.id }));
        asked.push(entry);
        continue;
      }
      if (isVague(planned)) {
        const first = await call('answer_question', { id: q.id, value: planned.says });
        if (!first.isError) {
          entry.answer = planned.says;
          entry.reply = words(first);
          asked.push(entry);
          continue;
        }
        entry.refused = words(first);
        value = planned.means;
      } else {
        value = planned;
      }
      const saved = await call('answer_question', { id: q.id, value });
      if (saved.isError) throw new Error(`${person.id}, ${q.id}: ${words(saved)}`);
      entry.reply = words(saved);
      asked.push(entry);
    }
    const statusBefore = words(await call('get_status'));

    // --- What they earn, roughly, and the papers they have.
    const saved: Walk['saved'] = [];
    for (const r of person.rough ?? []) {
      const res = await call('set_fact', { ...r });
      saved.push({ what: `${r.key} ${r.value}`, reply: words(res), error: res.isError === true });
    }
    const year = person.year ?? 2026;
    for (const [i, paper] of (person.papers ?? []).entries()) {
      const name = `${paper.kind}-${i + 1}.pdf`;
      const folder = path.join(vault, String(year), 'documents');
      await mkdir(folder, { recursive: true });
      await writeFile(path.join(folder, name), `%PDF-1.7 made-up ${person.id} ${name}`);
      await call('ingest_vault');
      const listed = data(await call('list_documents')).documents as {
        id: string;
        filename: string;
      }[];
      const doc = listed.find((d) => d.filename.endsWith(name));
      if (!doc) throw new Error(`${person.id}: ${name} was not taken in`);
      const res = await call('propose_extraction', {
        id: doc.id,
        document: { kind: paper.kind, person: paper.person, taxYear: year },
        values: Object.entries(paper.values).map(([key, value]) => ({ key, value, page: 1 })),
      });
      saved.push({ what: name, reply: words(res), error: res.isError === true });
      if (Object.keys(paper.values).length) {
        await call('set_fact', { instance: doc.id, confirm: true });
      }
    }

    // --- What Claude then reads and tells them.
    const optimizations = await call('list_optimizations');
    const tax = await call('compute_tax');
    const status = await call('get_status');
    const form = await call('get_form_values');
    const formSections: string[] = [];
    for (const s of (data(form).sections as { page: string }[] | undefined) ?? []) {
      formSections.push(words(await call('get_form_values', { section: s.page })));
    }
    const finalCheck = await call('final_check');
    const st = data(status) as {
      notSupported: string[];
      next: { id: string; text: string };
      nextStep: string;
    };
    return {
      person,
      asked,
      statusBefore,
      saved,
      optimizations: words(optimizations),
      tax: words(tax),
      status: words(status),
      form: words(form),
      formSections,
      finalCheck: words(finalCheck),
      notSupported: st.notSupported,
      next: { id: st.next.id, text: st.next.text, claude: st.nextStep },
      structured: {
        optimizations: data(optimizations),
        tax: data(tax),
        status: data(status),
      },
    };
  } finally {
    await session.close();
    await rm(root, { recursive: true, force: true });
  }
}

/** The walk as a page to read: who they are, what they were asked and told. */
export function transcript(w: Walk): string {
  const out = [`# ${w.person.id}`, '', w.person.story, ''];
  out.push('## Questions', '');
  for (const a of w.asked) {
    out.push(a.text, `> ${JSON.stringify(a.answer)}`);
    if (a.refused) out.push(`  refused: ${a.refused}`);
    out.push(`  ${a.reply.split('\nNext question:')[0]!.trim()}`, '');
  }
  const block = (title: string, text: string) => out.push(`## ${title}`, '', text, '');
  block('get_status before any income', w.statusBefore);
  for (const s of w.saved)
    out.push(`set_fact/propose ${s.what}: ${s.error ? 'ERROR ' : ''}${s.reply}`);
  out.push('');
  block('list_optimizations', w.optimizations);
  block('compute_tax', w.tax);
  block('get_status', w.status);
  block('get_form_values', w.form);
  for (const s of w.formSections) out.push(s, '');
  block('final_check', w.finalCheck);
  return out.join('\n');
}
