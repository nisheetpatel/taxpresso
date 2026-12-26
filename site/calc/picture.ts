// The picture "Save the picture" makes, on the visitor's own computer: the amount, the cup, and the
// page's address. Never the salary, the canton or the tax.
interface Picture {
  amount: string;
  title: string;
  question: string;
  address: string;
  /** How much of the cup is crema, from 0 to 1. */
  share: number;
}

const INK = '#2a170e';

/** Text on as many lines as it needs; returns the height it took. */
export function lines(
  c: CanvasRenderingContext2D,
  s: string,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  let line = '';
  let top = y;
  for (const word of s.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (line && c.measureText(next).width > w) {
      c.fillText(line, x, top);
      top += h;
      line = word;
    } else line = next;
  }
  c.fillText(line, x, top);
  return top + h - y;
}

export async function drawPicture(p: Picture): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const c = canvas.getContext('2d')!;
  const font = (weight: number, px: number) => `${weight} ${px}px "Geist Variable", sans-serif`;
  await document.fonts.load(font(800, 100));
  c.fillStyle = '#bcd59a';
  c.fillRect(0, 0, 1080, 1350);

  // The cup, off the bottom and right edges: coffee, and its crema.
  c.save();
  c.translate(470, 650);
  c.scale(0.9, 0.9);
  c.strokeStyle = '#fbf6ee';
  c.lineWidth = 60;
  c.stroke(new Path2D('M560 130h70q130 0 130 140t-130 140h-80'));
  c.fillStyle = '#fbf6ee';
  c.fill(new Path2D('M0 0h590l-46 900H46z'));
  c.clip(new Path2D('M42 50h506l-42 850H84z'));
  c.fillStyle = '#5a3422';
  c.fillRect(0, 50, 700, 900);
  c.fillStyle = '#d7a86e';
  c.fillRect(0, 50, 700, Math.max(50, p.share * 720));
  c.restore();

  c.fillStyle = INK;
  c.textBaseline = 'top';
  c.letterSpacing = '-3px';
  c.font = font(750, 62);
  const used = lines(c, p.question, 76, 84, 930, 66);
  let px = 220;
  c.letterSpacing = '-10px';
  do c.font = font(800, (px -= 6));
  while (c.measureText(p.amount).width > 930);
  c.fillText(p.amount, 70, 84 + used + 30);
  c.letterSpacing = '-3px';
  c.font = font(750, 76);
  c.fillText(p.title, 76, 84 + used + 30 + px + 14);
  c.font = font(750, 44);
  c.letterSpacing = '-1px';
  c.fillText(p.address, 76, 1246);
  return new Promise((done, fail) =>
    canvas.toBlob((b) => (b ? done(b) : fail(new Error('no picture'))), 'image/png'),
  );
}

/** Hands the visitor a picture as a file. */
export function save(blob: Blob, name: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
}
