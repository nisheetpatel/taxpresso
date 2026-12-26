// Phone photos and scans: whatever their size, a picture small enough for every app that shows
// Taxpresso's results, upright, with nothing sent anywhere. Every image is made here.
import { deflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import {
  encodeJpeg,
  encodePng,
  imageForClaude,
  jpegOrientation,
  MAX_IMAGE_BYTES,
  readForReview,
  readPhoto,
  type RawImage,
} from '../src/index.js';

/** Paper with lines of "text", a red corner at the top left, and grain as from a camera. */
function page(width: number, height: number, channels: 1 | 3 = 3, grain = 12): RawImage {
  const data = new Uint8Array(width * height * channels);
  let seed = 7;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      const noise = grain ? (seed % (2 * grain)) - grain : 0;
      const corner = x < width / 5 && y < height / 5;
      const ink = y % 40 < 12 && (x >> 3) % 3 !== 0;
      for (let c = 0; c < channels; c++) {
        const base = corner ? (c === 0 ? 200 : 30) : ink ? 40 : 225;
        data[(y * width + x) * channels + c] = Math.max(0, Math.min(255, base + noise));
      }
    }
  }
  return { width, height, channels, data };
}
const at = (img: RawImage, x: number, y: number) => {
  const i = (Math.floor(y * img.height) * img.width + Math.floor(x * img.width)) * img.channels;
  return [...img.data.subarray(i, i + img.channels)];
};
/** The same JPEG with an EXIF note of how the phone was held. */
function heldAs(jpeg: Buffer, orientation: number): Buffer {
  const tiff = Buffer.alloc(26);
  tiff.write('MM', 0, 'latin1');
  tiff.writeUInt16BE(42, 2);
  tiff.writeUInt32BE(8, 4);
  tiff.writeUInt16BE(1, 8);
  tiff.writeUInt16BE(0x0112, 10);
  tiff.writeUInt16BE(3, 12);
  tiff.writeUInt32BE(1, 14);
  tiff.writeUInt16BE(orientation, 18);
  const body = Buffer.concat([Buffer.from('Exif\0\0', 'latin1'), tiff]);
  const head = Buffer.from([0xff, 0xe1, 0, 0]);
  head.writeUInt16BE(body.length + 2, 2);
  return Buffer.concat([jpeg.subarray(0, 2), head, body, jpeg.subarray(2)]);
}

describe('a JPEG made here', () => {
  it.each([1, 3] as const)(
    'with %i channel(s) reads back as the same picture',
    async (channels) => {
      const img = page(203, 141, channels, 0); // not a multiple of 8 or 16
      const back = await readPhoto(encodeJpeg(img, 90));
      expect([back?.width, back?.height]).toEqual([203, 141]);
      for (const [x, y] of [
        [0.05, 0.05],
        [0.9, 0.95],
        [0.5, 0.52],
      ] as const) {
        const want = at(img, x, y);
        at(back!, x, y).forEach((v, c) => {
          const expected = want[want.length === 1 ? 0 : c]!;
          expect(Math.abs(v - expected)).toBeLessThan(40);
        });
      }
    },
  );
});

describe('a photo of a document', () => {
  it('of any size comes out small enough, whole and legible', async () => {
    const photo = encodeJpeg(page(3024, 4032), 95);
    expect(photo.length).toBeGreaterThan(MAX_IMAGE_BYTES);
    const r = await readForReview(photo, 'IMG_1234.jpg');
    expect(r.problem).toBeUndefined();
    const image = r.items[0]!.image!;
    expect(image.data.length).toBeLessThanOrEqual(MAX_IMAGE_BYTES);
    const back = (await readPhoto(image.data))!;
    expect(back.height / back.width).toBeCloseTo(4032 / 3024, 1);
    expect(Math.max(back.width, back.height)).toBeGreaterThanOrEqual(1200);
  });

  it('is turned upright, however the phone was held', async () => {
    const jpeg = encodeJpeg(page(320, 200, 3, 0), 92);
    const corner: Record<number, [number, number]> = {
      1: [0.05, 0.05],
      2: [0.95, 0.05],
      3: [0.95, 0.95],
      4: [0.05, 0.95],
      5: [0.05, 0.05],
      6: [0.95, 0.05],
      7: [0.95, 0.95],
      8: [0.05, 0.95],
    };
    for (const [o, [x, y]] of Object.entries(corner)) {
      const held = heldAs(jpeg, Number(o));
      expect(jpegOrientation(held)).toBe(Number(o));
      const r = await readForReview(held, 'photo.jpg');
      const img = (await readPhoto(r.items[0]!.image!.data))!;
      expect([img.width, img.height]).toEqual(Number(o) >= 5 ? [200, 320] : [320, 200]);
      const [red, green] = at(img, x, y);
      expect(red! - green!, `orientation ${o}`).toBeGreaterThan(80);
    }
  });

  it('small and upright already is passed on as it is', async () => {
    const jpeg = encodeJpeg(page(400, 300), 80);
    const r = await readForReview(jpeg, 'photo.jpg');
    expect(r.items[0]!.image).toEqual({ mimeType: 'image/jpeg', data: jpeg });
  });

  it('with no picture in it says so instead of failing', async () => {
    const photo = encodeJpeg(page(3024, 4032), 95);
    const r = await readForReview(
      Buffer.concat([photo.subarray(0, 20), Buffer.alloc(900_000)]),
      'x.jpg',
    );
    expect(r.problem).toBe('unreadable');
  });
});

describe('a screenshot', () => {
  it('too large as a PNG comes out small enough, transparent parts white', async () => {
    const [w, h] = [2400, 1600];
    const rows = Buffer.alloc((w * 4 + 1) * h);
    let seed = 3;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * (w * 4 + 1) + 1 + x * 4;
        seed = (seed * 1103515245 + 12345) & 0x7fffffff;
        if (x < w / 2) rows.set([seed & 255, (seed >> 8) & 255, 60, 255], i);
      }
    }
    // A PNG with an alpha channel: encodePng's, with its header and pixels replaced.
    const base = encodePng({ width: 1, height: 1, channels: 3, data: new Uint8Array(3) });
    const png = pngOf(base, w, h, 6, rows);
    expect(png.length).toBeGreaterThan(MAX_IMAGE_BYTES);
    const r = await readForReview(png, 'Screenshot.png');
    expect(r.problem).toBeUndefined();
    const image = r.items[0]!.image!;
    expect(image.data.length).toBeLessThanOrEqual(MAX_IMAGE_BYTES);
    expect(Math.min(...at((await readPhoto(image.data))!, 0.9, 0.5))).toBeGreaterThan(240);
  });
});

describe('a scanned page', () => {
  it('with grain stays under the limit', () => {
    const image = imageForClaude(page(2480, 3508))!;
    expect(image.data.length).toBeLessThanOrEqual(MAX_IMAGE_BYTES);
    // Two pages in one answer, as text (base64): under the megabyte an app may take.
    expect(2 * Math.ceil(MAX_IMAGE_BYTES / 3) * 4).toBeLessThan(1_000_000);
  });
});

const CRC = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function chunk(type: string, data: Buffer): Buffer {
  const body = Buffer.concat([Buffer.from(type, 'latin1'), data]);
  let c = 0xffffffff;
  for (const b of body) c = CRC[(c ^ b) & 255]! ^ (c >>> 8);
  const out = Buffer.alloc(8);
  out.writeUInt32BE(data.length, 0);
  out.writeUInt32BE((c ^ 0xffffffff) >>> 0, 4);
  return Buffer.concat([out.subarray(0, 4), body, out.subarray(4)]);
}
function pngOf(base: Buffer, w: number, h: number, colorType: number, rows: Buffer): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = colorType;
  return Buffer.concat([
    base.subarray(0, 8),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(rows, { level: 1 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}
