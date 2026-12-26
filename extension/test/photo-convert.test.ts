// Photos from an iPhone (HEIC), and WebP or TIFF pictures: on a Mac, the system's own converter
// makes a JPEG of them before they are read (../src/photo-convert.ts). Synthetic pictures only.
import { execFileSync } from 'node:child_process';
import { mkdtemp, readdir, readFile, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { encodeJpeg, readForReview, readPhoto } from '@taxpresso/intake';
import { describe, expect, it } from 'vitest';
import { convertible, toJpeg } from '../src/photo-convert.js';
import { reviewDocument } from '../src/review.js';
import { makeWorkspace } from './helpers.js';

const SRC = path.resolve(import.meta.dirname, '..', 'src');

/** A page with a dark bar near the top: 1200 by 1600. */
const page = () => {
  const [width, height] = [1200, 1600];
  const data = new Uint8Array(width * height * 3).fill(245);
  data.fill(20, 200 * width * 3, 260 * width * 3);
  return encodeJpeg({ width, height, channels: 3, data }, 90);
};

/** The same page as the format given, made by the Mac's own converter. */
async function pictureAs(format: 'heic' | 'tiff'): Promise<Uint8Array> {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'taxpresso-test-'));
  await writeFile(path.join(dir, 'in.jpg'), page());
  execFileSync('/usr/bin/sips', ['-s', 'format', format, 'in.jpg', '--out', 'out'], {
    cwd: dir,
    stdio: 'ignore',
  });
  return new Uint8Array(await readFile(path.join(dir, 'out')));
}

const temps = async () =>
  (await readdir(os.tmpdir())).filter((f) => f.startsWith('taxpresso-photo-'));

const bytesOf = (...head: (number | string)[]) =>
  new Uint8Array(
    Buffer.concat([
      ...head.map((h) => (typeof h === 'string' ? Buffer.from(h, 'latin1') : Buffer.from([h]))),
      Buffer.alloc(64),
    ]),
  );

describe('which files need it', () => {
  it('are told by their first bytes: HEIC, WebP, TIFF, never a JPEG, a PNG or a PDF', () => {
    expect(convertible(bytesOf(0, 0, 0, 24, 'ftypheic'))).toBe(true);
    expect(convertible(bytesOf(0, 0, 0, 24, 'ftypmif1'))).toBe(true);
    expect(convertible(bytesOf('RIFF', 1, 2, 3, 4, 'WEBPVP8 '))).toBe(true);
    expect(convertible(bytesOf('II', 0x2a, 0))).toBe(true);
    expect(convertible(bytesOf('MM', 0, 0x2a))).toBe(true);
    expect(convertible(page())).toBe(false);
    expect(convertible(bytesOf('%PDF-1.7'))).toBe(false);
    expect(convertible(bytesOf('RIFF', 1, 2, 3, 4, 'WAVEfmt '))).toBe(false);
    expect(convertible(new Uint8Array(0))).toBe(false);
  });
});

describe.runIf(process.platform === 'darwin')('on a Mac', () => {
  it.each(['heic', 'tiff'] as const)('a %s photo is read like any other', async (format) => {
    const ws = await makeWorkspace();
    const { document } = await ws.addDocument(
      await pictureAs(format),
      `IMG_0001.${format}`,
      'dashboard',
    );
    const { content, summary } = await reviewDocument(ws, document.id);
    expect(summary.problem).toBeUndefined();
    const image = content.find((c) => c.type === 'image') as { data: string; mimeType: string };
    expect(image.mimeType).toBe('image/jpeg');
    const seen = (await readPhoto(new Uint8Array(Buffer.from(image.data, 'base64'))))!;
    const at = (y: number) =>
      seen.data[(Math.round((y / 1600) * seen.height) * seen.width + 40) * seen.channels]!;
    expect(at(100)).toBeGreaterThan(220);
    expect(at(230)).toBeLessThan(60);
    // The file the user added stays as it is, and no copy is left behind.
    expect(convertible(new Uint8Array(await ws.vault.readDocument(document)))).toBe(true);
    expect(await temps()).toEqual([]);
  });

  it('a file that only claims to be one is said to be unreadable, and nothing is left behind', async () => {
    expect(await toJpeg(bytesOf(0, 0, 0, 24, 'ftypheic'))).toBeUndefined();
    expect(await temps()).toEqual([]);
  });
});

describe('elsewhere', () => {
  it('runs nothing', async () => {
    expect(await toJpeg(bytesOf(0, 0, 0, 24, 'ftypheic'), 'win32')).toBeUndefined();
    expect(await toJpeg(bytesOf(0, 0, 0, 24, 'ftypheic'), 'linux')).toBeUndefined();
  });

  it('a JPEG never goes through it', async () => {
    expect(await toJpeg(page(), 'darwin')).toBeUndefined();
    expect((await readForReview(page(), 'x.jpg')).problem).toBeUndefined();
  });
});

describe('the converter', () => {
  it('is one execFile call of the system’s own program, no shell, names of ours only', async () => {
    const code = (await readFile(path.join(SRC, 'photo-convert.ts'), 'utf8'))
      .split('\n')
      .filter((l) => !/^\s*(\/\/|\/?\*)/.test(l))
      .join('\n');
    expect(code.match(/import[^;]*from 'node:child_process'/g)).toEqual([
      "import { execFile } from 'node:child_process'",
    ]);
    expect(code.match(/\bexecFile\(/g)).toHaveLength(1);
    expect(code).toMatch(/execFile\(\s*'\/usr\/bin\/sips',/);
    expect(code).toMatch(/shell: false/);
    expect(code).not.toMatch(/\b(spawn|fork|exec|execSync|execFileSync|spawnSync)\b/);
  });
});
