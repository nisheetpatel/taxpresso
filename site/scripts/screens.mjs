#!/usr/bin/env node
// Dev tool, never shipped: takes the pictures of the dashboard the website's tutorial shows
// (site/src/film.ts), from the built extension. Run it again when the dashboard changes.
//
//   pnpm build && node site/scripts/screens.mjs [--lang fr] [--out <folder>]
//
// Nobody real is in them: the household is the filing kit of Sophie Essai, Carouge
// (test/fixtures/households/essai-carouge), tax year 2026, in a new temporary Taxpresso folder
// that is deleted afterwards. The script plays the assistant's side over MCP, and clicks "Yes" in
// the dashboard as she would. Needs Google Chrome; opens 127.0.0.1 only.
/* global document, window -- in the functions that run in the page */
import { execFileSync, spawn } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { Client } from '@modelcontextprotocol/client';
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
/** The invented household, and the folder of its pictures: nothing else may go there. */
const kit = path.join(repo, 'test', 'fixtures', 'households', 'essai-carouge');
const { values: args } = parseArgs({
  options: { lang: { type: 'string' }, out: { type: 'string' } },
});
const out = path.resolve(args.out ?? path.join(kit, 'screens'));
const LANGS = args.lang ? [args.lang] : ['en', 'fr', 'de', 'it'];
const YEAR = 2026;
/** Claude Desktop's side panel. */
const WIDTH = 420;
const HEIGHT = 640;

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const readKit = async (name) => JSON.parse(await readFile(path.join(kit, name), 'utf8'));

const work = await mkdtemp(path.join(os.tmpdir(), 'taxpresso-screens-'));
const papers = path.join(work, 'papers');
execFileSync(process.execPath, [
  path.join(kit, '..', 'make.mjs'),
  '--year',
  String(YEAR),
  '--out',
  papers,
]);
await mkdir(out, { recursive: true });

/** A headless Chrome with its own temporary profile, driven over the DevTools protocol. */
async function openChrome(name) {
  const profile = path.join(work, `chrome-${name}`);
  const proc = spawn(
    CHROME,
    [
      '--headless=new',
      '--remote-debugging-port=0',
      `--user-data-dir=${profile}`,
      '--hide-scrollbars',
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-background-networking',
      '--disable-component-update',
      '--disable-sync',
      '--disable-extensions',
      'about:blank',
    ],
    { stdio: 'ignore' },
  );
  let port;
  for (let i = 0; i < 150 && !port; i++) {
    const text = await readFile(path.join(profile, 'DevToolsActivePort'), 'utf8').catch(() => '');
    port = Number(text.split('\n')[0]) || undefined;
    if (!port) await sleep(100);
  }
  if (!port) throw new Error('Chrome did not start.');
  const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  const ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = reject;
  });
  let id = 0;
  const pending = new Map();
  ws.onmessage = (event) => {
    const m = JSON.parse(event.data);
    const p = pending.get(m.id);
    if (!p) return;
    pending.delete(m.id);
    if (m.error) p.reject(new Error(m.error.message));
    else p.resolve(m.result);
  };
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      pending.set(++id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', {
    width: WIDTH,
    height: HEIGHT,
    deviceScaleFactor: 2,
    mobile: false,
  });
  await send('Emulation.setEmulatedMedia', {
    features: [
      { name: 'prefers-color-scheme', value: 'light' },
      { name: 'prefers-reduced-motion', value: 'reduce' },
    ],
  });
  const run = async (fn, ...given) => {
    const r = await send('Runtime.evaluate', {
      expression: `(${fn})(...${JSON.stringify(given)})`,
      awaitPromise: true,
      returnByValue: true,
    });
    if (r.exceptionDetails)
      throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value;
  };
  return { send, run, close: () => (ws.close(), proc.kill()) };
}

try {
  // Each language on its own, at the same time: nearly all of it is waiting for the dashboard.
  await Promise.all(
    LANGS.map(async (lang) => {
      const chrome = await openChrome(lang);
      try {
        await screens(lang, chrome);
      } finally {
        chrome.close();
      }
    }),
  );
} finally {
  await sleep(300);
  await rm(work, { recursive: true, force: true });
}

async function screens(lang, chrome) {
  const vault = path.join(work, lang, 'Taxpresso');
  const client = new Client({ name: 'taxpresso-screens', version: '0.0.0' });
  await client.connect(
    new StdioClientTransport({
      command: process.execPath,
      args: [path.join(repo, 'extension', 'dist', 'server', 'index.mjs')],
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
  const from = path.join(papers, 'essai-carouge');
  const files = (await readdir(from)).filter((f) => f.endsWith('.pdf'));
  const is3a = (f) => f.includes('attestation-3a');

  const add = async (names) => {
    await mkdir(folder, { recursive: true });
    for (const f of names) await copyFile(path.join(from, f), path.join(folder, f));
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
  /** Clicks the control the dashboard marks with this selector, once it is there. */
  const click = async (selector) => {
    for (let i = 0; i < 60; i++) {
      const done = await chrome.run((s) => {
        const el = document.querySelector(s);
        el?.click();
        return Boolean(el);
      }, selector);
      if (done) return sleep(700);
      await sleep(100);
    }
    throw new Error(`No ${selector} in ${lang}`);
  };
  const shoot = async (name) => {
    await chrome.run(() => {
      document.activeElement?.blur?.();
      window.scrollTo(0, 0);
      return document.fonts.ready.then(() => true);
    });
    await sleep(400);
    const { data } = await chrome.send('Page.captureScreenshot', { format: 'webp', quality: 82 });
    await writeFile(path.join(out, `${name}-${lang}.webp`), Buffer.from(data, 'base64'));
  };

  await call('open_tax_year', { year: YEAR });
  const first = files.filter((f) => !is3a(f));
  await add(first);
  await answerAll();
  await read(first);
  const { url } = await call('open_dashboard');
  await chrome.send('Page.navigate', { url });
  await sleep(1500);
  await shoot('tax');

  // Before the pillar 3a payment: what it would save.
  await click('.tab:nth-of-type(2)');
  await shoot('less');
  await client.close();
}
