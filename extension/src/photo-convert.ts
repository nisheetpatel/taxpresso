// Photos in a format Taxpresso doesn't decode itself: HEIC (what an iPhone takes), WebP and TIFF. On
// a Mac, the system's own converter (/usr/bin/sips, part of macOS) makes a JPEG of them, in a
// temporary folder deleted right after; the file the user added is never changed. Elsewhere there is
// no such program: the reader says how to get a JPEG (./review.ts). One execFile call, no shell, a
// fixed program and fixed file names, never the document's own name (a test pins it); it opens no
// connection (C2).
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

/** Whether a picture is in such a format, from its first bytes (never from its name). */
export function convertible(bytes: Uint8Array): boolean {
  const head = Buffer.from(bytes.subarray(0, 16)).toString('latin1');
  return (
    /^....ftyp(heic|heix|hevc|heim|heis|mif1|msf1|avif)/s.test(head) ||
    /^RIFF....WEBP/s.test(head) ||
    head.startsWith('II*\0') ||
    head.startsWith('MM\0*')
  );
}

const convert = (cwd: string) =>
  new Promise<void>((resolve, reject) => {
    execFile(
      '/usr/bin/sips',
      ['-s', 'format', 'jpeg', '-s', 'formatOptions', '90', 'in', '--out', 'out.jpg'],
      { cwd, shell: false, timeout: 30_000 },
      (err) => (err ? reject(new Error(err.message)) : resolve()),
    );
  });

/** The picture as a JPEG; undefined when it needs none, can't be made here, or isn't a picture. */
export async function toJpeg(
  bytes: Uint8Array,
  platform: NodeJS.Platform = process.platform,
): Promise<Uint8Array | undefined> {
  if (platform !== 'darwin' || !convertible(bytes)) return undefined;
  const dir = await mkdtemp(path.join(os.tmpdir(), 'taxpresso-photo-'));
  try {
    await writeFile(path.join(dir, 'in'), bytes, { mode: 0o600 });
    await convert(dir);
    return new Uint8Array(await readFile(path.join(dir, 'out.jpg')));
  } catch {
    return undefined;
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
