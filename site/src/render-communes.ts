// The communes page (/en/communes/): one salary, every commune of the cantons that work, and where
// yours stands. The page is complete without its script, for one example (communes-example.ts);
// with it, site/calc/communes.ts pours the beans and counts again as you type.
import { chf, grouped } from '../calc/francs.ts';
import { fill } from '../calc/words.ts';
import { CANTONS } from './cantons.ts';
import {
  PLACES_COPY,
  COMMUNES_SCRIPT,
  COMMUNES_SHORT,
  communesPath,
  PLACE_LINKS,
  startsIn,
} from './communes.ts';
import { PLACES } from './communes-example.ts';
import { copy, type Lang, LANGS, startPath } from './content.ts';
import { MARRIED, marriedPath } from './married.ts';
import { BOX, HOME, SIGNS } from './posters.ts';
import { esc, footer, head, header, rich } from './render.ts';
import { absoluteUrl, ORGANIZATION, plain } from './seo.ts';
import { THREE_A, threeAPath } from './three-a.ts';

export function renderCommunes(lang: Lang, cssVersion = ''): string {
  const t = PLACES_COPY[lang];
  const here = LANGS.find((l) => l.lang === lang)!;
  const you = startsIn(lang);
  const links = PLACE_LINKS(lang);
  const linked = (s: string) =>
    s.replace(/\]\((\w+)\)/g, (_, key: string) => {
      const href = links[key as keyof typeof links];
      if (!href) throw new Error(`communes.ts: no link ${key}`);
      return `](${href})`;
    });
  const card = ([title, text]: readonly [string, string], art: string, cls: string, label = '') =>
    `<section class="t-card ${cls}">${label ? `<p class="t-ours">${esc(label)}</p>` : ''}<h2>${esc(title)}</h2><p>${rich(linked(text))}</p>${art}</section>`;
  const name = (code: string) => CANTONS.find((c) => c.code === code)!.name[lang];
  const low = PLACES.rows[0].low;
  const top = PLACES.rows.reduce((a, b) => (b.high.tax > a.high.tax ? b : a)).high;
  const cell = (p: { name: string; tax: number }) =>
    `<td><span>${esc(p.name)}</span> <b>${grouped(p.tax)}</b></td>`;
  const rows = PLACES.rows
    .map(
      (r) =>
        `<tr data-canton="${r.canton}"${r.canton === you.canton ? ' class="is-you"' : ''}><th scope="row">${esc(name(r.canton))}</th>${cell(r.low)}${cell(r.high)}</tr>`,
    )
    .join('\n');
  const url = absoluteUrl(communesPath(here.path));

  return `${head(
    lang,
    {
      title: t.htmlTitle,
      description: t.metaDescription,
      at: communesPath,
      share: 'communes',
      script: COMMUNES_SCRIPT,
      data: [
        {
          '@type': 'WebApplication',
          name: t.title,
          description: t.metaDescription,
          url,
          inLanguage: lang,
          applicationCategory: 'FinanceApplication',
          operatingSystem: 'Any',
          browserRequirements: 'JavaScript',
          isAccessibleForFree: true,
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'CHF' },
          publisher: ORGANIZATION,
        },
        {
          '@type': 'FAQPage',
          url,
          inLanguage: lang,
          mainEntity: t.faq.map(([q, a]) => ({
            '@type': 'Question',
            name: q,
            acceptedAnswer: { '@type': 'Answer', text: plain(a) },
          })),
        },
      ],
    },
    cssVersion,
  )}
<body>
${header(lang, communesPath, true, 'sky')}

<main id="main" class="posters">
<section class="c-hero g-hero on-sky">
<form id="places" class="c-form" autocomplete="off" data-said="${esc(t.said)}" data-gap="${esc(t.gap)}" data-lowest="${esc(t.lowest)}" data-rank="${esc(t.rank)}" data-copied="${esc(t.copied)}" data-shared="${esc(t.shared)}" data-share-lowest="${esc(t.shareLowest)}" data-url="${COMMUNES_SHORT}">
<h1>${esc(t.title).replace('. ', '.<br>')}</h1>
<div class="c-row c-row-big"><label for="g-salary">${esc(t.salary)}</label><span class="c-money"><span aria-hidden="true">CHF</span><input id="g-salary" inputmode="numeric" maxlength="12" value="${grouped(PLACES.salary)}"></span></div>
<div class="c-row"><label for="g-commune">${esc(t.commune)}</label><input id="g-commune" list="g-list" spellcheck="false" aria-describedby="g-missing" value="${esc(`${you.name} (${you.canton})`)}"><datalist id="g-list"></datalist></div>
<p class="g-missing" id="g-missing" role="status" hidden>${esc(t.missing)}</p>
<p class="c-private">${esc(t.scope)}<br>${esc(t.private)}</p>
<noscript><p class="c-private">${esc(t.noScript)}</p></noscript>
</form>
<div class="c-result">
<p class="c-answer" aria-live="polite"><strong id="g-amount">${chf(you.tax)}</strong> <b id="g-said">${esc(fill(t.said, { commune: you.name }))}</b></p>
<p class="g-gap"><span id="g-gap">${esc(fill(t.gap, { amount: chf(you.tax - low.tax), low: low.name }))}</span> <span id="g-rank">${esc(fill(t.rank, { less: grouped(you.less), more: grouped(you.more) }))}</span></p>
<p class="c-buttons"><button class="p-btn" type="button" id="g-share">${esc(t.share)}</button><button class="c-quiet" type="button" id="g-picture">${esc(THREE_A[lang].picture)}</button></p>
</div>
</section>

<section class="g-tray">
<canvas id="g-beans" aria-hidden="true"></canvas>
<p class="g-ends"><span id="g-low">${esc(low.name)}, ${chf(low.tax)}</span> <span id="g-high">${esc(top.name)}, ${chf(top.tax)}</span></p>
<ul class="g-legend"><li class="g-you">${esc(t.legend[0])}</li><li class="g-canton">${esc(t.legend[1])}</li><li>${esc(t.legend[2])}</li></ul>
<p class="g-hint">${esc(t.hint)}</p>
</section>

<section class="c-cantons g-cantons">
<div><h2>${esc(t.cantonsTitle)}</h2>
<p>${esc(t.cantonsText)}</p></div>
<table>
<thead><tr>${t.columns.map((c) => `<th scope="col">${esc(c)}</th>`).join('')}</tr></thead>
<tbody id="g-rows">
${rows}
</tbody>
</table>
</section>

<div class="t-wall">
${card(t.why, SIGNS, 'on-butter')}
${card(t.move, BOX, 'on-blush')}
${card(t.stay, HOME, 'on-pistachio g-stay', t.opinion)}
</div>

<section class="p-faq" id="faq"><h2>${esc(t.faqTitle)}</h2>
<div><div class="qa">
${t.faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${rich(linked(a))}</p></details>`).join('\n')}
</div>
<ul class="t-guides"><li><a href="${threeAPath(here.path)}">${esc(THREE_A[lang].title)}</a></li><li><a href="${marriedPath(here.path)}">${esc(MARRIED[lang].title)}</a></li></ul></div>
</section>

<section class="t-cta"><h2>${esc(t.ctaTitle)}</h2>
<p>${esc(t.ctaText)}</p>
<p><a class="p-btn" href="${startPath(here.path)}">${esc(copy[lang].getStarted)}</a></p></section>
</main>

${footer(lang)}`;
}
