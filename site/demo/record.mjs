#!/usr/bin/env node
// Dev tool, never shipped: records what the demo page's dashboard shows (site/demo/app.tsx), from
// the built extension. Run it again when the dashboard or the figures change.
//
//   pnpm build && node site/demo/record.mjs [--lang fr] [--day 2026-12-20]
//
// Nobody real is in it: the household is the filing kit of Sophie Essai, Carouge
// (test/fixtures/households/essai-carouge), tax year 2026, in a new temporary Taxpresso folder that
// is deleted afterwards. The script plays the assistant's side over MCP and asks the dashboard's own
// address (127.0.0.1) for the page at each step of the demo. The day is fixed, so that the plans
// before 31 December stay in the recording.
import { execFileSync } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { Client } from '@modelcontextprotocol/client';
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio';

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '..', '..');
const kits = path.join(repo, 'test', 'fixtures', 'households');
const KIT = 'essai-carouge';
const YEAR = 2026;
const { values: args } = parseArgs({
  options: { lang: { type: 'string' }, day: { type: 'string', default: '2026-12-20' } },
});
if (!/^\d{4}-\d\d-\d\d$/.test(args.day)) throw new Error('--day takes a date like 2026-12-20.');
const LANGS = args.lang ? [args.lang] : ['en', 'fr', 'de', 'it'];

const readKit = async (name) => JSON.parse(await readFile(path.join(kits, KIT, name), 'utf8'));
const work = await mkdtemp(path.join(os.tmpdir(), 'taxpresso-demo-'));
try {
  const papers = path.join(work, 'papers');
  execFileSync(process.execPath, [
    path.join(kits, 'make.mjs'),
    '--year',
    String(YEAR),
    '--out',
    papers,
  ]);
  for (const lang of LANGS) await record(lang, path.join(papers, KIT));
} finally {
  await rm(work, { recursive: true, force: true });
}

async function record(lang, papers) {
  const vault = path.join(work, lang, 'Taxpresso');
  const client = new Client({ name: 'taxpresso-demo', version: '0.0.0' });
  await client.connect(
    new StdioClientTransport({
      command: process.execPath,
      args: [
        '--import',
        `data:text/javascript,globalThis.__TAXPRESSO_TODAY__=${JSON.stringify(args.day)}`,
        path.join(repo, 'extension', 'dist', 'server', 'index.mjs'),
      ],
      env: { ...process.env, TAXPRESSO_VAULT_PATH: vault, TAXPRESSO_UI_LANGUAGE: lang },
      stderr: 'inherit',
    }),
  );
  const call = async (name, input = {}) => {
    const res = await client.callTool({ name, arguments: input });
    if (res.isError) throw new Error(`${name}: ${JSON.stringify(res.content)}`);
    return res.structuredContent;
  };

  const { answers, answersByYear } = await readKit('household.json');
  const given = { ...answers, ...answersByYear?.[YEAR] };
  const readings = (await readKit('extracted.json')).years[YEAR];
  const folder = path.join(vault, String(YEAR));
  const files = (await readdir(papers)).filter((f) => f.endsWith('.pdf'));
  const is3a = (f) => f.includes('attestation-3a');

  await call('open_tax_year', { year: YEAR });
  const { url } = await call('open_dashboard');
  const entry = await fetch(url, { redirect: 'manual' });
  const cookie = (entry.headers.get('set-cookie') ?? '').split(';')[0];
  const origin = new URL(url).origin;
  const api = async (where, body) => {
    const res = await fetch(`${origin}/api${where}`, {
      headers: {
        cookie,
        ...(body && {
          origin,
          'content-type': 'application/json',
          'x-taxpresso-csrf': csrf,
        }),
      },
      ...(body && { method: 'POST', body: JSON.stringify(body) }),
    });
    if (!res.ok) throw new Error(`${where}: HTTP ${res.status} ${await res.text()}`);
    return res.json();
  };
  let csrf = '';
  const state = async () => {
    const s = await api(`/state?lang=${lang}`);
    csrf = s.csrf;
    return s;
  };

  const steps = {};
  const add = async (names) => {
    await mkdir(folder, { recursive: true });
    for (const f of names) await copyFile(path.join(papers, f), path.join(folder, f));
    await call('ingest_vault');
  };
  const read = async (names) => {
    const { documents } = await call('list_documents');
    for (const r of readings.filter((x) => x.read === 'claude' && names.includes(x.file)))
      await call('propose_extraction', {
        id: documents.find((d) => d.filename === r.file).id,
        document: { kind: r.kind, taxYear: r.taxYear, person: r.person },
        values: r.values,
      });
  };
  const answerAll = async () => {
    for (let i = 0; i < 80; i++) {
      const q = (await call('next_questions')).questions[0];
      if (!q || !(q.id in given)) return;
      await call('answer_question', { id: q.id, value: given[q.id] });
    }
  };
  /** The "Yes" of the dashboard, for every document whose values wait for it. */
  const confirmAll = async () => {
    const { documents } = await call('list_documents');
    for (const d of documents)
      await api(`/documents/confirm?lang=${lang}&year=${YEAR}`, { id: d.id });
  };

  const before = files.filter((f) => !is3a(f));
  steps.start = await state();
  await answerAll();
  await add(before);
  await read(before);
  steps.read = await state();
  await confirmAll();
  steps.confirmed = await state();
  const last = files.filter(is3a);
  await add(last);
  await read(last);
  await confirmAll();
  steps.paid = await state();
  // The questions behind "About you", for whoever looks at an answer.
  steps.questions = {};
  for (const { id } of steps.paid.answers)
    steps.questions[id] = await api(`/question?lang=${lang}&id=${encodeURIComponent(id)}`);
  await client.close();

  // The folder's address on this computer is nobody's business: the demo has its own.
  const text = JSON.stringify(steps)
    .replaceAll(vault, '~/Documents/Taxpresso')
    .replaceAll(csrf, '');
  if (text.includes(os.homedir()) || text.includes(work)) throw new Error('A path is left in it.');
  await writeFile(path.join(here, 'states', `${lang}.json`), text);
  console.log(
    lang,
    Object.entries(steps)
      .map(([k, s]) => `${k} ${JSON.stringify(s).length}`)
      .join(', '),
  );
}
