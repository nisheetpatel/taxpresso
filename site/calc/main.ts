// The pillar 3a page's script (/en/3a/): reads the form, asks the engine, writes the cup, the
// amounts and the twelve cantons. It says nothing of its own: every sentence is in the page, in its
// language, as text or as a data attribute (src/render.ts). Nothing is kept, sent or put in the address.
import type { SupportedCanton } from '../../packages/rules-ch/src/index.js';
import {
  type Answer,
  type Ask,
  answer,
  CALC_YEAR,
  communes,
  everywhere,
  mainCommune,
} from './engine.js';
import { chf, grouped } from './francs.js';
import { drawPicture } from './picture.js';

const $ = <T extends Element>(id: string) => document.getElementById(id) as unknown as T;
const root = $<HTMLElement>('calc');
const field = {
  salary: $<HTMLInputElement>('c-salary'),
  partner: $<HTMLInputElement>('c-partner'),
  canton: $<HTMLSelectElement>('c-canton'),
  commune: $<HTMLSelectElement>('c-commune'),
  children: $<HTMLSelectElement>('c-children'),
};
const said = $<HTMLElement>('c-said');

const text = (key: string) => root.dataset[key] ?? '';
const write = (id: string, s: string) => {
  $(id).textContent = s;
};
/** What someone typed, as whole francs: "85’000", "85 000.-" and "85000.50" are all fine. */
const francs = (s: string) =>
  Math.min(Number(s.replace(/[.,]\d{0,2}\D*$/, '').replace(/\D/g, '')) || 0, 5_000_000);
const married = () =>
  document.querySelector<HTMLInputElement>('input[name="home"]:checked')?.value === 'two';

let last: Answer | undefined;

function fillCommunes() {
  const canton = field.canton.value as SupportedCanton;
  const main = mainCommune(canton);
  field.commune.replaceChildren(
    ...communes(canton).map((c) => new Option(c.name, c.slug, false, c.slug === main)),
  );
}

function show() {
  const two = married();
  $<HTMLElement>('c-partner-row').hidden = !two;
  const ask: Ask = {
    canton: field.canton.value as SupportedCanton,
    commune: field.commune.value || undefined,
    salaries: [francs(field.salary.value), ...(two ? [francs(field.partner.value)] : [])],
    children: Number(field.children.value),
  };
  const earns = ask.salaries.some((s) => s > 0);
  last = earns ? answer(ask) : undefined;
  for (const id of ['c-share', 'c-picture']) $<HTMLButtonElement>(id).disabled = !last;
  write('c-saving', last || !earns ? chf(last?.saving ?? 0) : '?');
  write('c-left', last ? chf(last.tax - last.saving) : '');
  const over = new Date() > new Date(CALC_YEAR, 11, 31, 23, 59, 59);
  said.textContent = last
    ? text(over ? 'next' : 'pay').replace('{room}', chf(last.room))
    : earns
      ? text('none')
      : '';
  // The cup is the year's income tax; the crema on top is what 3a takes off it.
  const full = Number($<SVGSVGElement>('c-cup').dataset.full);
  $('c-crema').setAttribute(
    'height',
    String(last?.tax ? Math.round((last.saving / last.tax) * full) : 0),
  );
  if (earns) bars(ask);
}

/** The twelve cantons, least tax first; the ones without an answer last, with a question mark. */
function bars(ask: Ask) {
  const rows = everywhere(ask);
  const most = Math.max(...rows.map((r) => r.tax), 1);
  const width = (n: number) => String(Math.round((n / most) * 1000));
  const body = $<HTMLTableSectionElement>('c-rows');
  const found = new Map(rows.map((r) => [r.canton as string, r]));
  const order = [...rows.map((r) => r.canton as string)];
  for (const tr of [...body.rows]) {
    const code = tr.dataset.canton!;
    if (!found.has(code)) order.push(code);
  }
  for (const code of order) {
    const tr = body.querySelector<HTMLTableRowElement>(`[data-canton="${code}"]`)!;
    const row = found.get(code);
    const [tax, saving] = [row?.tax ?? 0, row?.saving ?? 0];
    tr.classList.toggle('is-you', code === ask.canton);
    const [kept, saved] = tr.querySelectorAll('rect');
    kept!.setAttribute('width', width(tax));
    saved!.setAttribute('x', width(tax - saving));
    saved!.setAttribute('width', width(saving));
    tr.querySelector('.c-tax')!.textContent = row ? grouped(tax) : '?';
    tr.querySelector('.c-less')!.textContent = row ? `−${grouped(saving)}` : '';
    body.append(tr);
  }
}

let soon = 0;
const later = () => {
  clearTimeout(soon);
  soon = window.setTimeout(show, 90);
};

root.addEventListener('submit', (e) => e.preventDefault());
root.addEventListener('input', later);
field.canton.addEventListener('change', () => {
  fillCommunes();
  show();
});
for (const input of [field.salary, field.partner])
  input.addEventListener('change', () => {
    input.value = grouped(francs(input.value));
  });

const note = (button: HTMLElement) => {
  const was = button.textContent;
  button.textContent = text('copied');
  setTimeout(() => {
    button.textContent = was;
  }, 1600);
};

async function share(button: HTMLElement) {
  const words = text('share').replace('{saving}', chf(last?.saving ?? 0));
  const url = text('url');
  try {
    if (navigator.share) await navigator.share({ text: words, url });
    else {
      await navigator.clipboard.writeText(`${words} ${url}`);
      note(button);
    }
  } catch {
    // Closed the share sheet, or the browser refused the clipboard: nothing to undo.
  }
}

async function savePicture() {
  if (!last) return;
  const blob = await drawPicture({
    amount: chf(last.saving),
    title: text('save'),
    question: text('title'),
    address: text('url').replace(/^https:\/\/www\./, ''),
    share: last.tax ? last.saving / last.tax : 0,
  });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'taxpresso-3a.png';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
}

const shareButton = $<HTMLButtonElement>('c-share');
shareButton.addEventListener('click', () => void share(shareButton));
$('c-picture').addEventListener('click', () => void savePicture());

fillCommunes();
show();
