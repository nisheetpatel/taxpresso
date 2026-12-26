// The beans of the communes page: where each one lies, how it is drawn, and the picture "Save the
// picture" makes of them, on the visitor's own computer.
import { lines } from './picture.js';

export const COLORS = {
  ground: '#2a170e',
  bean: '#a9713c',
  crease: '#2a170e',
  canton: '#f8c640',
  you: '#ef5a3e',
  over: '#ffffff',
  text: '#fbf6ee',
};

export interface Bean {
  tax: number;
  x: number;
  y: number;
  turn: number;
}

/**
 * A place for every bean: a column per amount of tax, filled from the middle, at the largest size
 * at which the highest column fits. `near` says which beans lie closest to the middle (0 first).
 */
export function arrange<B extends { tax: number }>(
  beans: readonly B[],
  box: { x: number; y: number; width: number; height: number; largest: number },
  near: (b: B) => number,
): { size: number; at: Map<B, { x: number; y: number }> } {
  const taxes = beans.map((b) => b.tax);
  const [least, most] = [Math.min(...taxes), Math.max(...taxes)];
  for (let size = box.largest; ; size -= 0.25) {
    const step = size * 2;
    const last = (box.width - step) / step;
    const columns = new Map<number, B[]>();
    for (const b of beans) {
      const column = Math.round(((b.tax - least) / (most - least || 1)) * last);
      columns.set(column, [...(columns.get(column) ?? []), b]);
    }
    const rise = size * 1.62;
    const highest = Math.max(...[...columns.values()].map((l) => l.length));
    if (highest * rise > box.height && size > 1.5) continue;
    const at = new Map<B, { x: number; y: number }>();
    for (const [column, list] of columns)
      list
        .sort((a, b) => near(a) - near(b) || a.tax - b.tax)
        .forEach((b, i) =>
          at.set(b, {
            x: box.x + size + column * step,
            y: box.y + box.height / 2 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * rise,
          }),
        );
    return { size, at };
  }
}

export function drawBean(c: CanvasRenderingContext2D, b: Bean, color: string, r: number) {
  c.save();
  c.translate(b.x, b.y);
  c.rotate(b.turn);
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(0, 0, r, r * 0.74, 0, 0, 7);
  c.fill();
  if (r > 3) {
    c.strokeStyle = COLORS.crease;
    c.lineWidth = r * 0.17;
    c.beginPath();
    c.moveTo(-r * 0.86, r * 0.08);
    c.bezierCurveTo(-r * 0.3, -r * 0.36, r * 0.3, r * 0.36, r * 0.86, -r * 0.08);
    c.stroke();
  }
  c.restore();
}

/** Your canton's beans stand out, and yours is the red one. */
export const looks = (near: number, size: number): [color: string, r: number] =>
  near === 0
    ? [COLORS.you, Math.max(size * 1.9, 9)]
    : near === 1
      ? [COLORS.canton, size * 1.3]
      : [COLORS.bean, size];

/**
 * The commune, its rank and the beans. No amount: with the commune's name, one would give the
 * salary away.
 */
export async function beansPicture<B extends Bean>(
  beans: readonly B[],
  near: (b: B) => number,
  words: { commune: string; rank: string; address: string },
): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const c = canvas.getContext('2d')!;
  const font = (weight: number, px: number) => `${weight} ${px}px "Geist Variable", sans-serif`;
  await document.fonts.load(font(800, 100));
  c.fillStyle = COLORS.ground;
  c.fillRect(0, 0, 1080, 1350);
  const { size, at } = arrange(
    beans,
    { x: 40, y: 560, width: 1000, height: 620, largest: 9 },
    near,
  );
  for (const n of [2, 1, 0])
    for (const b of beans)
      if (near(b) === n) drawBean(c, { ...b, ...at.get(b)! }, ...looks(n, size * (n ? 1 : 1.5)));

  c.fillStyle = COLORS.text;
  c.textBaseline = 'top';
  c.letterSpacing = '-6px';
  let px = 210;
  do c.font = font(800, (px -= 6));
  while (c.measureText(words.commune).width > 930);
  c.fillText(words.commune, 70, 84);
  c.letterSpacing = '-2px';
  c.font = font(750, 58);
  lines(c, words.rank, 76, 84 + px + 26, 930, 68);
  c.letterSpacing = '-1px';
  c.font = font(750, 44);
  c.fillText(words.address, 76, 1246);
  return new Promise((done, fail) =>
    canvas.toBlob((b) => (b ? done(b) : fail(new Error('no picture'))), 'image/png'),
  );
}
