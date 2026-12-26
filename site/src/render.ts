// Renders one language of the website to complete static HTML documents: the home page, the
// Get started page and the guides. No JavaScript; the logo animation is CSS
// (ui/src/shared/logo.css) and the language menu is a <details> element.
import { CUP_SVG, ICON_SVG, wordmark } from '../../ui/src/shared/logo.ts';
import {
  type Art,
  CHATGPT_DOWNLOAD_URL,
  CHATGPT_FEEDBACK,
  CHATGPT_INSTALL,
  CONTACT_EMAIL,
  copy,
  DONATE_URL,
  DOWNLOAD_URL,
  downloadPath,
  ISSUE_URL,
  REVIEW_URL,
  type Lang,
  LANGS,
  SOURCE_URL,
  startPath,
  type Tone,
} from './content.ts';
import { TESTIMONIALS } from './testimonials.ts';
import {
  frenchSpacing,
  GUIDE_IDS,
  GUIDE_SOURCES,
  type GuideId,
  guidePath,
  guides,
  guidesPath,
  type Section,
} from './guides.ts';
import { GENEVA_IDS, type GenevaId, geneva, genevaPagePath, genevaPath } from './geneva.ts';
import {
  type Citation,
  COMMUNES,
  DEADLINE_IDS,
  DEADLINES,
  DEDUCTION_IDS,
  DEDUCTIONS,
  DEDUCTIONS_GUIDE,
  type Figure,
  FILING_PAGE,
  type Line,
  PILLAR3A,
  TAX_YEAR,
} from './geneva-data.ts';
import { privacy, PRIVACY_UPDATED, privacyPath } from './privacy.ts';
import { absoluteUrl, alternates, jsonLd, ORGANIZATION, plain } from './seo.ts';
import { CANTONS } from './cantons.ts';
import { CANTON_PAGES, type CantonPage, cantonPath, cantonsPath } from './canton-data.ts';
import { cantonPages } from './canton-pages.ts';
import {
  type CantonFigures,
  DEDUCTION_IDS as CANTON_DEDUCTION_IDS,
  deductionLines,
  type Limit,
} from './figures/shared.ts';

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * Escapes, then turns [text](https://...) into an outbound link, [text](/path/) into a link on the
 * site and [text](mailto:...) into an email link.
 */
const rich = (s: string) =>
  esc(s).replace(
    /\[([^\]]+)\]\((https:\/\/[^)\s]+|\/[^)\s]*|mailto:[^)\s]+)\)/g,
    (_, text: string, href: string) =>
      href.startsWith('https:')
        ? `<a href="${href}" rel="noopener">${text}</a>`
        : `<a href="${href}">${text}</a>`,
  );

/** Opens in a new tab, so the page stays where it was. */
const out = (href: string) => `href="${href}" target="_blank" rel="noopener"`;

const icon = (d: string, size = 22) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const CHECK = icon('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 16);
const GLOBE = icon(
  '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.7 5.6 3.7 9s-1.2 6.4-3.7 9c-2.5-2.6-3.7-5.6-3.7-9S9.5 5.6 12 3z"/>',
  18,
);
const CHEVRON = icon('<path d="M6 9l6 6 6-6"/>', 14);
/** The two platform buttons on Get started, and the note's close button. */
const DOWN = icon('<path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19.5h14"/>');
const CLOSE = icon('<path d="M6 6l12 12M18 6L6 18"/>', 18);
const STAR = icon(
  '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/>',
);
const HELP_ICON: Record<keyof typeof ISSUE_URL, string> = {
  bug: icon(
    '<rect x="8" y="7" width="8" height="12" rx="4"/><path d="M12 7V5M9 5l1.2 2M15 5l-1.2 2M8 11H4M8 15H4.5M16 11h4M16 15h3.5M12 11v8"/>',
  ),
  idea: icon(
    '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 1 3.5 10.9c-.6.5-1 1.2-1 2V16h-5v-.1c0-.8-.4-1.5-1-2A6 6 0 0 1 12 3z"/>',
  ),
  language: icon(
    '<path d="M4 6h9M8.5 4v2M6 6c.6 3 2.6 5.6 5 7M11 6c-.8 3.6-3.4 6.6-7 8M13 20l4-9 4 9M14.4 17h5.2"/>',
  ),
  code: icon('<path d="M8 8l-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14"/>'),
  canton: icon(
    '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/>',
  ),
  contact: icon('<rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="M4 7l8 6 8-6"/>'),
};
/** The Swiss cross: a white cross with arms one sixth longer than wide, on red. */
const SWISS = `<svg class="ch" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="4" fill="#DA291C"/><path d="M13 6h6v7h7v6h-7v7h-6v-7H6v-6h7z" fill="#FFFFFF"/></svg>`;

/** Milk shapes on the crema, on a 96-unit grid centred on 0. The Swiss cross's arms are one sixth
 * longer than wide, as on the flag. */
const ART: Record<Art | 'swiss', string> = {
  swiss: '<path class="la" d="M-4-13.3h8v9.3h9.3v8H4v9.3h-8V4h-9.3v-8H-4z"/>',
  heart:
    '<path class="la" d="M0 12C-3 9-15 2-15-5C-15-11-9-14-5-12C-2-11 0-8 0-6C0-8 2-11 5-12C9-14 15-11 15-5C15 2 3 9 0 12Z"/>',
  tulip:
    '<path class="la" d="M-13 6C-13-1 13-1 13 6C13 12 6 14 0 14C-6 14-13 12-13 6Z"/><path class="la" d="M-10-4C-10-9 10-9 10-4C10-1 5 1 0 1C-5 1-10-1-10-4Z"/><circle class="la" cy="-12" r="4"/><path class="la-cut" d="M0-17V15"/>',
  dot: '<circle class="la" cy="1" r="10"/><circle class="la-ring" cy="1" r="15"/>',
  rosetta:
    '<path class="la-line" d="M-13 10Q0 17 13 10M-12 5Q0 12 12 5M-10 0Q0 7 10 0M-8-5Q0 2 8-5M-5-10Q0-4 5-10"/><circle class="la" cy="-14" r="2.5"/><path class="la-cut" d="M0-16V15"/>',
  check: '<path class="la-line la-thick" d="M-12 0C-12 4 -8 6.5 -4 9.5L13 -9"/>',
  swirl:
    '<path class="la-line" d="M0 0A3 3 0 0 0 6 0A6 6 0 0 0 -6 0A9 9 0 0 0 12 0A12 12 0 0 0 -12 0A15 15 0 0 0 18 0"/>',
};

/** A cup of latte art seen from above, on its saucer: one per principle (styles.css, "counter"). */
const latte = (art: Art | 'swiss') =>
  `<svg class="pc-cup" viewBox="0 0 96 96" aria-hidden="true"><g transform="translate(48 48)"><circle class="la-saucer" r="47"/><circle class="la-porcelain" r="37"/><circle class="tp-coffee" r="26"/><circle class="tp-crema" r="23"/><g class="la-art">${ART[art]}</g></g></svg>`;

/**
 * Which step of "How it works" each line of the receipt belongs to, in the order of the copy: the
 * four documents come with the questions, the deductions with the savings, the declaration and its
 * transmission with checking and filing. The receipt fills in as the coffee line reaches each step.
 */
const TICKET_STEP = [1, 1, 1, 1, 2, 3, 3] as const;

const TONE_CLASS: Record<Tone, string> = { ok: 'st st-ok', confirm: 'st st-confirm', plain: 'st' };

const OG_LOCALE: Record<Lang, string> = {
  fr: 'fr_CH',
  en: 'en',
  de: 'de_CH',
  it: 'it_CH',
  es: 'es_ES',
  pt: 'pt_PT',
};

/** What the <head> says about a page, for browsers, search engines and link previews. */
interface Meta {
  title: string;
  description: string;
  /** The page's path from a language's prefix ('/en/' -> '/en/start/'). */
  at: (prefix: string) => string;
  /** Open Graph type: 'article' for the guides, 'website' for the rest. */
  type?: 'website' | 'article';
  /** Structured data (JSON-LD), one block per object. */
  data?: Record<string, unknown>[];
  /** An address the browser asks for a second after the page shows: a file, so the page stays. */
  refresh?: string;
  /** Kept out of search engines. */
  noindex?: boolean;
}

/** Numbers and dates are written the Swiss way, in the page's language. */
const LOCALE: Record<Lang, string> = {
  fr: 'fr-CH',
  en: 'en-CH',
  de: 'de-CH',
  it: 'it-CH',
  es: 'es-CH',
  pt: 'pt-CH',
};

/** A day (YYYY-MM-DD) written out: "14 October 2026", "14 octobre 2026". */
function longDate(lang: Lang, iso: string): string {
  const s = new Intl.DateTimeFormat(LOCALE[lang], {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${iso}T00:00:00Z`));
  return lang === 'fr' ? frenchSpacing(s) : s;
}

function head(lang: Lang, meta: Meta, cssVersion: string) {
  const here = LANGS.find((l) => l.lang === lang)!;
  const url = absoluteUrl(meta.at(here.path));
  const others = LANGS.filter((l) => l.lang !== lang);
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'self'; font-src 'self'; img-src 'self'; base-uri 'none'; form-action 'self'">
<meta name="referrer" content="strict-origin-when-cross-origin">
${meta.refresh ? `<meta http-equiv="refresh" content="1; url=${meta.refresh}">` : ''}
${meta.noindex ? '<meta name="robots" content="noindex">' : ''}
<title>${esc(meta.title)}</title>
<meta name="description" content="${esc(meta.description)}">
<link rel="canonical" href="${url}">
${alternates(meta.at)
  .map((a) => `<link rel="alternate" hreflang="${a.hreflang}" href="${a.href}">`)
  .join('\n')}
<meta property="og:type" content="${meta.type ?? 'website'}">
<meta property="og:site_name" content="Taxpresso">
<meta property="og:title" content="${esc(meta.title)}">
<meta property="og:description" content="${esc(meta.description)}">
<meta property="og:url" content="${url}">
<meta property="og:locale" content="${OG_LOCALE[lang]}">
${others.map((l) => `<meta property="og:locale:alternate" content="${OG_LOCALE[l.lang]}">`).join('\n')}
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preload" href="/fonts/geist-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/styles.css${cssVersion ? `?v=${cssVersion}` : ''}">
${(meta.data ?? []).map(jsonLd).join('\n')}
</head>`.replace(/\n\n/g, '\n');
}

/**
 * The top bar. `alt` gives this page's address in another language (its path prefix in), for the
 * language menu; on any page but the home page, the section links go back to the home page. `play`
 * animates the logo once; the home page leaves it still, since its hero cup plays instead.
 */
function header(lang: Lang, alt: (path: string) => string = (p) => p, play = true) {
  const t = copy[lang];
  const here = LANGS.find((l) => l.lang === lang)!;
  const choices = LANGS.map((l) => {
    return `<li><a href="${alt(l.path)}" hreflang="${l.lang}" lang="${l.lang}"${l.lang === lang ? ' aria-current="page"' : ''}><span>${l.name}</span><span class="code">${l.label}</span></a></li>`;
  }).join('\n');
  const home = alt(here.path) === here.path ? '' : here.path;
  const onStart = alt(here.path) === startPath(here.path);
  return `<a class="skip" href="#main">${esc(t.skip)}</a>
<header class="top">
<a class="brand" href="${here.path}">${wordmark(play)}</a>
<nav class="sections" aria-label="${esc(t.navLabel)}"><a href="${home}#how">${esc(t.nav.how)}</a><a href="${home}#principles">${esc(t.nav.principles)}</a><a href="${home}#faq">${esc(t.nav.faq)}</a></nav>
<a class="top-start" href="${startPath(here.path)}"${onStart ? ' aria-current="page"' : ''}>${esc(t.nav.start)}</a>
<details class="langs">
<summary aria-label="${esc(t.langLabel)}: ${here.name}">${GLOBE}<span>${here.label}</span>${CHEVRON}</summary>
<ul>
${choices}
<li class="suggest"><a ${out(ISSUE_URL.language)}>${esc(t.suggestLanguage)}</a></li>
</ul>
</details>
</header>`;
}

function footer(lang: Lang) {
  const t = copy[lang];
  const here = LANGS.find((l) => l.lang === lang)!;
  return `<footer class="foot">
<div class="foot-in">
<div class="foot-top">
<a class="foot-mark" href="${here.path}">${wordmark()}</a>
<div class="foot-links"><a href="${startPath(here.path)}">${esc(t.nav.start)}</a><a href="${guidesPath(here.path)}">${esc(t.nav.guides)}</a><a href="${cantonsPath(here.path)}">${esc(cantonPages[lang].index.link)}</a><a ${out(SOURCE_URL)}>${esc(t.footer.source)}</a><a href="${privacyPath(here.path)}">${esc(privacy[lang].link)}</a><a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a></div>
</div>
<p class="badge">${SWISS}Swiss made</p>
<p>${esc(t.footer.independent)}</p>
<p>${esc(t.footer.noTracking)}</p>
<p>© 2026 Taxpresso</p>
</div>
</footer>
</body>
</html>
`;
}

/** The home page. `cssVersion` is a hash of styles.css, so browsers fetch it again when it changes. */
export function render(lang: Lang, cssVersion = ''): string {
  const t = copy[lang];
  const here = LANGS.find((l) => l.lang === lang)!;

  if (t.ticket.lines.length !== TICKET_STEP.length)
    throw new Error(
      `${lang}: the receipt has ${t.ticket.lines.length} lines, TICKET_STEP ${TICKET_STEP.length}`,
    );
  const ticketLines = t.ticket.lines
    .map(
      ([label, value, tone], i) =>
        `<li class="t-s${TICKET_STEP[i]}"><span>${esc(label)}</span><span class="dots" aria-hidden="true"></span><span class="${TONE_CLASS[tone]}">${esc(value)}</span></li>`,
    )
    .join('\n');

  const steps = t.how.steps
    .map(
      ([title, text], i) =>
        `<li><span class="num" aria-hidden="true">${i + 1}</span><h3>${esc(title)}</h3><p>${rich(text)}</p></li>`,
    )
    .join('\n');

  // The first principle leads, with a big cup; the others and Swiss made follow in a grid.
  const [lead, ...others] = t.principles.items;
  if (!lead) throw new Error(`${lang}: no principles`);
  const [leadTitle, leadText, leadArt] = lead;
  const [swissTitle, swissText] = t.principles.swiss;
  const cups = [
    ...others.map(
      ([title, text, art]) => `<li>${latte(art)}<h3>${esc(title)}</h3><p>${rich(text)}</p></li>`,
    ),
    `<li>${latte('swiss')}<h3>${esc(swissTitle)}</h3><p>${esc(swissText)}</p></li>`,
  ].join('\n');

  // The free item opens, when clicked, to the ways to leave a review (a <details>, no script): a
  // star on GitHub, or a few words in a text box. The box posts to api/review.mjs, which saves the
  // review in the project's private database; it is only shown once that database is connected in
  // Vercel (its variables are there at build time), and until then a review on GitHub takes its place.
  const r = t.support.tip.review;
  const reviewsOn =
    Boolean(process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL) &&
    process.env.TAXPRESSO_REVIEWS !== 'off';
  const words = reviewsOn
    ? `<li><form class="review-form" method="post" action="/api/review">
<input type="hidden" name="lang" value="${lang}">
<label for="review-text">${esc(r.words)}</label>
<textarea id="review-text" name="text" rows="4" minlength="3" maxlength="2000" required></textarea>
<label for="review-name">${esc(r.name)}</label>
<input id="review-name" name="name" maxlength="60" autocomplete="given-name">
<label class="review-quote"><input type="checkbox" name="quote" value="yes"><span>${esc(r.quote)}</span></label>
<div class="review-hp" aria-hidden="true"><label>Website <input name="website" tabindex="-1" autocomplete="off"></label></div>
<button class="btn btn-crema" type="submit">${esc(r.send)}</button>
</form></li>`
    : `<li><a ${out(REVIEW_URL)}>${esc(r.github)}</a></li>`;
  const review = `<li class="menu-review"><details><summary><span>${esc(r.label)}</span><span class="dots" aria-hidden="true"></span><span class="amount">${esc(r.amount)}</span></summary>
<ul class="review-ways">
<li><a ${out(SOURCE_URL)}>${STAR}${esc(r.star)}</a></li>
${words}
</ul>
</details></li>`;
  const menu = [
    review,
    ...t.support.tip.menu.map(
      ([drink, amount]) =>
        `<li><span>${esc(drink)}</span><span class="dots" aria-hidden="true"></span><span class="amount">${esc(amount)}</span></li>`,
    ),
  ].join('\n');
  const voices = TESTIMONIALS.map(
    (v) =>
      `<figure class="voice"><blockquote lang="${v.lang}"><p>${esc(v.quote)}</p></blockquote>${v.name ? `<figcaption>${esc(v.name)}</figcaption>` : ''}</figure>`,
  ).join('\n');
  const voicesMore = TESTIMONIALS.length ? t.support.voices.more : t.support.voices.first;

  const help = t.contribute.items
    .map(
      ([title, text, kind]) =>
        `<li><a class="help-card" ${kind === 'contact' ? `href="${ISSUE_URL[kind]}"` : out(ISSUE_URL[kind])}>${HELP_ICON[kind]}<h3>${esc(title)}</h3><p>${esc(text)}</p></a></li>`,
    )
    .join('\n');

  const faq = t.faq.items
    .map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${rich(a)}</p></details>`)
    .join('\n');

  const app = {
    '@type': 'SoftwareApplication',
    name: 'Taxpresso',
    description: t.metaDescription,
    url: absoluteUrl(here.path),
    inLanguage: lang,
    applicationCategory: 'FinanceApplication',
    operatingSystem: 'Linux, macOS, Windows',
    softwareRequirements: 'Claude Desktop',
    downloadUrl: absoluteUrl(DOWNLOAD_URL),
    license: 'https://www.gnu.org/licenses/agpl-3.0.html',
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'CHF' },
    author: ORGANIZATION,
  };
  const faqData = {
    '@type': 'FAQPage',
    inLanguage: lang,
    mainEntity: t.faq.items.map(([q, a]) => ({
      '@type': 'Question',
      name: q,
      acceptedAnswer: { '@type': 'Answer', text: plain(a) },
    })),
  };

  return `${head(
    lang,
    { title: t.htmlTitle, description: t.metaDescription, at: (p) => p, data: [app, faqData] },
    cssVersion,
  )}
<body>
<div class="brew-top">
${header(lang, undefined, false)}
</div>

<main id="main">
<section class="hero">
<div class="hero-in">
<div class="hero-text">
<h1>${esc(t.tagline)}</h1>
<p class="lead">${esc(t.lead)}</p>
<div class="cta">
<a class="btn btn-crema" href="${startPath(here.path)}">${esc(t.getStarted)}</a>
<a class="more" href="#how">${esc(t.seeHow)}</a>
</div>
<p class="avail">${esc(t.addOn)}<br>${esc(t.available)}</p>
<ul class="badges">
<li class="badge">${SWISS}${esc(t.badges.swiss)}</li>
<li class="badge">${CUP_SVG}${esc(t.badges.open)}</li>
</ul>
</div>
<div class="saucer tp-play" aria-hidden="true">${CUP_SVG}</div>
</div>
</section>

<section id="how" class="band how" aria-labelledby="how-title">
<div class="how-steps">
<h2 id="how-title">${esc(t.how.title)}</h2>
<ol class="brew">
${steps}
</ol>
</div>
<figure class="printer">
<div class="slot" aria-hidden="true"></div>
<div class="clip">
<div class="ticket">
<p class="t-head">Taxpresso</p>
<p class="t-sub">${esc(t.ticket.sub)}</p>
<ul class="t-lines">
${ticketLines}
</ul>
<p class="t-total"><span>${esc(t.ticket.totalLabel)}</span><span class="dots" aria-hidden="true"></span><span class="t-cup">${esc(t.ticket.totalValue)}${CUP_SVG}</span></p>
<p class="t-foot">${esc(t.ticket.footer)}</p>
</div>
</div>
<figcaption class="sr-only">${esc(t.ticket.caption)}</figcaption>
</figure>
</section>

<section id="principles" class="counter" aria-labelledby="principles-title">
<div class="band">
<h2 id="principles-title">${esc(t.principles.title)}</h2>
<p class="band-lead">${esc(t.principles.lead)}</p>
<div class="lead-cup">${latte(leadArt)}<div><h3>${esc(leadTitle)}</h3><p>${rich(leadText)}</p></div></div>
<ul class="cups">
${cups}
</ul>
</div>
</section>

<section id="free" class="band free" aria-labelledby="free-title">
<div class="free-intro">
<h2 id="free-title">${esc(t.support.title)}</h2>
<p>${esc(t.support.text)}</p>
</div>
<div class="free-grid">
<div class="star-card voices-card">
<h3>${esc(t.support.voices.title)}</h3>
${voices}
<p class="voices-more">${esc(voicesMore)}</p>
</div>
<div class="tip-card">
<h3>${esc(t.support.tip.title)}</h3>
<ul class="menu">
${menu}
</ul>
<p id="review-thanks" class="review-msg" role="status">${esc(r.thanks)}</p>
<p id="review-error" class="review-msg review-msg-error" role="status">${esc(r.error)}</p>
<p class="tip-note">${esc(t.support.tip.note)}</p>
<a class="btn btn-crema" ${out(DONATE_URL)}>${esc(t.support.tip.button)}</a>
</div>
</div>
<p class="ppb">${rich(t.support.ppb)}</p>
</section>

<section id="help" class="help-band" aria-labelledby="help-title">
<div class="band help">
<h2 id="help-title">${esc(t.contribute.title)}</h2>
<p class="band-lead">${esc(t.contribute.lead)}</p>
<ul class="help-grid">
${help}
</ul>
</div>
</section>

<section id="faq" class="band faq" aria-labelledby="faq-title">
<div class="faq-head">
<h2 id="faq-title">${esc(t.faq.title)}</h2>
<p class="qa-more">${rich(t.faq.more)}</p>
</div>
<div class="qa">
${faq}
</div>
</section>

<section class="band fine" aria-labelledby="fine-title">
<div class="fine-box">
<h2 id="fine-title">${esc(t.finePrint.title)}</h2>
<p>${esc(t.finePrint.text)}</p>
</div>
</section>
</main>

${footer(lang)}`;
}

/**
 * One step of Get started, shown as number `n`: its title, its text and what goes with it (the
 * download button, the Install button's picture, the sentence to write). The page after the
 * download shows the same steps from the second on, so the two can never say different things.
 */
function startStep(lang: Lang, i: number, n: number): string {
  const s = copy[lang].start;
  const here = LANGS.find((l) => l.lang === lang)!;
  const [title, text] = s.steps[i]!;
  const extra =
    i === 0
      ? `<p class="dl"><a class="btn btn-primary" href="${downloadPath(here.path)}">${esc(s.download)}</a></p>`
      : i === 1
        ? `<div class="mock" aria-hidden="true"><div class="mock-bar"><i></i><i></i><i></i></div><div class="mock-body"><span class="mock-icon">${ICON_SVG}</span><span class="mock-name"><strong>Taxpresso</strong><span>${esc(s.mockExtension)}</span></span><span class="mock-btn">${esc(s.mockInstall)}</span></div></div>`
        : i === 3
          ? `<figure class="prompt"><figcaption>${esc(s.promptLabel)}</figcaption><p>${esc(s.prompt)}</p></figure>`
          : '';
  return `<li><span class="num" aria-hidden="true">${n}</span><div class="step-body"><h3>${esc(title)}</h3><p>${rich(text)}</p>${extra}</div></li>`;
}

/**
 * The page the download button opens. It has no script: a second after it shows, the page itself
 * asks the browser for the file (DOWNLOAD_URL, a redirect to the latest release), which downloads
 * while the page stays, with the three things left to do: install, keep the folder, say hello.
 * Search engines leave it alone, and its language menu goes to Get started, so that changing the
 * language never downloads the file again.
 */
export function renderDownload(lang: Lang, cssVersion = ''): string {
  const s = copy[lang].start;
  const a = s.after;
  const here = LANGS.find((l) => l.lang === lang)!;
  const steps = [1, 2, 3].map((i) => startStep(lang, i, i)).join('\n');
  const [claudeTitle, claudeText] = s.needs[0]!;

  return `${head(
    lang,
    {
      title: a.htmlTitle,
      description: a.metaDescription,
      at: downloadPath,
      refresh: DOWNLOAD_URL,
      noindex: true,
    },
    cssVersion,
  )}
<body>
${header(lang, startPath)}

<main id="main" class="start">
<section class="start-hero">
<div class="start-hero-text">
<h1>${esc(a.title)}</h1>
<p class="lead">${esc(a.lead)}</p>
<p class="dl-again">${esc(a.retry)} <a href="${DOWNLOAD_URL}">${esc(a.retryLink)}</a></p>
</div>
<div class="start-hero-art" aria-hidden="true">${CUP_SVG}</div>
</section>

<section class="start-sec" aria-label="${esc(a.lead)}">
<ol class="timeline">
${steps}
</ol>
</section>

<section class="start-sec">
<ul class="needs">
<li class="need"><span class="need-mark" aria-hidden="true">${CHECK}</span><h3>${esc(claudeTitle)}</h3><p>${rich(claudeText)}</p></li>
</ul>
</section>

<p class="back"><a href="${startPath(here.path)}">${esc(copy[lang].nav.start)}</a></p>
</main>

${footer(lang)}`;
}

/** The Get started page: download, install, first steps. */
export function renderStart(lang: Lang, cssVersion = ''): string {
  const t = copy[lang];
  const s = t.start;
  const c = s.chatgpt;
  const here = LANGS.find((l) => l.lang === lang)!;

  const platforms = s.platforms.map((p) => `<li>${esc(p)}</li>`).join('');
  const needs = s.needs
    .map(
      ([title, text]) =>
        `<li class="need"><span class="need-mark" aria-hidden="true">${CHECK}</span><h3>${esc(title)}</h3><p>${rich(text)}</p></li>`,
    )
    .join('\n');

  const steps = s.steps.map((_, i) => startStep(lang, i, i + 1)).join('\n');
  const notes = s.notes
    .map(([title, text]) => `<li class="note"><h3>${esc(title)}</h3><p>${rich(text)}</p></li>`)
    .join('\n');

  const howTo = {
    '@type': 'HowTo',
    name: s.htmlTitle,
    description: s.metaDescription,
    inLanguage: lang,
    tool: [{ '@type': 'HowToTool', name: 'Claude Desktop' }],
    step: s.steps.map(([name, text], i) => ({
      '@type': 'HowToStep',
      position: i + 1,
      name,
      text: plain(text),
    })),
  };

  return `${head(
    lang,
    { title: s.htmlTitle, description: s.metaDescription, at: startPath, data: [howTo] },
    cssVersion,
  )}
<body>
${header(lang, startPath)}

<main id="main" class="start">
<section class="start-hero">
<div class="start-hero-text">
<h1>${esc(s.title)}</h1>
<p class="lead">${esc(s.lead)}</p>
<div class="dl-pair">
<a class="plat plat-go" href="${downloadPath(here.path)}">${DOWN}<span class="plat-text"><span class="plat-small">${esc(s.downloadFor)}</span><span class="plat-name">Claude</span></span></a>
<button class="plat plat-go" type="button" id="chatgpt" popovertarget="chatgpt-ask">${DOWN}<span class="plat-text"><span class="plat-small">${esc(s.downloadFor)}</span><span class="plat-name">ChatGPT<span class="plat-tag">${esc(c.tag)}</span></span></span></button>
</div>
<p class="dl-note">${esc(s.downloadNote)}</p>
<ul class="platforms" aria-label="Claude Desktop">${platforms}</ul>
<div class="pop" id="chatgpt-ask" popover role="dialog" aria-labelledby="chatgpt-ask-title">
<div class="pop-card">
<button class="pop-close" type="button" popovertarget="chatgpt-ask" popovertargetaction="hide" aria-label="${esc(c.close)}">${CLOSE}</button>
<h2 id="chatgpt-ask-title">${esc(c.title)}</h2>
<p>${esc(c.text)}</p>
<ol class="pop-steps">
<li>${esc(c.steps[0]!)}</li>
<li>${esc(c.steps[1]!)}
<p class="pop-actions"><a class="btn btn-primary" href="${CHATGPT_DOWNLOAD_URL}">${esc(s.downloadFor)} ChatGPT</a></p></li>
<li>${esc(c.steps[2]!)}
<pre class="pop-code"><code>${CHATGPT_INSTALL.map(esc).join('\n')}</code></pre></li>
<li>${esc(c.steps[3]!)} <q>${esc(s.prompt)}</q></li>
</ol>
<p class="pop-note">${esc(c.note)}</p>
<p class="pop-note"><a href="${esc(CHATGPT_FEEDBACK)}" target="_blank" rel="noopener">${esc(c.feedback)}</a></p>
</div>
</div>
</div>
<div class="start-hero-art" aria-hidden="true">${CUP_SVG}</div>
</section>

<section class="start-sec" aria-labelledby="needs-title">
<h2 id="needs-title">${esc(s.needsTitle)}</h2>
<ul class="needs">
${needs}
</ul>
<p class="start-guides">${rich(s.guides)}</p>
</section>

<section class="start-sec" aria-labelledby="steps-title">
<h2 id="steps-title">${esc(s.stepsTitle)}</h2>
<ol class="timeline">
${steps}
</ol>
</section>

<section class="start-sec">
<ul class="notes">
${notes}
</ul>
</section>

<p class="back"><a href="${here.path}">${esc(s.back)}</a></p>
</main>

${footer(lang)}`;
}

/** The guides index: one card per guide. */
export function renderGuides(lang: Lang, cssVersion = ''): string {
  const g = guides[lang];
  const here = LANGS.find((l) => l.lang === lang)!;
  const cards = GUIDE_IDS.map(
    (id) =>
      `<li><a class="guide-card" href="${guidePath(here.path, id)}"><h2>${esc(g.guides[id].title)}</h2><p>${esc(g.guides[id].summary)}</p><span class="guide-go" aria-hidden="true">${esc(g.read)}</span></a></li>`,
  ).join('\n');

  return `${head(lang, { title: g.htmlTitle, description: g.metaDescription, at: guidesPath }, cssVersion)}
<body>
${header(lang, guidesPath)}

<main id="main" class="guides">
<section class="guides-hero">
<h1>${esc(g.title)}</h1>
<p class="lead">${esc(g.lead)}</p>
</section>
<ul class="guide-list">
${cards}
</ul>
<p class="start-guides">${rich(geneva[lang].fromGuides.replace('{href}', genevaPath(here.path)))}</p>
<p class="guide-basis">${esc(g.basis)} ${esc(g.disclaimer)}</p>
<p class="back"><a href="${here.path}">${esc(copy[lang].start.back)}</a></p>
</main>

${footer(lang)}`;
}

/** Short sections of a reading page: a heading, paragraphs, then an optional list. */
const sectionsHtml = (sections: Section[]) =>
  sections
    .map(
      (s) =>
        `<section>\n<h2>${esc(s.h)}</h2>\n${s.p.map((p) => `<p>${rich(p)}</p>\n`).join('')}${
          s.list ? `<ul>\n${s.list.map((li) => `<li>${rich(li)}</li>`).join('\n')}\n</ul>\n` : ''
        }</section>`,
    )
    .join('\n');

/** One guide: short sections, then the official sources, then the other guides. */
export function renderGuide(lang: Lang, id: GuideId, cssVersion = ''): string {
  const g = guides[lang];
  const guide = g.guides[id];
  const here = LANGS.find((l) => l.lang === lang)!;

  const sections = sectionsHtml(guide.sections);
  const sources = GUIDE_SOURCES[id]
    .map((url, i) => `<li><a ${out(url)}>${esc(guide.sources[i] ?? url)}</a></li>`)
    .join('\n');
  const more = GUIDE_IDS.filter((other) => other !== id)
    .map(
      (other) =>
        `<li><a href="${guidePath(here.path, other)}">${esc(g.guides[other].title)}</a></li>`,
    )
    .join('\n');

  const at = (p: string) => guidePath(p, id);
  const article = {
    '@type': 'Article',
    headline: guide.title,
    description: guide.summary,
    inLanguage: lang,
    url: absoluteUrl(at(here.path)),
    mainEntityOfPage: absoluteUrl(at(here.path)),
    isAccessibleForFree: true,
    author: ORGANIZATION,
    publisher: ORGANIZATION,
    citation: GUIDE_SOURCES[id],
  };

  return `${head(
    lang,
    {
      title: `${guide.title} · Taxpresso`,
      description: guide.summary,
      at,
      type: 'article',
      data: [article],
    },
    cssVersion,
  )}
<body>
${header(lang, (p) => guidePath(p, id))}

<main id="main" class="guides">
<article class="guide">
<p class="crumb"><a href="${guidesPath(here.path)}">${esc(g.title)}</a></p>
<h1>${esc(guide.title)}</h1>
<p class="lead">${esc(guide.summary)}</p>
${sections}
<aside class="guide-sources" aria-labelledby="sources-title">
<h2 id="sources-title">${esc(g.sourcesTitle)}</h2>
<ul>
${sources}
</ul>
<p>${esc(g.sourcesNote)}</p>
</aside>
<p class="guide-basis">${esc(g.basis)} ${esc(g.disclaimer)}</p>
</article>
<nav class="guide-more" aria-labelledby="more-title">
<h2 id="more-title">${esc(g.moreTitle)}</h2>
<ul>
${more}
</ul>
</nav>
<p class="back"><a href="${guidesPath(here.path)}">${esc(g.all)}</a></p>
</main>

${footer(lang)}`;
}

/** The privacy policy: what stays on your computer, what Claude sees, what this site keeps. */
export function renderPrivacy(lang: Lang, cssVersion = ''): string {
  const t = privacy[lang];
  const here = LANGS.find((l) => l.lang === lang)!;

  return `${head(lang, { title: t.htmlTitle, description: t.metaDescription, at: privacyPath }, cssVersion)}
<body>
${header(lang, privacyPath)}

<main id="main" class="guides">
<article class="guide policy">
<h1>${esc(t.title)}</h1>
<p class="updated">${esc(t.updated.replace('{date}', longDate(lang, PRIVACY_UPDATED)))}</p>
<p class="lead">${esc(t.lead)}</p>
${sectionsHtml(t.sections)}
</article>
<p class="back"><a href="${here.path}">${esc(copy[lang].start.back)}</a></p>
</main>

${footer(lang)}`;
}

// ---------------------------------------------------------------------------------------------
// Geneva reference pages: every figure comes from geneva-data.ts, with its citation.

/** A decimal string from an integer and its number of decimal places (725800, 2 -> "7258.00"). */
const decimal = (n: number, places: number) => {
  const s = String(n).padStart(places + 1, '0');
  return `${s.slice(0, -places)}.${s.slice(-places)}` as `${number}`;
};

/** A figure written for the page's language: "CHF 7’258", "7 258 CHF", "20%", "45.49". */
function figure(lang: Lang, f: Figure): string {
  const loc = LOCALE[lang];
  if ('chf' in f) {
    const cents = f.chf % 100 !== 0;
    return new Intl.NumberFormat(loc, {
      style: 'currency',
      currency: 'CHF',
      minimumFractionDigits: cents ? 2 : 0,
      maximumFractionDigits: cents ? 2 : 0,
    }).format(decimal(f.chf, 2));
  }
  if ('pct' in f)
    return new Intl.NumberFormat(loc, { style: 'percent', maximumFractionDigits: 2 }).format(
      decimal(f.pct, 4),
    );
  if ('centimes' in f)
    return new Intl.NumberFormat(loc, { maximumFractionDigits: 2 }).format(decimal(f.centimes, 2));
  if ('units' in f)
    return new Intl.NumberFormat(loc, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 4,
    }).format(decimal(f.units, 4));
  if ('date' in f) return longDate(lang, f.date);
  return String(f.n);
}

/** Copy with its {placeholders} filled by figures, each in a span; the rest escaped. */
function fill(lang: Lang, template: string, figures: Record<string, Figure>): string {
  return esc(template).replace(/\{(\w+)\}/g, (_, key: string) => {
    const f = figures[key];
    if (!f) throw new Error(`No figure for {${key}} in "${template}"`);
    return `<span class="fig${'date' in f ? ' fig-date' : ''}">${esc(figure(lang, f))}</span>`;
  });
}

/** Plain text (titles, descriptions) with {year} and {count} filled. */
export function words(template: string): string {
  const vars: Record<string, number> = { year: TAX_YEAR, count: COMMUNES.rows.length };
  return template.replace(/\{(\w+)\}/g, (_, key: string) => {
    const v = vars[key];
    if (v === undefined) throw new Error(`No value for {${key}} in "${template}"`);
    return String(v);
  });
}

/**
 * Each official document linked once (it opens in a new tab, at the first page cited), followed by
 * the places cited in it: "title, art. 39 al. 1, art. 41 al. 1".
 */
function citeLinks(sources: Citation[]): { html: string; documents: number } {
  const byDocument = new Map<string, Citation[]>();
  for (const c of sources) byDocument.set(c.id, [...(byDocument.get(c.id) ?? []), c]);
  const html = [...byDocument.values()]
    .map((cs) => {
      const places = cs.map((c) => c.at).filter(Boolean);
      return `<a ${out(cs[0]!.href)}>${esc(cs[0]!.title)}</a>${places.length ? `, ${esc(places.join(', '))}` : ''}`;
    })
    .join('; ');
  return { html, documents: byDocument.size };
}

/** "Source: title, p. 7", under the statement it backs. */
function cites(lang: Lang, sources: Citation[], prefix = ''): string {
  const g = geneva[lang];
  const colon = lang === 'fr' ? ' :' : ':';
  const { html, documents } = citeLinks(sources);
  return `<p class="cite">${prefix}<span class="cite-label">${esc(documents > 1 ? g.sources : g.source)}${colon}</span> ${html}</p>`;
}

/** The sources of several lines, each place once. */
function allSources(lines: Line[]): Citation[] {
  const seen = new Set<string>();
  return lines
    .flatMap((l) => l.sources)
    .filter((c) => {
      const key = `${c.id} ${c.at}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

const yearPill = (lang: Lang) =>
  `<p class="ref-year">${esc(geneva[lang].year.replace('{year}', String(TAX_YEAR)))}</p>`;

function cta(lang: Lang): string {
  const g = geneva[lang];
  const here = LANGS.find((l) => l.lang === lang)!;
  return `<aside class="ref-cta" aria-labelledby="cta-title">
<div>
<h2 id="cta-title">${esc(g.cta.title)}</h2>
<p>${esc(g.cta.text)}</p>
</div>
<a class="btn btn-crema" href="${startPath(here.path)}">${esc(copy[lang].getStarted)}</a>
</aside>`;
}

function communesHtml(lang: Lang): string {
  const t = geneva[lang].pages.communes;
  const rows = COMMUNES.rows
    .map(
      (r) =>
        `<tr><th scope="row">${esc(r.name)}</th><td class="ref-num">${fill(lang, '{c}', { c: { centimes: r.centimes } })}</td></tr>`,
    )
    .join('\n');
  return `${cites(lang, COMMUNES.basis)}
<table class="ref-table">
<caption class="sr-only">${esc(words(t.title))}</caption>
<thead><tr><th scope="col">${esc(t.colCommune)}</th><th scope="col" class="ref-num">${esc(t.colRate)}</th></tr></thead>
<tbody>
${rows}
</tbody>
</table>
${cites(lang, COMMUNES.sources)}`;
}

function pillar3aHtml(lang: Lang): string {
  const t = geneva[lang].pages['pillar-3a'];
  const rows = PILLAR3A.rows
    .map(
      (r) =>
        `<tr><th scope="row">${r.year}</th><td>${fill(lang, '{c}', { c: r.withFund })}</td><td>${fill(lang, t.without, { share: r.share, cap: r.withoutFund })}</td></tr>`,
    )
    .join('\n');
  const rowSources = PILLAR3A.rows
    .map((r) => cites(lang, r.sources, `<span class="cite-year">${r.year}</span> `))
    .join('\n');
  const c = PILLAR3A.catchUp;
  return `<table class="ref-table">
<caption class="sr-only">${esc(words(t.title))}</caption>
<thead><tr><th scope="col">${esc(t.colYear)}</th><th scope="col">${esc(t.colWith)}</th><th scope="col">${esc(t.colWithout)}</th></tr></thead>
<tbody>
${rows}
</tbody>
</table>
${rowSources}
<section>
<p>${esc(t.paidInYear)}</p>
${cites(lang, PILLAR3A.paidInYear)}
<p>${esc(t.cantonal)}</p>
${cites(lang, PILLAR3A.cantonal)}
</section>
<section>
<h2>${esc(t.catchUpTitle)}</h2>
<p>${fill(lang, t.catchUp, { ...c.figures, year: { n: c.year } })}</p>
${cites(lang, c.sources)}
</section>`;
}

function deadlinesHtml(lang: Lang): string {
  const t = geneva[lang].pages.deadlines;
  const cards = DEADLINE_IDS.map((id) => {
    const line = DEADLINES[id];
    const item = t.items[id];
    const when = 'days' in line.figures ? t.days : '{date}';
    return `<li class="ref-card">
<h2>${esc(item.title)}</h2>
<p class="ref-when">${fill(lang, when, line.figures)}</p>
<p>${fill(lang, item.text, { ...line.figures, year: { n: line.year } })}</p>
${cites(lang, line.sources)}
</li>`;
  }).join('\n');
  return `<ol class="ref-cards">
${cards}
</ol>
<section>
<p class="cite-inline">${esc(t.filing)} ${citeLinks(FILING_PAGE).html}</p>
</section>`;
}

function deductionsHtml(lang: Lang): string {
  const g = geneva[lang];
  const t = g.pages.deductions;
  const cards = DEDUCTION_IDS.map((id) => {
    const item = t.items[id];
    const lines = DEDUCTIONS[id]
      .map(
        (line) =>
          `<li><span class="ref-tax">${esc(g.tax[line.tax])}, ${line.year}</span> ${fill(lang, item.text, line.figures)}</li>`,
      )
      .join('\n');
    return `<li class="ref-card">
<h2>${esc(item.name)}</h2>
<ul class="ref-lines">
${lines}
</ul>
${cites(lang, allSources(DEDUCTIONS[id]))}
</li>`;
  }).join('\n');
  const older = DEDUCTION_IDS.some((id) => DEDUCTIONS[id].some((l) => l.year < TAX_YEAR))
    ? `<p>${esc(g.older)}</p>\n`
    : '';
  return `<ul class="ref-cards">
${cards}
</ul>
<section>
${older}<p class="cite-inline">${esc(t.guide)} ${citeLinks(DEDUCTIONS_GUIDE).html}</p>
</section>`;
}

const TOPIC: Record<GenevaId, (lang: Lang) => string> = {
  communes: communesHtml,
  'pillar-3a': pillar3aHtml,
  deadlines: deadlinesHtml,
  deductions: deductionsHtml,
};

/** The Geneva reference index: one card per topic. */
export function renderGeneva(lang: Lang, cssVersion = ''): string {
  const g = geneva[lang];
  const here = LANGS.find((l) => l.lang === lang)!;
  const cards = GENEVA_IDS.map(
    (id) =>
      `<li><a class="guide-card" href="${genevaPagePath(here.path, id)}"><h2>${esc(words(g.pages[id].title))}</h2><p>${esc(words(g.pages[id].summary))}</p><span class="guide-go" aria-hidden="true">${esc(g.open)}</span></a></li>`,
  ).join('\n');

  return `${head(
    lang,
    { title: words(g.htmlTitle), description: words(g.metaDescription), at: genevaPath },
    cssVersion,
  )}
<body>
${header(lang, genevaPath)}

<main id="main" class="guides">
<section class="guides-hero">
<h1>${esc(g.title)}</h1>
<p class="lead">${esc(g.lead)}</p>
${yearPill(lang)}
</section>
<ul class="guide-list ref-list">
${cards}
</ul>
<p class="ref-check">${esc(g.check)}</p>
<p class="guide-basis">${esc(g.basis)} ${esc(g.disclaimer)}</p>
${cta(lang)}
<p class="back"><a href="${here.path}">${esc(copy[lang].start.back)}</a></p>
</main>

${footer(lang)}`;
}

/** One Geneva reference page: its figures, each with its source, then the call to install. */
export function renderGenevaPage(lang: Lang, id: GenevaId, cssVersion = ''): string {
  const g = geneva[lang];
  const t = g.pages[id];
  const here = LANGS.find((l) => l.lang === lang)!;
  const at = (p: string) => genevaPagePath(p, id);
  const more = GENEVA_IDS.filter((other) => other !== id)
    .map(
      (other) =>
        `<li><a href="${genevaPagePath(here.path, other)}">${esc(words(g.pages[other].title))}</a></li>`,
    )
    .join('\n');

  return `${head(
    lang,
    { title: `${words(t.title)} · Taxpresso`, description: words(t.summary), at },
    cssVersion,
  )}
<body>
${header(lang, at)}

<main id="main" class="guides">
<article class="guide ref">
<p class="crumb"><a href="${genevaPath(here.path)}">${esc(g.title)}</a></p>
<h1>${esc(words(t.title))}</h1>
${yearPill(lang)}
<p class="lead">${esc(words(t.intro))}</p>
${TOPIC[id](lang)}
<p class="ref-check">${esc(g.check)}</p>
<p class="guide-basis">${esc(g.basis)} ${esc(g.disclaimer)}</p>
</article>
${cta(lang)}
<nav class="guide-more" aria-labelledby="more-title">
<h2 id="more-title">${esc(g.more)}</h2>
<ul>
${more}
</ul>
</nav>
<p class="back"><a href="${genevaPath(here.path)}">${esc(g.all)}</a></p>
</main>

${footer(lang)}`;
}

// ---------------------------------------------------------------------------------------------
// Canton reference pages: every figure comes from the canton's figures module (figures/), with its
// citation; the words from canton-pages.ts, the canton's own terms from its module.

/** Copy with its {words} filled: the canton's name, its terms, the tax year. Plain text. */
export function say(template: string, vars: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => {
    const v = vars[key];
    if (v === undefined) throw new Error(`No value for {${key}} in "${template}"`);
    return v;
  });
}

/** The words every template of a canton page may use. */
const cantonVars = (lang: Lang, page: CantonPage) => ({
  canton: page.canton.name[lang],
  year: String(TAX_YEAR),
  term: page.figures.term,
  base: page.figures.base,
  tax: page.figures.tax,
});

/** A term as a heading: its first letter in capitals. */
const headingCase = (s: string) => s.charAt(0).toLocaleUpperCase() + s.slice(1);

/** Each place cited once, in order. */
function uniqueSources(sources: Citation[]): Citation[] {
  const seen = new Set<string>();
  return sources.filter((c) => {
    const key = `${c.id} ${c.at}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function cantonCta(lang: Lang): string {
  const c = cantonPages[lang];
  const here = LANGS.find((l) => l.lang === lang)!;
  return `<aside class="ref-cta" aria-labelledby="cta-title">
<div>
<h2 id="cta-title">${esc(c.cta.title)}</h2>
<p>${esc(c.cta.text)}</p>
</div>
<a class="btn btn-crema" href="${startPath(here.path)}">${esc(copy[lang].getStarted)}</a>
</aside>`;
}

function cantonCommunesHtml(lang: Lang, f: CantonFigures, vars: Record<string, string>): string {
  const c = cantonPages[lang];
  const t = c.communes;
  const label = (col: CantonFigures['communes']['columns'][number]) =>
    `${'term' in col.label ? headingCase(col.label.term) : c.churches[col.label.church]} ${col.year}`;
  const head = f.communes.columns
    .map((col) => `<th scope="col" class="ref-num">${esc(label(col))}</th>`)
    .join('');
  const rows = f.communes.rows
    .map(
      (r) =>
        `<tr><th scope="row">${esc(r.name)}</th>${r.cells
          .map(
            (cell) =>
              `<td class="ref-num">${cell.map((v) => fill(lang, '{v}', { v })).join(' / ')}</td>`,
          )
          .join('')}</tr>`,
    )
    .join('\n');
  const church = f.communes.columns.some((col) => 'church' in col.label) || f.wide.length > 0;
  const parts = f.communes.rows.some((r) => r.cells.some((cell) => cell.length > 1));
  const empty = f.communes.rows.some((r) => r.cells.some((cell) => cell.length === 0));

  const canton = f.canton
    ? `<p>${esc(say(t.canton, { term: f.canton.term }))}</p>
<ul class="ref-lines ref-rates">
${f.canton.rates
  .map(
    (r) =>
      `<li><span class="ref-tax">${r.year}</span> ${fill(lang, r.text === 'incomeWealth' ? t.incomeWealth : '{rate}', r.figures)}</li>`,
  )
  .join('\n')}
</ul>
${f.canton.rates.map((r) => cites(lang, r.sources, `<span class="cite-year">${r.year}</span> `)).join('\n')}`
    : '';
  const wide = f.wide.length
    ? `<p>${esc(t.wide)}</p>
<ul class="ref-lines ref-rates">
${f.wide
  .map(
    (w) =>
      `<li><span class="ref-tax">${esc(c.churches[w.church])}, ${w.year}</span> ${fill(lang, '{v}', { v: w.figure })}</li>`,
  )
  .join('\n')}
</ul>
${cites(lang, uniqueSources(f.wide.flatMap((w) => w.sources)))}`
    : '';

  return `<section id="communes" aria-labelledby="communes-title">
<h2 id="communes-title">${esc(say(t.title, vars))}</h2>
<p>${esc(say(t.how[f.how], vars))}${church ? ` ${esc(t.church)}` : ''}</p>
${canton}
${wide}
<div class="ref-scroll" role="region" aria-labelledby="communes-title" tabindex="0">
<table class="ref-table ref-communes">
<caption class="sr-only">${esc(say(t.title, vars))}</caption>
<thead><tr><th scope="col">${esc(t.colCommune)}</th>${head}</tr></thead>
<tbody>
${rows}
</tbody>
</table>
</div>
${f.communes.sources.map((s) => cites(lang, s.sources, `<span class="cite-year">${s.year}</span> `)).join('\n')}
${parts ? `<p class="ref-small">${esc(t.parts)}</p>\n` : ''}${empty ? `<p class="ref-small">${esc(t.empty)}</p>\n` : ''}</section>`;
}

/** A deduction's limits for one tax, as one line: its sentences one after the other. */
function limitsLine(lang: Lang, limits: Limit[]): string {
  const sentences = cantonPages[lang].deductions.limits;
  return limits
    .map((l) => {
      const s = fill(lang, sentences[l.text], l.figures);
      return limits.length > 1 && !s.endsWith('.') ? `${s}.` : s;
    })
    .join(' ');
}

function cantonDeductionsHtml(lang: Lang, f: CantonFigures, vars: Record<string, string>): string {
  const t = cantonPages[lang].deductions;
  const cards = [...f.deductions]
    .sort((a, b) => CANTON_DEDUCTION_IDS.indexOf(a.id) - CANTON_DEDUCTION_IDS.indexOf(b.id))
    .map((d) => {
      const name = t.names[d.id];
      const heading = !d.term
        ? name
        : lang === f.lang
          ? headingCase(d.term)
          : `${name} (${d.term})`;
      const lines = deductionLines(d);
      const taxes = [...new Set(lines.map((l) => l.tax))];
      const items = taxes
        .map(
          (tax) =>
            `<li><span class="ref-tax">${esc(t.tax[tax])}, ${TAX_YEAR}</span> ${limitsLine(
              lang,
              lines.filter((l) => l.tax === tax).map((l) => l.limit),
            )}</li>`,
        )
        .join('\n');
      return `<li class="ref-card">
<h3>${esc(heading)}</h3>
<ul class="ref-lines">
${items}
</ul>
${cites(lang, uniqueSources(lines.flatMap((l) => l.limit.sources)))}
</li>`;
    })
    .join('\n');
  return `<section id="deductions" aria-labelledby="deductions-title">
<h2 id="deductions-title">${esc(say(t.title, vars))}</h2>
<p>${esc(say(t.intro, vars))}</p>
<ul class="ref-cards">
${cards}
</ul>
</section>`;
}

/** One canton's reference page: its communes, its deductions, each figure with its source. */
export function renderCanton(lang: Lang, page: CantonPage, cssVersion = ''): string {
  const c = cantonPages[lang];
  const f = page.figures;
  const here = LANGS.find((l) => l.lang === lang)!;
  const vars = cantonVars(lang, page);
  const at = (p: string) => cantonPath(p, page.slug);
  const others = [
    {
      name: CANTONS.find((x) => x.code === 'GE')!.name[lang],
      href: genevaPath(here.path),
    },
    ...CANTON_PAGES.filter((p) => p !== page).map((p) => ({
      name: p.canton.name[lang],
      href: cantonPath(here.path, p.slug),
    })),
  ]
    .map((o) => `<li><a href="${o.href}">${esc(o.name)}</a></li>`)
    .join('\n');
  const preview =
    page.canton.status === 'preview'
      ? `<p class="ref-note">${esc(say(c.preview, vars))}</p>\n`
      : '';

  return `${head(
    lang,
    { title: say(c.htmlTitle, vars), description: say(c.metaDescription, vars), at },
    cssVersion,
  )}
<body>
${header(lang, at)}

<main id="main" class="guides">
<article class="guide ref ref-canton">
<p class="crumb"><a href="${cantonsPath(here.path)}">${esc(c.index.title)}</a></p>
<h1>${esc(say(c.title, vars))}</h1>
${yearPill(lang)}
<p class="lead">${esc(c.lead)}</p>
${preview}<nav class="ref-toc" aria-label="${esc(c.onThisPage)}"><span>${esc(c.onThisPage)}</span> <a href="#communes">${esc(say(c.communes.title, vars))}</a> <a href="#deductions">${esc(say(c.deductions.title, vars))}</a></nav>
${cantonCommunesHtml(lang, f, vars)}
${cantonDeductionsHtml(lang, f, vars)}
<p class="ref-check">${esc(geneva[lang].check)}</p>
<p class="guide-basis">${esc(c.basis)} ${esc(c.disclaimer)}</p>
</article>
${cantonCta(lang)}
<nav class="guide-more" aria-labelledby="more-title">
<h2 id="more-title">${esc(c.others)}</h2>
<ul>
${others}
</ul>
</nav>
<p class="back"><a href="${cantonsPath(here.path)}">${esc(c.all)}</a></p>
</main>

${footer(lang)}`;
}

/** The index of the canton pages: Geneva's, then one card per canton. */
export function renderCantons(lang: Lang, cssVersion = ''): string {
  const c = cantonPages[lang];
  const here = LANGS.find((l) => l.lang === lang)!;
  const year = { year: String(TAX_YEAR) };
  const card = (href: string, name: string, summary: string, note = '') =>
    `<li><a class="guide-card" href="${href}"><h2>${esc(name)}</h2><p>${esc(summary)}</p>${note}<span class="guide-go" aria-hidden="true">${esc(c.index.open)}</span></a></li>`;
  const cards = [
    card(genevaPath(here.path), CANTONS.find((x) => x.code === 'GE')!.name[lang], c.index.geneva),
    ...CANTON_PAGES.map((p) =>
      card(
        cantonPath(here.path, p.slug),
        p.canton.name[lang],
        say(c.index.summary, { term: p.figures.term }),
        p.canton.status === 'preview' ? `<p class="ref-tag">${esc(c.index.preview)}</p>` : '',
      ),
    ),
  ].join('\n');

  return `${head(
    lang,
    {
      title: say(c.index.htmlTitle, year),
      description: say(c.index.metaDescription, year),
      at: cantonsPath,
    },
    cssVersion,
  )}
<body>
${header(lang, cantonsPath)}

<main id="main" class="guides">
<section class="guides-hero">
<h1>${esc(c.index.title)}</h1>
<p class="lead">${esc(c.index.lead)}</p>
${yearPill(lang)}
</section>
<ul class="guide-list ref-list">
${cards}
</ul>
<p class="ref-check">${esc(geneva[lang].check)}</p>
<p class="guide-basis">${esc(c.basis)} ${esc(c.disclaimer)}</p>
${cantonCta(lang)}
<p class="back"><a href="${here.path}">${esc(copy[lang].start.back)}</a></p>
</main>

${footer(lang)}`;
}
