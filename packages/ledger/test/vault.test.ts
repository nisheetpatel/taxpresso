// The tax-year folder must survive what happens to real folders: another app saving in it at the
// same time, a sync tool or a crash damaging a file, a file held by an antivirus on Windows.
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readdir, readFile, stat, utimes, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { FolderBusyError, lockFolder, Vault, VaultError, type KeyRegistry } from '../src/index.js';

const KEYS: KeyRegistry = {
  'profile.commune': { type: 'text', perPerson: false, label: { en: 'x', fr: 'x' } },
} as unknown as KeyRegistry;

async function vault(): Promise<Vault> {
  return new Vault(await mkdtemp(path.join(os.tmpdir(), 'taxpresso-vault-')), 2026);
}
async function withAnswer(v: Vault, value: string): Promise<void> {
  const ledger = await v.loadLedger(KEYS);
  ledger.append({
    key: 'profile.commune',
    person: 'household',
    value,
    status: 'stated',
    source: { method: 'user', via: 'chat' },
  });
  await v.saveLedger(ledger);
}
const commune = async (v: Vault) => (await v.loadLedger(KEYS)).get('profile.commune')?.value;

describe('the folder lock', () => {
  it('lets one in at a time, and the next once the first is done', async () => {
    const v = await vault();
    await v.ensure();
    const order: string[] = [];
    const first = await lockFolder(v.dir);
    const second = lockFolder(v.dir).then(async (release) => {
      order.push('second');
      await release();
    });
    await new Promise((r) => setTimeout(r, 80));
    order.push('first done');
    await first();
    await second;
    expect(order).toEqual(['first done', 'second']);
    expect((await readdir(v.dir)).filter((n) => n.includes('lock'))).toEqual([]);
  });

  it('takes over from an app that stopped without letting go', async () => {
    const v = await vault();
    await v.ensure();
    const file = path.join(v.dir, '.lock');
    // A process that is gone, on this computer.
    await writeFile(file, JSON.stringify({ token: 'gone', pid: 2 ** 30, host: os.hostname() }));
    const release = await lockFolder(v.dir, { waitMs: 2000 });
    await release();
    expect(existsSync(file)).toBe(false);
    // One of another computer or container: nothing says it is gone but its silence.
    await writeFile(file, JSON.stringify({ token: 'far', pid: 1, host: 'elsewhere' }));
    const again = await lockFolder(v.dir, { waitMs: 2000, silentMs: 100 });
    await again();
  });

  it('gives up with a sentence when the other one is at work', async () => {
    const v = await vault();
    await v.ensure();
    const release = await lockFolder(v.dir);
    await expect(lockFolder(v.dir, { waitMs: 60 })).rejects.toThrow(FolderBusyError);
    await release();
  });

  it('never takes the lock of an app that shows it is alive', async () => {
    const v = await vault();
    await v.ensure();
    const file = path.join(v.dir, '.lock');
    await writeFile(file, JSON.stringify({ token: 'far', pid: 1, host: 'elsewhere' }));
    const beat = setInterval(() => void utimes(file, new Date(), new Date()), 20);
    await expect(lockFolder(v.dir, { waitMs: 300, silentMs: 150 })).rejects.toThrow(
      FolderBusyError,
    );
    clearInterval(beat);
  });
});

describe('what another app saved', () => {
  it('is noticed, and one’s own saves are not mistaken for it', async () => {
    const mine = await vault();
    await withAnswer(mine, 'Thônex');
    expect(await mine.changedElsewhere()).toBe(false);
    await withAnswer(mine, 'Carouge');
    expect(await mine.changedElsewhere()).toBe(false);
    const other = new Vault(mine.root, 2026);
    await withAnswer(other, 'Lancy');
    expect(await mine.changedElsewhere()).toBe(true);
    expect(await commune(mine)).toBe('Lancy');
    expect(await mine.changedElsewhere()).toBe(false);
  });
});

describe('a damaged file', () => {
  it('is put aside and the last good copy used, and that is said', async () => {
    const v = await vault();
    await withAnswer(v, 'Thônex');
    await writeFile(path.join(v.dir, 'ledger.json'), '{"version":1,"taxYear":2026,"fac');
    const next = new Vault(v.root, 2026);
    expect(await commune(next)).toBe('Thônex');
    expect(next.restored).toEqual(['ledger.json']);
    // The damaged one is kept, and the good one is back in its place.
    const kept = await readdir(path.join(v.dir, '.backups'));
    expect(kept.some((n) => n.startsWith('ledger-damaged-'))).toBe(true);
    expect(await commune(new Vault(v.root, 2026))).toBe('Thônex');
  });

  it('of the ledger whose history no longer holds together counts as damaged', async () => {
    const v = await vault();
    await withAnswer(v, 'Thônex');
    await withAnswer(v, 'Carouge');
    const file = path.join(v.dir, 'ledger.json');
    const json = JSON.parse(await readFile(file, 'utf8')) as { facts: unknown[] };
    json.facts.reverse();
    await writeFile(file, JSON.stringify(json));
    expect(await commune(new Vault(v.root, 2026))).toBe('Carouge');
  });

  it('without a copy says what to do, and nothing is thrown away', async () => {
    const v = await vault();
    await v.ensure();
    await writeFile(path.join(v.dir, 'ledger.json'), 'not json');
    await expect(v.loadLedger(KEYS)).rejects.toThrow(/damaged.*no copy/is);
    expect(await readFile(path.join(v.dir, 'ledger.json'), 'utf8')).toBe('not json');
  });

  it('made by a newer Taxpresso is not damaged: update', async () => {
    const v = await vault();
    await withAnswer(v, 'Thônex');
    const file = path.join(v.dir, 'ledger.json');
    await writeFile(file, JSON.stringify({ version: 2, taxYear: 2026, facts: [] }));
    await expect(new Vault(v.root, 2026).loadLedger(KEYS)).rejects.toThrow(/newer version/i);
    expect(JSON.parse(await readFile(file, 'utf8'))).toMatchObject({ version: 2 });
  });
});

describe('the folder itself', () => {
  it('a copy a sync tool made of Taxpresso’s own files is no document', async () => {
    const v = await vault();
    await withAnswer(v, 'Thônex');
    for (const name of [
      'ledger 2.json',
      'ledger (1).json',
      'documents (Copie en conflit 2026-12-26).json',
      'entered-MacBook.json',
    ]) {
      await writeFile(path.join(v.dir, name), '{}');
    }
    await writeFile(path.join(v.dir, 'salary.pdf'), '%PDF-1.4');
    expect((await v.scan([])).map((d) => d.filename)).toEqual(['salary.pdf']);
  });

  it('a save that fails leaves the old file and no leftovers, and says so', async () => {
    const v = await vault();
    await withAnswer(v, 'Thônex');
    // A folder where the file goes: the rename can't work, as when the disk refuses.
    const blocked = path.join(v.dir, 'entered.json');
    await mkdir(path.join(blocked, 'x'), { recursive: true });
    await expect(v.writeState('entered.json', {})).rejects.toThrow(VaultError);
    expect((await readdir(v.dir)).filter((n) => n.includes('.tmp-'))).toEqual([]);
    expect((await stat(blocked)).isDirectory()).toBe(true);
  });
});
