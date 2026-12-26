// The home page's drawings, in the tutorial's style (film.ts): flat café colours, one big object per
// poster. Colours and movement are in posters.css; nothing here has words of its own but the
// cantons' codes.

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

/** A small cup: full, with its check, where Taxpresso works; empty where it doesn't yet. */
export const cantonCup = (works: boolean) =>
  svg(
    `p-canton${works ? '' : ' p-canton-none'}`,
    '-60 -60 120 120',
    `<rect x="34" y="-10" width="26" height="20" rx="10" transform="rotate(-38)" class="p-rim-fill"/><circle r="38" class="p-rim"/>${works ? '<circle r="28" fill="#5a3422"/><path d="M-13 1l8 8 18-19" fill="none" stroke="#f8c640" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>' : ''}`,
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

// ---- Get started: a drawing per step ---------------------------------------------------------

const TICK = 'M-19 2l13 13 28-30';

/** The download, as a bag of coffee: the file's name is its label. */
export const BAG = svg(
  'p-art g-bag',
  '-40 -10 540 700',
  `<path class="p-shade" d="M34 38h420l30 640H4z"/><path d="M0 0h420l30 660H-30z" fill="#d7a86e"/><path d="M0 0h420l8 120H-8z" fill="#b98549"/><rect x="-14" y="42" width="448" height="34" rx="17" fill="#2a170e"/>
<rect x="46" y="190" width="328" height="300" rx="20" fill="#fbf6ee"/><g transform="translate(210 306) scale(.9)"><circle r="68" fill="none" stroke="#2a170e" stroke-width="24"/><circle r="40" fill="#5a3422"/><path d="${TICK}" transform="scale(.9)" fill="none" stroke="#d7a86e" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/></g>
<text x="210" y="446" text-anchor="middle" class="g-file">taxpresso.mcpb</text>`,
);

/** The mouse pointer, over the Install button. */
export const POINTER = svg(
  'g-pointer',
  '-6 -6 80 122',
  '<path d="M0 0v74l19-17 14 32 17-8-14-31h27z" fill="#fff" stroke="#2a170e" stroke-width="7" stroke-linejoin="round"/>',
);

/** The folder everything stays in. */
export const FOLDER = svg(
  'p-art g-folder',
  '0 0 760 520',
  `<path class="p-shade" d="M60 70q0-24 24-24h190l52 58h360q24 0 24 24v360H60z"/><path d="M30 44q0-24 24-24h190l52 58h360q24 0 24 24v330H30z" fill="#d99b2b"/>
<rect x="110" y="96" width="210" height="260" rx="12" fill="#fff" transform="rotate(-6 215 226)"/><rect x="330" y="86" width="210" height="260" rx="12" fill="#f5b5a6" transform="rotate(5 435 216)"/>
<path d="M4 224q-3-26 24-26h654q27 0 24 26l-22 240q-3 26-29 26H55q-26 0-29-26z" fill="#f8c640"/>
<circle cx="600" cy="396" r="56" fill="#1f5a46"/><path d="${TICK}" transform="translate(600 396) scale(1.25)" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>`,
);

const sheet = (x: number, y: number, turn: number, colour: string) =>
  `<g transform="translate(${x} ${y}) rotate(${turn})"><rect class="p-shade" x="12" y="14" width="250" height="320" rx="12"/><rect width="250" height="320" rx="12" fill="#fff"/><path d="M0 12q0-12 12-12h226q12 0 12 12v52H0z" fill="${colour}"/><g fill="#eadccb"><rect x="22" y="94" width="150" height="14" rx="7"/><rect x="22" y="126" width="196" height="14" rx="7"/><rect x="22" y="158" width="172" height="14" rx="7"/><rect x="22" y="190" width="196" height="14" rx="7"/></g></g>`;

/** The documents, fanned out. */
export const PAPERS = svg(
  'p-art g-papers',
  '0 0 720 460',
  `${sheet(40, 96, -11, '#f5b5a6')}${sheet(222, 50, -1, '#bcd59a')}${sheet(410, 44, 9, '#f8c640')}`,
);

/** The official form, filled in, and the person's own click on the button. */
export const FORM = svg(
  'p-art g-form',
  '0 0 640 560',
  `<rect class="p-shade" x="94" y="34" width="440" height="560" rx="16"/><rect x="70" y="10" width="440" height="560" rx="16" fill="#fff"/><rect x="104" y="44" width="54" height="54" rx="7" fill="#e5472e"/><path d="M131 55v32M115 71h32" stroke="#fff" stroke-width="12"/><rect x="180" y="50" width="210" height="18" rx="9" fill="#2a170e"/><rect x="180" y="80" width="140" height="12" rx="6" fill="#eadccb"/>
${[140, 206, 272]
  .map(
    (y, i) =>
      `<g transform="translate(104 ${y})"><rect y="14" width="${[150, 120, 164][i]}" height="13" rx="6" fill="#eadccb"/><rect x="204" width="168" height="42" rx="9" fill="#f6f0e8"/><rect x="220" y="13" width="${[104, 84, 118][i]}" height="16" rx="8" fill="#2a170e"/></g>`,
  )
  .join('')}
<rect x="104" y="350" width="372" height="74" rx="37" fill="#1f5a46"/><path d="${TICK}" transform="translate(290 387)" fill="none" stroke="#fff" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M0 0v74l19-17 14 32 17-8-14-31h27z" transform="translate(410 384) scale(1.15)" fill="#fff" stroke="#2a170e" stroke-width="7" stroke-linejoin="round"/>`,
);

// ---- Pillar 3a (three-a.ts) --------------------------------------------------------------------

/** The coffee's height in MUG, all of which is the year's tax. */
export const MUG_FULL = 470;

/** The year's tax as a cup of coffee: the crema on top is what 3a takes off it (site/calc/main.ts). */
export const mug = (share: number, label: string, left: string) =>
  `<svg id="c-cup" class="c-cup" viewBox="0 0 860 640" data-full="${MUG_FULL}" aria-hidden="true" focusable="false"><defs><clipPath id="c-in"><path d="M50 60h520l-30 ${MUG_FULL}q-3 40-44 40H124q-41 0-44-40z"/></clipPath></defs>
<ellipse class="p-shade" cx="330" cy="612" rx="330" ry="26"/><path d="M580 150h86q120 0 120 125t-120 125h-100" fill="none" stroke="#fbf6ee" stroke-width="54"/><path d="M0 20h620l-38 520q-6 70-76 70H114q-70 0-76-70z" fill="#fbf6ee"/>
<g clip-path="url(#c-in)"><rect y="60" width="620" height="560" fill="#5a3422"/><rect id="c-crema" y="60" width="620" height="${Math.round(share * MUG_FULL)}" fill="#d7a86e"/></g><text x="310" y="350" text-anchor="middle" class="c-label">${label}</text><text x="310" y="408" text-anchor="middle" class="c-left" id="c-left">${left}</text></svg>`;

/** The café's loyalty card: the year that was missed gets its stamp later. */
export const STAMPS = svg(
  'p-art t-stamps',
  '0 0 720 420',
  `<rect class="p-shade" x="34" y="44" width="660" height="376" rx="26"/><rect x="10" y="16" width="660" height="376" rx="26" fill="#fbf6ee"/>
${[2025, 2026, 2027, 2028, 2029, 2030]
  .map((year, i) => {
    const at = `translate(${130 + (i % 3) * 210} ${122 + Math.floor(i / 3) * 172})`;
    const cup = `<circle r="56" fill="#2a170e"/><circle r="38" fill="#5a3422"/><path d="${TICK}" fill="none" stroke="#f8c640" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>`;
    const face =
      i === 1
        ? `<circle r="56" fill="none" stroke="#2a170e" stroke-width="5" stroke-dasharray="11 11"/><g class="t-late" transform="rotate(-14)"><circle r="58" fill="#e5472e"/><path d="${TICK}" fill="none" stroke="#fff" stroke-width="11" stroke-linecap="round" stroke-linejoin="round" transform="scale(1.2)"/></g>`
        : i < 3
          ? cup
          : '<circle r="56" fill="none" stroke="#2a170e" stroke-opacity=".28" stroke-width="5" stroke-dasharray="11 11"/>';
    return `<g transform="${at}">${face}<text y="86" text-anchor="middle" class="t-year">${year}</text></g>`;
  })
  .join('\n')}`,
);

/** A phone with a cup that fills by itself. */
export const PHONE = svg(
  'p-art t-phone',
  '0 0 420 620',
  `<rect class="p-shade" x="52" y="34" width="350" height="640" rx="54"/><rect x="20" y="10" width="350" height="640" rx="54" fill="#2a170e"/><rect x="42" y="34" width="306" height="640" rx="34" fill="#fbf6ee"/><rect x="140" y="50" width="110" height="26" rx="13" fill="#2a170e"/>
<rect x="72" y="112" width="150" height="16" rx="8" fill="#2a170e"/><rect x="72" y="142" width="96" height="12" rx="6" fill="#eadccb"/>
<g fill="#1f5a46"><rect x="72" y="306" width="34" height="60" rx="8"/><rect x="118" y="276" width="34" height="90" rx="8"/><rect x="164" y="286" width="34" height="80" rx="8"/><rect x="210" y="232" width="34" height="134" rx="8"/><rect x="256" y="190" width="34" height="176" rx="8"/></g>
<g transform="translate(72 404)"><rect width="246" height="76" rx="22" fill="#f8c640"/><circle cx="42" cy="38" r="20" fill="#2a170e"/><rect x="78" y="22" width="110" height="13" rx="6" fill="#2a170e"/><rect x="78" y="44" width="70" height="11" rx="5" fill="#b98549"/></g>
<g transform="translate(72 496)"><rect width="246" height="76" rx="22" fill="#eadccb"/><circle cx="42" cy="38" r="20" fill="#1f5a46"/><rect x="78" y="22" width="92" height="13" rx="6" fill="#2a170e"/><rect x="78" y="44" width="120" height="11" rx="5" fill="#b98549"/></g>`,
);

/** A cup with a hole in it: the coins that drop out were yours. */
const coin = (x: number, y: number, r: number, turn: number) =>
  `<g transform="translate(${x} ${y}) rotate(${turn})"><circle r="${r}" fill="#b98549"/><circle cx="-4" cy="-4" r="${r}" fill="#f8c640"/><path d="M${-r * 0.42} -4H${r * 0.42 - 8}M-4 ${-r * 0.42 - 4}V${r * 0.42 - 4}" stroke="#2a170e" stroke-width="7" stroke-linecap="round"/></g>`;
export const LEAK = svg(
  'p-art t-leak',
  '-20 0 700 540',
  `<ellipse class="p-shade" cx="380" cy="500" rx="260" ry="24"/><path d="M560 150h40q86 0 86 88t-86 88h-60" fill="none" stroke="#fbf6ee" stroke-width="40"/><path d="M150 60h440l-26 330q-5 56-58 56H234q-53 0-58-56z" fill="#fbf6ee"/>
<path d="M183 190h374l-15 190q-3 28-32 28H230q-29 0-32-28z" fill="#5a3422"/><circle cx="183" cy="318" r="34" fill="#ef5a3e"/>
<g class="t-drip">${coin(132, 330, 30, 12)}${coin(66, 384, 30, -18)}${coin(24, 470, 30, 30)}${coin(104, 486, 30, -8)}</g>`,
);

/** The offer with too much in it, politely left on the counter. */
export const NO_THANKS = svg(
  'p-art t-nothanks',
  '0 0 560 440',
  `<path class="p-shade" d="M60 70h400l34 370H60z"/><g transform="rotate(-5 240 220)"><rect x="30" y="20" width="390" height="430" rx="14" fill="#fff"/><rect x="66" y="58" width="170" height="26" rx="8" fill="#2a170e"/><g fill="#eadccb"><rect x="66" y="116" width="310" height="13" rx="6"/><rect x="66" y="144" width="280" height="13" rx="6"/><rect x="66" y="172" width="318" height="13" rx="6"/><rect x="66" y="200" width="240" height="13" rx="6"/><rect x="66" y="228" width="300" height="13" rx="6"/><rect x="66" y="256" width="270" height="13" rx="6"/></g><path d="M66 372h170" stroke="#2a170e" stroke-width="5" stroke-linecap="round"/><text x="66" y="352" class="t-x">×</text></g>
<g transform="translate(420 330) rotate(24)"><rect x="-20" y="-190" width="40" height="250" rx="14" fill="#1f5a46"/><rect x="-20" y="-150" width="40" height="14" fill="#f8c640"/><path d="M-20 60h40L0 110z" fill="#fbf6ee"/><path d="M-6 94h12L0 110z" fill="#2a170e"/></g>`,
);

// ---- The demo page (demo.ts) -------------------------------------------------------------------

/** Sophie Essai, who doesn't exist, with her espresso: there until the conversation starts. */
export const SOPHIE = svg(
  'd-sophie',
  '0 0 640 470',
  `<path d="M196 214q-22-150 118-168 158-14 152 142-2 60 26 104 14 30-18 44H214q-34-10-20-44 10-34 2-78z" fill="#2a170e"/>
<path d="M286 268h96v96h-96z" fill="#d99a6c"/><path d="M84 470q6-116 122-134l80-14q48 44 96 0l80 14q116 18 122 134z" fill="#ef5a3e"/><path d="M286 322q48 44 96 0l14 3q-62 72-124 0z" fill="#fbf6ee"/>
<path d="M240 176q0-72 92-72t92 72v36q0 88-92 88t-92-88z" fill="#efb68a"/><path d="M228 196q-2-108 104-112 104 2 106 112-40-6-68-58-46 54-142 58z" fill="#2a170e"/>
<g fill="none" stroke="#2a170e" stroke-width="7"><circle cx="292" cy="208" r="27"/><circle cx="372" cy="208" r="27"/><path d="M319 204q13-9 26 0"/></g><g fill="#2a170e"><circle cx="294" cy="209" r="6"/><circle cx="374" cy="209" r="6"/></g><path d="M306 258q26 22 52 0" fill="none" stroke="#2a170e" stroke-width="7" stroke-linecap="round"/>
<g transform="translate(470 352)"><path d="M88 22h20q30 0 30 30t-30 30H88" fill="none" stroke="#fbf6ee" stroke-width="15"/><path d="M-10 0h112l-10 92q-3 26-28 26H28q-25 0-28-26z" fill="#fbf6ee"/><ellipse cx="46" cy="4" rx="54" ry="12" fill="#5a3422"/><path d="M-26 66q-26 6-24 32t34 24l40-4q14-4 12-16-2-8-14-8 12-4 10-16-2-10-16-9z" fill="#efb68a"/></g>`,
);

// ---- The couples page (married.ts) ---------------------------------------------------------------

/** The glasses' coffee: from its bottom at y = 560 up to y = 130 for the higher of the two taxes. */
export const GLASS = { bottom: 560, full: 430 } as const;
export interface Levels {
  you: number;
  partner: number;
  married: number;
}
/** Heights in the glasses, for amounts in francs; the script sets the same ones (site/calc/married.ts). */
export function levels({ you, partner, married }: Levels) {
  const most = Math.max(you + partner, married, 1);
  const h = (n: number) => Math.round((n / most) * GLASS.full);
  const [a, b, both] = [h(you), h(partner), h(married)];
  return { you: a, partner: b, both, apart: a + b };
}

/** Two unmarried taxes in one glass, the couple's in the other: what is above the first is the wedding's. */
export function glasses(
  taxes: Levels,
  words: { you: string; partner: string; apart: string; married: string },
  amount: (n: number) => string,
): string {
  const at = levels(taxes);
  const y = (h: number) => GLASS.bottom - h;
  const glass = (x: number, id: string, inside: string) =>
    `<g transform="translate(${x} 0)"><clipPath id="${id}"><path d="M20 80h300l-24 480H44z"/></clipPath><path d="M0 60h340l-28 532q-2 24-26 24H54q-24 0-26-24z" fill="#fbf6ee"/><g clip-path="url(#${id})"><rect x="0" y="60" width="340" height="510" fill="#eadccb"/>${inside}</g></g>`;
  const label = (id: string, word: string, h: number, middle: number) =>
    `<text id="${id}" x="170" y="${middle + 9}" text-anchor="middle" class="m-in"${h < 46 ? ' visibility="hidden"' : ''}>${word}</text>`;
  const more = Math.max(at.both - at.apart, 0);
  return `<svg id="m-glasses" class="m-glasses" viewBox="0 0 800 720" aria-hidden="true" focusable="false"><ellipse class="p-shade" cx="215" cy="616" rx="190" ry="20"/><ellipse class="p-shade" cx="625" cy="616" rx="190" ry="20"/>
${glass(
  20,
  'm-g1',
  `<rect id="m-you" y="${y(at.apart)}" width="340" height="${at.you}" fill="#8a5536"/><rect id="m-partner" y="${y(at.partner)}" width="340" height="${at.partner}" fill="#5a3422"/>${label('m-you-in', words.you, at.you, y(at.partner + at.you / 2))}${label('m-partner-in', words.partner, at.partner, y(at.partner / 2))}`,
)}
<g stroke-width="17" stroke-linecap="round"><path d="M640 330L604 14" stroke="#ef5a3e"/><path d="M664 330L712 24" stroke="#1f5a46"/></g>
${glass(
  430,
  'm-g2',
  `<rect id="m-both" y="${y(at.both)}" width="340" height="${at.both}" fill="#5a3422"/><rect id="m-more" y="${y(at.both)}" width="340" height="${more}" fill="#ef5a3e"/><path id="m-line" d="M0 0H340" transform="translate(0 ${y(at.apart)})" stroke="#2a170e" stroke-width="5" stroke-dasharray="4 13" stroke-linecap="round"/>`,
)}
<g class="m-under"><text x="190" y="656" text-anchor="middle">${words.apart}</text><text x="600" y="656" text-anchor="middle">${words.married}</text></g><g class="m-sum"><text id="m-apart" x="190" y="706" text-anchor="middle">${amount(taxes.you + taxes.partner)}</text><text id="m-married" x="600" y="706" text-anchor="middle">${amount(taxes.married)}</text></g></svg>`;
}

/** Tax climbs with income: one salary alone stops lower than two added up. */
const coinAt = (edge: string) =>
  `<ellipse cy="26" rx="54" ry="22" fill="${edge}"/><path d="M-54 0h108v26h-108z" fill="${edge}"/><ellipse rx="54" ry="22" fill="#f8c640"/><ellipse rx="34" ry="12" fill="none" stroke="#2a170e" stroke-width="5"/>`;
export const STAIRS = svg(
  'p-art m-stairs',
  '0 0 640 460',
  `<g fill="#1f5a46">${[0, 1, 2, 3, 4].map((i) => `<path d="M${i * 128} ${390 - i * 66}h129v${80 + i * 66}h-129z"/>`).join('')}</g>
<g transform="translate(192 274)">${coinAt('#b98549')}</g><g transform="translate(576 76)">${coinAt('#ef5a3e')}<g transform="translate(0 -84)">${coinAt('#ef5a3e')}</g></g>`,
);

/** Two rings of coffee, left by two cups, one through the other. */
const RING = (x: number, y: number, r: number, color: string, turn: number) =>
  `<g transform="translate(${x} ${y}) rotate(${turn})" fill="none" stroke="${color}" stroke-linecap="round"><circle r="${r}" stroke-width="17" pathLength="100" stroke-dasharray="86 3 9 2"/><path d="M${r - 13} -${r * 0.42}A${r} ${r} 0 0 1 ${r * 0.3} ${r * 0.86}" stroke-width="6" opacity=".75"/><circle cx="${r * 0.86}" cy="${r * 0.72}" r="5" fill="${color}" stroke="none"/><circle cx="${r * 1.02}" cy="${r * 0.5}" r="3.5" fill="${color}" stroke="none"/></g>`;

/** The last page of the calendar, with the wedding rings left on it by two cups. */
export const LAST_DAY = svg(
  'p-art m-day',
  '0 0 480 500',
  `<g transform="rotate(4 240 250)"><path class="p-shade" d="M66 66h380v430H66z"/><rect x="46" y="40" width="380" height="430" rx="18" fill="#fff"/><path d="M46 126V58q0-18 18-18h344q18 0 18 18v68z" fill="#ef5a3e"/><g fill="#2a170e"><rect x="128" y="14" width="20" height="58" rx="10"/><rect x="324" y="14" width="20" height="58" rx="10"/></g><text x="236" y="372" text-anchor="middle" class="m-31">31</text>${RING(196, 372, 62, '#8a5536', 20)}${RING(276, 380, 62, '#5a3422', 160)}</g>`,
);

/** The ballot of 8 March 2026, going in. */
export const BALLOT = svg(
  'p-art m-ballot',
  '0 0 520 480',
  `<ellipse class="p-shade" cx="270" cy="462" rx="220" ry="18"/><g transform="rotate(-6 260 150)"><rect x="150" y="20" width="220" height="270" rx="12" fill="#fff"/><rect x="180" y="54" width="120" height="16" rx="8" fill="#eadccb"/><rect x="180" y="84" width="160" height="16" rx="8" fill="#eadccb"/><rect x="180" y="122" width="62" height="62" rx="12" fill="none" stroke="#2a170e" stroke-width="8"/><path d="M192 150l16 18 34-46" fill="none" stroke="#ef5a3e" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/></g>
<path d="M50 230h420v218q0 14-14 14H64q-14 0-14-14z" fill="#1f5a46"/><path d="M30 206h460v46H30z" fill="#17483a"/><rect x="130" y="222" width="260" height="14" rx="7" fill="#0c2a21"/>`,
);

/** The two rings again, on their own. */
export const RINGS = svg(
  'p-art m-rings',
  '0 0 620 400',
  `${RING(230, 196, 150, '#5a3422', 25)}${RING(400, 204, 150, '#2a170e', 170)}`,
);

// ---- The communes page (communes.ts) -------------------------------------------------------------

/** Two signs on the same road, a few metres apart, that don't ask the same. */
const sign = (x: number, y: number, k: number, color: string, size: number) =>
  `<g transform="translate(${x} ${y}) scale(${k})"><rect x="-86" y="40" width="16" height="300" fill="#2a170e"/><rect x="70" y="40" width="16" height="300" fill="#2a170e"/><rect x="-130" y="-70" width="260" height="170" rx="20" fill="#2a170e"/><rect x="-118" y="-58" width="236" height="146" rx="12" fill="${color}"/><text class="g-percent" x="0" y="${15 + size * 0.36}" font-size="${size}" text-anchor="middle">%</text></g>`;
export const SIGNS = svg(
  'p-art g-signs',
  '0 0 640 470',
  `<path d="M250 470L352 120h40l198 350z" fill="#2a170e" opacity=".16"/><path d="M400 470l-18-120h12l34 120zM380 310l-8-70h8l14 70zM371 212l-5-46h5l9 46z" fill="#fbf6ee"/>${sign(478, 128, 0.62, '#f8c640', 74)}${sign(168, 172, 1, '#ef5a3e', 168)}`,
);

/** Moving day: the cup comes last, on top. */
export const BOX = svg(
  'p-art g-box',
  '0 0 560 470',
  `<ellipse class="p-shade" cx="290" cy="446" rx="240" ry="20"/><g transform="translate(212 40)"><path d="M116 34h26q38 0 38 38t-38 38h-32" fill="none" stroke="#fbf6ee" stroke-width="20"/><path d="M-18 0h148l-14 150H-4z" fill="#fbf6ee"/><ellipse cx="56" cy="4" rx="70" ry="15" fill="#5a3422"/></g>
<path d="M60 176h440v262H60z" fill="#d7a86e"/><path d="M60 176l-46 62h200l46-62zM500 176l46 62H346l-46-62z" fill="#b98549"/><path d="M244 176h72v262h-72z" fill="#eadccb"/><g transform="translate(110 330)"><circle r="34" cx="34" cy="34" fill="none" stroke="#2a170e" stroke-width="10"/><path d="M34 14v22h18" fill="none" stroke="#2a170e" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/></g>`,
);

/** The house you like, with the coffee on. */
export const HOME = svg(
  'p-art g-home',
  '0 0 600 480',
  `<ellipse class="p-shade" cx="300" cy="462" rx="260" ry="18"/><path class="g-steam" d="M424 96q-34-24-10-48 18-16 30 6 12-22 30-6 24 24-10 48l-20 16z" fill="#ef5a3e"/><rect x="416" y="120" width="56" height="110" fill="#2a170e"/>
<path d="M110 236h380v226H110z" fill="#fbf6ee"/><path d="M300 70L50 250q-10 26 22 26h456q32 0 22-26z" fill="#5a3422"/><rect x="250" y="322" width="100" height="140" rx="10" fill="#1f5a46"/><circle cx="330" cy="396" r="8" fill="#f8c640"/>
<g fill="#f8c640"><rect x="146" y="318" width="72" height="72" rx="8"/><rect x="382" y="318" width="72" height="72" rx="8"/></g><g stroke="#2a170e" stroke-width="7"><path d="M182 318v72M146 354h72M418 318v72M382 354h72"/></g>`,
);

// ---- The page for people taxed at source (ask.ts) -------------------------------------------------

/** The coffee press: from the bottom of its glass at y = 590 up to y = 190. */
export const PRESS = { bottom: 590, full: 400 } as const;
/** Heights in the glass, for amounts in francs; the script sets the same ones (site/calc/ask.ts). */
export function pressed(need: number, have: number) {
  const most = Math.max(need, have) * 1.12 || 1;
  const h = (n: number) => Math.round((n / most) * PRESS.full);
  const at = { need: h(need), have: h(have) };
  // The label stands in the tallest stretch the line leaves: of the coffee, or with too little
  // coffee, of the empty glass.
  const [low, high] = [Math.min(at.need, at.have), Math.max(at.need, at.have)];
  const parts = [
    { from: 0, to: low, coffee: true },
    { from: low, to: high, coffee: at.have > at.need },
    { from: high, to: PRESS.full, coffee: false },
  ].sort((a, b) => b.to - b.from - (a.to - a.from));
  const part = parts.find((p) => p.coffee && p.to - p.from >= 110) ?? parts.find((p) => !p.coffee)!;
  return { ...at, inside: part.coffee, label: (part.from + part.to) / 2 };
}

/** What you have to deduct, as coffee, against the line from which asking pays. */
export function press(
  amounts: { need: number; have: number },
  words: { needed: string; yours: string },
  amount: (n: number) => string,
): string {
  const at = pressed(amounts.need, amounts.have);
  const y = (h: number) => PRESS.bottom - h;
  return `<svg id="a-press" class="a-press${at.inside ? '' : ' is-low'}" viewBox="0 0 860 720" aria-hidden="true" focusable="false"><ellipse class="p-shade" cx="330" cy="668" rx="250" ry="22"/>
<path d="M470 250h60q86 0 86 92v120q0 92-86 92h-60" fill="none" stroke="#2a170e" stroke-width="40"/>
<rect x="316" y="6" width="16" height="170" fill="#8d8176"/><circle cx="324" cy="24" r="26" fill="#2a170e"/>
<path d="M170 176q0-52 52-52h204q52 0 52 52z" fill="#2a170e"/>
<clipPath id="a-glass"><path d="M176 176h296v396q0 18-18 18H194q-18 0-18-18z"/></clipPath><path d="M164 176h320v400q0 28-28 28H192q-28 0-28-28z" fill="#fbf6ee"/>
<g clip-path="url(#a-glass)"><rect x="176" y="176" width="296" height="414" fill="#eadccb"/><rect id="a-have" x="176" y="${y(at.have)}" width="296" height="${at.have}" fill="#5a3422"/><rect id="a-over" x="176" y="${y(at.have)}" width="296" height="${Math.max(at.have - at.need, 0)}" fill="#c08a52"/><path class="a-shine" d="M206 200v360" stroke="#fff" stroke-width="16" stroke-linecap="round" opacity=".35"/></g>
<path d="M148 560h352v30q0 34-34 34H182q-34 0-34-34z" fill="#2a170e"/><path d="M164 616l-22 48M484 616l22 48" stroke="#2a170e" stroke-width="24" stroke-linecap="round"/>
<g id="a-line" transform="translate(0 ${y(at.need)})"><path d="M120 0H640" stroke="#2a170e" stroke-width="7" stroke-dasharray="4 16" stroke-linecap="round"/><text x="664" y="-10" class="a-word">${words.needed}</text><text id="a-need" x="664" y="36" class="a-sum">${amount(amounts.need)}</text></g>
<g id="a-level" class="a-in" transform="translate(324 ${y(at.label)})"><text y="-14" text-anchor="middle" class="a-word">${words.yours}</text><text id="a-yours" y="34" text-anchor="middle" class="a-sum">${amount(amounts.have)}</text></g></svg>`;
}

/** The one-way sign, with a car already past it, on a road from one x to another. */
const oneWay = (from: number, to: number) =>
  svg(
    'p-art a-oneway',
    '0 0 640 480',
    `<path d="M${from} 410H${to}v70H${from}z" fill="#2a170e" opacity=".16"/><path d="M${from + 40} 445H${to}" stroke="#fbf6ee" stroke-width="10" stroke-dasharray="90 70"/><rect x="176" y="200" width="22" height="212" fill="#2a170e"/><rect x="22" y="60" width="332" height="150" rx="20" fill="#2a170e"/><rect x="34" y="72" width="308" height="126" rx="12" fill="#2f6fb0"/><path d="M66 118h170V88l76 47-76 47v-30H66z" fill="#fff"/>
<g transform="translate(410 300)"><path d="M6 60q0-30 30-32l28-2 30-38q8-10 22-10h42q14 0 20 12l20 38q22 4 22 30v40H6z" fill="#ef5a3e"/><path d="M80 22l22-28q4-4 10-4h14v32zM140-10h16q6 0 10 6l16 26h-42z" fill="#fbf6ee"/><circle cx="58" cy="100" r="25" fill="#2a170e"/><circle cx="170" cy="100" r="25" fill="#2a170e"/><circle cx="58" cy="100" r="10" fill="#fbf6ee"/><circle cx="170" cy="100" r="10" fill="#fbf6ee"/></g>`,
  );
export const ONE_WAY = oneWay(0, 640);
/** The same on a road that runs across the whole poster (ask.css cuts it at its edges). */
export const ONE_WAY_ACROSS = oneWay(-960, 1600);

/** A Swiss motorway's 120. */
export const LIMIT_120 = svg(
  'p-art a-limit',
  '0 0 460 480',
  `<rect x="218" y="330" width="24" height="150" fill="#2a170e"/><circle cx="230" cy="190" r="186" fill="#2a170e"/><circle cx="230" cy="190" r="174" fill="#e5472e"/><circle cx="230" cy="190" r="130" fill="#fff"/><text x="226" y="238" text-anchor="middle" class="a-120">120</text>`,
);

/** The request, going into a Swiss letter box. */
export const LETTER_BOX = svg(
  'p-art a-box',
  '0 0 520 500',
  `<ellipse class="p-shade" cx="260" cy="482" rx="200" ry="16"/><rect x="238" y="400" width="44" height="84" fill="#2a170e"/><g class="a-letter"><rect x="120" y="22" width="280" height="190" rx="10" fill="#fff"/><path d="M126 30l134 104L394 30" fill="none" stroke="#eadccb" stroke-width="12" stroke-linejoin="round"/></g>
<path d="M70 196q0-34 34-34h312q34 0 34 34v190q0 24-24 24H94q-24 0-24-24z" fill="#f8c640"/><path d="M70 196q0-34 34-34h312q34 0 34 34v16H70z" fill="#d99b2b"/><rect x="108" y="178" width="304" height="20" rx="10" fill="#2a170e"/><rect x="116" y="248" width="288" height="126" rx="12" fill="#fbf6ee"/><path d="M146 282h120M146 312h220M146 342h176" stroke="#2a170e" stroke-width="12" stroke-linecap="round"/>`,
);

/** A payslip whose deductions are already written in, by guess. */
export const PAYSLIP = svg(
  'p-art a-slip',
  '0 0 520 460',
  `<g transform="rotate(-4 260 230)"><path class="p-shade" d="M88 34h360v420H88z"/><path d="M70 20h360v400l-30-22-30 22-30-22-30 22-30-22-30 22-30-22-30 22-30-22-30 22-30-22-30 22z" fill="#fff"/><g stroke="#eadccb" stroke-width="18" stroke-linecap="round"><path d="M112 78h150M112 138h110M112 188h130M112 238h90"/><path d="M330 138h58M330 188h58M330 238h58"/></g><path d="M326 78h62" stroke="#2a170e" stroke-width="18" stroke-linecap="round"/><path d="M100 112h300M100 276h300" stroke="#2a170e" stroke-width="5"/><rect x="104" y="300" width="292" height="58" rx="12" fill="#ef5a3e"/><path d="M130 329h100M322 329h48" stroke="#fff" stroke-width="16" stroke-linecap="round"/></g>
<g transform="translate(392 300) rotate(38)"><rect x="-18" y="-150" width="36" height="190" rx="6" fill="#f8c640"/><path d="M-18 40h36L0 88z" fill="#eadccb"/><path d="M-7 68h14L0 88z" fill="#2a170e"/><rect x="-18" y="-176" width="36" height="34" rx="8" fill="#f5b5a6"/></g>`,
);

// ---- The payout page (payout.ts) -----------------------------------------------------------------

/** One glass per number of years: the whole tax in it, a line where one year ends and the next begins. */
export const TUMBLER = { bottom: 214, full: 176, width: 150 } as const;
/** Heights in the glasses, for amounts in francs; the script sets the same ones (site/calc/payout.ts). */
export function poured(taxes: readonly number[]): number[] {
  const most = Math.max(...taxes, 1);
  return taxes.map((t) => Math.round((t / most) * TUMBLER.full));
}
/** The lines between the years, for a glass of so many years filled so high. */
export const between = (years: number, height: number) =>
  Array.from(
    { length: years - 1 },
    (_, i) => `M0 ${TUMBLER.bottom - Math.round((height * (i + 1)) / years)}H${TUMBLER.width}`,
  ).join('');
export const tumbler = (years: number, height: number) =>
  `<svg class="y-glass" viewBox="0 0 150 232" aria-hidden="true" focusable="false"><clipPath id="y-in-${years}"><path d="M13 14h124l-11 200H24z"/></clipPath><path d="M2 4h146l-13 212q-1 12-13 12H28q-12 0-13-12z" fill="#fbf6ee"/><g clip-path="url(#y-in-${years})"><rect y="14" width="150" height="200" fill="#eadccb"/><rect class="y-tax" y="${TUMBLER.bottom - height}" width="150" height="${height}"/><path class="y-between" d="${between(years, height)}"/></g></svg>`;

/** Too much at once: the glass runs over. */
export const SPILL = svg(
  'p-art y-spill',
  '0 0 600 480',
  `<path d="M36 440q-6-34 54-34 20-26 84-20 40-22 108-12 70-18 130 8 74-10 92 26 66 0 62 34 0 24-60 24H92q-56 0-56-26z" fill="#5a3422"/><path d="M110 424h70" stroke="#a9713c" stroke-width="12" stroke-linecap="round"/>
<path d="M156 96h290l-34 330H190z" fill="#fbf6ee"/><path d="M172 112h258l-31 300H203z" fill="#5a3422"/><path d="M130 100q8-34 60-34 26-30 84-20 50-26 96 4 60-6 76 26 32 6 26 34-8 24-42 18-4 60-22 60t-18-58H232q-2 96-26 96t-22-96q-60 8-54-30z" fill="#8a5536"/><path d="M190 88q30-18 74-12" fill="none" stroke="#d7a86e" stroke-width="12" stroke-linecap="round"/><circle cx="92" cy="330" r="13" fill="#5a3422"/><circle cx="506" cy="286" r="17" fill="#5a3422"/><circle cx="538" cy="352" r="9" fill="#5a3422"/>`,
);

/** Three jars of savings, one a year: the first is open. */
const jar = (x: number, coins: number, open: boolean, color: string) =>
  `<g transform="translate(${x} 0)">${open ? `<g transform="rotate(-18 60 96)"><rect x="6" y="76" width="152" height="40" rx="12" fill="${color}"/></g>` : `<rect x="8" y="150" width="152" height="42" rx="12" fill="${color}"/>`}<path d="M16 200h136q16 12 16 36v170q0 30-30 30H30q-30 0-30-30V236q0-24 16-36z" fill="#fbf6ee"/>${Array.from({ length: coins }, (_, i) => `<g transform="translate(${i % 2 ? 108 : 60} ${402 - Math.floor(i / 2) * 34 - (i % 2) * 12})"><ellipse cy="8" rx="38" ry="15" fill="#b98549"/><ellipse rx="38" ry="15" fill="#f8c640"/></g>`).join('')}</g>`;
export const JARS = svg(
  'p-art y-jars',
  '0 0 620 460',
  `<ellipse class="p-shade" cx="310" cy="440" rx="290" ry="18"/>${jar(20, 6, true, '#ef5a3e')}${jar(226, 8, false, '#2a170e')}${jar(432, 8, false, '#2a170e')}<g transform="translate(142 44) rotate(16)"><circle r="36" fill="#b98549"/><circle cx="-5" cy="-5" r="36" fill="#f8c640"/></g>`,
);

/** An hourglass with coffee in it: what is taken out runs through. */
export const HOURGLASS = svg(
  'p-art y-hour',
  '0 0 420 500',
  `<ellipse class="p-shade" cx="210" cy="480" rx="170" ry="16"/><path d="M96 66h228v52q0 70-88 132 88 62 88 132v52H96v-52q0-70 88-132-88-62-88-132z" fill="#fbf6ee"/><path d="M130 156h160q-18 40-80 84-62-44-80-84z" fill="#5a3422"/><path d="M112 418q0-34 98-70 98 36 98 70v16H112z" fill="#5a3422"/><path d="M210 240v112" stroke="#5a3422" stroke-width="10" stroke-dasharray="3 15" stroke-linecap="round"/><g fill="#2a170e"><rect x="66" y="34" width="288" height="42" rx="14"/><rect x="66" y="428" width="288" height="42" rx="14"/></g>`,
);
