// The page for people taxed at source (/en/source-tax/): the pay, what there is to deduct, and
// whether asking for a tax return costs less. The page is complete without its script, for one
// example (ask-example.ts); with it, site/calc/ask.ts pours again as you type.
import { chf, grouped } from '../calc/francs.ts';
import { ASK, ASK_LINKS, ASK_SCRIPT, ASK_SHORT, askPath } from './ask.ts';
import { ASK_EXAMPLE } from './ask-example.ts';
import { CANTONS } from './cantons.ts';
import { copy, type Lang, LANGS, startPath } from './content.ts';
import { guidePath, guides } from './guides.ts';
import { LETTER_BOX, LIMIT_120, ONE_WAY_ACROSS, PAYSLIP, press } from './posters.ts';
import { esc, footer, head, header, rich } from './render.ts';
import { absoluteUrl, ORGANIZATION, plain } from './seo.ts';
import { THREE_A, threeAPath } from './three-a.ts';

export function renderAsk(lang: Lang, cssVersion = ''): string {
  const t = ASK[lang];
  const here = LANGS.find((l) => l.lang === lang)!;
  const links = ASK_LINKS(lang);
  const linked = (s: string) =>
    s.replace(/\]\((\w+)\)/g, (_, key: string) => {
      const href = links[key as keyof typeof links];
      if (!href) throw new Error(`ask.ts: no link ${key}`);
      return `](${href})`;
    });
  const card = ([title, text]: readonly [string, string], art: string, cls: string) =>
    `<section class="t-card ${cls}"><h2>${esc(title)}</h2><p>${rich(linked(text))}</p>${art}</section>`;
  const name = (code: string) => CANTONS.find((c) => c.code === code)!.name[lang];
  const most = Math.max(...ASK_EXAMPLE.rows.map((r) => r.need));
  const rows = ASK_EXAMPLE.rows
    .map(
      (r) =>
        `<tr data-canton="${r.canton}"${r.canton === ASK_EXAMPLE.canton ? ' class="is-you"' : ''}><th scope="row">${esc(name(r.canton))}</th><td class="c-bar" aria-hidden="true"><svg viewBox="0 0 1000 10" preserveAspectRatio="none" focusable="false"><rect class="m-up" x="0" width="${Math.round((r.need / most) * 1000)}" height="10"/></svg></td><td class="m-more">${grouped(r.need)}</td></tr>`,
    )
    .join('\n');
  // Every canton whose table Taxpresso has: the example's rows.
  const cantons = ASK_EXAMPLE.rows
    .map((r) => ({ code: r.canton, name: name(r.canton) }))
    .sort((a, b) => a.name.localeCompare(b.name, lang))
    .map(
      (c) =>
        `<option value="${c.code}"${c.code === ASK_EXAMPLE.canton ? ' selected' : ''}>${esc(c.name)}</option>`,
    )
    .join('');
  const money = (id: string, label: string, value: number, cls = '', more = '') =>
    `<div class="c-row${cls}"${more}><label for="${id}">${esc(label)}</label><span class="c-money"><span aria-hidden="true">CHF</span><input id="${id}" inputmode="numeric" maxlength="12" value="${grouped(value)}"${id === 'a-more' ? ' aria-describedby="a-hint"' : ''}></span></div>`;
  const data = Object.entries({
    pays: t.pays,
    costs: t.costs,
    close: t.close[0],
    'close-text': t.close[1],
    must: t.must[0],
    'must-text': t.must[1],
    nothing: t.nothing[0],
    'nothing-text': t.nothing[1],
    none: t.noAnswer,
    line: t.line,
    already: t.already,
    room: t.threeA,
    copied: t.copied,
    'share-pays': t.sharePays,
    'share-costs': t.shareCosts,
    url: ASK_SHORT,
  })
    .map(([key, value]) => ` data-${key}="${esc(value)}"`)
    .join('');
  const line = t.line
    .replace('{need}', chf(ASK_EXAMPLE.need))
    .replace('{have}', chf(ASK_EXAMPLE.deductions));
  const url = absoluteUrl(askPath(here.path));

  return `${head(
    lang,
    {
      title: t.htmlTitle,
      description: t.metaDescription,
      at: askPath,
      share: 'source-tax',
      script: ASK_SCRIPT,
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
${header(lang, askPath, true, 'butter')}

<main id="main" class="posters">
<section class="c-hero a-hero on-butter">
<form id="ask" class="c-form" autocomplete="off"${data}>
<h1>${esc(t.title)}</h1>
${money('a-salary', t.salary, ASK_EXAMPLE.salary, ' c-row-big')}
<fieldset class="c-row c-home"><legend class="c-hidden">${esc(t.alone)} / ${esc(t.married)}</legend><label><input type="radio" name="home" value="one" checked><span>${esc(t.alone)}</span></label><label><input type="radio" name="home" value="two"><span>${esc(t.married)}</span></label></fieldset>
${money('a-partner', t.partner, 0, '', ' id="a-partner-row" hidden')}
<div class="c-row"><label for="a-canton">${esc(t.canton)}</label><select id="a-canton">${cantons}</select></div>
<div class="c-row"><label for="a-commune">${esc(t.commune)}</label><select id="a-commune"><option value="">${esc(name(ASK_EXAMPLE.canton))}</option></select></div>
<label class="c-row a-check"><span id="a-room">${esc(t.threeA.replace('{room}', chf(ASK_EXAMPLE.deductions)))}</span><input id="a-3a" type="checkbox" checked></label>
${money('a-more', t.more, 0)}
<p class="a-hint" id="a-hint">${esc(t.moreHint)}</p>
<p class="c-private">${esc(t.scope)}<br>${esc(t.private)}</p>
<noscript><p class="c-private">${esc(t.noScript)}</p></noscript>
</form>
<div class="c-result">
<p class="c-answer" aria-live="polite"><strong id="a-amount">${chf(-ASK_EXAMPLE.after)}</strong> <b id="a-said">${esc(t.pays)}</b> <span id="a-why">${esc(line)}</span></p>
<p class="c-buttons"><button class="p-btn" type="button" id="a-share">${esc(t.share)}</button></p>
${press(
  { need: ASK_EXAMPLE.need, have: ASK_EXAMPLE.deductions },
  { needed: esc(t.needed), yours: esc(t.yours) },
  chf,
)}
</div>
</section>

<section class="c-cantons">
<div><h2>${esc(t.cantonsTitle)}</h2>
<p>${esc(t.cantonsText)}</p></div>
<table>
<thead><tr><th scope="col">${esc(t.columns[0])}</th><td></td><th scope="col">${esc(t.columns[1])}</th></tr></thead>
<tbody id="a-rows">
${rows}
</tbody>
</table>
</section>

<div class="t-wall">
${card(t.oneWay, ONE_WAY_ACROSS, 'on-pistachio a-road')}
${card(t.counted, PAYSLIP, 'on-sky')}
${card(t.limit, LIMIT_120, 'on-blush')}
${card(t.deadline, LETTER_BOX, 'a-forest')}
</div>

<section class="p-faq" id="faq"><h2>${esc(t.faqTitle)}</h2>
<div><div class="qa">
${t.faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${rich(linked(a))}</p></details>`).join('\n')}
</div>
<ul class="t-guides"><li><a href="${threeAPath(here.path)}">${esc(THREE_A[lang].title)}</a></li><li><a href="${guidePath(here.path, 'newcomers')}">${esc(guides[lang].guides.newcomers.title)}</a></li></ul></div>
</section>

<section class="t-cta"><h2>${esc(t.ctaTitle)}</h2>
<p>${esc(t.ctaText)}</p>
<p><a class="p-btn" href="${startPath(here.path)}">${esc(copy[lang].getStarted)}</a></p></section>
</main>

${footer(lang)}`;
}
