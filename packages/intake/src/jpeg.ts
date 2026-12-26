// Photos made small on this computer: a small baseline JPEG encoder (ITU-T T.81, annex K tables),
// and how the phone was held (EXIF, tag 0x0112). A page as a JPEG is about a tenth of its PNG, so a
// photo or a scan fits in what every app takes as one result.
import type { RawImage } from './png.js';

const ZIGZAG = [
  0, 1, 8, 16, 9, 2, 3, 10, 17, 24, 32, 25, 18, 11, 4, 5, 12, 19, 26, 33, 40, 48, 41, 34, 27, 20,
  13, 6, 7, 14, 21, 28, 35, 42, 49, 56, 57, 50, 43, 36, 29, 22, 15, 23, 30, 37, 44, 51, 58, 59, 52,
  45, 38, 31, 39, 46, 53, 60, 61, 54, 47, 55, 62, 63,
];
// Tables K.1 and K.2, in rows.
const LUMA = [
  16, 11, 10, 16, 24, 40, 51, 61, 12, 12, 14, 19, 26, 58, 60, 55, 14, 13, 16, 24, 40, 57, 69, 56,
  14, 17, 22, 29, 51, 87, 80, 62, 18, 22, 37, 56, 68, 109, 103, 77, 24, 35, 55, 64, 81, 104, 113,
  92, 49, 64, 78, 87, 103, 121, 120, 101, 72, 92, 95, 98, 112, 100, 103, 99,
];
const CHROMA = [
  17, 18, 24, 47, 99, 99, 99, 99, 18, 21, 26, 66, 99, 99, 99, 99, 24, 26, 56, 99, 99, 99, 99, 99,
  47, 66, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99,
  99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99,
];
// Tables K.3 to K.6: how many codes of each length, and what they stand for.
const hex = (s: string) => [...Buffer.from(s.replace(/\s/g, ''), 'hex')];
const DC_LUMA = [hex('00010501010101010100000000000000'), hex('000102030405060708090a0b')] as const;
const DC_CHROMA = [
  hex('00030101010101010101010000000000'),
  hex('000102030405060708090a0b'),
] as const;
const AC_LUMA = [
  hex('0002010303020403050504040000017d'),
  hex(`0102030004110512213141061351610722711432
    8191a1082342b1c11552d1f02433627282090a161718191a25262728292a3435363738393a434445464748494a5354
    55565758595a636465666768696a737475767778797a838485868788898a92939495969798999aa2a3a4a5a6a7a8a9
    aab2b3b4b5b6b7b8b9bac2c3c4c5c6c7c8c9cad2d3d4d5d6d7d8d9dae1e2e3e4e5e6e7e8e9eaf1f2f3f4f5f6f7f8f9
    fa`),
] as const;
const AC_CHROMA = [
  hex('00020102040403040705040400010277'),
  hex(`0001020311040521310612415107617113223281
    08144291a1b1c109233352f0156272d10a162434e125f11718191a262728292a35363738393a434445464748494a53
    5455565758595a636465666768696a737475767778797a82838485868788898a92939495969798999aa2a3a4a5a6a7
    a8a9aab2b3b4b5b6b7b8b9bac2c3c4c5c6c7c8c9cad2d3d4d5d6d7d8d9dae2e3e4e5e6e7e8e9eaf2f3f4f5f6f7f8f9
    fa`),
] as const;

type Codes = { code: Uint16Array; size: Uint8Array };
function codesOf([counts, values]: readonly [number[], number[]]): Codes {
  const code = new Uint16Array(256);
  const size = new Uint8Array(256);
  let next = 0;
  let k = 0;
  counts.forEach((n, i) => {
    for (let j = 0; j < n; j++) {
      code[values[k]!] = next++;
      size[values[k++]!] = i + 1;
    }
    next <<= 1;
  });
  return { code, size };
}

/** cos((2x + 1) u pi / 16), scaled for the transform, by u and x. */
const COS = Float64Array.from({ length: 64 }, (_, i) => {
  const u = i >> 3;
  return Math.cos(((2 * (i & 7) + 1) * u * Math.PI) / 16) * (u ? 0.5 : Math.SQRT1_2 / 2);
});

/** A baseline JPEG of the image: gray, or color with the color at half the detail (4:2:0). */
export function encodeJpeg(img: RawImage, quality = 80): Buffer {
  const { width, height, channels, data } = img;
  const scale = quality < 50 ? 5000 / quality : 200 - quality * 2;
  const table = (base: number[]) =>
    base.map((q) => Math.min(255, Math.max(1, Math.floor((q * scale + 50) / 100))));
  const quant = [table(LUMA), table(CHROMA)];
  const color = channels === 3;

  const out: number[] = [];
  const marker = (code: number, body: number[]) => {
    out.push(0xff, code, (body.length + 2) >> 8, (body.length + 2) & 255);
    for (const b of body) out.push(b);
  };
  out.push(0xff, 0xd8);
  marker(0xe0, [0x4a, 0x46, 0x49, 0x46, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0]);
  quant.slice(0, color ? 2 : 1).forEach((q, i) => marker(0xdb, [i, ...ZIGZAG.map((z) => q[z]!)]));
  const size = [8, height >> 8, height & 255, width >> 8, width & 255];
  marker(0xc0, color ? [...size, 3, 1, 0x22, 0, 2, 0x11, 1, 3, 0x11, 1] : [...size, 1, 1, 0x11, 0]);
  const huffman = color
    ? ([DC_LUMA, AC_LUMA, DC_CHROMA, AC_CHROMA] as const)
    : ([DC_LUMA, AC_LUMA] as const);
  huffman.forEach(([counts, values], i) =>
    marker(0xc4, [((i & 1) << 4) | (i >> 1), ...counts, ...values]),
  );
  marker(0xda, color ? [3, 1, 0, 2, 0x11, 3, 0x11, 0, 63, 0] : [1, 1, 0, 0, 63, 0]);

  const parts: Buffer[] = [Buffer.from(out)];
  let buf = Buffer.allocUnsafe(1 << 16);
  let at = 0;
  let bits = 0;
  let filled = 0;
  const put = (code: number, length: number) => {
    bits = (bits << length) | code;
    filled += length;
    while (filled >= 8) {
      const byte = (bits >> (filled - 8)) & 255;
      if (at > buf.length - 2) {
        parts.push(buf.subarray(0, at));
        buf = Buffer.allocUnsafe(1 << 16);
        at = 0;
      }
      buf[at++] = byte;
      if (byte === 255) buf[at++] = 0;
      filled -= 8;
    }
    bits &= (1 << filled) - 1;
  };

  const block = new Float64Array(64);
  const half = new Float64Array(64);
  const coded = new Int32Array(64);
  const write = (dcBefore: number, q: number[], dc: Codes, ac: Codes): number => {
    for (let y = 0; y < 8; y++) {
      for (let u = 0; u < 8; u++) {
        let sum = 0;
        for (let x = 0; x < 8; x++) sum += block[y * 8 + x]! * COS[u * 8 + x]!;
        half[y * 8 + u] = sum;
      }
    }
    for (let u = 0; u < 8; u++) {
      for (let v = 0; v < 8; v++) {
        let sum = 0;
        for (let y = 0; y < 8; y++) sum += half[y * 8 + u]! * COS[v * 8 + y]!;
        coded[v * 8 + u] = Math.round(sum / q[v * 8 + u]!);
      }
    }
    const value = (v: number, length: number) => put(v < 0 ? v + (1 << length) - 1 : v, length);
    const lengthOf = (v: number) => 32 - Math.clz32(Math.abs(v));
    const diff = coded[0]! - dcBefore;
    const n = lengthOf(diff);
    put(dc.code[n]!, dc.size[n]!);
    if (n) value(diff, n);
    let zeros = 0;
    for (let k = 1; k < 64; k++) {
      const v = coded[ZIGZAG[k]!]!;
      if (!v) {
        zeros++;
        continue;
      }
      for (; zeros > 15; zeros -= 16) put(ac.code[0xf0]!, ac.size[0xf0]!);
      const length = lengthOf(v);
      const symbol = (zeros << 4) | length;
      put(ac.code[symbol]!, ac.size[symbol]!);
      value(v, length);
      zeros = 0;
    }
    if (zeros) put(ac.code[0]!, ac.size[0]!);
    return coded[0]!;
  };

  const dcL = codesOf(DC_LUMA);
  const acL = codesOf(AC_LUMA);
  const dcC = codesOf(DC_CHROMA);
  const acC = codesOf(AC_CHROMA);
  const clampX = (x: number) => (x < width ? x : width - 1);
  const clampY = (y: number) => (y < height ? y : height - 1);
  let [dcY, dcB, dcR] = [0, 0, 0];
  const luma = (x0: number, y0: number) => {
    for (let y = 0; y < 8; y++) {
      const row = clampY(y0 + y) * width;
      for (let x = 0; x < 8; x++) {
        const i = (row + clampX(x0 + x)) * channels;
        block[y * 8 + x] =
          (color ? 0.299 * data[i]! + 0.587 * data[i + 1]! + 0.114 * data[i + 2]! : data[i]!) - 128;
      }
    }
    dcY = write(dcY, quant[0]!, dcL, acL);
  };
  const chroma = (x0: number, y0: number, r: number, g: number, b: number) => {
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        let sum = 0;
        for (let k = 0; k < 4; k++) {
          const py = clampY(y0 + 2 * y + (k >> 1));
          const i = (py * width + clampX(x0 + 2 * x + (k & 1))) * 3;
          sum += r * data[i]! + g * data[i + 1]! + b * data[i + 2]!;
        }
        block[y * 8 + x] = sum / 4;
      }
    }
  };
  const step = color ? 16 : 8;
  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      luma(x, y);
      if (!color) continue;
      luma(x + 8, y);
      luma(x, y + 8);
      luma(x + 8, y + 8);
      chroma(x, y, -0.168736, -0.331264, 0.5);
      dcB = write(dcB, quant[1]!, dcC, acC);
      chroma(x, y, 0.5, -0.418688, -0.081312);
      dcR = write(dcR, quant[1]!, dcC, acC);
    }
  }
  if (filled) put((1 << (8 - filled)) - 1, 8 - filled);
  parts.push(buf.subarray(0, at), Buffer.from([0xff, 0xd9]));
  return Buffer.concat(parts);
}

/** The markers of a JPEG before its pixels: the code and where the body is. */
function* markers(bytes: Uint8Array): Generator<{ code: number; body: Uint8Array }> {
  for (let i = 2; i + 4 <= bytes.length;) {
    if (bytes[i] !== 0xff) return;
    const code = bytes[i + 1]!;
    if (code === 0xff) {
      i++;
      continue;
    }
    if (code === 0xda || code === 0xd9) return;
    const length = (bytes[i + 2]! << 8) | bytes[i + 3]!;
    if (length < 2) return;
    yield { code, body: bytes.subarray(i + 4, i + 2 + length) };
    i += 2 + length;
  }
}

/** Width, height and channels, from the frame header. */
export function jpegSize(
  bytes: Uint8Array,
): { width: number; height: number; channels: number } | undefined {
  for (const { code, body } of markers(bytes)) {
    // SOF0 to SOF15, without the three codes among them that mean something else.
    if (code < 0xc0 || code > 0xcf || code === 0xc4 || code === 0xc8 || code === 0xcc) continue;
    if (body.length < 6) return undefined;
    const height = (body[1]! << 8) | body[2]!;
    const width = (body[3]! << 8) | body[4]!;
    return width && height ? { width, height, channels: body[5]! } : undefined;
  }
  return undefined;
}

/** How the picture must be turned to be upright (EXIF, 1 to 8; 1: it already is). */
export function jpegOrientation(bytes: Uint8Array): number {
  for (const { code, body } of markers(bytes)) {
    if (code !== 0xe1) continue;
    const exif = Buffer.from(body.buffer, body.byteOffset, body.byteLength);
    if (exif.subarray(0, 6).toString('latin1') !== 'Exif\0\0') continue;
    const tiff = exif.subarray(6);
    try {
      const little = tiff.toString('latin1', 0, 2) === 'II';
      const u16 = (o: number) => (little ? tiff.readUInt16LE(o) : tiff.readUInt16BE(o));
      const u32 = (o: number) => (little ? tiff.readUInt32LE(o) : tiff.readUInt32BE(o));
      const ifd = u32(4);
      for (let k = 0; k < u16(ifd); k++) {
        const entry = ifd + 2 + 12 * k;
        if (u16(entry) !== 0x0112) continue;
        const value = u16(entry + 8);
        return value >= 1 && value <= 8 ? value : 1;
      }
    } catch {
      return 1; // cut short
    }
  }
  return 1;
}

/** The picture upright, from how it was held (EXIF orientation 1 to 8). */
export function upright(img: RawImage, orientation: number): RawImage {
  if (orientation === 1) return img;
  const { width: w, height: h, channels, data } = img;
  const turned = orientation >= 5;
  const [W, H] = turned ? [h, w] : [w, h];
  const out = new Uint8Array(data.length);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      // Where this pixel of the upright picture is in the one taken.
      let [sx, sy] = turned ? [y, x] : [x, y];
      if (orientation === 2 || orientation === 3 || orientation === 7 || orientation === 8) {
        sx = w - 1 - sx;
      }
      if (orientation === 3 || orientation === 4 || orientation === 6 || orientation === 7) {
        sy = h - 1 - sy;
      }
      const from = (sy * w + sx) * channels;
      const to = (y * W + x) * channels;
      for (let c = 0; c < channels; c++) out[to + c] = data[from + c]!;
    }
  }
  return { width: W, height: H, channels, data: out };
}
