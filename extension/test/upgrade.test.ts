// Nobody starts again because of an update: folders left by released versions (recorded with
// scripts/record-upgrade.mjs, one invented person) open here with every answer, and give a tax.
import { cp, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { readdirSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import type { LedgerFile } from '@taxpresso/ledger';
import { CantonRegistry } from '../src/cantons.js';
import { readConfig } from '../src/config.js';
import { journey } from '../src/journey.js';
import { Workspace } from '../src/workspace.js';
import { TEST_DAY } from './helpers.js';

const from = fileURLToPath(new URL('../../test/fixtures/upgrades', import.meta.url));

async function left(version: string): Promise<{ ws: Workspace; before: LedgerFile }> {
  const root = await mkdtemp(path.join(os.tmpdir(), 'taxpresso-up-'));
  await cp(path.join(from, version), root, { recursive: true });
  const config = { ...readConfig({ TAXPRESSO_VAULT_PATH: root }), today: () => TEST_DAY };
  const before = JSON.parse(
    await readFile(path.join(root, '2026', 'ledger.json'), 'utf8'),
  ) as LedgerFile;
  return { ws: new Workspace(config, new CantonRegistry(2026)), before };
}

describe.each(readdirSync(from))('a folder left by %s', (version) => {
  it('keeps every answer, its document and its skipped questions, and gives the tax', async () => {
    const { ws, before } = await left(version);
    await ws.ready();
    expect(ws.ledger.toJSON().facts).toEqual(before.facts);
    expect(ws.documents.map((d) => d.filename)).toEqual(['certificat.pdf']);
    expect(ws.canton().canton?.code).toBe('GE');
    expect(journey(ws, 'en')).toBeTruthy();
    // Taxpresso may ask what it didn't ask then; nothing it asked then is asked again.
    const known = new Set(before.facts.map((f) => f.key));
    const next = ws.next();
    expect(next ? known.has(next.question.key) : false).toBe(false);
    const { result } = ws.estimate();
    expect(result?.total).toBeGreaterThan(1_000_000);
    expect(result?.total).toBeLessThan(1_800_000);
  });

  it('takes a new answer on top of it, and the folder still opens', async () => {
    const { ws, before } = await left(version);
    await ws.setPlan('p1', 'plan.gross_salary', 95_000, 'chat');
    const again = new Workspace(ws.config, new CantonRegistry(2026));
    await again.ready();
    expect(again.ledger.size).toBe(before.facts.length + 1);
  });

  it('damaged, with no copy of its files yet, says what to do', async () => {
    const { ws } = await left(version);
    await writeFile(path.join(ws.vault.dir, 'ledger.json'), '{');
    await expect(ws.ready()).rejects.toThrow(/no copy/);
  });
});
