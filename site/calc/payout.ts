// The payout page's script (/en/payout/): reads the amount and the commune, asks the engine for the
// tax over one to five years, fills the glasses and the every canton. Every sentence is in the
// page, in its language (src/render-payout.ts). Nothing is kept, sent or put in the address.
import type { SupportedCanton } from '../../packages/rules-ch/src/index.js';
import { between, poured, TUMBLER } from '../src/posters.js';
import { chf, grouped } from './francs.js';
import {
  BY_AGE,
  communes,
  mainCommune,
  type Payout,
  payoutEverywhere,
  type PayoutTax,
  spread,
  YEARS,
} from './payout-engine.js';
import { fill } from './words.js';

const $ = <T extends Element>(id: string) => document.getElementById(id) as unknown as T;
const root = $<HTMLElement>('payout');
const amount = $<HTMLInputElement>('y-amount-in');
const canton = $<HTMLSelectElement>('y-canton');
const commune = $<HTMLSelectElement>('y-commune');
const age = $<HTMLInputElement>('y-age');
const button = $<HTMLButtonElement>('y-share');

const text = (key: string) => root.dataset[key] ?? '';
const chosen = (group: string) =>
  root.querySelector<HTMLInputElement>(`[name="${group}"]:checked`)?.value ?? '';
/** What someone typed, as whole francs: "85’000", "85 000.-" and "85000.50" are all fine. */
const francs = (s: string) =>
  Math.min(Number(s.replace(/[.,]\d{0,2}\D*$/, '').replace(/\D/g, '')) || 0, 20_000_000);
/** The tables of annuities, by age. */
const years = () => Math.min(Math.max(Number(age.value.replace(/\D/g, '')) || 65, 18), 99);

let shared = '';

function fillCommunes() {
  const code = canton.value as SupportedCanton;
  const main = mainCommune(code);
  commune.replaceChildren(
    ...communes(code).map((c) => new Option(c.name, c.slug, false, c.slug === main)),
  );
  $<HTMLElement>('y-who').hidden = !BY_AGE.includes(code);
}

const read = (): Payout => ({
  canton: canton.value as SupportedCanton,
  commune: commune.value || undefined,
  amount: francs(amount.value),
  married: chosen('y-married') === '1',
  age: years(),
  woman: chosen('y-woman') === '1',
});

function show() {
  const ask = read();
  const taxes = YEARS.map((n) => spread(ask, n)).filter((t): t is PayoutTax => t !== undefined);
  if (taxes.length < YEARS.length) return;
  const heights = poured(taxes.map((t) => t.tax));
  for (const [i, n] of YEARS.entries()) {
    const label = root.querySelector(`[name="y-years"][value="${n}"]`)!.parentElement!;
    const tax = label.querySelector('.y-tax')!;
    tax.setAttribute('height', String(heights[i]));
    tax.setAttribute('y', String(TUMBLER.bottom - heights[i]!));
    label.querySelector('.y-between')!.setAttribute('d', between(n, heights[i]!));
    label.querySelector('b')!.textContent = grouped(taxes[i]!.tax);
  }
  const once = taxes[0]!.tax;
  const figure = $<HTMLElement>('y-amount');
  figure.textContent = chf(once);
  figure.style.setProperty('--n', String(Math.max(chf(once).length, 8)));
  // One year is what the large figure says: against it, the page still says what two would save.
  const n = Math.max(Number(chosen('y-years')) || 1, 2);
  const then = taxes[n - 1]!.tax;
  const less = once - then;
  $('y-over').textContent = fill(text(less > 0 ? 'over' : 'same'), {
    years: String(n),
    tax: chf(then),
    less: chf(less),
  });
  $<HTMLElement>('y-small').hidden = !taxes.some((t) => t.small);
  const percent = once ? Math.round((less / once) * 100) : 0;
  shared = percent
    ? fill(text('shareLess'), { years: String(n), percent: String(percent) })
    : text('shareTry');
  button.disabled = !ask.amount;
  if (ask.amount) bars(ask);
}

/** The every canton, the least tax first. */
function bars(ask: Payout) {
  const rows = payoutEverywhere(ask);
  const most = Math.max(...rows.map((r) => r.tax), 1);
  const body = $<HTMLTableSectionElement>('y-rows');
  for (const { canton: code, tax } of rows) {
    const tr = body.querySelector<HTMLTableRowElement>(`[data-canton="${code}"]`)!;
    tr.classList.toggle('is-you', code === ask.canton);
    tr.querySelector('rect')!.setAttribute('width', String(Math.round((tax / most) * 1000)));
    tr.querySelector('.m-more')!.textContent = grouped(tax);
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
amount.addEventListener('change', () => {
  amount.value = grouped(francs(amount.value));
});
age.addEventListener('change', () => {
  age.value = String(years());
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
