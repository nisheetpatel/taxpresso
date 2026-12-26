// One app at a time in a tax-year folder. Claude, ChatGPT and Cowork each start their own copy of
// Taxpresso on the same folder: each takes this lock, reads what is on disk, saves, and lets go.
// The lock is a small file, `.lock`, made only if it isn't there (O_EXCL). While held, its time is
// refreshed every few seconds; one whose app is gone, or that has been silent for long, is taken over.
import { randomUUID } from 'node:crypto';
import { unlinkSync } from 'node:fs';
import { readFile, rename, stat, unlink, utimes, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

export const LOCK_FILE = '.lock';
/** How often a held lock shows it is alive, and how long a silent one is waited for. */
const BEAT_MS = 5_000;
const SILENT_MS = 30_000;
/** A scan of many documents can take a while: wait for it rather than fail. */
const WAIT_MS = 120_000;

/** What is wrong with the folder, in words for the person whose folder it is. */
export class VaultError extends Error {}
export class FolderBusyError extends VaultError {}

interface Holder {
  token: string;
  pid: number;
  host: string;
}

export interface LockOptions {
  waitMs?: number;
  silentMs?: number;
}

/** Locks held by this process: let go when it exits. */
const held = new Map<string, string>();
let hooked = false;
function releaseAtExit(): void {
  if (hooked) return;
  hooked = true;
  process.on('exit', () => {
    for (const file of held.keys()) {
      try {
        unlinkSync(file);
      } catch {
        // Gone already.
      }
    }
  });
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function holderOf(file: string): Promise<{ raw: string; holder?: Holder } | undefined> {
  try {
    const raw = await readFile(file, 'utf8');
    try {
      return { raw, holder: JSON.parse(raw) as Holder };
    } catch {
      return { raw }; // being written, or damaged: its silence decides
    }
  } catch {
    return undefined;
  }
}

/** Gone for sure: made on this computer by a process that no longer runs. */
function gone(holder: Holder | undefined): boolean {
  if (!holder || holder.host !== os.hostname() || !Number.isInteger(holder.pid)) return false;
  try {
    process.kill(holder.pid, 0);
    return false;
  } catch (err) {
    return (err as NodeJS.ErrnoException).code === 'ESRCH';
  }
}

/** Removes a lock left behind, only if it is still the one seen: a new one is put back. */
async function takeAway(file: string, raw: string): Promise<void> {
  const aside = `${file}-${randomUUID().slice(0, 8)}`;
  try {
    await rename(file, aside);
  } catch {
    return; // someone else was faster
  }
  const seen = await readFile(aside, 'utf8').catch(() => raw);
  if (seen !== raw) await writeFile(file, seen, { flag: 'wx' }).catch(() => undefined);
  await unlink(aside).catch(() => undefined);
}

/**
 * Takes the lock of a folder that exists, waiting for its turn. Returns what lets it go.
 * Fails with a FolderBusyError when another app keeps it all that time.
 */
export async function lockFolder(
  dir: string,
  { waitMs = WAIT_MS, silentMs = SILENT_MS }: LockOptions = {},
): Promise<() => Promise<void>> {
  const file = path.join(dir, LOCK_FILE);
  const token = randomUUID();
  const mine = JSON.stringify({ token, pid: process.pid, host: os.hostname() } satisfies Holder);
  const until = performance.now() + waitMs;
  // The lock last seen and since when, by this process's own clock: never two computers' clocks.
  let seen = '';
  let since = 0;
  for (let pause = 5; ; pause = Math.min(pause * 1.5, 250)) {
    try {
      await writeFile(file, mine, { flag: 'wx' });
      break;
    } catch (err) {
      const code = (err as NodeJS.ErrnoException).code;
      // EPERM, EACCES, EBUSY: Windows, while the other one's file is being removed.
      if (code !== 'EEXIST' && code !== 'EPERM' && code !== 'EACCES' && code !== 'EBUSY') throw err;
      if (code !== 'EEXIST' && performance.now() > until) throw err;
    }
    const current = await holderOf(file);
    if (current) {
      const info = await stat(file).catch(() => undefined);
      const now = `${current.raw}|${info?.mtimeMs ?? ''}`;
      if (now !== seen) {
        seen = now;
        since = performance.now();
      }
      if (gone(current.holder) || performance.now() - since > silentMs) {
        await takeAway(file, current.raw);
        continue;
      }
    }
    if (performance.now() > until) {
      throw new FolderBusyError(
        'Another app is working in your Taxpresso folder right now. Nothing was saved: try again in a moment.',
      );
    }
    await sleep(pause);
  }
  releaseAtExit();
  held.set(file, token);
  const beat = setInterval(() => {
    const now = new Date();
    utimes(file, now, now).catch(() => undefined);
  }, BEAT_MS);
  beat.unref();
  return async () => {
    clearInterval(beat);
    held.delete(file);
    // Only one's own: it may have been taken over while this app was asleep.
    if ((await holderOf(file))?.holder?.token === token) await unlink(file).catch(() => undefined);
  };
}
