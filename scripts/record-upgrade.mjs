// Dev tool: what a released version of Taxpresso leaves in a tax folder, kept as a fixture so that
// every later version is tested on it (extension/test/upgrade.test.ts). An invented person only.
//   gh release download v0.2.5 --repo nisheetpatel/taxpresso --pattern taxpresso-0.2.5.mcpb --dir <dir>
//   unzip <dir>/taxpresso-0.2.5.mcpb -d <dir>/x
//   node scripts/record-upgrade.mjs <dir>/x 0.2.5
import { spawn } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const [dir, version] = process.argv.slice(2);
if (!dir || !version)
  throw new Error('usage: node scripts/record-upgrade.mjs <unzipped> <version>');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const work = mkdtempSync(path.join(os.tmpdir(), 'taxpresso-upgrade-'));
const vault = path.join(work, 'Taxpresso');
const child = spawn(process.execPath, [path.join(path.resolve(dir), 'server', 'index.mjs')], {
  env: { PATH: process.env.PATH, HOME: work, TAXPRESSO_VAULT_PATH: vault },
  stdio: ['pipe', 'pipe', 'ignore'],
});
const waiting = new Map();
let buffer = '';
child.stdout.on('data', (d) => {
  buffer += d;
  for (let i = buffer.indexOf('\n'); i >= 0; i = buffer.indexOf('\n')) {
    const msg = JSON.parse(buffer.slice(0, i));
    buffer = buffer.slice(i + 1);
    waiting.get(msg.id)?.(msg);
  }
});
let id = 0;
const send = (method, params) =>
  new Promise((resolve) => {
    waiting.set(++id, resolve);
    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
  });
const call = async (name, args = {}) => {
  const { result, error } = await send('tools/call', { name, arguments: args });
  if (error || result.isError) return { failed: error?.message ?? result.content?.[0]?.text };
  return result.structuredContent ?? {};
};
await send('initialize', {
  protocolVersion: '2025-06-18',
  capabilities: {},
  clientInfo: { name: 'record', version: '0' },
});
child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n');

/** An invented single employee in Thônex; what isn't named here is answered no, or skipped. */
const SAYS = { canton: 'GE', civil_status: 'single', children: 0, income_sources: ['salary'] };
for (let n = 0; n < 60; n++) {
  const q = (await call('next_questions')).questions?.[0];
  if (!q) break;
  const base = q.id.split(':')[0];
  let value = SAYS[q.id] ?? SAYS[base];
  if (base === 'commune')
    value = q.options?.find((o) => o.label.startsWith('Th'))?.value ?? 'Thônex';
  if (value === undefined && q.type === 'yesno') value = false;
  if (value === undefined && q.type === 'multi') value = [];
  if (value === undefined && q.type === 'choice') value = q.options?.[0]?.value;
  const done = value === undefined ? undefined : await call('answer_question', { id: q.id, value });
  if (!done || done.failed) await call('skip_question', { id: q.id });
}
await call('set_fact', { key: 'plan.gross_salary', person: 'p1', value: 90_000 });
const year = readdirSync(vault).find((n) => /^\d{4}$/.test(n));
// The made-up salary certificate of the fixtures: read from its barcode, or listed at least.
copyFileSync(
  path.join(root, 'test', 'fixtures', 'dupont-certificat-salaire-2026.pdf'),
  path.join(vault, year, 'certificat.pdf'),
);
await call('ingest_vault');
child.stdin.end();
await new Promise((resolve) => child.once('exit', resolve));

const out = path.join(root, 'test', 'fixtures', 'upgrades', version, year);
mkdirSync(out, { recursive: true });
for (const name of readdirSync(path.join(vault, year))) {
  if (name.endsWith('.json')) copyFileSync(path.join(vault, year, name), path.join(out, name));
}
if (existsSync(work)) rmSync(work, { recursive: true });
console.log(`${version}: ${readdirSync(out).join(', ')} (${year})`);
