// The pillar 3a page (/en/3a/): the calculator, the same salary in twelve cantons, what we would do
// ourselves, and the questions people ask. The page is complete without its script, for one example
// (three-a-example.ts); with it, site/calc/main.ts redraws the cup and the cantons as you type.
import { CALENDAR, calendarPath } from './calendar.ts';
import { CANTONS } from './cantons.ts';
import { copy, type Lang, LANGS, startPath } from './content.ts';
import { chf, grouped } from '../calc/francs.ts';
import { GUIDE_IDS, guidePath, guides } from './guides.ts';
import { LEAK, mug, NO_THANKS, PHONE, STAMPS } from './posters.ts';
import { esc, footer, head, header, out, rich } from './render.ts';
import { absoluteUrl, ORGANIZATION, plain } from './seo.ts';
import { LINKS, THREE_A, THREE_A_SCRIPT, THREE_A_SHORT, threeAPath } from './three-a.ts';
import { EXAMPLE } from './three-a-example.ts';

export function renderThreeA(lang: Lang, cssVersion = ''): string {
  const t = THREE_A[lang];
  const f = t.form;
  const here = LANGS.find((l) => l.lang === lang)!;
  const links = LINKS(lang);
  /** Copy whose links are named by their key in LINKS. */
  const linked = (s: string) =>
    s.replace(/\]\((\w+)\)/g, (_, key: string) => {
      const href = links[key as keyof typeof links];
      if (!href) throw new Error(`three-a.ts: no link ${key}`);
      return `](${href})`;
    });
  const text = (s: string) => `<p>${rich(linked(s))}</p>`;

  const example = EXAMPLE.rows.find((r) => r.canton === EXAMPLE.canton)!;
  const most = Math.max(...EXAMPLE.rows.map((r) => r.tax));
  const width = (n: number) => Math.round((n / most) * 1000);
  const name = (code: string) => CANTONS.find((c) => c.code === code)!.name[lang];
  const rows = EXAMPLE.rows
    .map(
      (r) =>
        `<tr data-canton="${r.canton}"${r.canton === EXAMPLE.canton ? ' class="is-you"' : ''}><th scope="row">${esc(name(r.canton))}</th><td class="c-bar" aria-hidden="true"><svg viewBox="0 0 1000 10" preserveAspectRatio="none" focusable="false"><rect class="c-kept" width="${width(r.tax)}" height="10"/><rect class="c-saved" x="${width(r.tax - r.saving)}" width="${width(r.saving)}" height="10"/></svg></td><td class="c-tax">${grouped(r.tax)}</td><td class="c-less">−${grouped(r.saving)}</td></tr>`,
    )
    .join('\n');
  const cantons = [...CANTONS]
    .sort((a, b) => a.name[lang].localeCompare(b.name[lang], lang))
    .map(
      (c) =>
        `<option value="${c.code}"${c.code === EXAMPLE.canton ? ' selected' : ''}>${esc(c.name[lang])}</option>`,
    )
    .join('');
  const children = [0, 1, 2, 3, 4, 5].map((n) => `<option>${n}</option>`).join('');

  const guide = guides[lang].guides;
  const guideLinks = GUIDE_IDS.filter((id) => id === 'pillar-3a' || id === 'newcomers')
    .map((id) => `<li><a href="${guidePath(here.path, id)}">${esc(guide[id].title)}</a></li>`)
    .join('');
  const sources = (
    [
      ['opp3', t.law[1]],
      ['lifd', lang === 'de' ? 'DBG' : 'LIFD'],
      ['srf', 'SRF Kassensturz, 2025'],
      ['vz', 'VZ VermögensZentrum, 2024'],
      ['moneyland', 'moneyland.ch'],
      ['poorSwiss', 'The Poor Swiss'],
    ] as const
  )
    .map(([key, label]) => `<li><a ${out(links[key])}>${esc(label)}</a></li>`)
    .join('');

  const url = absoluteUrl(threeAPath(here.path));
  return `${head(
    lang,
    {
      title: t.htmlTitle,
      description: t.metaDescription,
      at: threeAPath,
      share: '3a',
      script: THREE_A_SCRIPT,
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
${header(lang, threeAPath, true, 'pistachio')}

<main id="main" class="posters">
<section class="c-hero on-pistachio">
<form id="calc" class="c-form" autocomplete="off" data-pay="${esc(t.ifYouPay)}" data-next="${esc(t.nextYear)}" data-none="${esc(t.noAnswer)}" data-copied="${esc(t.copied)}" data-share="${esc(t.shareText)}" data-save="${esc(t.youSave)}" data-title="${esc(t.title)}" data-url="${THREE_A_SHORT}">
<h1>${esc(t.title)}</h1>
<div class="c-row c-row-big"><label for="c-salary">${esc(f.salary)}</label><span class="c-money"><span aria-hidden="true">CHF</span><input id="c-salary" inputmode="numeric" maxlength="12" value="${grouped(EXAMPLE.salary)}"></span></div>
<fieldset class="c-row c-home"><legend class="c-hidden">${esc(f.alone)} / ${esc(f.married)}</legend><label><input type="radio" name="home" value="one" checked><span>${esc(f.alone)}</span></label><label><input type="radio" name="home" value="two"><span>${esc(f.married)}</span></label></fieldset>
<div class="c-row" id="c-partner-row" hidden><label for="c-partner">${esc(f.partner)}</label><span class="c-money"><span aria-hidden="true">CHF</span><input id="c-partner" inputmode="numeric" maxlength="12" value="0"></span></div>
<div class="c-row"><label for="c-canton">${esc(f.canton)}</label><select id="c-canton">${cantons}</select></div>
<div class="c-row"><label for="c-commune">${esc(f.commune)}</label><select id="c-commune"><option value="">${esc(name(EXAMPLE.canton))}</option></select></div>
<div class="c-row"><label for="c-children">${esc(f.children)}</label><select id="c-children">${children}</select></div>
<p class="c-private">${esc(t.private)}</p>
<noscript><p class="c-private">${esc(t.noScript)}</p></noscript>
</form>
<div class="c-result">
<p class="c-answer" aria-live="polite"><strong id="c-saving">${chf(example.saving)}</strong> <b>${esc(t.youSave)}</b> <span id="c-said">${esc(t.ifYouPay.replace('{room}', chf(EXAMPLE.room)))}</span></p>
<p class="c-buttons"><button class="p-btn" type="button" id="c-share">${esc(t.share)}</button><button class="c-quiet" type="button" id="c-picture">${esc(t.picture)}</button><a class="c-quiet" href="${calendarPath(here.path)}">${esc(CALENDAR[lang].link)}</a></p>
${mug(example.saving / example.tax, esc(t.columns[1]), chf(example.tax - example.saving))}
</div>
</section>

<section class="c-cantons">
<div><h2>${esc(t.cantonsTitle)}</h2>
<p>${esc(t.cantonsText)}</p>
<p class="c-source">${rich(t.atSource)}</p></div>
<table>
<thead><tr><th scope="col">${esc(t.columns[0])}</th><td></td><th scope="col">${esc(t.columns[1])}</th><th scope="col">${esc(t.columns[2])}</th></tr></thead>
<tbody id="c-rows">
${rows}
</tbody>
</table>
</section>

<div class="t-wall">
<section class="t-card on-sky"><h2>${esc(t.late[0])}</h2>${text(t.late[1])}
<figure class="t-law"><blockquote><p>${esc(t.law[0])}</p></blockquote><figcaption><a href="${links.catchUp}" rel="noopener">${esc(t.law[1])}</a></figcaption></figure>
${STAMPS}</section>
<section class="t-card on-blush"><p class="t-ours">${esc(t.opinion)}</p><h2>${esc(t.where[0])}</h2>${text(t.where[1])}${PHONE}</section>
<section class="t-card t-agent"><p class="t-ours">${esc(t.opinion)}</p><h2>${esc(t.agent[0])}</h2>${text(t.agent[1])}
<ul class="t-kept"><li>${esc(t.kept[0])}</li><li>${esc(t.kept[1])}</li></ul>${LEAK}</section>
<section class="t-card on-butter"><p class="t-ours">${esc(t.opinion)}</p><h2>${esc(t.threeB[0])}</h2>${text(t.threeB[1])}${NO_THANKS}</section>
</div>
<p class="t-note">${esc(t.ours)}</p>

<section class="p-faq" id="faq"><h2>${esc(t.faqTitle)}</h2>
<div><div class="qa">
${t.faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${rich(linked(a))}</p></details>`).join('\n')}
</div>
<ul class="t-guides">${guideLinks}</ul>
<div class="t-sources"><h3>${esc(t.sources)}</h3><ul>${sources}</ul></div></div>
</section>

<section class="t-cta"><h2>${esc(t.ctaTitle)}</h2>
<p>${esc(t.ctaText)}</p>
<p><a class="p-btn" href="${startPath(here.path)}">${esc(copy[lang].getStarted)}</a></p></section>
</main>

${footer(lang)}`;
}
