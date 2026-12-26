// The pixels of a phone photo (JPEG) or a screenshot (PNG), upright. No decoder of our own for
// JPEG: PDF.js has one, so the photo is put in the smallest PDF there is and read from there.
import { inflateSync } from 'node:zlib';
import { jpegOrientation, jpegSize, upright } from './jpeg.js';
import { largestImage, openPdf } from './pdf.js';
import type { RawImage } from './png.js';

/** More pixels than any phone takes: refused rather than filling the memory. */
const MAX_PIXELS = 120_000_000;
const isPng = (b: Uint8Array) => b[0] === 0x89 && b[1] === 0x50;

/** Whether the file can be shown as it is: nothing in it says that it must be turned. */
export const photoAsIs = (bytes: Uint8Array): boolean =>
  isPng(bytes) || jpegOrientation(bytes) === 1;

/** The picture in a JPEG or PNG file, upright, or undefined when it can't be read. */
export async function readPhoto(bytes: Uint8Array): Promise<RawImage | undefined> {
  try {
    if (isPng(bytes)) return readPng(bytes);
    const image = await readJpeg(bytes);
    return image && upright(image, jpegOrientation(bytes));
  } catch {
    return undefined;
  }
}

async function readJpeg(bytes: Uint8Array): Promise<RawImage | undefined> {
  const size = jpegSize(bytes);
  if (!size || size.width * size.height > MAX_PIXELS) return undefined;
  const { width, height, channels } = size;
  const space = channels === 1 ? 'DeviceGray' : channels === 4 ? 'DeviceCMYK' : 'DeviceRGB';
  const draw = `${width} 0 0 ${height} 0 0 cm /I Do`;
  const objects: (string | Uint8Array)[][] = [
    ['<</Type/Catalog/Pages 2 0 R>>'],
    ['<</Type/Pages/Kids[3 0 R]/Count 1>>'],
    [
      `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${width} ${height}]/Contents 4 0 R/Resources<</XObject<</I 5 0 R>>>>>>`,
    ],
    [`<</Length ${draw.length}>>stream\n${draw}\nendstream`],
    [
      `<</Type/XObject/Subtype/Image/Width ${width}/Height ${height}/ColorSpace/${space}/BitsPerComponent 8/Filter/DCTDecode/Length ${bytes.length}>>stream\n`,
      bytes,
      '\nendstream',
    ],
  ];
  const parts: Buffer[] = [Buffer.from('%PDF-1.4\n')];
  let length = parts[0]!.length;
  const offsets: number[] = [];
  const add = (part: string | Uint8Array) => {
    const b = typeof part === 'string' ? Buffer.from(part, 'latin1') : Buffer.from(part);
    parts.push(b);
    length += b.length;
  };
  objects.forEach((body, i) => {
    offsets.push(length);
    add(`${i + 1} 0 obj\n`);
    body.forEach(add);
    add('\nendobj\n');
  });
  const start = length;
  add(
    `xref\n0 6\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<</Size 6/Root 1 0 R>>\nstartxref\n${start}\n%%EOF`,
  );
  const { pdfjs, task } = await openPdf(new Uint8Array(Buffer.concat(parts)));
  try {
    const doc = await task.promise;
    const image = await largestImage(pdfjs, await doc.getPage(1));
    return image && image.width === width && image.height === height ? image : undefined;
  } finally {
    await task.destroy();
  }
}

/** A PNG's pixels on white, for every kind but the rare interlaced one. */
function readPng(bytes: Uint8Array): RawImage | undefined {
  const file = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const width = file.readUInt32BE(16);
  const height = file.readUInt32BE(20);
  const [depth, kind, , , interlaced] = file.subarray(24, 29) as unknown as number[];
  const samples = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[kind!];
  if (!samples || !depth || interlaced || !width || !height || width * height > MAX_PIXELS) {
    return undefined;
  }
  const data: Buffer[] = [];
  let palette: Buffer | undefined;
  let clear: Buffer | undefined;
  for (let i = 8; i + 12 <= file.length;) {
    const length = file.readUInt32BE(i);
    const type = file.toString('latin1', i + 4, i + 8);
    const body = file.subarray(i + 8, i + 8 + length);
    if (type === 'IDAT') data.push(body);
    else if (type === 'PLTE') palette = body;
    else if (type === 'tRNS') clear = body;
    else if (type === 'IEND') break;
    i += 12 + length;
  }
  const rowBytes = Math.ceil((width * samples * depth) / 8);
  const step = Math.max(1, (samples * depth) >> 3);
  const raw = inflateSync(Buffer.concat(data), { maxOutputLength: (rowBytes + 1) * height });
  if (raw.length < (rowBytes + 1) * height) return undefined;
  const channels = kind === 0 || kind === 4 ? 1 : 3;
  const out = new Uint8Array(width * height * channels);
  let above = new Uint8Array(rowBytes);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (rowBytes + 1)]!;
    const row = new Uint8Array(raw.subarray(y * (rowBytes + 1) + 1, (y + 1) * (rowBytes + 1)));
    for (let i = 0; i < rowBytes; i++) {
      const left = i >= step ? row[i - step]! : 0;
      const up = above[i]!;
      const corner = i >= step ? above[i - step]! : 0;
      row[i]! += [0, left, up, (left + up) >> 1, paeth(left, up, corner)][filter] ?? 0;
    }
    above = row;
    const sample = (i: number) => {
      if (depth === 8) return row[i]!;
      if (depth === 16) return row[i * 2]!;
      const value =
        (row[(i * depth) >> 3]! >> (8 - depth - ((i * depth) & 7))) & ((1 << depth) - 1);
      return kind === 3 ? value : Math.round((value * 255) / ((1 << depth) - 1));
    };
    for (let x = 0; x < width; x++) {
      const to = (y * width + x) * channels;
      const from = x * samples;
      const entry = sample(from);
      const alpha =
        kind === 4
          ? sample(from + 1)
          : kind === 6
            ? sample(from + 3)
            : kind === 3
              ? (clear?.[entry] ?? 255)
              : 255;
      for (let c = 0; c < channels; c++) {
        const v = kind === 3 ? (palette?.[entry * 3 + c] ?? 0) : sample(from + c);
        out[to + c] = alpha === 255 ? v : Math.round((v * alpha + 255 * (255 - alpha)) / 255);
      }
    }
  }
  return { width, height, channels, data: out };
}

function paeth(a: number, b: number, c: number): number {
  const p = a + b - c;
  const [pa, pb, pc] = [Math.abs(p - a), Math.abs(p - b), Math.abs(p - c)];
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
}
