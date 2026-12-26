// The couples page (/en/married/): two salaries, two glasses, twelve cantons, and why. The page is
// complete without its script, for one example (married-example.ts); with it, site/calc/married.ts
// pours again as you type.
import { chf, grouped } from '../calc/francs.ts';
import { CANTONS } from './cantons.ts';
import { copy, type Lang, LANGS, startPath } from './content.ts';
import { COUPLE } from './married-example.ts';
import { COUPLE_LINKS, MARRIED, MARRIED_SCRIPT, MARRIED_SHORT, marriedPath } from './married.ts';
import { BALLOT, glasses, LAST_DAY, RINGS, STAIRS } from './posters.ts';
import { esc, footer, head, header, rich } from './render.ts';
import { absoluteUrl, ORGANIZATION, plain } from './seo.ts';
import { THREE_A, threeAPath } from './three-a.ts';

export function renderMarried(lang: Lang, cssVersion = ''): string {
  const t = MARRIED[lang];
  const here = LANGS.find((l) => l.lang === lang)!;
  const links = COUPLE_LINKS(lang);
  const linked = (s: string) =>
    s.replace(/\]\((\w+)\)/g, (_, key: string) => {
      const href = links[key as keyof typeof links];
      if (!href) throw new Error(`married.ts: no link ${key}`);
      return `](${href})`;
    });
  const card = ([title, text]: readonly [string, string], art: string, cls: string, label = '') =>
    `<section class="t-card ${cls}">${label ? `<p class="t-ours">${esc(label)}</p>` : ''}<h2>${esc(title)}</h2><p>${rich(linked(text))}</p>${art}</section>`;
  const name = (code: string) => CANTONS.find((c) => c.code === code)!.name[lang];
  const most = Math.max(...COUPLE.rows.map((r) => r.more));
  const rows = COUPLE.rows
    .map(
      (r) =>
        `<tr data-canton="${r.canton}"${r.canton === COUPLE.canton ? ' class="is-you"' : ''}><th scope="row">${esc(name(r.canton))}</th><td class="c-bar" aria-hidden="true"><svg viewBox="0 0 1000 10" preserveAspectRatio="none" focusable="false"><rect class="m-up" x="0" width="${Math.round((r.more / most) * 1000)}" height="10"/></svg></td><td class="m-more">+${grouped(r.more)}</td></tr>`,
    )
    .join('\n');
  const cantons = [...CANTONS]
    .sort((a, b) => a.name[lang].localeCompare(b.name[lang], lang))
    .map(
      (c) =>
        `<option value="${c.code}"${c.code === COUPLE.canton ? ' selected' : ''}>${esc(c.name[lang])}</option>`,
    )
    .join('');
  const money = (id: string, label: string, value: number, cls = '') =>
    `<div class="c-row${cls}"><label for="${id}">${esc(label)}</label><span class="c-money"><span aria-hidden="true">CHF</span><input id="${id}" inputmode="numeric" maxlength="12" value="${grouped(value)}"></span></div>`;
  const url = absoluteUrl(marriedPath(here.path));

  return `${head(
    lang,
    {
      title: t.htmlTitle,
      description: t.metaDescription,
      at: marriedPath,
      share: 'married',
      script: MARRIED_SCRIPT,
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
${header(lang, marriedPath, true, 'blush')}

<main id="main" class="posters">
<section class="c-hero m-hero on-blush">
<form id="couple" class="c-form" autocomplete="off" data-more="${esc(t.more)}" data-less="${esc(t.less)}" data-same="${esc(t.same)}" data-none="${esc(t.noAnswer)}" data-copied="${esc(t.copied)}" data-share-more="${esc(t.shareMore)}" data-share-less="${esc(t.shareLess)}" data-url="${MARRIED_SHORT}">
<h1>${esc(t.title)}</h1>
${money('m-salary', t.you, COUPLE.salaries[0], ' c-row-big')}
${money('m-second', t.partner, COUPLE.salaries[1], ' c-row-big')}
<div class="c-row"><label for="m-canton">${esc(t.canton)}</label><select id="m-canton">${cantons}</select></div>
<div class="c-row"><label for="m-commune">${esc(t.commune)}</label><select id="m-commune"><option value="">${esc(name(COUPLE.canton))}</option></select></div>
<p class="c-private">${esc(t.scope)}<br>${esc(t.private)}</p>
<noscript><p class="c-private">${esc(t.noScript)}</p></noscript>
</form>
<div class="c-result">
<p class="c-answer" aria-live="polite"><strong id="m-amount">${chf(COUPLE.married - COUPLE.apart[0] - COUPLE.apart[1])}</strong> <b id="m-said">${esc(t.more)}</b></p>
<p class="c-buttons"><button class="p-btn" type="button" id="m-share">${esc(t.share)}</button></p>
${glasses(
  { you: COUPLE.apart[0], partner: COUPLE.apart[1], married: COUPLE.married },
  { you: esc(t.yours), partner: esc(t.theirs), apart: esc(t.apart), married: esc(t.married) },
  chf,
)}
</div>
</section>

<section class="c-cantons">
<div><h2>${esc(t.cantonsTitle)}</h2>
<p>${esc(t.cantonsText)}</p></div>
<table>
<thead><tr><th scope="col">${esc(t.columns[0])}</th><td></td><th scope="col">${esc(t.columns[1])}</th></tr></thead>
<tbody id="m-rows">
${rows}
</tbody>
</table>
</section>

<div class="t-wall">
${card(t.why, STAIRS, 'on-sky')}
${card(t.day, LAST_DAY, 'on-butter')}
${card(t.change, BALLOT, 'on-pistachio')}
${card(t.love, RINGS, 'm-love', t.opinion)}
</div>

<section class="p-faq" id="faq"><h2>${esc(t.faqTitle)}</h2>
<div><div class="qa">
${t.faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${rich(linked(a))}</p></details>`).join('\n')}
</div>
<ul class="t-guides"><li><a href="${threeAPath(here.path)}">${esc(THREE_A[lang].title)}</a></li></ul></div>
</section>

<section class="t-cta"><h2>${esc(t.ctaTitle)}</h2>
<p>${esc(t.ctaText)}</p>
<p><a class="p-btn" href="${startPath(here.path)}">${esc(copy[lang].getStarted)}</a></p></section>
</main>

${footer(lang)}`;
}
