// PDF.js as Taxpresso uses it, on this computer only: the bytes of one file, no address, no font,
// character map or WebAssembly to fetch.
import { getResolvedPDFJS } from 'unpdf';
import type { RawImage } from './png.js';

export type PdfJs = Awaited<ReturnType<typeof getResolvedPDFJS>>;
type PdfPage = Awaited<ReturnType<Awaited<ReturnType<PdfJs['getDocument']>['promise']>['getPage']>>;

interface PdfImageObject {
  width: number;
  height: number;
  kind?: number;
  data?: Uint8Array | Uint8ClampedArray;
}

/** The largest image drawn on a page, as 8-bit gray or RGB pixels. */
export async function largestImage(pdfjs: PdfJs, page: PdfPage): Promise<RawImage | undefined> {
  const ops = await page.getOperatorList();
  let best: PdfImageObject | undefined;
  for (let i = 0; i < ops.fnArray.length; i++) {
    const fn = ops.fnArray[i];
    const args = ops.argsArray[i] as unknown[] | null;
    let obj: PdfImageObject | undefined;
    if (fn === pdfjs.OPS.paintImageXObject && typeof args?.[0] === 'string') {
      const key = args[0];
      const store = key.startsWith('g_') ? page.commonObjs : page.objs;
      obj = await Promise.race([
        new Promise<PdfImageObject | undefined>((resolve) => {
          store.get(key, (o: unknown) => resolve(o as PdfImageObject));
        }),
        new Promise<undefined>((resolve) => setTimeout(() => resolve(undefined), 5000).unref()),
      ]);
    } else if (fn === pdfjs.OPS.paintInlineImageXObject) {
      obj = args?.[0] as PdfImageObject | undefined;
    }
    if (obj?.data && obj.width > 0 && obj.height > 0) {
      if (!best || obj.width * obj.height > best.width * best.height) best = obj;
    }
  }
  if (!best?.data) return undefined;
  const { width, height, data } = best;
  const n = width * height;
  // PDF.js image kinds: 1 = 1 bit gray (rows padded to bytes), 2 = RGB, 3 = RGBA.
  if (best.kind === 1 || data.length === Math.ceil(width / 8) * height) {
    const out = new Uint8Array(n);
    const rowBytes = Math.ceil(width / 8);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const bit = (data[y * rowBytes + (x >> 3)]! >> (7 - (x & 7))) & 1;
        out[y * width + x] = bit ? 255 : 0;
      }
    }
    return { width, height, channels: 1, data: out };
  }
  if (data.length === n * 3) return { width, height, channels: 3, data: Uint8Array.from(data) };
  if (data.length === n * 4) {
    const out = new Uint8Array(n * 3);
    for (let i = 0; i < n; i++) {
      out[i * 3] = data[i * 4]!;
      out[i * 3 + 1] = data[i * 4 + 1]!;
      out[i * 3 + 2] = data[i * 4 + 2]!;
    }
    return { width, height, channels: 3, data: out };
  }
  if (data.length === n) return { width, height, channels: 1, data: Uint8Array.from(data) };
  return undefined;
}

/** Opens a PDF from its bytes. */
export async function openPdf(bytes: Uint8Array) {
  const pdfjs = await getResolvedPDFJS();
  const task = pdfjs.getDocument({
    // A copy: PDF.js may take ownership of the buffer it is given.
    data: new Uint8Array(bytes),
    // Read this file and nothing else: no URLs, no font, character map or WebAssembly downloads.
    useWasm: false,
    useSystemFonts: false,
    isOffscreenCanvasSupported: false,
    isImageDecoderSupported: false,
    enableXfa: false,
    disableFontFace: true,
    stopAtErrors: false,
    verbosity: 0,
  });
  return { pdfjs, task };
}
