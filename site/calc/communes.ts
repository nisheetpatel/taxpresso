// The communes page's script (/en/communes/): one salary in every commune of the cantons that work, a
// coffee bean each. Every sentence is in the page, in its language (src/render-communes.ts).
// Nothing is kept, sent or put in the address.
import type { SupportedCanton } from '../../packages/rules-ch/src/index.js';
import { townOf } from '../src/communes-example.js';
import { arrange, beansPicture, COLORS, drawBean, looks } from './beans.js';
import { CODES, communes, taxIn } from './engine.js';
import { chf, grouped } from './francs.js';
import { save } from './picture.js';
import { fill } from './words.js';

const $ = <T extends Element>(id: string) => document.getElementById(id) as unknown as T;
const root = $<HTMLElement>('places');
const salary = $<HTMLInputElement>('g-salary');
const where = $<HTMLInputElement>('g-commune');
const button = $<HTMLButtonElement>('g-share');
const picture = $<HTMLButtonElement>('g-picture');
const canvas = $<HTMLCanvasElement>('g-beans');
const c = canvas.getContext('2d')!;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

const text = (key: string) => root.dataset[key] ?? '';
const write = (id: string, s: string) => {
  $(id).textContent = s;
};
/** What someone typed, as whole francs: "85’000", "85 000.-" and "85000.50" are all fine. */
const francs = (s: string) =>
  Math.min(Number(s.replace(/[.,]\d{0,2}\D*$/, '').replace(/\D/g, '')) || 0, 5_000_000);
/** "Zürich", "zurich" and "ZURICH" are the same place, and so are "St. Gallen" and "st gallen". */
const fold = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

// ---- The communes, by what people type -----------------------------------------------------------

interface Spot {
  canton: SupportedCanton;
  slug: string;
  name: string;
}
interface Place extends Spot {
  tax: number;
}
const spots: Spot[] = CODES.flatMap((canton) => communes(canton).map((x) => ({ canton, ...x })));
const label = (s: Spot) => `${s.name} (${s.canton})`;
const key = (s: Spot) => `${s.canton} ${s.slug}`;
const byName = new Map<string, Spot[]>();
for (const s of spots)
  for (const name of new Set([fold(label(s)), fold(s.name)]))
    byName.set(name, [...(byName.get(name) ?? []), s]);
const find = (typed: string): Spot | undefined => {
  const hits = byName.get(fold(typed));
  return hits?.length === 1 ? hits[0] : undefined;
};
$('g-list').replaceChildren(
  ...[...spots]
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((s) => Object.assign(document.createElement('option'), { value: label(s) })),
);

let you = find(where.value)!;
let places: Place[] = [];
let first = true;
let rank = '';
let shared = '';

// ---- The beans -----------------------------------------------------------------------------------

interface Bean extends Place {
  x: number;
  y: number;
  toX: number;
  toY: number;
  turn: number;
}
let beans: Bean[] = [];
let size = 5;
let over: Bean | undefined;
/** Room above the beans for the name of the one pointed at. */
const HEAD = 54;
const SIDE = 14;

/** Yours, then your canton's, nearest the middle. */
const near = (b: Bean) => (key(b) === key(you) ? 0 : b.canton === you.canton ? 1 : 2);

function lay() {
  const width = canvas.clientWidth;
  const box = { x: SIDE, y: HEAD, width: width - 2 * SIDE, height: canvas.clientHeight - HEAD };
  const laid = arrange(beans, { ...box, largest: width < 600 ? 5 : 9 }, near);
  size = laid.size;
  for (const [b, { x, y }] of laid.at) [b.toX, b.toY] = [x, y];
}

function draw() {
  const [width, height] = [canvas.clientWidth, canvas.clientHeight];
  const dense = Math.min(devicePixelRatio || 1, 2);
  if (canvas.width !== Math.round(width * dense) || canvas.height !== Math.round(height * dense)) {
    canvas.width = Math.round(width * dense);
    canvas.height = Math.round(height * dense);
  }
  c.setTransform(dense, 0, 0, dense, 0, 0);
  c.clearRect(0, 0, width, height);
  for (const n of [2, 1, 0])
    for (const b of beans) if (near(b) === n) drawBean(c, b, ...looks(n, size));
  const mine = beans.find((b) => near(b) === 0);
  const named = over ?? mine;
  if (!named) return;
  if (over) drawBean(c, over, COLORS.over, Math.max(size * 1.6, 8));
  c.strokeStyle = COLORS.text;
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(named.x, HEAD - 16);
  c.lineTo(named.x, named.y - Math.max(size * 1.9, 9));
  c.stroke();
  c.fillStyle = COLORS.text;
  c.font = `700 ${width < 600 ? 17 : 22}px "Geist Variable", sans-serif`;
  const says = `${named.name}, ${chf(named.tax)}`;
  const half = c.measureText(says).width / 2;
  c.textAlign = 'center';
  c.fillText(says, Math.min(Math.max(named.x, half + 2), width - half - 2), HEAD - 26);
}

let frame = 0;
function move() {
  cancelAnimationFrame(frame);
  lay();
  const from = beans.map((b) => [b.x, b.y] as const);
  const start = performance.now();
  const step = (now: number) => {
    const t = calm ? 1 : Math.min(1, Math.max(0, now - start) / 650);
    const ease = 1 - (1 - t) ** 3;
    beans.forEach((b, i) => {
      b.x = from[i]![0] + (b.toX - from[i]![0]) * ease;
      b.y = from[i]![1] + (b.toY - from[i]![1]) * ease;
    });
    draw();
    if (t < 1) frame = requestAnimationFrame(step);
  };
  frame = requestAnimationFrame(step);
}

function pour() {
  const before = new Map(beans.map((b) => [key(b), b]));
  beans = places.map((p, i) => {
    const was = before.get(key(p));
    // The first time, they fall in from above.
    const x = was?.x ?? Math.random() * canvas.clientWidth;
    return {
      ...p,
      x,
      y: was?.y ?? -20 - Math.random() * 300,
      toX: 0,
      toY: 0,
      turn: (i * 2.4) % 6.28,
    };
  });
  move();
}

// ---- The words -----------------------------------------------------------------------------------

/** How many communes: one whose parts have rates of their own counts once. */
const towns = (some: readonly Place[]) =>
  new Set(some.map((p) => `${p.canton} ${townOf(p.name)}`)).size;

function say() {
  const mine = places.find((p) => key(p) === key(you));
  button.disabled = !mine;
  picture.disabled = !mine;
  if (!mine) {
    // Nothing earned, or nothing typed yet.
    write('g-amount', '?');
    for (const id of ['g-gap', 'g-rank']) write(id, '');
    return;
  }
  const sorted = [...places].sort((a, b) => a.tax - b.tax);
  const [low, high] = [sorted[0]!, sorted.at(-1)!];
  const gap = mine.tax - low.tax;
  const amount = chf(gap);
  write('g-amount', chf(mine.tax));
  write('g-said', fill(text('said'), { commune: mine.name }));
  write('g-gap', gap ? fill(text('gap'), { amount, low: low.name }) : text('lowest'));
  const ranks = {
    commune: mine.name,
    less: grouped(towns(places.filter((p) => p.tax < mine.tax))),
    more: grouped(towns(places.filter((p) => p.tax > mine.tax))),
  };
  rank = fill(text('rank'), ranks);
  write('g-rank', rank);
  // Never the amount: with the commune's name, it would give the salary away.
  shared = fill(text(gap ? 'shared' : 'shareLowest'), ranks);
  write('g-low', `${low.name}, ${chf(low.tax)}`);
  write('g-high', `${high.name}, ${chf(high.tax)}`);

  const body = $<HTMLTableSectionElement>('g-rows');
  const rows = [...body.rows].map((tr) => {
    const own = sorted.filter((p) => p.canton === tr.dataset.canton);
    const [least, most] = [own[0], own.at(-1)];
    const cells = tr.querySelectorAll('td');
    for (const [cell, p] of [
      [cells[0]!, least],
      [cells[1]!, most],
    ] as const) {
      cell.querySelector('span')!.textContent = p?.name ?? '?';
      cell.querySelector('b')!.textContent = p ? grouped(p.tax) : '';
    }
    tr.classList.toggle('is-you', tr.dataset.canton === you.canton);
    return { tr, tax: least?.tax ?? Infinity };
  });
  body.append(...rows.sort((a, b) => a.tax - b.tax).map((r) => r.tr));
}

const pause = () => new Promise((done) => setTimeout(done));

let run = 0;
/** Every commune again, a few at a time, so that the page answers while it works. */
async function count() {
  const now = ++run;
  const amount = francs(salary.value);
  const next: Place[] = [];
  let [worked, shown] = [performance.now(), performance.now()];
  for (const spot of spots) {
    const tax = taxIn(spot.canton, spot.slug, amount);
    if (tax !== undefined) next.push({ ...spot, tax });
    if (performance.now() - worked < 24) continue;
    // The first time, the beans fall in as they are counted.
    if (first && performance.now() - shown > 300) {
      places = [...next];
      pour();
      shown = performance.now();
    }
    await pause();
    if (now !== run) return;
    worked = performance.now();
  }
  first = false;
  places = next;
  say();
  pour();
}

let soon = 0;
root.addEventListener('submit', (e) => e.preventDefault());
salary.addEventListener('input', () => {
  clearTimeout(soon);
  soon = window.setTimeout(() => void count(), 160);
});
salary.addEventListener('change', () => {
  salary.value = grouped(francs(salary.value));
});

function choose(spot: Spot) {
  you = spot;
  $('g-missing').toggleAttribute('hidden', true);
  say();
  move();
}
where.addEventListener('focus', () => where.select());
where.addEventListener('input', () => {
  const spot = find(where.value);
  if (spot) choose(spot);
});
where.addEventListener('change', () => {
  const spot = find(where.value);
  if (spot) where.value = label(spot);
  $('g-missing').toggleAttribute('hidden', !!spot);
});

function pointed(e: PointerEvent): Bean | undefined {
  const box = canvas.getBoundingClientRect();
  const [x, y] = [e.clientX - box.left, e.clientY - box.top];
  let best: Bean | undefined;
  let least = 24;
  for (const b of beans) {
    const d = Math.hypot(b.x - x, b.y - y);
    if (d < least) [best, least] = [b, d];
  }
  return best;
}
canvas.addEventListener('pointermove', (e) => {
  const b = pointed(e);
  if (b === over) return;
  over = b;
  draw();
});
canvas.addEventListener('pointerleave', () => {
  over = undefined;
  draw();
});
canvas.addEventListener('click', (e) => {
  const b = pointed(e);
  if (!b) return;
  over = undefined;
  where.value = label(b);
  choose(b);
});

async function share() {
  const url = text('url');
  try {
    if (navigator.share) await navigator.share({ text: shared, url });
    else {
      await navigator.clipboard.writeText(`${shared} ${url}`);
      const was = button.textContent;
      button.textContent = text('copied');
      setTimeout(() => {
        button.textContent = was;
      }, 1600);
    }
  } catch {
    // Closed the share sheet, or the browser refused the clipboard: nothing to undo.
  }
}
button.addEventListener('click', () => void share());

async function savePicture() {
  const address = text('url').replace(/^https:\/\/www\./, '');
  const words = { commune: you.name, rank, address };
  save(await beansPicture(beans, near, words), 'taxpresso-communes.png');
}
picture.addEventListener('click', () => void savePicture());

let wide = canvas.clientWidth;
new ResizeObserver(() => {
  if (!beans.length || canvas.clientWidth === wide) return;
  wide = canvas.clientWidth;
  move();
}).observe(canvas);

void count();
