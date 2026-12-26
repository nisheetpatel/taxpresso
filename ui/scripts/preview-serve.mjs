#!/usr/bin/env node
// Dev tool, never shipped: serves ui/dist on 127.0.0.1 and plays the MCP client behind the preview
// host (dist/preview/), so the dashboard view can be used in a browser against a real extension.
// It starts the built extension over stdio on a new temporary Taxpresso folder, never the real
// ~/Documents/Taxpresso, and passes the view's tool calls to it.
//
//   pnpm build && pnpm --filter @taxpresso/ui preview:card
//   node ui/scripts/preview-serve.mjs [--demo] [--household file.json] [--kit temoin-lancy] [--lang fr] [--port 4173] [--plugin]
//   open http://127.0.0.1:4173/preview/?lang=fr&theme=dark
//
// --demo answers a few questions and adds the synthetic Dupont salary certificate.
// --household answers for made-up people of your own: { "answers": [["canton", "ZH"], ...],
//   "facts": [{ "key": "plan.gross_salary", "person": "p1", "value": 80000 }] }. Synthetic only.
// --kit plays one of the invented households of test/fixtures/households (2025) to the end: its
//   documents dropped in, its questions answered, Claude's readings proposed and confirmed.
// --plugin runs the Claude plugin's server and view instead (`pnpm build:plugin`, build/plugin).

import { copyFile, cp, mkdir, mkdtemp, readFile, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { Client } from '@modelcontextprotocol/client';
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio';

const { values: args } = parseArgs({
  options: {
    demo: { type: 'boolean', default: false },
    household: { type: 'string' },
    kit: { type: 'string' },
    lang: { type: 'string', default: 'en' },
    port: { type: 'string', default: '4173' },
    plugin: { type: 'boolean', default: false },
  },
});
const ui = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const repo = path.resolve(ui, '..');
const dist = path.join(ui, 'dist');
const work = await mkdtemp(path.join(os.tmpdir(), 'taxpresso-preview-'));
const vault = path.join(work, 'Taxpresso');

const client = new Client({ name: 'taxpresso-preview-host', version: '0.0.0' });
await client.connect(
  new StdioClientTransport({
    command: process.execPath,
    args: [
      args.plugin
        ? path.join(repo, 'build', 'plugin', 'taxpresso', 'server', 'index.mjs')
        : path.join(repo, 'extension', 'dist', 'server', 'index.mjs'),
    ],
    env: { ...process.env, TAXPRESSO_VAULT_PATH: vault, TAXPRESSO_UI_LANGUAGE: args.lang },
    stderr: 'inherit',
  }),
);

if (args.household) {
  const { answers = [], facts = [] } = JSON.parse(await readFile(args.household, 'utf8'));
  const calls = [
    ...answers.map(([id, value]) => ({ name: 'answer_question', arguments: { id, value } })),
    ...facts.map((fact) => ({ name: 'set_fact', arguments: fact })),
  ];
  for (const call of calls) {
    const res = await client.callTool(call);
    if (res.isError) throw new Error(`${JSON.stringify(call)}: ${JSON.stringify(res.content)}`);
  }
}

if (args.kit) {
  const kit = path.join(repo, 'test', 'fixtures', 'households', path.basename(args.kit));
  const json = async (name) => JSON.parse(await readFile(path.join(kit, name), 'utf8'));
  const call = async (name, input = {}) => {
    const res = await client.callTool({ name, arguments: input });
    if (res.isError) throw new Error(`${name}: ${JSON.stringify(res.content)}`);
    return res.structuredContent;
  };
  const { answers, answersByYear } = await json('household.json');
  const given = { ...answers, ...answersByYear?.['2025'] };
  await call('open_tax_year', { year: 2025 });
  const folder = path.join(vault, '2025');
  await cp(path.join(kit, 'documents'), folder, { recursive: true });
  await call('ingest_vault');
  const answerAll = async () => {
    for (let i = 0; i < 80; i++) {
      const q = (await call('next_questions')).questions[0];
      if (!q || !(q.id in given)) return;
      await call('answer_question', { id: q.id, value: given[q.id] });
    }
  };
  await answerAll();
  const { documents } = await call('list_documents');
  // The invented user's OK is a click in the dashboard: this host makes the call its button makes,
  // with the key and the token the view itself is given.
  const { contents } = await client.readResource({ uri: 'ui://taxpresso/dashboard.html' });
  const key = /name="taxpresso-view-key" content="([^"]+)"/.exec(contents[0].text)[1];
  const query = { lang: args.lang };
  const { csrf } = (await call('dashboard_api', { method: 'GET', path: '/state', query, key }))
    .body;
  const confirm = (id) =>
    call('dashboard_api', {
      method: 'POST',
      path: '/documents/confirm',
      query,
      body: { id },
      csrf,
      key,
    });
  for (const r of (await json('extracted.json')).years['2025']) {
    const { id } = documents.find((d) => d.filename === r.file);
    if (r.read === 'barcode' && r.owner) await call('set_document_owner', { id, person: r.owner });
    if (r.read !== 'claude') continue;
    await call('propose_extraction', {
      id,
      document: { kind: r.kind, taxYear: r.taxYear, person: r.person },
      values: r.values,
    });
    await confirm(id);
  }
  await answerAll();
}

if (args.demo) {
  for (const [id, value] of [
    ['canton', 'GE'],
    ['civil_status', 'single'],
    ['children', 0],
    ['commune', 'meyrin'],
  ]) {
    await client.callTool({ name: 'answer_question', arguments: { id, value } });
  }
  const year = path.join(vault, '2026');
  await mkdir(year, { recursive: true });
  await copyFile(
    path.join(repo, 'test', 'fixtures', 'dupont-certificat-salaire-2026.pdf'),
    path.join(year, 'dupont-certificat-salaire-2026.pdf'),
  );
  await client.callTool({ name: 'ingest_vault', arguments: {} });
}

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css' };

const server = createServer((req, res) => {
  const reply = (status, body, type = 'application/json') => {
    res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store' });
    res.end(body);
  };
  void (async () => {
    const url = new URL(req.url ?? '/', 'http://127.0.0.1');
    if (url.pathname === '/__mcp/open') {
      return reply(
        200,
        JSON.stringify(await client.callTool({ name: 'open_dashboard', arguments: {} })),
      );
    }
    if (url.pathname === '/__mcp/view') {
      // The view as a host gets it: read from the extension, with the key it writes into it.
      const { contents } = await client.readResource({ uri: 'ui://taxpresso/dashboard.html' });
      return reply(200, contents[0].text, 'text/html; charset=utf-8');
    }
    if (url.pathname === '/__mcp/call' && req.method === 'POST') {
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      const { name, arguments: toolArgs } = JSON.parse(Buffer.concat(chunks).toString('utf8'));
      return reply(200, JSON.stringify(await client.callTool({ name, arguments: toolArgs })));
    }
    const rel = path.normalize(
      url.pathname.endsWith('/') ? `${url.pathname}index.html` : url.pathname,
    );
    const file = path.join(dist, rel);
    if (!file.startsWith(dist + path.sep)) return reply(404, 'Not found.', 'text/plain');
    try {
      reply(200, await readFile(file), TYPES[path.extname(file)] ?? 'application/octet-stream');
    } catch {
      reply(404, 'Not found.', 'text/plain');
    }
  })().catch((err) => reply(500, String(err), 'text/plain'));
});
server.listen(Number(args.port), '127.0.0.1', () => {
  console.log(`Preview: http://127.0.0.1:${args.port}/preview/?lang=${args.lang}`);
  console.log(`Temporary Taxpresso folder: ${vault}`);
});

const stop = async () => {
  server.close();
  await client.close().catch(() => undefined);
  await rm(work, { recursive: true, force: true });
  process.exit(0);
};
process.on('SIGINT', () => void stop());
process.on('SIGTERM', () => void stop());
