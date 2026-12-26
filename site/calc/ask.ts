// The script of the page for people taxed at source (/en/source-tax/): reads the pay and what there
// is to deduct, asks the engine for the tax withheld and the tax of a return, and fills the coffee
// press and the cantons. Every sentence is in the page, in its language (src/render-ask.ts). Nothing
// is kept, sent or put in the address.
import type { SupportedCanton } from '../../packages/rules-ch/src/index.js';
import { PRESS, pressed } from '../src/posters.js';
import { asked, askedEverywhere, CLOSE, difference, type Pay, room } from './ask-engine.js';
import { communes, mainCommune } from './engine.js';
import { chf, grouped } from './francs.js';

const $ = <T extends Element>(id: string) => document.getElementById(id) as unknown as T;
const root = $<HTMLElement>('ask');
const salary = $<HTMLInputElement>('a-salary');
const partner = $<HTMLInputElement>('a-partner');
const more = $<HTMLInputElement>('a-more');
const full = $<HTMLInputElement>('a-3a');
const canton = $<HTMLSelectElement>('a-canton');
const commune = $<HTMLSelectElement>('a-commune');
const button = $<HTMLButtonElement>('a-share');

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

/** The amount, or a word in its place, and what follows it. */
function say(amount: string, said: string, why: string, words = false) {
  write('a-amount', amount);
  $('a-amount').classList.toggle('is-words', words);
  write('a-said', said);
  write('a-why', why);
}

function show() {
  const married = root.querySelector<HTMLInputElement>('[name=home]:checked')!.value === 'two';
  $<HTMLElement>('a-partner-row').hidden = !married;
  const pay: Pay = {
    canton: canton.value as SupportedCanton,
    commune: commune.value || undefined,
    salaries: married ? [francs(salary.value), francs(partner.value)] : [francs(salary.value)],
  };
  const threeA = room(pay);
  write('a-room', text('room').replace('{room}', chf(threeA)));
  const have = (full.checked ? threeA : 0) + francs(more.value);

  const a = asked(pay);
  const choice = a?.kind === 'choice' ? a : undefined;
  const change = choice && difference(pay, have);
  const need = choice?.need;
  button.disabled = change === undefined || Math.abs(change) < CLOSE;
  if (a?.kind === 'compulsory') say(text('must'), text('mustText'), '', true);
  else if (a?.kind === 'nothing') say(text('nothing'), text('nothingText'), '');
  else if (!choice || change === undefined) say('?', text('none'), '');
  else {
    const why = need
      ? text('line').replace('{need}', chf(need)).replace('{have}', chf(have))
      : choice.difference <= -CLOSE
        ? text('already')
        : '';
    if (Math.abs(change) < CLOSE) say(text('close'), text('closeText'), why, true);
    else say(chf(Math.abs(change)), text(change < 0 ? 'pays' : 'costs'), why);
    shared = text(change < 0 ? 'sharePays' : 'shareCosts');
  }
  pour(need, have);
  bars(pay);
}

/** The press: your deductions as coffee, and the line to reach. */
function pour(need: number | undefined, have: number) {
  const at = pressed(need ?? 0, have);
  const svg = $<SVGSVGElement>('a-press');
  svg.classList.toggle('is-low', !at.inside);
  const box = (id: string, height: number, top: number) => {
    $(id).setAttribute('height', String(height));
    $(id).setAttribute('y', String(PRESS.bottom - top));
  };
  box('a-have', at.have, at.have);
  box('a-over', need === undefined ? 0 : Math.max(at.have - at.need, 0), at.have);
  // Without a choice there is no line to reach.
  $('a-line').setAttribute('visibility', need ? 'visible' : 'hidden');
  $('a-line').setAttribute('transform', `translate(0 ${PRESS.bottom - at.need})`);
  $('a-level').setAttribute('transform', `translate(324 ${PRESS.bottom - at.label})`);
  write('a-need', chf(need ?? 0));
  write('a-yours', chf(have));
}

/** The cantons, the least to deduct first; those without a choice or an answer last. */
function bars(pay: Pay) {
  const rows = askedEverywhere(pay);
  const most = Math.max(1, ...rows.map((r) => (r.kind === 'choice' && r.need) || 0));
  const body = $<HTMLTableSectionElement>('a-rows');
  const order = rows.map((r) => r.canton as string);
  for (const tr of body.rows)
    if (!order.includes(tr.dataset.canton!)) order.push(tr.dataset.canton!);
  for (const code of order) {
    const tr = body.querySelector<HTMLTableRowElement>(`[data-canton="${code}"]`)!;
    const row = rows.find((r) => r.canton === code);
    const need = row?.kind === 'choice' ? row.need : undefined;
    tr.classList.toggle('is-you', code === pay.canton);
    tr.querySelector('rect')!.setAttribute(
      'width',
      String(Math.round(((need ?? 0) / most) * 1000)),
    );
    tr.querySelector('.m-more')!.textContent =
      need !== undefined
        ? grouped(need)
        : row?.kind === 'compulsory'
          ? text('must')
          : row?.kind === 'nothing'
            ? ''
            : '?';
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
for (const input of [salary, partner, more])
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
