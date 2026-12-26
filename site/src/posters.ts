// The home page's drawings, in the tutorial's style (film.ts): flat café colours, one big object per
// poster. Colours and movement are in posters.css; nothing here has words of its own but the
// cantons' codes.
import type { CantonStatus } from './cantons.ts';

const svg = (cls: string, box: string, body: string) =>
  `<svg class="${cls}" viewBox="${box}" aria-hidden="true" focusable="false">${body}</svg>`;

const CHECK = 'M-76 6l50 50 108-114';

/** The espresso from above, on its saucer, as in the tutorial's first scene. */
export const HERO_CUP = svg(
  'p-cup',
  '-480 -480 960 960',
  `<circle class="p-shade" cx="34" cy="40" r="430"/><circle fill="#fbf6ee" r="430"/><circle fill="none" stroke="#eadccb" stroke-width="10" r="372"/>
<g transform="rotate(-38)"><rect x="250" y="-46" width="190" height="92" rx="46" fill="#2a170e"/></g>
<g transform="rotate(152) translate(0 352)"><rect x="-150" y="-13" width="240" height="26" rx="13" fill="#d7a86e"/><ellipse cx="128" rx="68" ry="42" fill="#d7a86e"/><ellipse cx="128" rx="46" ry="26" fill="#b98549"/></g>
<circle fill="none" stroke="#2a170e" stroke-width="84" r="258"/><circle fill="#fbf6ee" r="217"/><circle class="p-coffee" r="190" fill="#5a3422"/><path class="p-check" pathLength="100" d="${CHECK}"/>`,
);

/** A computer with the folder in it, and its network cable pulled out. */
export const UNPLUGGED = svg(
  'p-art p-unplugged',
  '0 0 1100 700',
  `<ellipse class="p-shade" cx="410" cy="640" rx="410" ry="36"/>
<rect x="100" y="40" width="620" height="440" rx="30" fill="#2a170e"/><rect x="132" y="72" width="556" height="376" rx="10" fill="#a6d0ea"/>
<path d="M50 480h720l46 96q8 34-34 34H38q-42 0-34-34z" fill="#fbf6ee"/><path d="M310 480h200l12 34H298z" fill="#eadccb"/>
<path d="M260 190q0-22 22-22h104l34 34h118q22 0 22 22v150H260z" fill="#d99b2b"/><path d="M242 252q-2-18 18-18h300q20 0 18 18l-14 126q-2 20-24 20H280q-22 0-24-20z" fill="#f8c640"/>
<circle cx="410" cy="316" r="42" fill="#1f5a46"/><path d="M-19 2l13 13 28-30" transform="translate(410 316)" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
<rect x="752" y="536" width="44" height="52" rx="8" fill="#2a170e"/>
<g class="p-plug"><path d="M972 562h40q50 0 50-60V300q0-70 70-70" fill="none" stroke="#e5472e" stroke-width="24"/><rect x="880" y="522" width="100" height="80" rx="16" fill="#e5472e"/><path d="M880 546h-46M880 578h-46" stroke="#f8c640" stroke-width="13" stroke-linecap="round"/></g>`,
);

/** The official guide, thick, with a tab on every page that is cited. */
export const GUIDE = svg(
  'p-art p-guide',
  '0 0 620 520',
  `<path class="p-shade" d="M66 96h500l30 400H96z"/>
<g fill="#fbf6ee"><rect x="60" y="80" width="480" height="390" rx="18"/></g><g stroke="#eadccb" stroke-width="5"><path d="M84 446h440M84 432h440M84 418h440"/></g>
<rect x="40" y="50" width="480" height="366" rx="18" fill="#e5472e"/><rect x="40" y="50" width="64" height="366" rx="18" fill="#b93420"/>
<g transform="translate(312 178)"><rect x="-48" y="-48" width="96" height="96" rx="12" fill="#fff"/><path d="M0-28v56M-28 0h56" stroke="#e5472e" stroke-width="20"/></g>
<g fill="#fbf6ee"><rect x="192" y="270" width="240" height="24" rx="12"/><rect x="232" y="314" width="160" height="18" rx="9"/></g>
<g class="p-tabs"><rect x="516" y="96" width="70" height="40" rx="8" fill="#f8c640"/><rect x="516" y="160" width="86" height="40" rx="8" fill="#1f5a46"/><rect x="516" y="224" width="62" height="40" rx="8" fill="#a6d0ea"/><rect x="516" y="288" width="80" height="40" rx="8" fill="#2a170e"/></g>`,
);

/** Geneva's Jet d'eau, over the lake and the Salève. */
export const JET = svg(
  'p-art p-jet',
  '0 0 720 620',
  `<path d="M0 470l130-96 90 40 140-120 150 90 90-36 120 122v40H0z" fill="#1f5a46"/><path d="M0 500h720v120H0z" fill="#2f6f9a"/><g stroke="#a6d0ea" stroke-width="10" stroke-linecap="round"><path d="M60 556h120M250 590h90M470 552h150M400 520h60"/></g>
<g class="p-water"><path d="M214 504C222 390 238 270 264 182c62 50 122 126 150 222 10 40 16 70 18 100z" fill="#dcedf8"/><path d="M204 504C208 380 222 260 246 186c6-20 34-20 40 2 12 50-18 150-40 316z" fill="#fff"/></g>
<rect x="190" y="490" width="68" height="24" rx="8" fill="#2a170e"/>
<g transform="translate(570 470)"><path d="M-70 40h150l-26 38h-98z" fill="#e5472e"/><path d="M0 34V-70l58 96z" fill="#fbf6ee"/><path d="M-10 34V-50l-42 76z" fill="#f8c640"/></g>`,
);

/** A small cup: full with its check where Taxpresso is complete, half full in preview, empty where
 * it doesn't work yet. */
export const cantonCup = (status: CantonStatus | 'none') =>
  svg(
    `p-canton p-canton-${status}`,
    '-60 -60 120 120',
    `<rect x="34" y="-10" width="26" height="20" rx="10" transform="rotate(-38)" class="p-rim-fill"/><circle r="38" class="p-rim"/>${
      status === 'none'
        ? ''
        : `<circle r="28" fill="#5a3422"/>${status === 'complete' ? '<path d="M-13 1l8 8 18-19" fill="none" stroke="#f8c640" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>' : '<path d="M-28 0a28 28 0 0 0 56 0z" fill="#d7a86e"/>'}`
    }`,
  );

/** Switzerland in cups: [column, row] of each canton. */
export const CANTON_MAP: Readonly<Record<string, readonly [number, number]>> = {
  BS: [4, 1],
  SH: [6, 1],
  TG: [7, 1],
  JU: [2, 2],
  SO: [3, 2],
  BL: [4, 2],
  AG: [5, 2],
  ZH: [6, 2],
  AR: [7, 2],
  AI: [8, 2],
  NE: [2, 3],
  BE: [3, 3],
  LU: [4, 3],
  ZG: [5, 3],
  SZ: [6, 3],
  SG: [7, 3],
  VD: [2, 4],
  FR: [3, 4],
  OW: [4, 4],
  NW: [5, 4],
  UR: [6, 4],
  GL: [7, 4],
  GE: [1, 5],
  VS: [3, 5],
  TI: [6, 5],
  GR: [7, 5],
};
/** The grid places of the map: the site's security policy allows no style attributes. */
export const postersCss = () =>
  Object.entries(CANTON_MAP)
    .map(([code, [c, r]]) => `.p-at-${code.toLowerCase()}{grid-area:${r}/${c}}`)
    .join('\n');

/** A take-away cup with a leaf, for the tip menu. */
export const TAKEAWAY = svg(
  'p-art p-takeaway',
  '0 0 420 560',
  `<ellipse class="p-shade" cx="230" cy="524" rx="170" ry="24"/><path d="M60 120h300l-34 380q-3 26-30 26H124q-27 0-30-26z" fill="#fbf6ee"/><path d="M74 230h272l-15 170H89z" fill="#2a170e"/>
<rect x="38" y="76" width="344" height="56" rx="18" fill="#2a170e"/><path d="M72 76l14-44q4-12 16-12h216q12 0 16 12l14 44z" fill="#2a170e"/>
<g transform="translate(210 316)"><path d="M0 52C-62 18-58-40 0-62 58-40 62 18 0 52z" fill="#bcd59a"/><path d="M0 60V-30M0 14l24-20M0-4l-22-18" stroke="#1f5a46" stroke-width="8" stroke-linecap="round" fill="none"/></g>`,
);
