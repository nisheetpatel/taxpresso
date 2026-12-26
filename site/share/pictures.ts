// The picture a link shows in a chat or on Reddit (og:image), one per page and language: the page's
// question, its drawing and its short address. The build draws them (site/build.ts) from the words
// and drawings of the pages themselves; none is kept in the repository.
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import opentype, { type Font } from 'opentype.js';
import sharp from 'sharp';
import { HERO_CUP, JARS, ONE_WAY, RINGS, SOPHIE } from '../src/posters.ts';
import { SHARE, SHARE_SIZE, type SharePage } from '../src/share.ts';
import type { Lang } from '../src/content.ts';

const [INK, PAPER] = ['#2a170e', '#fbf6ee'];
const { width: W, height: H } = SHARE_SIZE;
const SIDE = 64;
const TIGHT = { letterSpacing: -0.045 };

/** Geist in its heaviest weight here, whose outlines are drawn as shapes: no font at drawing time. */
export async function heavyGeist(): Promise<Font> {
  const dir = path.dirname(
    createRequire(import.meta.url).resolve('@fontsource/geist/package.json'),
  );
  const file = await readFile(path.join(dir, 'files', 'geist-latin-800-normal.woff'));
  return opentype.parse(new Uint8Array(file).buffer);
}

const line = (font: Font, text: string, x: number, y: number, size: number, color: string) =>
  `<path fill="${color}" d="${font.getPath(text, x, y, size, TIGHT).toPathData(1)}"/>`;

/** The title at the largest size at which it fits the room in three lines, or four when
 * three would make it small. */
export function lay(font: Font, title: string, room: { width: number; height: number }) {
  // A no-break space holds its words together, but has to be drawn as a space.
  const words = title.split(' ');
  for (let size = 132; size > 40; size -= 4) {
    const wide = (s: string) => font.getAdvanceWidth(s.replaceAll('\u00a0', ' '), size, TIGHT);
    const lines: string[] = [];
    for (const word of words) {
      const last = lines.at(-1);
      // Two sentences: a line each.
      if (last !== undefined && !last.endsWith('.') && wide(`${last} ${word}`) <= room.width)
        lines[lines.length - 1] = `${last} ${word}`;
      else lines.push(word);
    }
    if (
      lines.length <= (size < 84 ? 4 : 3) &&
      lines.length * size <= room.height &&
      lines.every((l) => wide(l) <= room.width)
    )
      return { size, lines: lines.map((l) => l.replaceAll('\u00a0', ' ')) };
  }
  throw new Error(`share picture: no room for "${title}"`);
}

/** One of the pages' drawings, `width` wide, its top left corner at x, y. */
function drawing(art: string, x: number, y: number, width: number): string {
  const box = /viewBox="([-\d.]+) ([-\d.]+) ([\d.]+) ([\d.]+)"/.exec(art)!;
  const [left, top, wide] = box.slice(1).map(Number) as [number, number, number];
  const inside = art.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
  const k = width / wide;
  return `<g transform="translate(${x} ${y}) scale(${k}) translate(${-left} ${-top})">${inside}</g>`;
}

const COIN = (x: number, y: number, turn: number) =>
  `<g transform="translate(${x} ${y}) rotate(${turn})"><circle r="46" fill="#b98549"/><circle cx="-6" cy="-6" r="46" fill="#f8c640"/><path d="M-26 -6H14M-6 -26V14" stroke="${INK}" stroke-width="11" stroke-linecap="round"/></g>`;
/** Coins on their way into the cup, not out of it. */
const SAVED = `<g transform="translate(690 262)"><path d="M370 70h36q80 0 80 80t-80 80h-54" fill="none" stroke="${PAPER}" stroke-width="38"/><path d="M0 0h400l-24 308q-5 60-62 60H86q-57 0-62-60z" fill="${PAPER}"/><ellipse cx="200" cy="4" rx="200" ry="34" fill="#eadccb"/><ellipse cx="200" cy="8" rx="172" ry="25" fill="#5a3422"/></g>${COIN(810, 190, -10)}${COIN(918, 96, 8)}${COIN(1006, 206, 14)}`;

/** Every commune as a bean, from the least tax to the most, along the bottom of the picture. */
function beans(taxes: readonly number[]): string {
  const [least, most] = [Math.min(...taxes), Math.max(...taxes)];
  const [size, step] = [5.2, 10.4];
  const columns = Math.floor((W - 2 * SIDE) / step);
  const heights = new Map<number, number>();
  return taxes
    .map((tax, i) => {
      const column = Math.round(((tax - least) / (most - least)) * columns);
      const n = heights.get(column) ?? 0;
      heights.set(column, n + 1);
      const y = 424 + (n % 2 ? 1 : -1) * Math.ceil(n / 2) * size * 1.42;
      return `<ellipse rx="${size}" ry="${size * 0.74}" fill="${i % 9 ? '#b98549' : '#f8c640'}" transform="translate(${(SIDE + column * step).toFixed(1)} ${y.toFixed(1)}) rotate(${(i * 137) % 360})"/>`;
    })
    .join('');
}

interface Look {
  ground: string;
  ink: string;
  /** The title's room; the drawing has the rest. */
  room: { width: number; height: number };
  art: string;
}

function look(page: SharePage, taxes: readonly number[]): Look {
  const wide = { width: W - 2 * SIDE, height: 230 };
  const half = { width: 590, height: 420 };
  switch (page) {
    case 'home':
      return { ground: '#f8c640', ink: INK, room: half, art: drawing(HERO_CUP, 650, -40, 780) };
    case '3a':
      return { ground: '#bcd59a', ink: INK, room: half, art: SAVED };
    case 'married':
      return { ground: '#f5b5a6', ink: INK, room: half, art: drawing(RINGS, 600, 110, 640) };
    case 'communes':
      return { ground: INK, ink: PAPER, room: wide, art: beans(taxes) };
    case 'payout':
      return { ground: '#bcd59a', ink: INK, room: half, art: drawing(JARS, 680, 236, 480) };
    case 'source-tax':
      return { ground: PAPER, ink: INK, room: half, art: drawing(ONE_WAY, 650, 218, 550) };
    case 'demo':
      return { ground: '#a6d0ea', ink: INK, room: half, art: drawing(SOPHIE, 590, 190, 600) };
  }
}

/** The picture as SVG; `taxes` is what the communes page shows, in whole francs. */
export function drawn(font: Font, page: SharePage, lang: Lang, taxes: readonly number[]): string {
  const { ground, ink, room, art } = look(page, taxes);
  const { title, address } = SHARE[page](lang);
  const { size, lines } = lay(font, title, room);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><style>.p-shade{fill:${INK};fill-opacity:.16}.p-check{fill:none;stroke:#d7a86e;stroke-width:52;stroke-linecap:round;stroke-linejoin:round}</style><rect width="${W}" height="${H}" fill="${ground}"/>${art}${lines
    .map((text, i) => line(font, text, SIDE, SIDE + size * (0.78 + i * 0.98), size, ink))
    .join('')}${line(font, address, SIDE, H - 48, 38, ink)}</svg>`;
}

export const picture = (svg: string): Promise<Buffer> =>
  sharp(Buffer.from(svg)).png({ palette: true, colours: 64 }).toBuffer();
