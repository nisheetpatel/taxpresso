// The couples page's script (/en/married/): reads the two salaries, asks the engine for both taxes,
// fills the glasses and the twelve cantons. Every sentence is in the page, in its language
// (src/render-married.ts). Nothing is kept, sent or put in the address.
import type { SupportedCanton } from '../../packages/rules-ch/src/index.js';
import { GLASS, levels } from '../src/posters.js';
import { communes, type Couple, mainCommune, pair, pairEverywhere } from './engine.js';
import { chf, grouped } from './francs.js';

const $ = <T extends Element>(id: string) => document.getElementById(id) as unknown as T;
const root = $<HTMLElement>('couple');
const salaries = [$<HTMLInputElement>('m-salary'), $<HTMLInputElement>('m-second')] as const;
const canton = $<HTMLSelectElement>('m-canton');
const commune = $<HTMLSelectElement>('m-commune');
const button = $<HTMLButtonElement>('m-share');

const text = (key: string) => root.dataset[key] ?? '';
const write = (id: string, s: string) => {
  $(id).textContent = s;
};
/** What someone typed, as whole francs: "85’000", "85 000.-" and "85000.50" are all fine. */
const francs = (s: string) =>
  Math.min(Number(s.replace(/[.,]\d{0,2}\D*$/, '').replace(/\D/g, '')) || 0, 5_000_000);

let shared = '';

function fillCommunes() {
  const code = canton.value as SupportedCanton;
  const main = mainCommune(code);
  commune.replaceChildren(
    ...communes(code).map((c) => new Option(c.name, c.slug, false, c.slug === main)),
  );
}

function box(id: string, height: number, top: number) {
  const rect = $(id);
  rect.setAttribute('height', String(height));
  rect.setAttribute('y', String(GLASS.bottom - top));
}
function label(id: string, height: number, middle: number) {
  const t = $(id);
  t.setAttribute('y', String(GLASS.bottom - middle + 9));
  t.setAttribute('visibility', height < 46 ? 'hidden' : 'visible');
}

function show() {
  const ask: Couple = {
    canton: canton.value as SupportedCanton,
    commune: commune.value || undefined,
    salaries: [francs(salaries[0].value), francs(salaries[1].value)],
  };
  const earns = ask.salaries.some((s) => s > 0);
  const p = pair(ask);
  const more = p?.more ?? 0;
  button.disabled = !p || !earns;
  write('m-amount', p ? chf(Math.abs(more)) : '?');
  write('m-said', p ? text(more > 0 ? 'more' : more < 0 ? 'less' : 'same') : text('none'));
  shared = text(more < 0 ? 'shareLess' : 'shareMore').replace('{amount}', chf(Math.abs(more)));

  const taxes = { you: p?.apart[0] ?? 0, partner: p?.apart[1] ?? 0, married: p?.married ?? 0 };
  const at = levels(taxes);
  box('m-you', at.you, at.apart);
  box('m-partner', at.partner, at.partner);
  box('m-both', at.both, at.both);
  box('m-more', Math.max(at.both - at.apart, 0), at.both);
  label('m-you-in', at.you, at.partner + at.you / 2);
  label('m-partner-in', at.partner, at.partner / 2);
  $('m-line').setAttribute('transform', `translate(0 ${GLASS.bottom - at.apart})`);
  write('m-apart', p ? chf(taxes.you + taxes.partner) : '?');
  write('m-married', p ? chf(taxes.married) : '?');
  if (earns) bars(ask);
}

/** The twelve cantons, the cheapest wedding first; those without an answer last. */
function bars(ask: Couple) {
  const rows = pairEverywhere(ask);
  // From the largest saving to the largest cost, with nothing in between them left out.
  const least = Math.min(0, ...rows.map((r) => r.more));
  const scale = 1000 / (Math.max(0, ...rows.map((r) => r.more)) - least || 1);
  const at = (n: number) => Math.round((n - least) * scale);
  const body = $<HTMLTableSectionElement>('m-rows');
  const order = rows.map((r) => r.canton as string);
  for (const tr of body.rows)
    if (!order.includes(tr.dataset.canton!)) order.push(tr.dataset.canton!);
  for (const code of order) {
    const tr = body.querySelector<HTMLTableRowElement>(`[data-canton="${code}"]`)!;
    const more = rows.find((r) => r.canton === code)?.more;
    const [from, to] = [Math.min(0, more ?? 0), Math.max(0, more ?? 0)];
    tr.classList.toggle('is-you', code === ask.canton);
    const bar = tr.querySelector('rect')!;
    bar.setAttribute('x', String(at(from)));
    bar.setAttribute('width', String(at(to) - at(from)));
    bar.setAttribute('class', (more ?? 0) < 0 ? 'm-down' : 'm-up');
    tr.querySelector('.m-more')!.textContent =
      more === undefined
        ? '?'
        : `${more > 0 ? '+' : more < 0 ? '−' : ''}${grouped(Math.abs(more))}`;
    body.append(tr);
  }
}

let soon = 0;
root.addEventListener('submit', (e) => e.preventDefault());
root.addEventListener('input', () => {
  clearTimeout(soon);
  soon = window.setTimeout(show, 90);
});
canton.addEventListener('change', () => {
  fillCommunes();
  show();
});
for (const input of salaries)
  input.addEventListener('change', () => {
    input.value = grouped(francs(input.value));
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

fillCommunes();
show();
