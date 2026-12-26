// The payout page (/en/payout/): a sum out of the pension fund or pillar 3a, one glass per number of
// years with the tax in it, twelve cantons, and why. The page is complete without its script, for
// one example (payout-example.ts); with it, site/calc/payout.ts pours again as you type.
import { chf, grouped } from '../calc/francs.ts';
import { fill } from '../calc/words.ts';
import { CANTONS } from './cantons.ts';
import { copy, type Lang, LANGS, startPath } from './content.ts';
import { PLACES_COPY, communesPath } from './communes.ts';
import { PAYOUT } from './payout-example.ts';
import { PAYOUT_COPY, PAYOUT_LINKS, PAYOUT_SCRIPT, PAYOUT_SHORT, payoutPath } from './payout.ts';
import { BOX, HOURGLASS, JARS, poured, SPILL, tumbler } from './posters.ts';
import { esc, footer, head, header, rich } from './render.ts';
import { absoluteUrl, ORGANIZATION, plain } from './seo.ts';
import { THREE_A, threeAPath } from './three-a.ts';

export function renderPayout(lang: Lang, cssVersion = ''): string {
  const t = PAYOUT_COPY[lang];
  const { alone, married } = THREE_A[lang].form;
  const here = LANGS.find((l) => l.lang === lang)!;
  const links = PAYOUT_LINKS(lang);
  const linked = (s: string) =>
    s.replace(/\]\((\w+)\)/g, (_, key: string) => {
      const href = links[key as keyof typeof links];
      if (!href) throw new Error(`payout.ts: no link ${key}`);
      return `](${href})`;
    });
  /** A title of two short sentences: one a line. */
  const lines = (s: string) => esc(s).replace(/([.?]) (?=\S)/, '$1<br>');
  const card = ([title, text]: readonly [string, string], art: string, cls: string, label = '') =>
    `<section class="t-card ${cls}">${label ? `<p class="t-ours">${esc(label)}</p>` : ''}<h2>${lines(title)}</h2><p>${rich(linked(text))}</p>${art}</section>`;
  const name = (code: string) => CANTONS.find((c) => c.code === code)!.name[lang];
  const most = Math.max(...PAYOUT.rows.map((r) => r.tax));
  const rows = PAYOUT.rows
    .map(
      (r) =>
        `<tr data-canton="${r.canton}"${r.canton === PAYOUT.canton ? ' class="is-you"' : ''}><th scope="row">${esc(name(r.canton))}</th><td class="c-bar" aria-hidden="true"><svg viewBox="0 0 1000 10" preserveAspectRatio="none" focusable="false"><rect class="m-up" x="0" width="${Math.round((r.tax / most) * 1000)}" height="10"/></svg></td><td class="m-more">${grouped(r.tax)}</td></tr>`,
    )
    .join('\n');
  const cantons = [...CANTONS]
    .sort((a, b) => a.name[lang].localeCompare(b.name[lang], lang))
    .map(
      (c) =>
        `<option value="${c.code}"${c.code === PAYOUT.canton ? ' selected' : ''}>${esc(c.name[lang])}</option>`,
    )
    .join('');
  const either = (group: string, options: readonly (readonly [string, string])[]) =>
    options
      .map(
        ([value, label], i) =>
          `<label><input type="radio" name="${group}" value="${value}"${i ? '' : ' checked'}><span>${esc(label)}</span></label>`,
      )
      .join('');
  const heights = poured(PAYOUT.years);
  const glasses = PAYOUT.years
    .map((tax, i) => {
      const n = i + 1;
      return `<label class="y-year"><input type="radio" name="y-years" value="${n}"${n === PAYOUT.chosen ? ' checked' : ''}>${tumbler(n, heights[i]!)}<b data-tax="${n}">${grouped(tax)}</b><span>${esc(n === 1 ? t.year : fill(t.years, { years: String(n) }))}</span></label>`;
    })
    .join('');
  const [once, chosen] = [PAYOUT.years[0], PAYOUT.years[PAYOUT.chosen - 1]!];
  const url = absoluteUrl(payoutPath(here.path));

  return `${head(
    lang,
    {
      title: t.htmlTitle,
      description: t.metaDescription,
      at: payoutPath,
      share: 'payout',
      script: PAYOUT_SCRIPT,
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
${header(lang, payoutPath, true, 'butter')}

<main id="main" class="posters">
<section id="payout" class="c-hero y-hero on-butter" data-over="${esc(t.over)}" data-same="${esc(t.overSame)}" data-copied="${esc(t.copied)}" data-share-less="${esc(t.shareLess)}" data-share-try="${esc(t.shareTry)}" data-url="${PAYOUT_SHORT}">
<form class="c-form" autocomplete="off">
<h1>${lines(t.title)}</h1>
<div class="c-row c-row-big"><label for="y-amount-in">${esc(t.amount)}</label><span class="c-money"><span aria-hidden="true">CHF</span><input id="y-amount-in" inputmode="numeric" maxlength="12" value="${grouped(PAYOUT.amount)}"></span></div>
<div class="c-row c-home">${either('y-married', [
    ['', alone],
    ['1', married],
  ])}</div>
<div class="c-row"><label for="y-canton">${esc(t.canton)}</label><select id="y-canton">${cantons}</select></div>
<div class="c-row"><label for="y-commune">${esc(t.commune)}</label><select id="y-commune"><option value="">${esc(name(PAYOUT.canton))}</option></select></div>
<div id="y-ticino" hidden>
<div class="c-row"><label for="y-age">${esc(t.age)}</label><input id="y-age" inputmode="numeric" maxlength="2" value="65"></div>
<div class="c-row c-home">${either('y-woman', [
    ['', t.man],
    ['1', t.woman],
  ])}</div>
<p class="c-private">${esc(t.person)}</p>
</div>
<p class="c-private">${esc(t.scope)}<br>${esc(t.private)}</p>
<noscript><p class="c-private">${esc(t.noScript)}</p></noscript>
</form>
<div class="c-result">
<p class="c-answer" aria-live="polite"><strong id="y-amount">${chf(once)}</strong> <b>${esc(t.said)}</b></p>
<fieldset class="y-years"><legend>${esc(t.pick)}</legend>${glasses}</fieldset>
<p class="y-over" id="y-over" aria-live="polite">${esc(fill(t.over, { years: String(PAYOUT.chosen), tax: chf(chosen), less: chf(once - chosen) }))}</p>
<p class="c-private" id="y-small" hidden>${esc(t.small)}</p>
<p class="c-buttons"><button class="p-btn" type="button" id="y-share">${esc(t.share)}</button></p>
</div>
</section>

<section class="c-cantons">
<div><h2>${esc(t.cantonsTitle)}</h2>
<p>${esc(t.cantonsText)}</p></div>
<table>
<thead><tr><th scope="col">${esc(t.columns[0])}</th><td></td><th scope="col">${esc(t.columns[1])}</th></tr></thead>
<tbody id="y-rows">
${rows}
</tbody>
</table>
</section>

<div class="t-wall">
${card(t.why, SPILL, 'on-sky')}
${card(t.day, BOX, 'on-blush')}
${card(t.spread, JARS, 'on-pistachio', t.opinion)}
${card(t.life, HOURGLASS, 'on-butter', t.opinion)}
</div>

<section class="p-faq" id="faq"><h2>${esc(t.faqTitle)}</h2>
<div><div class="qa">
${t.faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${rich(linked(a))}</p></details>`).join('\n')}
</div>
<ul class="t-guides"><li><a href="${threeAPath(here.path)}">${esc(THREE_A[lang].title)}</a></li><li><a href="${communesPath(here.path)}">${esc(PLACES_COPY[lang].title)}</a></li></ul></div>
</section>

<section class="t-cta"><h2>${esc(t.ctaTitle)}</h2>
<p>${esc(t.ctaText)}</p>
<p><a class="p-btn" href="${startPath(here.path)}">${esc(copy[lang].getStarted)}</a></p></section>
</main>

${footer(lang)}`;
}
