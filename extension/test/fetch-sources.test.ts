// The development tool that fetches the official documents (scripts/fetch-sources.mjs), against a
// server on this computer: what it writes in lock.json when a site refuses.
import { execFile } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, expect, it } from 'vitest';

const SCRIPT = fileURLToPath(new URL('../../scripts/fetch-sources.mjs', import.meta.url));
const dirs: string[] = [];
afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

interface LockEntry {
  status: string;
  sha256?: string;
  error?: string;
}

/** Runs the tool on one folder of sources; every address answers 403. */
async function refused(
  before: (url: string) => Record<string, unknown>,
): Promise<{ before: Record<string, unknown>; after: Record<string, LockEntry> }> {
  const server = createServer((_, res) => res.writeHead(403).end('no'));
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const dir = mkdtempSync(path.join(tmpdir(), 'sources-'));
  dirs.push(dir);
  mkdirSync(path.join(dir, 'ju'));
  const entry = (id: string) => ({
    id,
    canton: 'JU',
    url: `${url}/${id}`,
    format: 'pdf',
    priority: 'core',
  });
  writeFileSync(
    path.join(dir, 'manifest.json'),
    JSON.stringify({ entries: [entry('ju-known'), entry('ju-moved'), entry('ju-new')] }),
  );
  const lock = before(url);
  writeFileSync(path.join(dir, 'lock.json'), JSON.stringify(lock));
  await new Promise<void>((done) => {
    execFile(process.execPath, [SCRIPT, '--dir', dir], () => done());
  });
  server.close();
  const after = JSON.parse(readFileSync(path.join(dir, 'lock.json'), 'utf8')) as Record<
    string,
    LockEntry
  >;
  return { before: lock, after };
}

it('keeps the record of a document it has read when the site refuses it later', async () => {
  // A fresh checkout has the lock but not the files, so the tool asks for every document again.
  const read = { bytes: 3, sha256: 'abc', status: 'ok' };
  const { before, after } = await refused((url) => ({
    'ju-known': { url: `${url}/ju-known`, ...read },
    'ju-moved': { url: 'https://example.ch/old.pdf', ...read },
  }));
  expect(after['ju-known']).toEqual(before['ju-known']);
  // Nothing has been read at the new address yet, nor of a new document.
  expect(after['ju-moved']).toMatchObject({ status: 'failed', error: 'HTTP 403' });
  expect(after['ju-new']).toMatchObject({ status: 'failed', error: 'HTTP 403' });
});
