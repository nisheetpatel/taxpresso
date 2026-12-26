// Builds the static website into site/dist: every page in PAGES (src/pages.ts) for every language
// in LANGS (/en/, /fr/, /de/, /it/, /es/, /pt/); sitemap.xml, robots.txt and llms.txt; styles.css with the
// logo's rules and only the Latin Geist subsets; the pillar 3a page's script (calc/build.mjs); the fonts and their license; the favicon from the
// logo. Fails if the sitemap and the pages written differ.
// Usage: node site/build.ts   (Node 22.18+ runs TypeScript directly)

import { createHash } from 'node:crypto';
import { copyFile, cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { createRequire, register } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ICON_SVG } from '../ui/src/shared/logo.ts';
import { bundle } from './calc/build.mjs';
import { chatScript, dashboardFiles } from './demo/build.mjs';
import { BASE_URL, LANGS } from './src/content.ts';

// The canton pages read the rules packages, whose files import each other as "./file.js": this
// hook finds the ".ts" file instead (resolve-ts.mjs). Registered before the pages are loaded.
register('./resolve-ts.mjs', import.meta.url);
const { builtPages, PAGES, robots, sitemap } = await import('./src/pages.ts');
const { INDEXNOW_KEY } = await import('./src/indexnow.ts');
const { llms } = await import('./src/llms.ts');
const { demoAppHtml } = await import('./src/render-demo.ts');
const { DEMO_APP } = await import('./src/demo.ts');
const { calendar, calendarPath } = await import('./src/calendar.ts');
const { PLACES } = await import('./src/communes-example.ts');
const { SHARE_PAGES, sharePath } = await import('./src/share.ts');
const { drawn, heavyGeist, picture } = await import('./share/pictures.ts');

const root = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(root, 'dist');
const require = createRequire(import.meta.url);
const SUBSETS = ['latin', 'latin-ext'];

await rm(dist, { recursive: true, force: true });
await mkdir(path.join(dist, 'fonts'), { recursive: true });

// @font-face rules for the subsets we need, pointing at our own copies of the files.
let fontCss = '';
for (const [pkg, stem] of [
  ['@fontsource-variable/geist', 'geist'],
  ['@fontsource-variable/geist-mono', 'geist-mono'],
] as const) {
  const pkgDir = path.dirname(require.resolve(`${pkg}/package.json`));
  const css = await readFile(path.join(pkgDir, 'wght.css'), 'utf8');
  for (const subset of SUBSETS) {
    const file = `${stem}-${subset}-wght-normal.woff2`;
    const block = css.match(
      new RegExp(`/\\* ${file.replace('.woff2', '')} \\*/\\s*@font-face \\{[^}]+\\}`),
    );
    if (!block) throw new Error(`No @font-face for ${file} in ${pkg}`);
    fontCss += block[0].replace(`./files/${file}`, `/fonts/${file}`) + '\n\n';
    await copyFile(path.join(pkgDir, 'files', file), path.join(dist, 'fonts', file));
  }
  if (stem === 'geist')
    await copyFile(path.join(pkgDir, 'LICENSE'), path.join(dist, 'fonts', 'OFL.txt'));
}

const styles = await readFile(path.join(root, 'src', 'styles.css'), 'utf8');
const logo = await readFile(path.join(root, '..', 'ui', 'src', 'shared', 'logo.css'), 'utf8');
const { filmCss, SCREENS_DIR } = await import('./src/film.ts');
const film = await readFile(path.join(root, 'src', 'film.css'), 'utf8');
const posters = await readFile(path.join(root, 'src', 'posters.css'), 'utf8');
const { postersCss } = await import('./src/posters.ts');
const threeA = await readFile(path.join(root, 'src', 'three-a.css'), 'utf8');
const player = await readFile(path.join(root, 'src', 'film.js'), 'utf8');
// The pillar 3a page's script: the app's tax engine, bundled for the browser.
const calc = await bundle('main.ts');
const couple = await bundle('married.ts');
const beans = await bundle('communes.ts');
const paying = await bundle('payout.ts');
const asking = await bundle('ask.ts');
const askCss = await readFile(path.join(root, 'src', 'ask.css'), 'utf8');
const communesCss = await readFile(path.join(root, 'src', 'communes.css'), 'utf8');
const marriedCss = await readFile(path.join(root, 'src', 'married.css'), 'utf8');
const payoutCss = await readFile(path.join(root, 'src', 'payout.css'), 'utf8');
// The demo page: its conversation, its frame's dashboard and the recorded return.
const chat = await chatScript();
const app = await dashboardFiles();
const demoCss = await readFile(path.join(root, 'src', 'demo.css'), 'utf8');
const css = `/* Geist and Geist Mono, SIL Open Font License 1.1: /fonts/OFL.txt */\n${fontCss}${styles}\n${film}\n${filmCss()}\n${posters}\n${postersCss()}\n${threeA}\n${marriedCss}\n${payoutCss}\n${communesCss}\n${askCss}\n${demoCss}\n${logo}`;
const cssVersion = createHash('sha256')
  .update(css + player + calc + couple + beans + paying + asking + chat + app.js + app.css)
  .digest('hex')
  .slice(0, 10);
await writeFile(path.join(dist, 'styles.css'), css);
await writeFile(path.join(dist, 'film.js'), player);
await writeFile(path.join(dist, '3a.js'), calc);
await writeFile(path.join(dist, 'married.js'), couple);
await writeFile(path.join(dist, 'communes.js'), beans);
await writeFile(path.join(dist, 'payout.js'), paying);
await writeFile(path.join(dist, 'source-tax.js'), asking);
await writeFile(path.join(dist, 'demo.js'), chat);
const frame = path.join(dist, DEMO_APP);
await mkdir(frame, { recursive: true });
await writeFile(path.join(frame, 'index.html'), demoAppHtml(cssVersion));
await writeFile(path.join(frame, 'app.js'), app.js);
await writeFile(path.join(frame, 'app.css'), `${fontCss}${app.css}`);
await cp(path.join(root, 'demo', 'states'), path.join(dist, 'demo', 'states'), { recursive: true });
await cp(path.join(root, '..', SCREENS_DIR), path.join(dist, 'screens'), {
  recursive: true,
});
await writeFile(path.join(dist, 'favicon.svg'), ICON_SVG);
const pages = builtPages(cssVersion);
for (const page of pages) {
  const dir = path.join(dist, page.path);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, 'index.html'), page.html());
}
for (const l of LANGS) await writeFile(path.join(dist, calendarPath(l.path)), calendar(l.lang));
// The pictures shared links show, drawn from the pages' own words (share/pictures.ts).
const engine = (await import(
  `data:text/javascript;base64,${Buffer.from(await bundle('engine.ts')).toString('base64')}`
)) as typeof import('./calc/engine.ts');
const taxes = engine.CODES.flatMap((canton) =>
  engine.communes(canton).flatMap((c) => engine.taxIn(canton, c.slug, PLACES.salary) ?? []),
);
const font = await heavyGeist();
await mkdir(path.join(dist, 'share'));
for (const page of SHARE_PAGES)
  for (const { lang } of LANGS)
    await writeFile(
      path.join(dist, sharePath(page, lang)),
      await picture(drawn(font, page, lang, taxes)),
    );
const map = sitemap();
await writeFile(path.join(dist, 'sitemap.xml'), map);
await writeFile(path.join(dist, 'robots.txt'), robots());
await writeFile(path.join(dist, `${INDEXNOW_KEY}.txt`), INDEXNOW_KEY);
await writeFile(path.join(dist, 'llms.txt'), llms());

// Every page written is in the sitemap, except the unlisted ones (the download page), and the
// sitemap lists nothing else.
const unlisted = new Set([
  ...pages.filter((p) => p.unlisted).map((p) => `${BASE_URL}${p.path}`),
  `${BASE_URL}${DEMO_APP}`,
]);
const written = (await readdir(dist, { recursive: true }))
  .filter((f) => path.basename(f) === 'index.html')
  .map((f) => `${BASE_URL}/${path.dirname(f).split(path.sep).join('/')}/`)
  .sort();
const listed = [...map.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]!).sort();
const missing = written.filter((u) => !listed.includes(u) && !unlisted.has(u));
const extra = listed.filter((u) => !written.includes(u));
if (missing.length || extra.length)
  throw new Error(`sitemap.xml: missing ${missing.join(' ')}; not built ${extra.join(' ')}`);

console.log(
  `site/dist: ${PAGES.length} pages in ${LANGS.length} languages; all but the download page and the demo’s frame in sitemap.xml`,
);
