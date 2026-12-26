import { existsSync } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { COMMUNE_CENTIMES_2026, COMMUNES_2026 } from '../../packages/rules-ge/src/2026/communes.ts';
import { SUPPORTED_CANTONS } from '../../packages/rules-ch/src/keys/canton.ts';
import { PILLAR3A_2026 } from '../../packages/rules-ch/src/pension/pillar3a.ts';
import { grouped } from '../calc/francs.ts';
import {
  CANTON_PAGES,
  type CantonPage,
  cantonPath,
  cantonSlug,
  cantonsPath,
  FIGURE_MODULES,
  loadFigures,
} from '../src/canton-data.ts';
import { cantonPages } from '../src/canton-pages.ts';
import { CANTONS, HOW_MANY, inWords, listOf, NEXT_CANTONS } from '../src/cantons.ts';
import {
  BASE_URL,
  CHATGPT_DOWNLOAD_URL,
  CHATGPT_FEEDBACK,
  CHATGPT_INSTALL,
  CHATGPT_RELEASE_FILE_URL,
  copy,
  DOWNLOAD_URL,
  downloadPath,
  ISSUE_URL,
  type Lang,
  LANGS,
  RELEASE_FILE_URL,
  SOURCE_URL,
  startPath,
} from '../src/content.ts';
import { FILM_SECONDS, filmCss, SCENES, screenPath, SCREENS_DIR, STEP_IDS } from '../src/film.ts';
import { FILM_COPY } from '../src/film-copy.ts';
import { ASK_EXAMPLE } from '../src/ask-example.ts';
import { CANTON_MAP } from '../src/posters.ts';
import { POSTERS_COPY } from '../src/posters-copy.ts';
import { GENEVA_IDS, geneva, genevaPath } from '../src/geneva.ts';
import {
  type Citation,
  cite,
  COMMUNES,
  DEADLINE_IDS,
  DEADLINES,
  DEDUCTION_IDS,
  DEDUCTIONS,
  type Line,
  PILLAR3A,
  TAX_YEAR,
} from '../src/geneva-data.ts';
import { GUIDE_IDS, GUIDE_SOURCES, guidePath, guides, guidesPath } from '../src/guides.ts';
import { llms } from '../src/llms.ts';
import { builtPages, PAGES, robots, sitemap } from '../src/pages.ts';
import { privacy, privacyPath } from '../src/privacy.ts';
import {
  render,
  renderCanton,
  renderCantons,
  renderDownload,
  renderGeneva,
  renderGenevaPage,
  renderGuide,
  renderGuides,
  renderPrivacy,
  renderStart,
} from '../src/render.ts';
import { plain } from '../src/seo.ts';
import { renderThreeA } from '../src/render-three-a.ts';
import { AMOUNTS, appLang, DEMO, DEMO_SHORT, demoPath, TURN_STEPS } from '../src/demo.ts';
import { tj } from '../../ui/src/dashboard/i18n-journey.ts';
import { CALENDAR, calendar, calendarPath } from '../src/calendar.ts';
import {
  COMMUNES_SHORT,
  PLACES_COPY,
  communesPath,
  PLACE_LINKS,
  startsIn,
} from '../src/communes.ts';
import { drawn, heavyGeist, lay, picture } from '../share/pictures.ts';
import { SHARE, SHARE_PAGES, sharePath } from '../src/share.ts';
import { COUPLE_LINKS, MARRIED, MARRIED_SHORT, marriedPath } from '../src/married.ts';
import { demoAppHtml, renderDemo } from '../src/render-demo.ts';
import { ASK, ASK_LINKS, ASK_SHORT, askPath } from '../src/ask.ts';
import { renderAsk } from '../src/render-ask.ts';
import { renderCommunes } from '../src/render-communes.ts';
import { PAYOUT_COPY, PAYOUT_LINKS, PAYOUT_SHORT, payoutPath } from '../src/payout.ts';
import { renderPayout } from '../src/render-payout.ts';
import { renderMarried } from '../src/render-married.ts';
import { LIMITS, LINKS, THREE_A, THREE_A_SHORT, threeAPath } from '../src/three-a.ts';

const here = path.dirname(fileURLToPath(import.meta.url));
const DASHES = new RegExp('[\\u2013\\u2014]');

/** The copy with every string replaced by its type, so languages can be compared by structure. */
const shape = (v: unknown): unknown =>
  Array.isArray(v)
    ? v.map(shape)
    : v && typeof v === 'object'
      ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, shape(x)]))
      : typeof v;

const strings = (v: unknown): string[] =>
  typeof v === 'string'
    ? [v]
    : Array.isArray(v)
      ? v.flatMap(strings)
      : v && typeof v === 'object'
        ? Object.values(v).flatMap(strings)
        : [];

/** The visit counter, on every page, the tutorial's player, on the home page, and the sums of the
 * pillar 3a page, of the couples page, of the communes page, of the payout page and of the page for
 * people taxed at source, each on its page, and the demo's conversation, on its page: nothing else
 * may run. JSON-LD data blocks are scripts by name only,
 * browsers never run them. */
const COUNTER = '<script defer src="/_vercel/insights/script.js"></script>';
const PLAYER = /<script type="module" src="\/film\.js(?:\?v=\w+)?"><\/script>/;
const SUMS = /<script type="module" src="\/3a\.js(?:\?v=\w+)?"><\/script>/;
const COUPLES = /<script type="module" src="\/married\.js(?:\?v=\w+)?"><\/script>/;
const BEANS = /<script type="module" src="\/communes\.js(?:\?v=\w+)?"><\/script>/;
const PAID = /<script type="module" src="\/payout\.js(?:\?v=\w+)?"><\/script>/;
const ASKED = /<script type="module" src="\/source-tax\.js(?:\?v=\w+)?"><\/script>/;
const TALK = /<script type="module" src="\/demo\.js(?:\?v=\w+)?"><\/script>/;
const RUNNABLE_SCRIPT =
  /<script(?![^>]*\btype="application\/ld\+json")(?! defer src="\/_vercel\/insights\/script\.js"><\/script>)(?! type="module" src="\/(?:film|3a|married|communes|payout|source-tax|demo)\.js(?:\?v=\w+)?"><\/script>)/i;

/** The JSON-LD blocks of a page, parsed. */
const structured = (html: string) =>
  [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)].map(
    (m) => JSON.parse(m[1]!) as Record<string, unknown>,
  );

// Anything the browser would fetch from another server: scripts, styles, fonts, images, frames.
// Canonical and hreflang links name the site's own pages by their full address; nothing loads them.
const REMOTE_LOAD = [
  /<(?:script|img|iframe|source|video|audio)\b[^>]*\bsrc\s*=\s*["']?(?:https?:)?\/\//i,
  /<link\b(?![^>]*\brel="(?:canonical|alternate)")[^>]*\bhref\s*=\s*["']?(?:https?:)?\/\//i,
  /url\(\s*["']?(?:https?:)?\/\//i,
  /@import/i,
];

describe('landing page', () => {
  it('has the same structure in every language as in French', () => {
    for (const { lang } of LANGS) expect(shape(copy[lang]), lang).toEqual(shape(copy.fr));
  });

  it('copy has no en or em dashes (CLAUDE.md copy rule)', () => {
    for (const { lang } of LANGS) {
      for (const s of strings(copy[lang])) expect(s, `${lang}: ${s}`).not.toMatch(DASHES);
    }
  });

  it('renders each language with links to the others, and loads nothing from elsewhere', () => {
    for (const { lang } of LANGS) {
      const html = render(lang);
      expect(html).toContain(`<html lang="${lang}">`);
      for (const other of LANGS)
        expect(html).toContain(`hreflang="${other.lang}" href="${BASE_URL}${other.path}"`);
      expect(html).not.toMatch(RUNNABLE_SCRIPT);
      for (const re of REMOTE_LOAD) expect(html, `${lang} ${String(re)}`).not.toMatch(re);
    }
  });

  it('renders each Get started page with its download button and no script', () => {
    for (const { lang, path: p } of LANGS) {
      const html = renderStart(lang);
      expect(html).toContain(`<html lang="${lang}">`);
      // One click downloads the file: the button opens this language's download page, which
      // starts the download itself. Nobody is sent to GitHub's releases page to find the file.
      expect(html.split(`href="${downloadPath(p)}"`).length - 1, lang).toBe(2);
      expect(html, lang).not.toContain('/releases');
      expect(copy[lang].start.steps[0]![1], lang).toContain('taxpresso.mcpb');
      // The home page's cup flies to the same drawing here (styles.css, page transitions).
      expect(html).toContain('class="p-cup"');
      // Six posters, each with its number and its drawing, and little to read on each.
      expect(html.match(/<li class="g-step /g), lang).toHaveLength(6);
      for (const [, text] of copy[lang].start.steps)
        expect(text.split(/\s+/).length, `${lang}: ${text}`).toBeLessThanOrEqual(35);
      expect(html).not.toMatch(RUNNABLE_SCRIPT);
      for (const re of REMOTE_LOAD) expect(html, `${lang} ${String(re)}`).not.toMatch(re);
    }
  });

  it('offers two platforms worded alike: Claude to download, and ChatGPT, on a Mac, with its own steps', () => {
    expect(CHATGPT_DOWNLOAD_URL).toBe('/download/taxpresso-chatgpt.zip');
    expect(CHATGPT_FEEDBACK).toBe(
      `${SOURCE_URL}/issues/new?template=idea.yml&title=Taxpresso+for+ChatGPT`,
    );
    // The two lines people paste: the tool inside the ChatGPT app, the unzipped folder, and the
    // names the build gives the marketplace and the plugin (docs/spikes/S6.md).
    expect(CHATGPT_INSTALL).toEqual([
      '/Applications/ChatGPT.app/Contents/Resources/codex-cli/bin/codex plugin marketplace add ~/Downloads/taxpresso-chatgpt',
      '/Applications/ChatGPT.app/Contents/Resources/codex-cli/bin/codex plugin add taxpresso@taxpresso',
    ]);
    const amp = (url: string) => url.replace(/&/g, '&amp;');
    for (const { lang, path: p } of LANGS) {
      const html = renderStart(lang);
      const s = copy[lang].start;
      const c = s.chatgpt;
      // Two buttons of one shape, side by side: the download, and ChatGPT with its tag.
      const pair = /<div class="dl-pair">(.*?)<\/div>/s.exec(html)?.[1] ?? '';
      expect(pair.match(/class="plat /g), lang).toHaveLength(2);
      expect(pair, lang).toContain(`<a class="plat plat-go" href="${downloadPath(p)}">`);
      expect(pair, lang).toContain(
        `<span class="plat-small">${s.downloadFor}</span><span class="plat-name">Claude</span>`,
      );
      // ChatGPT reads the same, "Download for ChatGPT", with a mark that says it needs a Mac. It is
      // a button that opens its steps, with no script: the download is the second of them.
      expect(pair, lang).toContain(
        '<button class="plat plat-go" type="button" id="chatgpt" popovertarget="chatgpt-ask">',
      );
      expect(pair, lang).toContain(
        `<span class="plat-small">${s.downloadFor}</span><span class="plat-name">ChatGPT<span class="plat-tag">${c.tag}</span></span>`,
      );
      expect(c.tag, lang).toBe('Mac');
      const pop = /<div class="pop" id="chatgpt-ask" popover[^>]*>(.*?)<\/div>\n<\/div>/s.exec(
        html,
      )?.[1];
      expect(pop, lang).toBeDefined();
      expect(html, lang).toContain(
        '<div class="pop" id="chatgpt-ask" popover role="dialog" aria-labelledby="chatgpt-ask-title">',
      );
      expect(pop, lang).toContain(`<h2 id="chatgpt-ask-title">${c.title}</h2>`);
      // Four steps: the app, the download, the two lines, a new chat with the first sentence.
      expect(c.steps, lang).toHaveLength(4);
      expect(pop?.match(/<li>/g), lang).toHaveLength(4);
      expect(pop, lang).toContain(
        `<a class="btn btn-primary" href="${CHATGPT_DOWNLOAD_URL}">${s.downloadFor} ChatGPT</a>`,
      );
      expect(pop, lang).toContain(
        `<pre class="pop-code"><code>${CHATGPT_INSTALL.join('\n')}</code></pre>`,
      );
      expect(pop, lang).toContain(`<q>${s.prompt}</q>`);
      // It says where it runs and that it is not a double click: a Mac, Terminal.
      expect(strings(c).join(' '), lang).toMatch(/Mac/);
      expect(strings(c).join(' '), lang).toMatch(/Terminal/);
      expect(strings(c).join(' '), lang).toContain('taxpresso-chatgpt');
      expect(pop, lang).toContain(
        `<a href="${amp(CHATGPT_FEEDBACK)}" target="_blank" rel="noopener">${c.feedback}</a>`,
      );
      expect(pop, lang).toContain(
        `<button class="pop-close" type="button" popovertarget="chatgpt-ask" popovertargetaction="hide" aria-label="${c.close}">`,
      );
      // No page says any more that ChatGPT is not available.
      expect(render(lang), lang).not.toMatch(
        /isn’t available yet|pas encore disponible|noch nicht verfügbar|non è ancora disponibile|aún no está disponible|ainda não está disponível/,
      );
      // The home page's answer about ChatGPT leads to the button.
      expect(render(lang), lang).toContain(`<a href="${startPath(p)}#chatgpt">`);
      expect(html).not.toMatch(RUNNABLE_SCRIPT);
    }
  });

  it('sends the ChatGPT download to the latest release file, as for Claude', async () => {
    expect(CHATGPT_RELEASE_FILE_URL).toBe(
      `${SOURCE_URL}/releases/latest/download/taxpresso-chatgpt.zip`,
    );
    // The address itself, api/download.mjs, has its own tests (download-api.test.ts).
    // The build writes the zip under that one name, its folder and the names the two lines use.
    const build = await readFile(
      path.join(here, '..', '..', 'extension', 'scripts', 'build-chatgpt-plugin.mjs'),
      'utf8',
    );
    expect(build).toContain("'taxpresso-chatgpt'");
    expect(build).toContain('`${top}.zip`');
    expect(build).toContain("const NAME = 'taxpresso';");
    expect(build).toContain("name: testVault ? 'taxpresso-local' : NAME,");
  });

  it('starts the download from the page after the button, and shows what is left to do', () => {
    expect(DOWNLOAD_URL).toBe('/download/taxpresso.mcpb');
    for (const { lang, path: p } of LANGS) {
      const html = renderDownload(lang);
      const s = copy[lang].start;
      expect(html).toContain(`<html lang="${lang}">`);
      // No script: the page itself asks the browser for the file, a second after it shows.
      expect(html).toContain(`<meta http-equiv="refresh" content="1; url=${DOWNLOAD_URL}">`);
      expect(html).toContain(`<a href="${DOWNLOAD_URL}">${s.after.retryLink}</a>`);
      // Opening the page downloads a file, so search engines never send anyone here.
      expect(html).toContain('<meta name="robots" content="noindex">');
      expect(html).toContain(`<h1>${s.after.title}</h1>`);
      // What is left: install, keep the folder, say hello, as on the Get started page, numbered
      // from 1, with the Install button's picture and the sentence to write.
      const items = [...html.matchAll(/<span class="g-n" aria-hidden="true">(\d)<\/span>/g)];
      expect(
        items.map((m) => m[1]),
        lang,
      ).toEqual(['1', '2', '3']);
      for (const [title] of s.steps.slice(1, 4))
        expect(html, `${lang}: ${title}`).toContain(`<h3>${title.replace(/&/g, '&amp;')}</h3>`);
      expect(html).not.toContain(`<h3>${s.steps[0]![0]}</h3>`);
      expect(html).toContain('<div class="g-window" aria-hidden="true">');
      expect(html).toContain(`<figure class="g-prompt">`);
      expect(html).toContain('href="https://claude.com/download"');
      // Changing the language must not download the file again: the menu goes to Get started.
      for (const other of LANGS.filter((l) => l.lang !== lang))
        expect(html, `${lang} -> ${other.lang}`).not.toContain(
          `<a href="${downloadPath(other.path)}"`,
        );
      expect(html).toContain(`<a href="${startPath(p)}">`);
      expect(html).not.toMatch(RUNNABLE_SCRIPT);
      for (const re of REMOTE_LOAD) expect(html, `${lang} ${String(re)}`).not.toMatch(re);
    }
  });

  it('sends the download address to the latest release file, whatever its version', async () => {
    expect(RELEASE_FILE_URL).toBe(`${SOURCE_URL}/releases/latest/download/taxpresso.mcpb`);
    // The address itself, api/download.mjs, has its own tests (download-api.test.ts).
    // The packing script writes the file under that one name, beside the versioned one.
    const pack = await readFile(
      path.join(here, '..', '..', 'extension', 'scripts', 'pack.mjs'),
      'utf8',
    );
    expect(pack).toContain("'taxpresso.mcpb'");
    // Structured data names the same file, by its full address.
    const app = structured(render('en'))[0] as { downloadUrl: string };
    expect(app.downloadUrl).toBe(`${BASE_URL}${DOWNLOAD_URL}`);
  });

  it('keeps the tagline as plain text in the heading, beside the cup that plays once', () => {
    for (const { lang } of LANGS) {
      const html = render(lang);
      const h1 = /<h1>(.*?)<\/h1>/s.exec(html)?.[1] ?? '';
      expect(h1.replace(/&amp;/g, '&'), lang).toBe(copy[lang].tagline);
      expect(html.split('class="p-cup"').length - 1, lang).toBe(1);
      // Only the hero cup plays: the logo in the bar stays still on the home page.
      expect(html, lang).not.toContain('tp-play');
    }
  });

  it('says each poster in a few words, the same ones in every language', () => {
    for (const { lang } of LANGS) {
      const html = render(lang);
      const t = POSTERS_COPY[lang];
      expect(shape(t), lang).toEqual(shape(POSTERS_COPY.en));
      for (const s of strings(t)) {
        expect(s, `${lang}: ${s}`).not.toMatch(DASHES);
        // A poster, not a page: one short title, or two lines.
        expect(s.split(/\s+/).length, `${lang}: ${s}`).toBeLessThanOrEqual(36);
      }
      // Who gets the tips: linked by its name, next to the menu.
      expect(html, lang).toContain(
        '<a href="https://www.preciousplasticbugoma.com/" rel="noopener">Precious Plastic Bugoma</a>',
      );
    }
  });

  it('draws every canton as a cup: full and linked to its figures where it works, empty with the vote elsewhere', () => {
    expect(Object.keys(CANTON_MAP)).toHaveLength(26);
    for (const { lang, path: p } of LANGS) {
      const html = render(lang);
      const cup = (code: string) =>
        new RegExp(`<li class="p-at-${code.toLowerCase()}">(.*?)</li>`, 's').exec(html)?.[1] ?? '';
      for (const code of Object.keys(CANTON_MAP)) {
        const canton = CANTONS.find((c) => c.code === code);
        const page = CANTON_PAGES.find((c) => c.canton.code === code);
        expect(cup(code).includes('p-canton-none'), `${lang} ${code}`).toBe(!canton);
        if (page) expect(cup(code), code).toContain(`href="${cantonPath(p, page.slug)}"`);
        if (!canton) expect(cup(code), code).toContain(ISSUE_URL.canton);
      }
    }
  });

  it('shows the tutorial on the home page: seven steps, in words, with buttons and the sentence to say', () => {
    for (const { lang } of LANGS) {
      const html = render(lang);
      const t = FILM_COPY[lang];
      expect(shape(t), lang).toEqual(shape(FILM_COPY.en));
      for (const s of strings(t)) expect(s, `${lang}: ${s}`).not.toMatch(DASHES);
      const film = html.slice(
        html.indexOf('<div class="film-wrap">'),
        html.indexOf('id="principles"'),
      );
      expect(film.match(/<button type="button" data-at="/g), lang).toHaveLength(STEP_IDS.length);
      // Someone who can't see it reads the steps, and what to tell Claude: the same words as on the
      // Get started page. The drawings are hidden from a screen reader.
      const read = /<ol class="sr-only">([\s\S]*?)<\/ol>/.exec(film)![1]!;
      expect(read.match(/<li>/g), lang).toHaveLength(STEP_IDS.length);
      expect(read, lang).toContain(copy[lang].start.prompt);
      expect(film, lang).toContain('<div class="f-stage" aria-hidden="true">');
      // It is typed on screen letter by letter.
      const typed = /<span class="f-typed[^>]*>(.*?)<\/span>/.exec(film)![1]!;
      expect(typed.replace(/<\/?i>/g, ''), lang).toBe(copy[lang].start.prompt);
      expect(html, lang).toMatch(PLAYER);
    }
  });

  it('plays the tutorial in under a minute, each scene on the timeline', () => {
    expect(FILM_SECONDS).toBeLessThanOrEqual(60);
    for (const [id] of SCENES)
      expect(filmCss()).toMatch(new RegExp(`\\.f-s-${id}\\{--at:[\\d.]+s\\}`));
  });

  it('has the tutorial\u2019s pictures of the dashboard, in every language it shows', () => {
    for (const { lang } of LANGS)
      for (const id of ['tax', 'less'] as const) {
        const src = screenPath(id, lang);
        expect(render(lang), lang).toContain(`src="${src}"`);
        const file = path.join(here, '..', '..', SCREENS_DIR, path.basename(src));
        expect(existsSync(file), file).toBe(true);
      }
  });

  it('styles load nothing from elsewhere', async () => {
    for (const file of ['styles.css', 'film.css', 'posters.css']) {
      const css = await readFile(path.join(here, '..', 'src', file), 'utf8');
      for (const re of REMOTE_LOAD) expect(css, file).not.toMatch(re);
    }
  });
});

describe('cantons', () => {
  /** The FAQ answer that links to the canton vote: "Which cantons work?". */
  const cantonsFaq = (lang: Lang) => {
    const items = copy[lang].faq.items.filter(([, a]) => a.includes(ISSUE_URL.canton));
    expect(items, lang).toHaveLength(1);
    return items[0]!;
  };

  it('are the cantons the extension supports, the most complete first', () => {
    expect(CANTONS.map((c) => c.code).sort()).toEqual([...SUPPORTED_CANTONS].sort());
    expect(CANTONS[0]!.status).toBe('complete');
    const codes = [...CANTONS, ...NEXT_CANTONS].map((c) => c.code);
    expect(new Set(codes).size).toBe(codes.length);
  });

  it('count the cantons from cantons.ts, never by hand', async () => {
    const langs = LANGS.map((l) => l.lang);
    expect(langs.map((l) => inWords(l, 12))).toEqual(
      langs.map(
        (l) =>
          ({ en: 'twelve', fr: 'douze', de: 'zwölf', it: 'dodici', es: 'doce', pt: 'doze' })[l],
      ),
    );
    for (const lang of langs) expect(HOW_MANY[lang]).toBe(inWords(lang, CANTONS.length));
    // The repository's front page too.
    const readme = await readFile(path.join(here, '..', '..', 'README.md'), 'utf8');
    expect(readme).toContain(`in ${HOW_MANY.en} cantons.`);
    // A number followed by "cantons" in a text of the site: the next canton would make it untrue.
    const numbers = langs.flatMap((l) => Array.from({ length: 24 }, (_, i) => inWords(l, i + 3)));
    const byHand = new RegExp(
      `(?<![\\p{L}])(?:${numbers.join('|')}|[12][0-9]) (?:\\p{L}+ )?(?:cantons|cantones|cantões|cantoni|Kantonen?)(?![\\p{L}])`,
      'iu',
    );
    const dir = path.join(here, '..', 'src');
    for (const file of (await readdir(dir)).filter((f) => f.endsWith('.ts'))) {
      const lines = (await readFile(path.join(dir, file), 'utf8')).split('\n');
      expect(
        lines.filter((line) => byHand.test(line)).map((line) => `${file}: ${line.trim()}`),
      ).toEqual([]);
    }
  });

  it('answer "Which cantons work?" with every canton of cantons.ts, in every language', () => {
    for (const { lang } of LANGS) {
      const [, answer] = cantonsFaq(lang);
      const html = render(lang);
      for (const c of [...CANTONS, ...NEXT_CANTONS]) {
        expect(answer, `${lang} ${c.code}`).toContain(c.name[lang]);
        expect(html, `${lang} ${c.code}`).toContain(c.name[lang]);
      }
      // The order of cantons.ts: complete, then previews, then next.
      const at = [...CANTONS, ...NEXT_CANTONS].map((c) => answer.indexOf(c.name[lang]));
      expect(at, lang).toEqual([...at].sort((a, b) => a - b));
    }
  });

  it('are listed the way each language writes a list', () => {
    const abc = ['A', 'B', 'C'];
    expect(listOf('en', abc)).toBe('A, B and C');
    expect(listOf('fr', abc)).toBe('A, B et C');
    expect(listOf('de', abc)).toBe('A, B und C');
    expect(listOf('it', abc)).toBe('A, B e C');
    expect(listOf('es', abc)).toBe('A, B y C');
    expect(listOf('pt', abc)).toBe('A, B e C');
    expect(listOf('es', ['Zug', 'Ibiza'])).toBe('Zug e Ibiza');
    expect(listOf('en', ['Geneva'])).toBe('Geneva');
    expect(listOf('en', [])).toBe('');
  });

  it('home and Get started copy leave Geneva’s filing words to the Geneva pages', () => {
    // Geneva's online service (e-démarches) and its final button (Transmettre) are Geneva's
    // only: the home and Get started pages speak of your canton's online declaration.
    for (const { lang } of LANGS)
      for (const s of strings(copy[lang]))
        expect(s, `${lang}: ${s}`).not.toMatch(/e-démarches|Transmettre/);
  });
});

describe('guides', () => {
  /** Every page the build writes, with its path, so links between pages can be checked. */
  const pages = builtPages().map((page) => ({ path: page.path, html: page.html() }));

  it('have the same structure in every language as in French', () => {
    for (const { lang } of LANGS) expect(shape(guides[lang]), lang).toEqual(shape(guides.fr));
  });

  it('copy has no en or em dashes (CLAUDE.md copy rule)', () => {
    for (const { lang } of LANGS) {
      for (const s of strings(guides[lang])) expect(s, `${lang}: ${s}`).not.toMatch(DASHES);
    }
  });

  it('label every official source in every language', () => {
    for (const { lang } of LANGS) {
      for (const id of GUIDE_IDS) {
        expect(guides[lang].guides[id].sources, `${lang} ${id}`).toHaveLength(
          GUIDE_SOURCES[id].length,
        );
      }
    }
  });

  it('link only to official pages from the sources library, with no parameters', async () => {
    // Each URL was opened and checked when it went into docs/sources/<canton>/manifest.json.
    const manifest = JSON.parse(
      await readFile(path.join(here, '..', '..', 'docs', 'sources', 'manifest.json'), 'utf8'),
    ) as { entries: { url: string }[] };
    const official = new Set(manifest.entries.map((e) => e.url));
    const outbound = [
      ...Object.values(GUIDE_SOURCES).flat(),
      ...strings(guides).flatMap((s) =>
        [...s.matchAll(/\]\((https:[^)\s]+)\)/g)].map((m) => m[1]!),
      ),
    ];
    expect(outbound.length).toBeGreaterThan(GUIDE_IDS.length);
    for (const url of outbound) {
      if (url === SOURCE_URL) continue; // the project's own code, in the privacy guide
      expect(url, url).not.toMatch(/[?]/);
      expect(official, url).toContain(url.replace(/#page=\d+$/, ''));
    }
  });

  it('render every guide in every language, with links to the others, and load nothing from elsewhere', () => {
    for (const { lang, path: p } of LANGS) {
      for (const html of [renderGuides(lang), ...GUIDE_IDS.map((id) => renderGuide(lang, id))]) {
        expect(html).toContain(`<html lang="${lang}">`);
        expect(html).not.toMatch(RUNNABLE_SCRIPT);
        for (const re of REMOTE_LOAD) expect(html, `${lang} ${String(re)}`).not.toMatch(re);
      }
      for (const id of GUIDE_IDS) {
        const html = renderGuide(lang, id);
        for (const other of LANGS)
          expect(html).toContain(
            `hreflang="${other.lang}" href="${BASE_URL}${guidePath(other.path, id)}"`,
          );
        // Official pages open in a new tab, so the guide stays open.
        for (const url of GUIDE_SOURCES[id])
          expect(html).toContain(`href="${url}" target="_blank" rel="noopener"`);
        expect(html).toContain(`href="${guidesPath(p)}"`);
      }
    }
  });

  it('every link on the site leads to a page the build writes', () => {
    const built = new Set(pages.map((page) => page.path));
    const assets = /^\/(styles\.css|favicon\.svg|fonts\/)/;
    for (const page of pages) {
      for (const [, href] of page.html.matchAll(/href="(\/[^"]*)"/g)) {
        if (assets.test(href!)) continue;
        // The files themselves: api/download.mjs sends them to the latest release (download-api.test.ts).
        if (href === DOWNLOAD_URL || href === CHATGPT_DOWNLOAD_URL) continue;
        // The calendar files (build.ts; their own test below).
        if (LANGS.some((l) => calendarPath(l.path) === href)) continue;
        expect(built, `${page.path} links to ${href}`).toContain(href!.replace(/#.*$/, ''));
      }
    }
  });

  it('are linked sparingly: the footer and one line under the questions, and the Get started page', () => {
    for (const { lang, path: p } of LANGS) {
      const link = `href="${guidesPath(p)}"`;
      expect(render(lang).split(link).length - 1, lang).toBe(2);
      expect(renderStart(lang).split(link).length - 1, lang).toBe(2);
    }
  });
});

describe('privacy policy', () => {
  it('has the same structure in every language as in French, with no en or em dashes', () => {
    for (const { lang } of LANGS) {
      expect(shape(privacy[lang]), lang).toEqual(shape(privacy.fr));
      for (const s of strings(privacy[lang])) expect(s, `${lang}: ${s}`).not.toMatch(DASHES);
      // Every page counts visits (COUNTER): the policy says with what.
      expect(strings(privacy[lang]).join(' '), lang).toContain('Vercel Web Analytics');
    }
  });

  it('renders in every language with its date and the contact address, and is in every footer', () => {
    for (const { lang, path: p } of LANGS) {
      const html = renderPrivacy(lang);
      expect(html).toContain(`<html lang="${lang}">`);
      expect(html).toContain(`<link rel="canonical" href="${BASE_URL}${privacyPath(p)}">`);
      expect(html).toContain('href="mailto:hello@taxpresso.ch"');
      expect(html).toMatch(/<p class="updated">[^<{]*2026<\/p>/);
      expect(html).not.toMatch(RUNNABLE_SCRIPT);
      for (const re of REMOTE_LOAD) expect(html, `${lang} ${String(re)}`).not.toMatch(re);
      for (const page of [render(lang), renderStart(lang), renderGuides(lang), html])
        expect(page).toContain(`<a href="${privacyPath(p)}">${privacy[lang].link}</a>`);
    }
  });
});

describe('Geneva reference pages', () => {
  const lines: { what: string; line: Line }[] = [
    ...DEDUCTION_IDS.flatMap((id) => DEDUCTIONS[id].map((line) => ({ what: id, line }))),
    ...DEADLINE_IDS.map((id) => ({ what: id, line: DEADLINES[id] })),
    { what: 'catch-up', line: PILLAR3A.catchUp },
  ];
  const pagesOf = (lang: Lang) => [
    renderGeneva(lang),
    ...GENEVA_IDS.map((id) => renderGenevaPage(lang, id)),
  ];
  const main = (html: string) => /<main[\s\S]*<\/main>/.exec(html)![0];

  it('have the same structure in every language as in French, with no en or em dashes', () => {
    for (const { lang } of LANGS) {
      expect(shape(geneva[lang]), lang).toEqual(shape(geneva.fr));
      for (const s of strings(geneva[lang])) expect(s, `${lang}: ${s}`).not.toMatch(DASHES);
    }
  });

  it('type no number in the copy: every figure is a {placeholder} filled from the rules engine', () => {
    // Digits that are part of a name, not a figure: pillar 3a, the 2nd pillar.
    const NAMES =
      /\b3a\b|3e pilier A|2e pilier|2nd pillar|2\. Säule|2° pilastro|2\.º pilar|piliers 2 et 3a|\{\w+\}/g;
    for (const { lang } of LANGS)
      for (const s of strings(geneva[lang]))
        expect(s.replace(NAMES, ''), `${lang}: ${s}`).not.toMatch(/\d/);
  });

  it('show every commune with the centimes the rules engine holds, and its source', () => {
    for (const { lang } of LANGS) {
      const html = renderGenevaPage(lang, 'communes');
      const rows = [
        ...html.matchAll(/<tr><th scope="row">([^<]+)<\/th><td[^>]*>(.*?)<\/td><\/tr>/g),
      ];
      expect(rows.map((r) => r[1])).toEqual(COMMUNES_2026.map((c) => c.name));
      for (const [i, c] of COMMUNES_2026.entries()) {
        const shown = rows[i]![2]!.replace(/<[^>]+>/g, '').replace(',', '.');
        expect(Math.round(Number(shown) * 100), `${lang} ${c.name}`).toBe(
          COMMUNE_CENTIMES_2026.value[c.slug],
        );
      }
      expect(html).toContain('href="https://silgeneve.ch/legis/data/rsg_D3_05p30.htm"');
    }
  });

  it('cite only documents from the sources library, linked at their page', async () => {
    const manifest = JSON.parse(
      await readFile(path.join(here, '..', '..', 'docs', 'sources', 'manifest.json'), 'utf8'),
    ) as { entries: { id: string; url: string; format: string }[] };
    const official = new Set(manifest.entries.map((e) => e.url));
    for (const { lang } of LANGS) {
      for (const html of pagesOf(lang)) {
        for (const [, href] of main(html).matchAll(/href="(https:[^"]+)"/g)) {
          expect(href, href).not.toMatch(/[?]/);
          expect(official, href).toContain(href!.replace(/#page=\d+$/, ''));
        }
      }
    }
    for (const { line } of lines)
      for (const c of line.sources) {
        const entry = manifest.entries.find((e) => e.id === c.id)!;
        const page = /\bp\. (\d+)/.exec(c.at)?.[1];
        expect(c.href).toBe(
          entry.format === 'pdf' && page ? `${entry.url}#page=${page}` : entry.url,
        );
      }
    expect(() => cite('ge-2099-not-a-document p. 1')).toThrow(/not in docs\/sources/);
  });

  it('give each figure the tax year of the document it comes from', () => {
    const yearOf = (sources: Citation[]) => sources[0]!.taxYear;
    for (const { what, line } of lines.filter(({ line }) =>
      Object.values(line.figures).some((f) => 'chf' in f || 'pct' in f),
    ))
      if (yearOf(line.sources) !== null) expect(line.year, what).toBe(yearOf(line.sources));
    for (const row of PILLAR3A.rows) expect(row.year).toBe(yearOf(row.sources));
    expect(COMMUNES.year).toBe(yearOf(COMMUNES.sources));
  });

  it('say the tax year, ask you to check the official source and offer Taxpresso, on every page', () => {
    for (const { lang, path: p } of LANGS) {
      for (const html of pagesOf(lang)) {
        expect(html).toContain(
          `<p class="ref-year">${geneva[lang].year.replace('{year}', String(TAX_YEAR))}</p>`,
        );
        expect(html).toContain(geneva[lang].check);
        expect(html).toContain(`<a class="p-btn" href="${startPath(p)}">`);
        expect(html, lang).not.toMatch(/\{\w+\}/);
        expect(html).not.toMatch(RUNNABLE_SCRIPT);
        for (const re of REMOTE_LOAD) expect(html, `${lang} ${String(re)}`).not.toMatch(re);
      }
    }
  });

  it('are linked from the index of the canton pages, which every footer links to, and from the guides', () => {
    for (const { lang, path: p } of LANGS) {
      const footer = `<a href="${cantonsPath(p)}">${cantonPages[lang].index.link}</a>`;
      for (const html of [render(lang), renderStart(lang), renderPrivacy(lang), ...pagesOf(lang)])
        expect(html).toContain(footer);
      expect(renderCantons(lang)).toContain(`<a class="guide-card" href="${genevaPath(p)}">`);
      expect(renderGuides(lang)).toContain(`href="${genevaPath(p)}"`);
    }
  });
});

describe('canton reference pages', () => {
  const root = path.join(here, '..', '..');
  const hasPackage = (code: string) =>
    existsSync(path.join(root, 'packages', `rules-${code.toLowerCase()}`, 'src'));
  const others = CANTONS.filter((c) => c.code !== 'GE');
  const main = (html: string) => /<main[\s\S]*<\/main>/.exec(html)![0];

  /** Every canton with a figures module, also those not in CANTONS yet, as its page would be. */
  const all = async (): Promise<CantonPage[]> =>
    (
      await Promise.all(
        Object.keys(FIGURE_MODULES).map(async (code) => {
          const figures = await loadFigures(code);
          const listed = CANTONS.find((c) => c.code === code);
          const next = NEXT_CANTONS.find((c) => c.code === code)!;
          const canton = listed ?? { ...next, status: 'preview' as const };
          return figures ? { canton, slug: cantonSlug(canton), figures } : undefined;
        }),
      )
    ).filter((p): p is CantonPage => p !== undefined);

  /** Every string a page is written with: the copy and the canton's own terms. */
  const words = (pages: CantonPage[]) => [
    ...strings(cantonPages),
    ...pages.flatMap(({ figures: f }) => [
      f.term,
      f.base,
      f.tax,
      ...(f.canton ? [f.canton.term] : []),
      ...f.communes.columns.flatMap((c) => ('term' in c.label ? [c.label.term] : [])),
      ...f.deductions.flatMap((d) => (d.term ? [d.term] : [])),
    ]),
  ];

  it('exist for every canton of cantons.ts but Geneva, in every language', () => {
    const built = new Set(builtPages().map((page) => page.path));
    for (const c of others) {
      expect(Object.keys(FIGURE_MODULES), `${c.code} has no module in figures/`).toContain(c.code);
      if (!hasPackage(c.code)) continue; // its rules package isn't in this checkout yet
      const page = CANTON_PAGES.find((p) => p.canton.code === c.code);
      expect(page, c.code).toBeDefined();
      for (const { path: p } of LANGS) expect(built, c.code).toContain(cantonPath(p, page!.slug));
    }
    expect(CANTON_PAGES.map((p) => p.canton.code)).toEqual(
      others.filter((c) => hasPackage(c.code)).map((c) => c.code),
    );
  });

  it('have a figures module for every canton with a rules package, which loads', async () => {
    const pages = await all();
    for (const code of Object.keys(FIGURE_MODULES))
      if (hasPackage(code))
        expect(
          pages.map((p) => p.canton.code),
          code,
        ).toContain(code);
    expect(await loadFigures('XX')).toBeUndefined();
  });

  it('have the same structure in every language as in French, with no en or em dashes', async () => {
    for (const { lang } of LANGS)
      expect(shape(cantonPages[lang]), lang).toEqual(shape(cantonPages.fr));
    for (const s of words(await all())) expect(s, s).not.toMatch(DASHES);
  });

  it('type no number: every figure is a {placeholder} filled from the rules packages', async () => {
    // Digits that are part of a name, not a figure: pillar 3a, the 3rd pillar a as cantons write it.
    const NAMES = /\b3a\b|3e pilier [Aa]\b|3\. Säule( a)?|Säule 3a|pilastro 3a|pilar 3a|\{\w+\}/g;
    for (const s of words(await all())) expect(s.replace(NAMES, ''), s).not.toMatch(/\d/);
  });

  it('cite only documents from the sources library, linked at their page', async () => {
    const manifest = JSON.parse(
      await readFile(path.join(root, 'docs', 'sources', 'manifest.json'), 'utf8'),
    ) as { entries: { id: string; url: string; format: string }[] };
    const byId = new Map(manifest.entries.map((e) => [e.id, e]));
    const official = new Set(manifest.entries.map((e) => e.url));
    const check = (c: Citation) => {
      const entry = byId.get(c.id);
      expect(entry, c.id).toBeDefined();
      const page = /\bp\. (\d+)/.exec(c.at)?.[1];
      expect(c.href, c.id).toBe(
        entry!.format === 'pdf' && page ? `${entry!.url}#page=${page}` : entry!.url,
      );
    };
    const pages = await all();
    for (const { figures: f } of pages) {
      f.communes.sources.forEach((s) => s.sources.forEach(check));
      f.canton?.rates.forEach((r) => r.sources.forEach(check));
      f.wide.forEach((w) => w.sources.forEach(check));
      for (const d of f.deductions)
        for (const l of [...d.cantonal, ...d.federal]) {
          expect(l.sources.length, `${f.code} ${d.id}`).toBeGreaterThan(0);
          l.sources.forEach(check);
        }
    }
    for (const { lang } of LANGS)
      for (const page of pages)
        for (const [, href] of main(renderCanton(lang, page)).matchAll(/href="(https:[^"]+)"/g))
          expect(official, href).toContain(href!.replace(/&amp;/g, '&').replace(/#page=\d+$/, ''));
  });

  it('give each year’s rates the tax year of the documents they come from', async () => {
    // A year shown is the year of the module it is read from: a table of the sources library that
    // is for a tax year says which. (A deduction can rightly cite an earlier year's law that still
    // governs, so only the rates are checked.)
    const ofYear = (year: number, sources: Citation[], what: string) => {
      const years = sources.map((c) => c.taxYear).filter((y): y is number => y !== null);
      if (years.length) expect(years, what).toContain(year);
    };
    for (const { figures: f } of await all()) {
      for (const s of f.communes.sources) ofYear(s.year, s.sources, `${f.code} communes ${s.year}`);
      for (const r of f.canton?.rates ?? [])
        ofYear(r.year, r.sources, `${f.code} canton ${r.year}`);
      for (const w of f.wide) ofYear(w.year, w.sources, `${f.code} ${w.church} ${w.year}`);
    }
  });

  it('show every commune of both years with its multiplier from the rules package', async () => {
    const zh = (await all()).find((p) => p.canton.code === 'ZH')!;
    const { COMMUNES_2026: ZH_2026 } = await import('../../packages/rules-zh/src/2026/communes.ts');
    const { COMMUNES_2025: ZH_2025 } = await import('../../packages/rules-zh/src/2025/communes.ts');
    const html = renderCanton('en', zh);
    const rows = [
      ...html.matchAll(/<tr><th scope="row">([^<]+)<\/th>((?:<td[^>]*>.*?<\/td>)+)<\/tr>/g),
    ].map((m) => ({
      name: m[1]!,
      cells: [...m[2]!.matchAll(/<td[^>]*>(.*?)<\/td>/g)].map((c) => c[1]!.replace(/<[^>]+>/g, '')),
    }));
    expect(rows).toHaveLength(new Set([...ZH_2026.value, ...ZH_2025.value].map((c) => c.bfs)).size);
    for (const c of ZH_2026.value) {
      const row = rows.find((r) => r.name === c.name)!;
      expect(row, c.name).toBeDefined();
      expect(row.cells[0], c.name).toBe([...new Set(c.rates)].map((r) => `${r}%`).join(' / '));
    }
    for (const page of await all()) {
      const table = renderCanton('de', page);
      const count = (table.match(/<tr><th scope="row">/g) ?? []).length;
      expect(count, page.canton.code).toBe(page.figures.communes.rows.length);
      expect(count, page.canton.code).toBeGreaterThan(2);
      // Every row has a value in at least one column.
      for (const r of page.figures.communes.rows)
        expect(
          r.cells.some((cell) => cell.length > 0),
          `${page.canton.code} ${r.name}`,
        ).toBe(true);
    }
  });

  it('say the tax year, ask you to check the official source, say a preview is one and offer Taxpresso', async () => {
    for (const { lang, path: p } of LANGS) {
      for (const page of await all()) {
        const html = renderCanton(lang, page);
        expect(html).toContain(
          `<p class="ref-year">${geneva[lang].year.replace('{year}', String(TAX_YEAR))}</p>`,
        );
        expect(html).toContain(geneva[lang].check);
        expect(html).toContain(`<a class="p-btn" href="${startPath(p)}">`);
        expect(html.includes('<p class="ref-note">'), `${lang} ${page.canton.code}`).toBe(
          page.canton.status === 'preview',
        );
        expect(/<h1>(.*?)<\/h1>/.exec(html)?.[1], lang).toContain(page.canton.name[lang]);
        expect(html, lang).not.toMatch(/\{\w+\}/);
        expect(html).not.toMatch(RUNNABLE_SCRIPT);
        for (const re of REMOTE_LOAD) expect(html, `${lang} ${String(re)}`).not.toMatch(re);
      }
    }
  });

  it('are listed on an index linked from every footer, which links to each of them and to Geneva', () => {
    for (const { lang, path: p } of LANGS) {
      const index = renderCantons(lang);
      for (const page of CANTON_PAGES)
        expect(index).toContain(`<a class="guide-card" href="${cantonPath(p, page.slug)}">`);
      const footer = `<a href="${cantonsPath(p)}">${cantonPages[lang].index.link}</a>`;
      for (const page of builtPages().filter((b) => b.lang === lang))
        expect(page.html(), page.path).toContain(footer);
    }
  });
});

describe('search', () => {
  const pages = builtPages().map((page) => ({ ...page, html: page.html() }));

  it('groups Swiss amounts with the same sign on every page', () => {
    // Node's own Swiss formats give a straight apostrophe or a curly one, depending on its version.
    const straight = pages.flatMap(({ path, html }) =>
      [...html.matchAll(/\d(?:'|&#39;|&#x27;)\d{3}/g)].map(([m]) => `${path}: ${m}`),
    );
    expect(straight).toEqual([]);
  });
  const linkHref = (html: string, attrs: string) =>
    new RegExp(`<link ${attrs} href="([^"]+)">`).exec(html)?.[1];
  const meta = (html: string, attr: string) =>
    new RegExp(`<meta ${attr} content="([^"]*)">`).exec(html)?.[1];

  it('gives every page a canonical link to itself, a description and Open Graph tags', () => {
    for (const { lang, path: p, html } of pages) {
      const url = `${BASE_URL}${p}`;
      expect(linkHref(html, 'rel="canonical"'), p).toBe(url);
      expect(meta(html, 'property="og:url"'), p).toBe(url);
      expect(meta(html, 'name="description"')?.length ?? 0, p).toBeGreaterThan(40);
      expect(meta(html, 'property="og:title"'), p).toBe(/<title>(.*?)<\/title>/.exec(html)?.[1]);
      expect(meta(html, 'property="og:description"'), p).toBe(meta(html, 'name="description"'));
      expect(meta(html, 'property="og:image"'), p).toMatch(
        new RegExp(`^${BASE_URL}/share/(?:${SHARE_PAGES.join('|')})-${lang}\\.png$`),
      );
      expect(meta(html, 'name="twitter:card"'), p).toBe('summary_large_image');
    }
  });

  it('links every page to itself in all six languages plus x-default, and back', () => {
    const byUrl = new Map(pages.map((page) => [`${BASE_URL}${page.path}`, page.html]));
    for (const { path: p, html } of pages) {
      const alts = [...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)">/g)];
      expect(
        alts.map((m) => m[1]),
        p,
      ).toEqual([...LANGS.map((l) => l.lang), 'x-default']);
      expect(alts.find((m) => m[1] === 'x-default')?.[2], p).toBe(
        alts.find((m) => m[1] === 'en')?.[2],
      );
      for (const [, , href] of alts) {
        const other = byUrl.get(href!);
        expect(other, `${p} -> ${href}`).toBeDefined();
        // Reciprocal: the other page lists this one too.
        expect(other, `${href} -> ${p}`).toContain(`href="${BASE_URL}${p}"`);
      }
    }
  });

  it('lists every page in the sitemap, with the same alternates as the page', () => {
    const map = sitemap();
    const locs = [...map.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    const listed = pages.filter((page) => !page.unlisted);
    expect(pages.filter((page) => page.unlisted).map((page) => page.path)).toEqual(
      LANGS.map((l) => downloadPath(l.path)),
    );
    expect(locs).toHaveLength((PAGES.length - 1) * LANGS.length);
    expect(new Set(locs)).toEqual(new Set(listed.map((page) => `${BASE_URL}${page.path}`)));
    for (const block of map.split('<url>').slice(1)) {
      const loc = /<loc>([^<]+)<\/loc>/.exec(block)![1]!;
      const html = pages.find((page) => `${BASE_URL}${page.path}` === loc)!.html;
      for (const [, hreflang, href] of block.matchAll(/hreflang="([^"]+)" href="([^"]+)"/g))
        expect(html, `${loc} ${hreflang}`).toContain(
          `<link rel="alternate" hreflang="${hreflang}" href="${href}">`,
        );
    }
    expect(robots()).toContain(`Sitemap: ${BASE_URL}/sitemap.xml`);
  });

  it('has an llms.txt that says what Taxpresso is and links only to pages the build writes', () => {
    const text = llms();
    const built = new Set(pages.map((page) => `${BASE_URL}${page.path}`));
    expect(text.startsWith('# Taxpresso\n\n> ')).toBe(true);
    expect(text).toContain(copy.en.metaDescription);
    // The questions and answers of the first page, word for word: nothing said here alone.
    for (const [q, a] of copy.en.faq.items) {
      expect(text).toContain(`### ${q}`);
      expect(text).toContain(plain(a));
    }
    const links = [...text.matchAll(/\]\((https:[^)\s]+)\)/g)].map((m) => m[1]!);
    for (const link of links) if (link !== SOURCE_URL) expect([...built], link).toContain(link);
    for (const id of GUIDE_IDS) expect(links).toContain(`${BASE_URL}${guidePath('/en/', id)}`);
    for (const page of CANTON_PAGES)
      expect(links).toContain(`${BASE_URL}${cantonPath('/en/', page.slug)}`);
    expect(text).not.toMatch(DASHES);
    // Every year and name is filled in, as on the pages.
    expect(text).not.toMatch(/[{}]/);
  });

  it('says on the first page what people search for: a Swiss tax return, with Claude or ChatGPT', () => {
    const words: Record<Lang, RegExp> = {
      en: /Swiss tax return/,
      fr: /déclaration d’impôt suisse/,
      de: /Schweizer Steuererklärung/,
      it: /dichiarazione d’imposta svizzera/,
      es: /declaración de impuestos suiza/,
      pt: /declaração de impostos suíça/,
    };
    for (const { lang } of LANGS) {
      const html = render(lang);
      const title = /<title>([^<]+)<\/title>/.exec(html)![1]!;
      const description = /<meta name="description" content="([^"]+)"/.exec(html)![1]!;
      // The name first, for those who look for it by name.
      expect(title, lang).toMatch(/^Taxpresso/);
      for (const text of [title, description, html.slice(html.indexOf('<main'))]) {
        expect(text, lang).toMatch(words[lang]);
        expect(text, lang).toMatch(/Claude/);
        expect(text, lang).toMatch(/ChatGPT/);
      }
    }
  });

  it('names each canton’s communal rate in its title, by the word people there use', () => {
    const title = (lang: Lang, slug: string) =>
      /<title>([^<]+)<\/title>/.exec(
        renderCanton(
          lang,
          CANTON_PAGES.find((p) => p.slug === slug)!,
        ),
      )![1]!;
    expect(title('de', 'zurich')).toMatch(/^Steuerfuss \d{4} im Kanton Zürich: /);
    expect(title('de', 'bern')).toMatch(/^Steueranlage \d{4} im Kanton Bern: /);
    // The canton's own term is French: a German reader looks for the German word.
    expect(title('de', 'vaud')).toMatch(/^Steuerfuss \d{4} im Kanton Waadt: /);
    expect(title('fr', 'valais')).toMatch(/^Coefficient communal \d{4}, Valais/);
    expect(title('fr', 'zurich')).toMatch(/^Taux communal \d{4}, Zurich/);
    expect(title('it', 'ticino')).toMatch(/^Moltiplicatore d’imposta comunale \d{4}, Ticino: /);
    expect(title('en', 'zurich')).toMatch(/^Zurich tax rates \d{4} by commune \(Steuerfuss\)/);
  });

  it('describes the app, the questions, the steps and each guide as structured data', () => {
    for (const { lang, path: p } of LANGS) {
      const home = structured(render(lang)).map((d) => d['@type']);
      expect(home, lang).toEqual(['SoftwareApplication', 'FAQPage', 'WebSite']);
      const faq = structured(render(lang))[1] as { mainEntity: unknown[] };
      expect(faq.mainEntity).toHaveLength(copy[lang].faq.items.length);
      expect(structured(renderStart(lang)).map((d) => d['@type'])).toEqual(['HowTo']);
      for (const id of GUIDE_IDS) {
        const [article] = structured(renderGuide(lang, id));
        expect(article, `${lang} ${id}`).toMatchObject({
          '@context': 'https://schema.org',
          '@type': 'Article',
          headline: guides[lang].guides[id].title,
          url: `${BASE_URL}${guidePath(p, id)}`,
        });
      }
    }
    // Data blocks never contain a raw "<", so nothing in them can close the element.
    for (const { html } of pages)
      for (const [, body] of html.matchAll(
        /<script type="application\/ld\+json">(.*?)<\/script>/gs,
      ))
        expect(body).not.toContain('<');
  });

  it('runs only its own five scripts, and lets nothing load from or talk to another site', async () => {
    const vercel = JSON.parse(
      await readFile(path.join(here, '..', '..', 'vercel.json'), 'utf8'),
    ) as { headers: { headers: { key: string; value: string }[] }[] };
    const csp = vercel.headers
      .flatMap((h) => h.headers)
      .find((h) => h.key === 'Content-Security-Policy')!.value;
    expect(csp).toContain("default-src 'none'");
    expect(csp).toContain("script-src 'self';");
    expect(csp).toContain("connect-src 'self';");
    expect(csp).not.toMatch(/unsafe|https?:/);
    for (const { path: p, html } of pages) {
      expect(html, p).not.toMatch(RUNNABLE_SCRIPT);
      expect(html.split(COUNTER), p).toHaveLength(2);
      // The policy blocks style attributes and inline handlers: none may be written.
      expect(html, p).not.toMatch(/<[^>]*\s(?:style|on\w+)="/);
      // Only the home page has the player.
      expect(PLAYER.test(html), p).toBe(LANGS.some((l) => l.path === p));
      // Only the pillar 3a page has its sums.
      expect(SUMS.test(html), p).toBe(LANGS.some((l) => threeAPath(l.path) === p));
      // Only the couples page has its glasses.
      expect(COUPLES.test(html), p).toBe(LANGS.some((l) => marriedPath(l.path) === p));
      // Only the communes page has its beans.
      expect(BEANS.test(html), p).toBe(LANGS.some((l) => communesPath(l.path) === p));
      expect(PAID.test(html), p).toBe(LANGS.some((l) => payoutPath(l.path) === p));
      expect(ASKED.test(html), p).toBe(LANGS.some((l) => askPath(l.path) === p));
      // Only the demo page has its conversation, and may show a frame: the site's own.
      const demo = LANGS.some((l) => demoPath(l.path) === p);
      expect(TALK.test(html), p).toBe(demo);
      expect(html.includes("frame-src 'self';"), p).toBe(demo);
      expect(html.includes('<iframe'), p).toBe(demo);
    }
  });
});

describe('site: the pillar 3a page', () => {
  it('has the same structure in every language as in French, with no en or em dashes', () => {
    for (const { lang } of LANGS) {
      expect(shape(THREE_A[lang]), lang).toEqual(shape(THREE_A.fr));
      for (const s of strings(THREE_A[lang])) expect(s, `${lang}: ${s}`).not.toMatch(DASHES);
    }
  });

  it('gives the limits the app has for 2026, and both years\u2019 in the answer about how much', () => {
    expect(LIMITS[2026]).toEqual({
      fund: PILLAR3A_2026.value.capWithPensionFund / 100,
      none: PILLAR3A_2026.value.capWithoutPensionFund / 100,
    });
    for (const { lang } of LANGS) {
      const how = THREE_A[lang].faq[1]![1];
      for (const year of [LIMITS[2026], LIMITS[2027]])
        for (const n of [year.fund, year.none]) expect(how, lang).toContain(grouped(n));
    }
  });

  it('marks what we would do as our opinion, says it is not advice, and links who else says it', () => {
    for (const { lang } of LANGS) {
      const t = THREE_A[lang];
      const html = renderThreeA(lang);
      expect(html.split(`<p class="t-ours">${t.opinion}</p>`), lang).toHaveLength(4);
      expect(html, lang).toContain(t.ours);
      const links = LINKS(lang);
      for (const href of [links.catchUp, links.lifd, links.poorSwiss, links.srf, links.vz])
        expect(html, `${lang} ${href}`).toContain(`href="${href}"`);
      // The law on missed years is quoted, with its article.
      expect(html, lang).toContain('<blockquote><p>');
      expect(t.law[1], lang).toMatch(/7a/);
    }
  });

  it('shows an answer without its script, in the cup and for every canton', () => {
    for (const { lang } of LANGS) {
      const html = renderThreeA(lang);
      expect(html, lang).toContain('<strong id="c-saving">CHF\u00a02\u2019195</strong>');
      expect(html.split('<tr data-canton='), lang).toHaveLength(CANTONS.length + 1);
      expect(html.split('class="is-you"'), lang).toHaveLength(2);
    }
  });

  it('is one click from the home page, the 3a guide and every footer, and has a short address', async () => {
    for (const { lang, path: p } of LANGS) {
      const link = `href="${threeAPath(p)}"`;
      // The strip, the cantons and the footer.
      expect(render(lang).split(link), lang).toHaveLength(4);
      expect(render(lang), lang).toContain(`data-after="${THREE_A[lang].stripAfter}"`);
      expect(renderGuide(lang, 'pillar-3a').split(link), lang).toHaveLength(3);
      expect(renderStart(lang).split(link), lang).toHaveLength(2);
    }
    const vercel = JSON.parse(
      await readFile(path.join(here, '..', '..', 'vercel.json'), 'utf8'),
    ) as {
      redirects: { source: string; destination: string; has?: { value: string }[] }[];
    };
    expect(THREE_A_SHORT).toBe(`${BASE_URL}/3a`);
    // The reader's own language, then English for any other.
    const rules = vercel.redirects.filter((r) => r.source.startsWith('/3a'));
    expect(rules.at(-1)).toMatchObject({ destination: '/en/3a/' });
    expect(rules.at(-1)!.has).toBeUndefined();
    expect(rules.slice(0, -1).map((r) => r.destination)).toEqual(
      rules.slice(0, -1).map((r) => threeAPath(`/${r.has![0]!.value.slice(0, 2)}/`)),
    );
    expect(rules).toHaveLength(LANGS.length);
  });
});

describe('site: the demo page', () => {
  it('has the same structure in every language as in French, with no en or em dashes', () => {
    for (const { lang } of LANGS) {
      expect(shape(DEMO[lang]), lang).toEqual(shape(DEMO.fr));
      expect(DEMO[lang].turns, lang).toHaveLength(TURN_STEPS.length);
      for (const s of strings(DEMO[lang])) expect(s, `${lang}: ${s}`).not.toMatch(DASHES);
    }
  });

  it('says the amounts the dashboard beside it shows, and names its page as it does', () => {
    expect(AMOUNTS).toEqual({
      tax: 'CHF\u00a010\u2019700',
      room: 'CHF\u00a07\u2019258',
      saving: 'CHF\u00a01\u2019850',
      after: 'CHF\u00a08\u2019900',
    });
    for (const { lang } of LANGS) {
      const html = renderDemo(lang);
      for (const amount of Object.values(AMOUNTS)) expect(html, lang).toContain(amount);
      expect(html, lang).toContain(tj(appLang(lang), 'page.file'));
      expect(html, lang).not.toMatch(/\{\w+\}/);
    }
  });

  it('says who is invented and what is recorded, and that you send the declaration yourself', () => {
    for (const { lang } of LANGS) {
      const html = renderDemo(lang);
      expect(html, lang).toContain(DEMO[lang].intro);
      expect(html, lang).toContain(DEMO[lang].note);
      expect(DEMO[lang].note, lang).toMatch(/2026/);
    }
    expect(DEMO.en.turns.at(-1)![1]).toMatch(/^No, that stays yours/);
  });

  it('keeps the frame out of search results, and lets it load only the site\u2019s own files', () => {
    const html = demoAppHtml('abc');
    expect(html).toContain('<meta name="robots" content="noindex">');
    expect(html).toContain("script-src 'self'; connect-src 'self'; base-uri 'none'");
    for (const pattern of REMOTE_LOAD) expect(html).not.toMatch(pattern);
  });

  it('is one click from the home page and every footer, has a short address, and may be framed here only', async () => {
    for (const { lang, path: p } of LANGS) {
      const link = `href="${demoPath(p)}"`;
      expect(render(lang).split(link), lang).toHaveLength(3);
      expect(renderThreeA(lang).split(link), lang).toHaveLength(2);
    }
    const vercel = JSON.parse(
      await readFile(path.join(here, '..', '..', 'vercel.json'), 'utf8'),
    ) as {
      redirects: { source: string; destination: string }[];
      headers: { source: string; headers: { key: string; value: string }[] }[];
    };
    expect(DEMO_SHORT).toBe(`${BASE_URL}/demo`);
    const rules = vercel.redirects.filter((r) => r.source === '/demo{/}?');
    expect(rules.map((r) => r.destination).sort()).toEqual(
      LANGS.map((l) => demoPath(l.path)).sort(),
    );
    expect(rules.at(-1)!.destination).toBe('/en/demo/');
    // One policy per address: the frame's own on /demo/app/, the site's everywhere else.
    const policies = (at: string) =>
      vercel.headers
        .filter((h) => new RegExp(`^${h.source}$`).test(at))
        .map((h) => h.headers.find((x) => x.key === 'Content-Security-Policy')!.value);
    for (const at of ['/', '/en/', '/en/demo/', '/demo.js', '/demo/states/en.json']) {
      expect(policies(at), at).toHaveLength(1);
      expect(policies(at)[0], at).toContain("frame-ancestors 'none'");
    }
    expect(policies('/demo/app/')).toHaveLength(1);
    expect(policies('/demo/app/')[0]).toContain("frame-ancestors 'self'");
  });
});

describe('site: the couples page', () => {
  it('has the same structure in every language as in French, with no en or em dashes', () => {
    for (const { lang } of LANGS) {
      expect(shape(MARRIED[lang]), lang).toEqual(shape(MARRIED.fr));
      for (const s of strings(MARRIED[lang])) expect(s, `${lang}: ${s}`).not.toMatch(DASHES);
      for (const s of [MARRIED[lang].shareMore, MARRIED[lang].shareLess])
        expect(s, lang).toContain('{amount}');
    }
  });

  it('shows an answer without its script, and links the law, the vote and the date', () => {
    for (const { lang } of LANGS) {
      const html = renderMarried(lang);
      expect(html, lang).toContain('<strong id="m-amount">CHF\u00a01\u2019087</strong>');
      expect(html.split('<tr data-canton='), lang).toHaveLength(CANTONS.length + 1);
      for (const href of Object.values(COUPLE_LINKS(lang)))
        expect(html, `${lang} ${href}`).toContain(`href="${href}"`);
      expect(html, lang).toContain(`<p class="t-ours">${MARRIED[lang].opinion}</p>`);
      expect(html, lang).toMatch(/54[.,]23/);
    }
  });

  it('is in every footer and has a short address', async () => {
    for (const { lang, path: p } of LANGS)
      // The cantons and the footer.
      expect(render(lang).split(`href="${marriedPath(p)}"`), lang).toHaveLength(3);
    const vercel = JSON.parse(
      await readFile(path.join(here, '..', '..', 'vercel.json'), 'utf8'),
    ) as { redirects: { source: string; destination: string }[] };
    expect(MARRIED_SHORT).toBe(`${BASE_URL}/married`);
    const rules = vercel.redirects.filter((r) => r.source === '/married{/}?');
    expect(rules.map((r) => r.destination).sort()).toEqual(
      LANGS.map((l) => marriedPath(l.path)).sort(),
    );
    expect(rules.at(-1)!.destination).toBe('/en/married/');
  });
});

describe('site: the communes page', () => {
  it('has the same structure in every language as in French, with no en or em dashes', () => {
    for (const { lang } of LANGS) {
      const t = PLACES_COPY[lang];
      expect(shape(t), lang).toEqual(shape(PLACES_COPY.fr));
      for (const s of strings(t)) expect(s, `${lang}: ${s}`).not.toMatch(DASHES);
      for (const [s, words] of [
        [t.said, ['{commune}']],
        [t.gap, ['{amount}', '{low}']],
        [t.rank, ['{less}', '{more}']],
        [t.shared, ['{commune}', '{less}', '{more}']],
        [t.shareLowest, ['{commune}']],
      ] as const)
        for (const word of words) expect(s, lang).toContain(word);
      // Shared with the commune's name, an amount would give the salary away.
      for (const s of [t.shared, t.shareLowest]) expect(s, lang).not.toContain('{amount}');
    }
  });

  it('shows an answer and every canton without its script, and links the law', () => {
    for (const { lang } of LANGS) {
      const html = renderCommunes(lang);
      const start = startsIn(lang);
      expect(html, lang).toContain(`value="${start.name} (${start.canton})"`);
      expect(html.split('<tr data-canton='), lang).toHaveLength(CANTONS.length + 1);
      expect(html, lang).toContain('Baar');
      expect(html, lang).not.toMatch(/\{\w+\}(?![^<>]*">)/);
      for (const href of Object.values(PLACE_LINKS(lang)))
        expect(html, `${lang} ${href}`).toContain(`href="${href}"`);
      expect(html, lang).toContain(`<p class="t-ours">${PLACES_COPY[lang].opinion}</p>`);
    }
  });

  it('is linked from the cantons and every footer, and has a short address', async () => {
    for (const { lang, path: p } of LANGS)
      expect(render(lang).split(`href="${communesPath(p)}"`), lang).toHaveLength(3);
    const vercel = JSON.parse(
      await readFile(path.join(here, '..', '..', 'vercel.json'), 'utf8'),
    ) as { redirects: { source: string; destination: string }[] };
    expect(COMMUNES_SHORT).toBe(`${BASE_URL}/communes`);
    const rules = vercel.redirects.filter((r) => r.source === '/communes{/}?');
    expect(rules.map((r) => r.destination).sort()).toEqual(
      LANGS.map((l) => communesPath(l.path)).sort(),
    );
    expect(rules.at(-1)!.destination).toBe('/en/communes/');
  });
});

describe('site: the page for people taxed at source', () => {
  it('has the same structure in every language as in French, with no en or em dashes', () => {
    for (const { lang } of LANGS) {
      const t = ASK[lang];
      expect(shape(t), lang).toEqual(shape(ASK.fr));
      for (const s of strings(t)) expect(s, `${lang}: ${s}`).not.toMatch(DASHES);
      expect(t.threeA, lang).toContain('{room}');
      for (const word of ['{need}', '{have}']) expect(t.line, lang).toContain(word);
      // With the canton, an amount would give the salary away.
      for (const s of [t.sharePays, t.shareCosts]) expect(s, lang).not.toMatch(/\{|\d/);
    }
  });

  it('shows an answer without its script, and links the law', () => {
    for (const { lang } of LANGS) {
      const html = renderAsk(lang);
      expect(html, lang).toContain('<strong id="a-amount">CHF\u00a0661</strong>');
      expect(html.split('<tr data-canton='), lang).toHaveLength(ASK_EXAMPLE.rows.length + 1);
      // No table to compare with: Ticino and Jura can't be chosen.
      expect(html, lang).not.toContain('<option value="JU"');
      expect(html, lang).not.toContain('<option value="TI"');
      expect(html, lang).not.toMatch(/\{\w+\}(?![^<>]*">)/);
      for (const href of Object.values(ASK_LINKS(lang)))
        expect(html, `${lang} ${href}`).toContain(`href="${href}"`);
    }
  });

  it('is linked from the cantons and every footer, and has a short address', async () => {
    for (const { lang, path: p } of LANGS)
      expect(render(lang).split(`href="${askPath(p)}"`), lang).toHaveLength(3);
    const vercel = JSON.parse(
      await readFile(path.join(here, '..', '..', 'vercel.json'), 'utf8'),
    ) as { redirects: { source: string; destination: string }[] };
    expect(ASK_SHORT).toBe(`${BASE_URL}/source-tax`);
    const rules = vercel.redirects.filter((r) => r.source === '/source-tax{/}?');
    expect(rules.map((r) => r.destination).sort()).toEqual(
      LANGS.map((l) => askPath(l.path)).sort(),
    );
    expect(rules.at(-1)!.destination).toBe('/en/source-tax/');
  });
});

describe('site: the payout page', () => {
  it('says the same in every language, without the amount in what it shares', () => {
    const shape = (v: unknown): unknown =>
      Array.isArray(v) ? v.map(shape) : typeof v === 'object' ? Object.keys(v!).sort() : typeof v;
    const links = (v: unknown) =>
      strings(v)
        .flatMap((s) => [...s.matchAll(/\]\((\w+)\)/g)].map((m) => m[1]))
        .sort();
    for (const { lang } of LANGS) {
      const t = PAYOUT_COPY[lang];
      expect(shape(t), lang).toEqual(shape(PAYOUT_COPY.fr));
      expect(links(t), lang).toEqual(links(PAYOUT_COPY.fr));
      for (const s of strings(t)) expect(s, `${lang}: ${s}`).not.toMatch(DASHES);
      for (const word of ['{years}', '{tax}', '{less}']) expect(t.over, lang).toContain(word);
      expect(t.shareLess, lang).toMatch(/\{years\}.*\{percent\}/);
      expect(t.shareTry, lang).not.toMatch(/\{|\d/);
    }
  });

  it('shows an answer without its script, and links the law', () => {
    for (const { lang } of LANGS) {
      const html = renderPayout(lang);
      expect(html, lang).toContain('<strong id="y-amount">CHF\u00a037’051</strong>');
      expect(html.split('<tr data-canton='), lang).toHaveLength(CANTONS.length + 1);
      expect(html.split('name="y-years"'), lang).toHaveLength(6);
      expect(html, lang).not.toMatch(/\{\w+\}(?![^<>]*">)/);
      for (const href of Object.values(PAYOUT_LINKS(lang)))
        expect(html, `${lang} ${href}`).toContain(`href="${href}"`);
    }
  });

  it('is linked from the cantons and every footer, and has a short address', async () => {
    for (const { lang, path: p } of LANGS)
      expect(render(lang).split(`href="${payoutPath(p)}"`), lang).toHaveLength(3);
    const vercel = JSON.parse(
      await readFile(path.join(here, '..', '..', 'vercel.json'), 'utf8'),
    ) as { redirects: { source: string; destination: string }[] };
    expect(PAYOUT_SHORT).toBe(`${BASE_URL}/payout`);
    const rules = vercel.redirects.filter((r) => r.source === '/payout{/}?');
    expect(rules.map((r) => r.destination).sort()).toEqual(
      LANGS.map((l) => payoutPath(l.path)).sort(),
    );
    expect(rules.at(-1)!.destination).toBe('/en/payout/');
  });
});

describe('site: an address without a language', () => {
  it('opens in the reader’s own language, and in English for every other', async () => {
    const vercel = JSON.parse(
      await readFile(path.join(here, '..', '..', 'vercel.json'), 'utf8'),
    ) as {
      redirects: {
        source: string;
        destination: string;
        permanent: boolean;
        has?: { value: string }[];
      }[];
    };
    for (const [short, at] of [
      ['/', (p: string) => p],
      ['/start{/}?', startPath],
      ['/download{/}?', downloadPath],
      ['/3a{/}?', threeAPath],
      ['/married{/}?', marriedPath],
      ['/communes{/}?', communesPath],
      ['/payout{/}?', payoutPath],
      ['/source-tax{/}?', askPath],
      ['/demo{/}?', demoPath],
    ] as const) {
      const rules = vercel.redirects.filter((r) => r.source === short);
      // What Vercel does: the first rule whose pattern matches the whole header.
      const sent = (header: string) =>
        rules.find((r) => !r.has || new RegExp(`^${r.has[0]!.value}$`).test(header))?.destination;
      for (const { lang, path: p } of LANGS)
        expect(sent(`${lang}-CH,${lang};q=0.9,en;q=0.8`), `${short} ${lang}`).toBe(at(p));
      for (const other of ['', 'nl-NL,nl;q=0.9,fr;q=0.5', '*'])
        expect(sent(other), `${short} "${other}"`).toBe(at('/en/'));
      // A browser keeps a permanent redirect, whatever language it is set to later.
      expect(
        rules.every((r) => !r.permanent),
        short,
      ).toBe(true);
    }
  });
});

describe('site: the pictures shared links show', () => {
  it('has the title in full and the address on each, and is a PNG of the size announced', async () => {
    const font = await heavyGeist();
    for (const page of SHARE_PAGES)
      for (const { lang } of LANGS) {
        const { title, address } = SHARE[page](lang);
        const { lines, size } = lay(font, title, { width: 590, height: 420 });
        expect(lines.join(' '), `${page} ${lang}`).toBe(title.replaceAll('\u00a0', ' '));
        expect(size, `${page} ${lang}`).toBeGreaterThan(60);
        expect(address).toMatch(/^taxpresso\.ch(?:\/[\w-]+)?$/);
      }
    const png = await picture(drawn(font, 'communes', 'fr', [6000, 9000, 18_000]));
    expect(png.subarray(1, 4).toString()).toBe('PNG');
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
  });

  it('gives every page with a short address its own', () => {
    const pages = builtPages();
    for (const { lang, path: p } of LANGS)
      for (const [page, at] of [
        ['3a', threeAPath(p)],
        ['married', marriedPath(p)],
        ['communes', communesPath(p)],
        ['payout', payoutPath(p)],
        ['source-tax', askPath(p)],
        ['demo', demoPath(p)],
      ] as const)
        expect(pages.find((x) => x.path === at)!.html(), at).toContain(
          `<meta property="og:image" content="${BASE_URL}${sharePath(page, lang)}">`,
        );
  });
});

describe('site: the calendar file', () => {
  it('holds two yearly reminders per language, each with its link, in the calendar format', () => {
    for (const { lang, path: p } of LANGS) {
      const file = calendar(lang);
      expect(file.split('\r\n').at(-1), lang).toBe('');
      expect(file, lang).not.toMatch(/[^\r]\n/);
      for (const line of file.split('\r\n'))
        expect(Buffer.byteLength(line), `${lang}: ${line}`).toBeLessThanOrEqual(75);
      const text = file.replaceAll('\r\n ', '');
      expect(text.match(/BEGIN:VEVENT/g), lang).toHaveLength(2);
      expect(text.match(/RRULE:FREQ=YEARLY/g), lang).toHaveLength(2);
      expect(text, lang).toContain('DTSTART;VALUE=DATE:20270201');
      expect(text, lang).toContain('DTSTART;VALUE=DATE:20271201');
      expect(text, lang).toContain(`URL:${BASE_URL}${p}`);
      expect(text, lang).toContain(`URL:${THREE_A_SHORT}`);
      // A bare comma or semicolon in a text ends it early.
      for (const line of text.split('\r\n').filter((l) => /^(SUMMARY|DESCRIPTION):/.test(l)))
        expect(line, lang).not.toMatch(/(?<!\\)[,;]/);
      for (const s of strings(CALENDAR[lang])) expect(s, `${lang}: ${s}`).not.toMatch(DASHES);
      expect(renderThreeA(lang), lang).toContain(`href="${calendarPath(p)}"`);
    }
  });
});
