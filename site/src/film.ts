// The tutorial on the home page: an animated film drawn in the page itself, one scene per step. Each
// scene is a poster: one big object and a few words on a flat café colour (film.css). Every movement
// is a CSS animation with its place on one timeline (SCENES), so the film can be paused, scrubbed and
// started at any step (film.js), and is sharp at any size and in every language (film-copy.ts). The
// two pictures are the real dashboard of an invented household (scripts/screens.mjs). The page's
// security policy allows no style attributes: what depends on the timeline is in filmCss().
import type { Lang } from './content.ts';
import { FILM_COPY } from './film-copy.ts';

/** The scenes in order, with how long each lasts in seconds. */
export const SCENES = [
  ['title', 3.8],
  ['install', 7.6],
  ['say', 5.8],
  ['answer', 8],
  ['documents', 6.6],
  ['tax', 7.4],
  ['less', 7],
  ['file', 9],
  ['end', 4],
] as const;
export type SceneId = (typeof SCENES)[number][0];
export type StepId = Exclude<SceneId, 'title' | 'end'>;
export const STEP_IDS = SCENES.map(([id]) => id).filter(
  (id): id is StepId => id !== 'title' && id !== 'end',
);

const START = Object.fromEntries(
  SCENES.map(([id], i) => [id, SCENES.slice(0, i).reduce((s, [, d]) => s + d, 0)]),
) as Record<SceneId, number>;
export const FILM_SECONDS = SCENES.reduce((s, [, d]) => s + d, 0);

export interface FilmCopy {
  /** The step's short name, for the buttons under the film, and its words on the poster, one
   * sentence per line where they are short. */
  steps: Record<StepId, readonly [name: string, poster: string]>;
  install: { button: string; done: string };
  /** Said out loud instead of typed. */
  aloud: string;
  answers: readonly (readonly [question: string, answer: string])[];
  documents: readonly [string, string, string];
  you: string;
  send: string;
  end: string;
  note: string;
  controls: { play: string; pause: string; full: string; seek: string; steps: string };
}

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const art = (id: string, body: string) =>
  `<svg class="f-art f-${id}" viewBox="0 0 1920 1080" aria-hidden="true" focusable="false">${body}</svg>`;

/** The cup from above, around 0,0: the logo's cup, on its saucer, with a handle and a spoon. */
const CUP = `<circle class="f-shade" cx="34" cy="38" r="430"/><circle fill="#fbf6ee" r="430"/><circle fill="none" stroke="#eadccb" stroke-width="10" r="372"/>
<g transform="rotate(-38)"><rect x="250" y="-46" width="190" height="92" rx="46" fill="#2a170e"/></g>
<g transform="rotate(118) translate(0 352)"><rect x="-150" y="-13" width="240" height="26" rx="13" fill="#d7a86e"/><ellipse cx="128" cy="0" rx="68" ry="42" fill="#d7a86e"/><ellipse cx="128" cy="0" rx="46" ry="26" fill="#b98549"/></g>
<circle fill="none" stroke="#2a170e" stroke-width="84" r="258"/><circle fill="#fbf6ee" r="217"/>`;
const CHECK = 'M-76 6l50 50 108-114';

const POINTER =
  '<path d="M0 0v74l19-17 14 32 17-8-14-31h27z" fill="#fff" stroke="#2a170e" stroke-width="6" stroke-linejoin="round"/>';

/** A paper with a label, its top left corner at 0,0. */
const paper = (label: string, colour: string) =>
  `<rect class="f-shade" x="16" y="18" width="380" height="480" rx="14"/><rect width="380" height="480" rx="14" fill="#fff"/><rect width="380" height="96" rx="14" fill="${colour}"/><rect y="70" width="380" height="26" fill="${colour}"/>
<text x="26" y="60" class="f-label">${esc(label)}</text><g fill="#eadccb"><rect x="26" y="134" width="210" height="18" rx="9"/><rect x="26" y="176" width="278" height="18" rx="9"/><rect x="26" y="218" width="246" height="18" rx="9"/><rect x="26" y="260" width="278" height="18" rx="9"/><rect x="26" y="302" width="180" height="18" rx="9"/></g>`;

const FORM_ROWS = 5;
const COINS = 8;
/** The longest sentence that can be typed: one rule per letter in filmCss(). */
const LETTERS = 60;

/** The rules that depend on the timeline: when each scene starts, and the order inside it. */
export function filmCss(): string {
  const nth = (sel: string, n: number, name: string) =>
    Array.from({ length: n }, (_, i) => `${sel}:nth-of-type(${i + 1}){--${name}:${i}}`);
  return [
    ...SCENES.map(([id]) => `.f-s-${id}{--at:${START[id].toFixed(2)}s}`),
    ...nth('.f-typed i', LETTERS, 'n'),
    ...nth('.f-turn', 3, 'i'),
    ...nth('.f-coin-at', COINS, 'i'),
    ...nth('.f-row', FORM_ROWS, 'i'),
  ].join('\n');
}

function scene(id: SceneId, body: string): string {
  return `<div class="f-scene f-s-${id}">${body}</div>`;
}

const caption = (n: number, words: string) =>
  `<p class="f-cap"><span class="f-num">${n}</span>${esc(words)
    .replace(/(\S+-\S+)/g, '<span class="f-whole">$1</span>')
    .replaceAll('\n', '<br>')}</p>`;

export interface FilmParts {
  tagline: string;
  /** What to tell Claude: the same words as on the Get started page. */
  prompt: string;
  word: string;
  screens: { tax: string; less: string };
}

export function film(lang: Lang, parts: FilmParts): string {
  const t = FILM_COPY[lang];
  if (parts.prompt.length > LETTERS) throw new Error(`${lang}: too long to type: ${parts.prompt}`);
  const step = (id: StepId) => caption(STEP_IDS.indexOf(id) + 1, t.steps[id][1]);
  const typed = [...parts.prompt].map((c) => `<i>${esc(c)}</i>`).join('');
  const scenes = [
    scene(
      'title',
      art(
        'cup',
        `<g transform="translate(1440 550) scale(.95)"><g class="f-in-cup">${CUP}<circle class="f-coffee" r="190" fill="#5a3422"/><path class="f-check" pathLength="100" d="${CHECK}"/></g></g>`,
      ) + `<p class="f-title">${esc(parts.tagline)}</p>`,
    ),
    scene(
      'install',
      step('install') +
        art(
          'bag',
          `<g transform="translate(1130 330)"><g class="f-bag"><path class="f-shade" d="M34 38h420l30 660H4z"/><path d="M0 0h420l30 620H-30z" fill="#d7a86e"/><path d="M0 0h420l8 120H-8z" fill="#b98549"/><rect x="-14" y="42" width="448" height="34" rx="17" fill="#2a170e"/>
<rect x="46" y="210" width="328" height="300" rx="20" fill="#fbf6ee"/><g transform="translate(210 326) scale(.9)"><circle r="68" fill="none" stroke="#2a170e" stroke-width="24"/><circle r="40" fill="#5a3422"/><path d="M-19 2l12 12 27-29" fill="none" stroke="#d7a86e" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/></g>
<text x="210" y="464" text-anchor="middle" class="f-file">taxpresso.mcpb</text></g></g>
<circle class="f-click f-click-1" cx="1440" cy="740" r="90"/><circle class="f-click f-click-2" cx="1440" cy="740" r="90"/>`,
        ) +
        `<div class="f-window"><div class="f-bar"><b></b><b></b><b></b></div><div class="f-app">${parts.word}<span class="f-button"><span class="f-b1">${esc(t.install.button)}</span><span class="f-b2">${esc(t.install.done)}</span></span></div></div>` +
        art(
          'pointer',
          `<g class="f-point-1">${POINTER}</g><circle class="f-click f-click-3" cx="1470" cy="690" r="90"/>`,
        ),
    ),
    scene(
      'say',
      step('say') +
        `<div class="f-field"><span class="f-typed${parts.prompt.length > 46 ? ' f-typed-long' : ''}">${typed}</span><span class="f-send"><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 38V11M12 22l12-12 12 12" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg></span></div>` +
        `<p class="f-aloud"><svg viewBox="0 0 48 48" aria-hidden="true"><rect x="17" y="5" width="14" height="24" rx="7" fill="currentColor"/><path d="M10 22a14 14 0 0 0 28 0M24 36v7" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round"/></svg>${esc(t.aloud)}</p>`,
    ),
    scene(
      'answer',
      step('answer') +
        art(
          'mug',
          `<g transform="translate(180 560)"><ellipse class="f-shade" cx="300" cy="448" rx="330" ry="36"/><ellipse cx="270" cy="424" rx="320" ry="34" fill="#fbf6ee"/><path d="M470 110c150-30 170 180-30 190" fill="none" stroke="#fbf6ee" stroke-width="44"/>
<clipPath id="f-mug"><path d="M60 40h420l-46 330q-6 40-46 40H152q-40 0-46-40z"/></clipPath><path d="M60 40h420l-46 330q-6 40-46 40H152q-40 0-46-40z" fill="#fbf6ee"/>
<g clip-path="url(#f-mug)"><rect class="f-level" x="40" y="96" width="460" height="330" fill="#5a3422"/><rect class="f-level" x="40" y="80" width="460" height="26" fill="#d7a86e"/></g>
<path d="M60 40h420l-46 330q-6 40-46 40H152q-40 0-46-40z" fill="none" stroke="#fbf6ee" stroke-width="26"/>
<g fill="#d7a86e"><rect class="f-cube f-cube-1" x="150" y="-60" width="64" height="64" rx="10"/><rect class="f-cube f-cube-2" x="250" y="-60" width="64" height="64" rx="10"/><rect class="f-cube f-cube-3" x="330" y="-60" width="64" height="64" rx="10"/></g></g>`,
        ) +
        `<div class="f-chat">${t.answers
          .map(
            ([q, a]) =>
              `<div class="f-turn"><p class="f-q">${esc(q)}</p><p class="f-a">${esc(a)}</p></div>`,
          )
          .join('')}</div>`,
    ),
    scene(
      'documents',
      step('documents') +
        art(
          'folder',
          `<g transform="translate(980 440)"><path class="f-shade" d="M34 78q0-28 28-28h220l60 70h470q28 0 28 28v440H34z"/><path d="M0 40q0-28 28-28h220l60 70h470q28 0 28 28v440H0z" fill="#d99b2b"/></g>
<g transform="translate(1010 420)"><g class="f-paper f-paper-1">${paper(t.documents[0], '#f5b5a6')}</g></g>
<g transform="translate(1210 420)"><g class="f-paper f-paper-2">${paper(t.documents[1], '#bcd59a')}</g></g>
<g transform="translate(1410 420)"><g class="f-paper f-paper-3">${paper(t.documents[2], '#f8c640')}</g></g>
<g transform="translate(980 440)"><path d="M-26 240q-3-30 27-30h804q30 0 27 30l-26 290q-3 30-33 30H33q-30 0-33-30z" fill="#f8c640"/><text x="60" y="320" class="f-folder-name">Taxpresso</text>
<g transform="translate(690 420)"><g class="f-badge"><circle r="70" fill="#1f5a46"/><path d="M-30 2l20 20 42-44" fill="none" stroke="#fff" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/></g></g></g>`,
        ),
    ),
    scene(
      'tax',
      step('tax') +
        `<div class="f-screen"><img src="${parts.screens.tax}" width="840" height="1280" alt="" loading="lazy" decoding="async"></div><div class="f-lens"><img src="${parts.screens.tax}" width="840" height="1280" alt="" loading="lazy" decoding="async"></div>` +
        art(
          'yes',
          '<g transform="translate(1130 960)"><g class="f-yes"><circle r="78" fill="#bcd59a"/><path d="M-34 2l23 23 47-50" fill="none" stroke="#2a170e" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/></g></g>',
        ),
    ),
    scene(
      'less',
      step('less') +
        art(
          'coins',
          `<g transform="translate(800 960)"><ellipse class="f-shade" cx="60" cy="24" rx="290" ry="44"/>${Array.from(
            { length: COINS },
            (_, i) =>
              `<g class="f-coin-at" transform="translate(${[0, 14, -10, 8, -6, 12, -4, 6][i]} ${-i * 58})"><g class="f-coin"><path d="M-240-40v44c0 34 480 34 480 0v-44z" fill="#d99b2b"/><g stroke="#b47a14" stroke-width="7"><path d="M-190-12v34M-130-2v34M-70 4v34M-10 6v34M50 5v34M110 0v34M170-8v34"/></g><ellipse cy="-40" rx="240" ry="36" fill="#f8c640"/><ellipse cy="-40" rx="196" ry="26" fill="none" stroke="#d99b2b" stroke-width="7"/></g></g>`,
          ).join('')}</g>`,
        ) +
        `<div class="f-screen f-screen-less"><img src="${parts.screens.less}" width="840" height="1280" alt="" loading="lazy" decoding="async"></div>`,
    ),
    scene(
      'file',
      step('file') +
        art(
          'form',
          `<g transform="translate(1130 90)"><g class="f-form"><rect class="f-shade" x="30" y="34" width="640" height="880" rx="18"/><rect width="640" height="880" rx="18" fill="#fff"/><rect x="48" y="52" width="70" height="70" rx="8" fill="#e5472e"/><path d="M83 66v42M62 87h42" stroke="#fff" stroke-width="16"/><rect x="146" y="60" width="300" height="22" rx="11" fill="#2a170e"/><rect x="146" y="98" width="200" height="16" rx="8" fill="#eadccb"/>
${Array.from({ length: FORM_ROWS }, (_, i) => `<g class="f-row" transform="translate(48 ${178 + i * 104})"><rect y="22" width="${[230, 190, 250, 170, 215][i]}" height="18" rx="9" fill="#eadccb"/><rect x="304" width="240" height="62" rx="12" fill="#f6f0e8"/><g class="f-value"><rect x="326" y="20" width="${[150, 120, 170, 96, 140][i]}" height="22" rx="11" fill="#2a170e"/></g></g>`).join('')}
</g></g>`,
        ) +
        `<span class="f-button f-button-send"><span class="f-b1">${esc(t.send)}</span></span>` +
        art(
          'hands',
          `<g class="f-copying"><g>${POINTER}</g><g transform="translate(44 74)"><rect width="150" height="66" rx="33" fill="#1f5a46"/><text x="75" y="44" text-anchor="middle" class="f-tag">${esc(t.you)}</text></g></g>
<g class="f-human"><g>${POINTER}</g><g transform="translate(44 74)"><rect width="150" height="66" rx="33" fill="#1f5a46"/><text x="75" y="44" text-anchor="middle" class="f-tag">${esc(t.you)}</text></g></g>
<circle class="f-click f-click-4" cx="1450" cy="880" r="110"/>
<g class="f-letter"><rect x="-190" y="-125" width="380" height="250" rx="16" fill="#fff"/><path d="M-182-116L0 26l182-142" fill="none" stroke="#2a170e" stroke-width="12" stroke-linejoin="round"/><circle cy="30" r="44" fill="#e5472e"/><path d="M-19 31l13 13 27-29" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/></g>`,
        ),
    ),
    scene(
      'end',
      art(
        'cup',
        `<g transform="translate(960 400) scale(.62)"><g class="f-in-cup">${CUP}<circle class="f-coffee" r="190" fill="#5a3422"/><path class="f-check" pathLength="100" d="${CHECK}"/></g></g>`,
      ) + `<p class="f-end">${esc(t.end)}<span>taxpresso.ch</span></p>`,
    ),
  ].join('\n');

  const steps = STEP_IDS.map(
    (id, i) =>
      `<li><button type="button" data-at="${START[id].toFixed(2)}" data-for="${SCENES.find(([s]) => s === id)![1]}"><span class="f-step-n">${i + 1}</span>${esc(t.steps[id][0])}<i></i></button></li>`,
  ).join('\n');
  return `<div class="film-wrap">
<ol class="sr-only">
${STEP_IDS.map((id) => `<li>${esc(t.steps[id][1].replaceAll('\n', ' '))}${id === 'say' ? ` ${esc(parts.prompt)}` : ''}</li>`).join('\n')}
</ol>
<div class="film" data-seconds="${FILM_SECONDS.toFixed(2)}" data-start="${START.install.toFixed(2)}" data-poster="${(START.install + 6.4).toFixed(2)}">
<div class="f-stage" aria-hidden="true">
${scenes}
</div>
<button type="button" class="f-play" hidden aria-label="${esc(t.controls.play)}"><svg viewBox="0 0 96 96" aria-hidden="true"><path d="M36 26v44l36-22z" fill="currentColor"/></svg></button>
<div class="f-controls" hidden>
<button type="button" class="f-toggle" data-play="${esc(t.controls.play)}" data-pause="${esc(t.controls.pause)}" aria-label="${esc(t.controls.pause)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="f-i-pause" d="M7 5h3v14H7zM14 5h3v14h-3z"/><path class="f-i-play" d="M8 5v14l11-7z"/></svg></button>
<input class="f-seek" type="range" min="0" max="${FILM_SECONDS.toFixed(2)}" step="0.05" value="0" aria-label="${esc(t.controls.seek)}">
<button type="button" class="f-full" aria-label="${esc(t.controls.full)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" stroke-width="2"/></svg></button>
</div>
</div>
<ol class="f-steps" hidden aria-label="${esc(t.controls.steps)}">
${steps}
</ol>
<p class="f-note">${esc(t.note)}</p>
</div>`;
}

/** Where the pictures are, from the root of the repo: with the invented household they show. */
export const SCREENS_DIR = 'test/fixtures/households/essai-carouge/screens';
/** The dashboard's own languages; the site's others show it in English. */
const APP_LANGS: readonly Lang[] = ['en', 'fr', 'de', 'it'];
export const screenPath = (id: 'tax' | 'less', lang: Lang) =>
  `/screens/${id}-${APP_LANGS.includes(lang) ? lang : 'en'}.webp`;
