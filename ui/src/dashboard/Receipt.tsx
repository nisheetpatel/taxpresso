// The receipt (File, once nothing is left for the user to fix): a café bill for the return, to copy
// or save as a picture. It holds the canton, the year and how many documents there were, and no
// figure of the return. The picture is drawn here, on this computer: nothing is sent.
import type { JSX } from 'preact';
import { useState } from 'preact/hooks';
import './receipt.css';
import { CUP_SVG } from '../shared/logo';
import type { Language } from './i18n';
import { tr } from './i18n-receipt';
import type { State } from './types';

export interface ReceiptLines {
  /** "Geneva", "Tax year 2026". */
  head: string[];
  rows: [string, string][];
  fee: [string, string];
  thanks: string;
}

/**
 * 'ready': the final check has nothing to fix. 'waiting': all it has left are official amounts the
 * canton hasn't published yet, which nobody can do anything about. Else no receipt.
 */
export function receiptFor(state: State): 'ready' | 'waiting' | undefined {
  const check = state.finalCheck;
  if (!state.journey.documentsIn || !check) return undefined;
  if (check.verdict === 'ready') return 'ready';
  return check.fix.every((f) => f.kind === 'estimate_rule') ? 'waiting' : undefined;
}

export function receiptLines(
  state: State,
  lang: Language,
  is: 'ready' | 'waiting' = 'ready',
): ReceiptLines {
  const n = state.documents.length;
  return {
    head: [...(state.canton ? [state.canton.name] : []), tr(lang, 'year', { year: state.taxYear })],
    rows: [
      [tr(lang, 'return'), tr(lang, is === 'ready' ? 'ready' : 'almost')],
      ...(n
        ? [
            [tr(lang, n === 1 ? 'document' : 'documents', { n }), tr(lang, 'checked')] as [
              string,
              string,
            ],
          ]
        : []),
    ],
    fee: [tr(lang, 'fee'), 'CHF 0.00'],
    thanks: tr(lang, is === 'ready' ? 'thanks' : 'waiting'),
  };
}

const ADDRESS = 'taxpresso.ch';
const INK = '#2a170e';

/** The same receipt as a picture, 1080 by 1350: the size messages and feeds show whole. */
export async function receiptPicture(r: ReceiptLines): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const c = canvas.getContext('2d')!;
  const sans = (weight: number, px: number) => `${weight} ${px}px "Geist Variable", sans-serif`;
  const mono = (weight: number, px: number) =>
    `${weight} ${px}px "Geist Mono Variable", ui-monospace, monospace`;
  await Promise.allSettled([
    document.fonts.load(sans(800, 80)),
    document.fonts.load(mono(500, 34)),
  ]);
  c.fillStyle = '#f4b4a6';
  c.fillRect(0, 0, 1080, 1350);
  c.translate(540, 675);
  c.rotate(-0.045);
  // The paper, torn off at the bottom.
  const [w, top, bottom] = [740, -560, 520];
  c.beginPath();
  c.moveTo(-w / 2, top);
  c.lineTo(w / 2, top);
  c.lineTo(w / 2, bottom);
  const teeth = 20;
  for (let i = 1; i <= teeth * 2; i++)
    c.lineTo(w / 2 - (w / (teeth * 2)) * i, bottom + (i % 2 ? 22 : 0));
  c.closePath();
  c.fillStyle = 'rgb(42 23 14 / 0.16)';
  c.translate(16, 20);
  c.fill();
  c.translate(-16, -20);
  c.fillStyle = '#fffdf8';
  c.fill();

  const [left, right] = [-w / 2 + 60, w / 2 - 60];
  c.fillStyle = INK;
  c.textBaseline = 'alphabetic';
  // The wordmark, with the cup as its o.
  c.font = sans(800, 88);
  c.letterSpacing = '-5px';
  const word = c.measureText('taxpress').width;
  const start = -(word + 78) / 2;
  c.fillText('taxpress', start, top + 150);
  const [x, y] = [start + word + 40, top + 126];
  for (const [radius, color] of [
    [38, INK],
    [26, '#fffdf8'],
    [22, '#5a3422'],
  ] as const) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, radius, 0, 7);
    c.fill();
  }
  c.strokeStyle = '#f6c445';
  c.lineWidth = 6;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.stroke(new Path2D(`M${x - 9} ${y}l7 7 12-14`));

  c.fillStyle = INK;
  c.letterSpacing = '0px';
  c.textAlign = 'center';
  c.font = mono(500, 32);
  r.head.forEach((line, i) => c.fillText(line, 0, top + 230 + i * 46));
  const rule = (at: number) => {
    c.save();
    c.setLineDash([12, 12]);
    c.lineWidth = 3;
    c.strokeStyle = INK;
    c.beginPath();
    c.moveTo(left, at);
    c.lineTo(right, at);
    c.stroke();
    c.restore();
  };
  /** The largest size, up to `most`, at which every line fits the paper. */
  const fit = (texts: string[], weight: number, most: number) => {
    let px = most;
    do c.font = mono(weight, px--);
    while (texts.some((s) => c.measureText(s).width > right - left));
  };
  const row = ([a, b]: [string, string], at: number) => {
    c.textAlign = 'left';
    c.fillText(a, left, at);
    c.textAlign = 'right';
    c.fillText(b, right, at);
  };
  rule(top + 330);
  fit(
    r.rows.map(([a, b]) => `${a}  ${b}`),
    500,
    34,
  );
  r.rows.forEach((line, i) => row(line, top + 410 + i * 64));
  rule(top + 530);
  fit([r.fee.join('  ')], 700, 54);
  row(r.fee, top + 625);
  rule(top + 680);
  c.textAlign = 'center';
  // A sentence per line.
  const thanks = r.thanks.split(/(?<=\.) /);
  fit(thanks, 500, 34);
  thanks.forEach((line, i) => c.fillText(line, 0, top + 760 + i * 48));
  c.font = sans(800, 62);
  c.letterSpacing = '-3px';
  c.fillText(ADDRESS, 0, top + 965);
  return new Promise((done, fail) =>
    canvas.toBlob((b) => (b ? done(b) : fail(new Error('no picture'))), 'image/png'),
  );
}

/** Copy, and in a browser save: inside the assistant's app a frame can't save files. */
export function ReceiptActions({
  lines,
  name,
  lang,
  embedded,
}: {
  lines: ReceiptLines;
  /** The file's name, without ".png". */
  name: string;
  lang: Language;
  embedded: boolean;
}): JSX.Element {
  const [said, say] = useState<'copied' | 'failed' | null>(null);
  const copy = async () => {
    try {
      // The promise goes in as it is: Safari only copies what was asked for during the click.
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': receiptPicture(lines) })]);
      say('copied');
    } catch {
      say('failed');
    }
  };
  const save = async () => {
    try {
      const url = URL.createObjectURL(await receiptPicture(lines));
      const a = document.createElement('a');
      a.href = url;
      a.download = `${name}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      say(null);
    } catch {
      say('failed');
    }
  };
  return (
    <>
      <div class="row-actions">
        <button type="button" class="primary" onClick={() => void copy()}>
          {tr(lang, 'copy')}
        </button>
        {embedded ? null : (
          <button type="button" class="ghost" onClick={() => void save()}>
            {tr(lang, 'save')}
          </button>
        )}
      </div>
      <p class="small-text muted" role="status">
        {said ? tr(lang, said) : ''}
      </p>
    </>
  );
}

export function Receipt({
  state,
  lang,
  embedded,
}: {
  state: State;
  lang: Language;
  embedded: boolean;
}): JSX.Element | null {
  const is = receiptFor(state);
  if (!is) return null;
  const lines = receiptLines(state, lang, is);
  return (
    <section class="card receipt-card" aria-labelledby="receipt-title">
      <div>
        <h2 id="receipt-title">{tr(lang, 'title')}</h2>
        <p class="muted">{tr(lang, 'lead')}</p>
        <ReceiptActions
          lines={lines}
          name={tr(lang, 'file', { year: state.taxYear })}
          lang={lang}
          embedded={embedded}
        />
      </div>
      <div class="receipt">
        <p class="receipt-word">
          <span aria-hidden="true">taxpress</span>
          <span
            role="img"
            aria-label="Taxpresso"
            dangerouslySetInnerHTML={{ __html: CUP_SVG }}
          ></span>
        </p>
        {lines.head.map((l) => (
          <p key={l}>{l}</p>
        ))}
        <dl>
          {lines.rows.map(([a, b]) => (
            <div key={a}>
              <dt>{a}</dt>
              <dd>{b}</dd>
            </div>
          ))}
          <div class="receipt-fee">
            <dt>{lines.fee[0]}</dt>
            <dd>{lines.fee[1]}</dd>
          </div>
        </dl>
        <p>{lines.thanks}</p>
      </div>
    </section>
  );
}
