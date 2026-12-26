// The vault (SPEC.md section 3): a normal folder the user owns, e.g. ~/Documents/Taxpresso/2026/
// with documents/, ledger.json, documents.json and filing/. Transparent beats clever.
import { createHash, randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, open, readdir, readFile, rename, rm, stat } from 'node:fs/promises';
import path from 'node:path';
import type { KeyRegistry } from './keys.js';
import { lockFolder, VaultError, type LockOptions } from './folder-lock.js';
import { Ledger, LedgerError, type LedgerFile } from './ledger.js';
import type { VaultDocument } from './types.js';

export const MAX_DOCUMENT_BYTES = 40 * 1024 * 1024;
/** The files Taxpresso keeps at the top of a tax-year folder: never documents, never scanned. */
export const OWN_FILES: ReadonlySet<string> = new Set([
  'ledger.json',
  'documents.json',
  'decisions.json',
  'questionnaire.json',
  'entered.json',
  'rough.json',
  'README.txt',
]);
/** The ones that hold the return's state: read together, and again when another app saved one. */
const STATE_FILES = [...OWN_FILES].filter((name) => name.endsWith('.json'));
/** The copy of each as last saved: hidden, so that no version of Taxpresso takes it for a document. */
const BACKUPS = '.backups';

/**
 * One of Taxpresso's own files, or a copy a sync tool or a person made of one beside it
 * ("ledger 2.json", "documents (conflicted copy).json"): never a document.
 */
export function isOwnFile(name: string): boolean {
  if (OWN_FILES.has(name)) return true;
  return STATE_FILES.some(
    (own) =>
      name.endsWith('.json') &&
      name.startsWith(own.slice(0, -'.json'.length)) &&
      !/[\p{L}\p{N}]/u.test(name.charAt(own.length - '.json'.length)),
  );
}

const README = (year: number) => `Taxpresso: your tax files for ${year}

This folder belongs to you. Taxpresso keeps here, on this computer only:
- documents/: copies of the documents you gave it
- ledger.json: every value you or your documents provided, with where it came from
- documents.json: the list of documents and what they are
- .backups/ (hidden): a copy of these files as last saved, used if one gets damaged

You can back up, move or delete this folder. Deleting it deletes your Taxpresso data for ${year}.
`;

/** The first folder above `dir` (or `dir` itself) that is a git working tree, if any. */
export function gitRepoAbove(dir: string): string | undefined {
  let current = path.resolve(dir);
  for (;;) {
    if (existsSync(path.join(current, '.git'))) return current;
    const parent = path.dirname(current);
    if (parent === current) return undefined;
    current = parent;
  }
}

/** A file name that is safe on macOS and Windows, keeping as much of the original as possible. */
export function safeFilename(name: string): string {
  const base = path.basename(name.replace(/\\/g, '/')).normalize('NFC');
  const cleaned = base
    // Control characters and characters Windows or macOS reject in file names.
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f<>:"/\\|?*]/g, '_')
    .replace(/^\.+/, '')
    .trim();
  const ext = path.extname(cleaned).slice(0, 12);
  const stem = cleaned.slice(0, cleaned.length - ext.length).slice(0, 100);
  return (stem || 'document') + ext;
}

/** Windows: an antivirus or a sync tool holds a file for a moment. Tried again for about 3 seconds. */
const HELD = new Set(['EPERM', 'EACCES', 'EBUSY']);
async function renameSoon(from: string, to: string): Promise<void> {
  for (let pause = 10; ; pause *= 2) {
    try {
      return await rename(from, to);
    } catch (err) {
      if (!HELD.has((err as NodeJS.ErrnoException).code ?? '') || pause > 2000) throw err;
      await new Promise((resolve) => setTimeout(resolve, pause));
    }
  }
}

/** The whole file or the old one, never half of it: written beside it, on the disk, then renamed. */
async function writeAtomic(file: string, data: string | Uint8Array): Promise<void> {
  const tmp = `${file}.tmp-${process.pid}-${randomUUID().slice(0, 8)}`;
  try {
    const handle = await open(tmp, 'wx');
    try {
      await handle.writeFile(data);
      await handle.sync();
    } finally {
      await handle.close();
    }
    await renameSoon(tmp, file);
  } catch (err) {
    await rm(tmp, { force: true }).catch(() => undefined);
    const code = (err as NodeJS.ErrnoException).code;
    throw new VaultError(
      code === 'ENOSPC'
        ? `${path.basename(file)} was not saved: the disk is full. Free some space, then try again.`
        : `${path.basename(file)} was not saved in ${path.dirname(file)} (${code ?? (err as Error).message}). Check that you can write in this folder, then try again.`,
      { cause: err },
    );
  }
}

export class Vault {
  readonly root: string;
  readonly taxYear: number;
  /** Each state file as this app last read or wrote it, to notice what another app saved. */
  readonly #stamps = new Map<string, string>();
  /** Files found damaged and put back from their copy since the app started. */
  readonly restored: string[] = [];

  constructor(root: string, taxYear: number) {
    this.root = path.resolve(root);
    this.taxYear = taxYear;
  }

  /** The tax-year folder, e.g. ~/Documents/Taxpresso/2026. */
  get dir(): string {
    return path.join(this.root, String(this.taxYear));
  }

  exists(): boolean {
    return existsSync(this.dir);
  }

  /** Why this vault can't be used, if it can't. Real tax documents must never land in a git repo. */
  problem(): string | undefined {
    const repo = gitRepoAbove(this.root);
    if (repo) {
      return `Your Taxpresso folder ${this.root} is inside a code repository (${repo}). Choose a folder outside it, so your tax documents can never be committed.`;
    }
    return undefined;
  }

  /** Creates the folders on first use. Read-only operations never call this. */
  async ensure(): Promise<void> {
    const problem = this.problem();
    if (problem) throw new VaultError(problem);
    await mkdir(path.join(this.dir, 'documents'), { recursive: true });
    const readme = path.join(this.dir, 'README.txt');
    if (!existsSync(readme)) await writeAtomic(readme, README(this.taxYear));
  }

  /**
   * The folder for this app alone, until it lets go. Nothing to lock while there is no folder.
   */
  async lock(options?: LockOptions): Promise<() => Promise<void>> {
    return this.exists() ? lockFolder(this.dir, options) : async () => {};
  }

  /** Whether a state file is no longer the one this app read or wrote last. */
  async changedElsewhere(): Promise<boolean> {
    for (const name of STATE_FILES) {
      if ((await this.#stamp(name)) !== (this.#stamps.get(name) ?? '')) return true;
    }
    return false;
  }

  async loadLedger(keys: KeyRegistry): Promise<Ledger> {
    const parse = (file: unknown) => {
      const { version } = file as LedgerFile;
      if (typeof version === 'number' && version > 1) {
        throw new VaultError(
          'This Taxpresso folder was saved by a newer version of Taxpresso. Update Taxpresso to open it.',
        );
      }
      return Ledger.fromJSON(file as LedgerFile, keys);
    };
    return (await this.#read('ledger.json', parse)) ?? new Ledger(this.taxYear, keys);
  }

  async saveLedger(ledger: Ledger): Promise<void> {
    await this.#save('ledger.json', ledger.toJSON());
  }

  async loadDocuments(): Promise<VaultDocument[]> {
    const parse = (file: unknown) => {
      const { documents } = file as { documents?: VaultDocument[] };
      if (!Array.isArray(documents)) throw new LedgerError('no list of documents');
      return documents;
    };
    return (await this.#read('documents.json', parse)) ?? [];
  }

  async saveDocuments(documents: VaultDocument[]): Promise<void> {
    await this.#save('documents.json', { version: 1, documents });
  }

  async readState<T>(name: string, fallback: T): Promise<T> {
    return (await this.#read(name, (file) => file as T)) ?? fallback;
  }

  async writeState(name: string, value: unknown): Promise<void> {
    if (!OWN_FILES.has(name)) throw new VaultError(`Not a Taxpresso state file: ${name}`);
    await this.#save(name, value);
  }

  /**
   * Stores a copy of a document in documents/, named by its sha256 prefix and original name.
   * The same content twice is a no-op (SPEC.md section 5.6).
   */
  async addDocument(
    bytes: Uint8Array,
    filename: string,
    known: VaultDocument[],
    now = new Date(),
  ): Promise<{ document: VaultDocument; duplicate: boolean }> {
    if (bytes.length === 0) throw new VaultError('The file is empty.');
    if (bytes.length > MAX_DOCUMENT_BYTES) throw new VaultError('The file is larger than 40 MB.');
    const sha256 = createHash('sha256').update(bytes).digest('hex');
    const existing = known.find((d) => d.sha256 === sha256);
    if (existing) return { document: existing, duplicate: true };
    await this.ensure();
    const name = `${sha256.slice(0, 8)}-${safeFilename(filename)}`;
    await writeAtomic(path.join(this.dir, 'documents', name), bytes);
    return {
      document: newDocument(sha256, safeFilename(filename), `documents/${name}`, bytes.length, now),
      duplicate: false,
    };
  }

  /**
   * Files the user put into the tax-year folder themselves (Finder, Explorer) that are not in the
   * list yet. They stay where the user put them. Known content is skipped by its sha256.
   */
  async scan(known: VaultDocument[], now = new Date()): Promise<VaultDocument[]> {
    if (!this.exists()) return [];
    const seen = new Set(known.map((d) => d.sha256));
    const found: VaultDocument[] = [];
    const walk = async (dir: string, depth: number): Promise<void> => {
      for (const entry of await readdir(dir, { withFileTypes: true })) {
        if (entry.name.startsWith('.') || entry.name.includes('.tmp-')) continue;
        const abs = path.join(dir, entry.name);
        const rel = path.relative(this.dir, abs).split(path.sep).join('/');
        if (entry.isDirectory()) {
          if (rel !== 'filing' && depth < 3) await walk(abs, depth + 1);
          continue;
        }
        if (!entry.isFile() || (depth === 0 && isOwnFile(entry.name))) continue;
        const info = await stat(abs);
        if (info.size === 0 || info.size > MAX_DOCUMENT_BYTES) continue;
        const bytes = await readFile(abs);
        const sha256 = createHash('sha256').update(bytes).digest('hex');
        if (seen.has(sha256)) continue;
        seen.add(sha256);
        found.push(newDocument(sha256, entry.name.normalize('NFC'), rel, info.size, now));
      }
    };
    await walk(this.dir, 0);
    return found;
  }

  async readDocument(doc: VaultDocument): Promise<Buffer> {
    const abs = path.resolve(this.dir, doc.path);
    if (!abs.startsWith(this.dir + path.sep)) throw new VaultError('Document outside the vault.');
    return readFile(abs);
  }

  /** What tells a state file apart from its earlier self: every save makes a new file. */
  async #stamp(name: string): Promise<string> {
    try {
      const { ino, size, mtimeMs } = await stat(path.join(this.dir, name));
      return `${ino}|${size}|${mtimeMs}`;
    } catch {
      return '';
    }
  }

  async #save(name: string, value: unknown): Promise<void> {
    await this.ensure();
    const data = JSON.stringify(value, null, 2) + '\n';
    await writeAtomic(path.join(this.dir, name), data);
    this.#stamps.set(name, await this.#stamp(name));
    // The copy never stops a save: the file itself is written.
    try {
      await mkdir(path.join(this.dir, BACKUPS), { recursive: true });
      await writeAtomic(path.join(this.dir, BACKUPS, name), data);
    } catch {
      // No copy this time.
    }
  }

  /**
   * Reads a state file. One that is damaged (cut short by a sync tool, edited by hand) is put
   * aside and the copy kept of it used instead; without a copy, it stays where it is and the
   * error says what can be done.
   */
  async #read<T>(name: string, parse: (file: unknown) => T): Promise<T | undefined> {
    const file = path.join(this.dir, name);
    this.#stamps.set(name, await this.#stamp(name));
    let raw: string;
    try {
      raw = await readFile(file, 'utf8');
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === 'ENOENT') return undefined;
      throw new VaultError(`${name} in ${this.dir} can't be read: ${(err as Error).message}`);
    }
    try {
      return parse(JSON.parse(raw));
    } catch (err) {
      if (err instanceof VaultError) throw err;
      const copy = path.join(this.dir, BACKUPS, name);
      let good: T;
      let data: string;
      try {
        data = await readFile(copy, 'utf8');
        good = parse(JSON.parse(data));
      } catch {
        throw new VaultError(
          `${name} in ${this.dir} is damaged, and there is no copy of it to go back to. If you have a backup of this folder, put ${name} back from it. Otherwise move ${name} out of the folder: Taxpresso starts again from your documents.`,
          { cause: err },
        );
      }
      const stem = name.slice(0, -'.json'.length);
      const when = new Date().toISOString().replace(/[:.]/g, '-');
      await writeAtomic(path.join(this.dir, BACKUPS, `${stem}-damaged-${when}.json`), raw);
      await writeAtomic(file, data);
      this.#stamps.set(name, await this.#stamp(name));
      this.restored.push(name);
      return good;
    }
  }
}

function newDocument(
  sha256: string,
  filename: string,
  relPath: string,
  bytes: number,
  now: Date,
): VaultDocument {
  return {
    id: `d_${sha256.slice(0, 12)}`,
    sha256,
    filename,
    path: relPath,
    bytes,
    addedAt: now.toISOString(),
    parse: { method: 'none', ok: false, warnings: [] },
  };
}
