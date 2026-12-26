// The maintainers' downloads page, never part of the website: GitHub's download counts and the
// website's own (api/download.mjs), added up and drawn. site/scripts/downloads.mjs reads the
// numbers and writes the page into private/, which git ignores.

import { CANTONS as NAMES } from '../../api/download.mjs';

export interface Release {
  tag_name: string;
  published_at: string | null;
  draft: boolean;
  assets: { name: string; download_count: number }[];
}
export interface Counts {
  claude: number;
  chatgpt: number;
}
export interface ReleaseRow extends Counts {
  version: string;
  day: string;
}
/** GitHub's total on one day, kept so that the next page can say what was added since. */
export interface Snapshot extends Counts {
  day: string;
}
/** What the website counted, by canton (or "Outside Switzerland"), kind of link, and day. */
export interface Website {
  cantons: (Counts & { name: string })[];
  from: { name: string; count: number }[];
  days: { day: string; count: number }[];
}
export interface Since {
  day: string;
  more: number;
}

const sum = (list: readonly number[]) => list.reduce((a, b) => a + b, 0);

/** Each published release's downloads by app, the newest first: every .mcpb, every .zip. */
export function byRelease(releases: readonly Release[]): ReleaseRow[] {
  const of = (r: Release, ending: string) =>
    sum(r.assets.filter((a) => a.name.endsWith(ending)).map((a) => a.download_count));
  return releases
    .filter((r) => !r.draft && r.published_at)
    .map((r) => ({
      version: r.tag_name.replace(/^v/, ''),
      day: r.published_at!.slice(0, 10),
      at: r.published_at!,
      claude: of(r, '.mcpb'),
      chatgpt: of(r, '.zip'),
    }))
    .sort((a, b) => b.at.localeCompare(a.at))
    .map(({ version, day, claude, chatgpt }) => ({ version, day, claude, chatgpt }));
}

export const totalOf = (rows: readonly Counts[]): Counts => ({
  claude: sum(rows.map((r) => r.claude)),
  chatgpt: sum(rows.map((r) => r.chatgpt)),
});

type Row = Record<string, unknown>;

/** Vercel's answers, put together: for each app its rows by canton, the kinds of link, the days. */
export function websiteOf(answers: {
  claude: readonly Row[];
  chatgpt: readonly Row[];
  from: readonly Row[];
  days: readonly Row[];
}): Website {
  // Each row carries its value under the name it was grouped by.
  const read = (rows: readonly Row[], key: 'eventData/canton' | 'eventData/from' | 'timestamp') =>
    rows.map((row) => {
      const name = row[key];
      const { count } = row;
      if (typeof name !== 'string' || typeof count !== 'number')
        throw new Error(`Vercel's answer has a new shape: ${JSON.stringify(row)}`);
      return { name, count };
    });
  const cantons = new Map<string, Counts>();
  for (const app of ['claude', 'chatgpt'] as const)
    for (const { name, count } of read(answers[app], 'eventData/canton')) {
      const c = cantons.get(name) ?? { claude: 0, chatgpt: 0 };
      cantons.set(name, { ...c, [app]: c[app] + count });
    }
  return {
    cantons: [...cantons]
      .map(([name, c]) => ({ name, ...c }))
      .sort((a, b) => b.claude + b.chatgpt - a.claude - a.chatgpt),
    from: read(answers.from, 'eventData/from').sort((a, b) => b.count - a.count),
    days: read(answers.days, 'timestamp').map((d) => ({
      day: d.name.slice(0, 10),
      count: d.count,
    })),
  };
}

/** What was added since the last snapshot of an earlier day, or null without one. */
export function sinceLast(total: Counts, history: readonly Snapshot[], today: string) {
  const last = history.filter((s) => s.day < today).sort((a, b) => b.day.localeCompare(a.day))[0];
  if (!last) return null;
  return { day: last.day, more: total.claude + total.chatgpt - last.claude - last.chatgpt };
}

/** Every Swiss canton, on a map of tiles, each about where the canton is. */
const MAP = [
  '.. .. BS .. SH .. .. ..',
  '.. JU BL AG ZH TG AR ..',
  '.. NE SO LU ZG SZ SG AI',
  'VD FR BE OW NW UR GL ..',
  'GE VS .. .. TI .. GR ..',
];
export const TILES = MAP.flatMap((line, row) =>
  line
    .split(' ')
    .map((code, column) => ({ code, row: row + 1, column: column + 1 }))
    .filter((t) => t.code !== '..'),
);

const esc = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const shortDay = (day: string) => {
  const [y, m, d] = day.split('-');
  return `${Number(d)} ${MONTHS[Number(m) - 1]} ${y}`;
};
const downloads = (n: number) => `${n} download${n === 1 ? '' : 's'}`;
const apps = (c: Counts) =>
  c.claude + c.chatgpt === 0 ? '' : `, ${c.claude} for Claude and ${c.chatgpt} for ChatGPT`;

/** The shade of a tile: none, or one of four steps up to the highest count. */
const shade = (n: number, most: number) => (n === 0 ? 0 : Math.max(1, Math.ceil((n / most) * 4)));

function map(website: Website): string {
  const at = new Map(website.cantons.map((c) => [c.name, c]));
  const count = (name: string): Counts => at.get(name) ?? { claude: 0, chatgpt: 0 };
  const total = (name: string) => count(name).claude + count(name).chatgpt;
  const most = Math.max(1, ...Object.values(NAMES).map(total));
  const tiles = TILES.map(({ code, row, column }) => {
    const name = NAMES[code]!;
    const n = total(name);
    return `<li class="s${shade(n, most)}" style="grid-area:${row}/${column}" title="${name}: ${downloads(n)}${apps(count(name))}"><span>${code}</span><b>${n}</b></li>`;
  }).join('');
  const named = new Set(Object.values(NAMES));
  const others = website.cantons
    .filter((c) => !named.has(c.name))
    .map((c) => `<li><span>${esc(c.name)}</span><b>${c.claude + c.chatgpt}</b></li>`)
    .join('');
  return `<ul class="map" aria-label="Downloads by canton">${tiles}</ul>${others && `<ul class="pairs">${others}</ul>`}`;
}

/** How many versions are drawn one by one; the older ones share a line. */
const DRAWN = 10;

function bars(rows: readonly ReleaseRow[]): string {
  const older = rows.slice(DRAWN);
  const lines = rows.slice(0, DRAWN).map((r) => ({ ...r, day: shortDay(r.day) }));
  if (older.length)
    lines.push({ version: 'Older', day: `${older.length} versions`, ...totalOf(older) });
  const most = Math.max(1, ...lines.map((r) => r.claude + r.chatgpt));
  const part = (n: number, app: string) =>
    n ? `<i class="${app}" style="width:${((n / most) * 100).toFixed(2)}%"></i>` : '';
  const line = (r: ReleaseRow) =>
    `<li title="${esc(r.version)}: ${downloads(r.claude + r.chatgpt)}${apps(r)}"><span>${esc(r.version)}</span><span class="soft">${r.day}</span><span class="bar">${part(r.claude, 'claude')}${part(r.chatgpt, 'chatgpt')}</span><b>${r.claude + r.chatgpt}</b></li>`;
  const row = (r: ReleaseRow) =>
    `<tr><th scope="row">${esc(r.version)}</th><td>${shortDay(r.day)}</td><td>${r.claude}</td><td>${r.chatgpt}</td></tr>`;
  return `<p class="key"><i class="claude"></i>Claude <i class="chatgpt"></i>ChatGPT</p>
<ul class="bars">${lines.map(line).join('')}</ul>
<details><summary>The same as a table</summary><div class="wide"><table><thead><tr><th scope="col">Version</th><th scope="col">Released</th><th scope="col">Claude</th><th scope="col">ChatGPT</th></tr></thead><tbody>${rows.map(row).join('')}</tbody></table></div></details>`;
}

const pairs = (items: readonly { name: string; count: number }[]) =>
  `<ul class="pairs">${items.map((i) => `<li><span>${esc(i.name)}</span><b>${i.count}</b></li>`).join('')}</ul>`;

const STYLE = `
:root{--bg:#fff;--fg:#241b15;--soft:#6b5f56;--line:#e7e0d8;--none:#f4f0ea;--claude:#257de0;--chatgpt:#f47230;--s1:#cce3fd;--s2:#84b9f3;--s3:#257de0;--s4:#0f4a96;--on1:#191919;--on2:#191919;--on3:#fff;--on4:#fff}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){--bg:#1b1613;--fg:#f3ece3;--soft:#b5a99d;--line:#3a312b;--none:#2a221d;--claude:#338ced;--chatgpt:#e76624;--s1:#0e3d7e;--s2:#1b64be;--s3:#519ced;--s4:#b6d5f8;--on1:#fff;--on2:#fff;--on3:#191919;--on4:#191919;color-scheme:dark}}
:root[data-theme="dark"]{--bg:#1b1613;--fg:#f3ece3;--soft:#b5a99d;--line:#3a312b;--none:#2a221d;--claude:#338ced;--chatgpt:#e76624;--s1:#0e3d7e;--s2:#1b64be;--s3:#519ced;--s4:#b6d5f8;--on1:#fff;--on2:#fff;--on3:#191919;--on4:#191919;color-scheme:dark}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--bg);color:var(--fg);font:16px/1.55 Geist,ui-sans-serif,system-ui,sans-serif;padding-left:max(20px,env(safe-area-inset-left,0px));padding-right:max(20px,env(safe-area-inset-right,0px))}
main{max-width:780px;margin:0 auto;padding-block:48px 72px}
h1,h2{margin:0;line-height:1.25;letter-spacing:-.015em;text-wrap:balance;font-weight:700}
h1{font-size:1.9rem}
h2{font-size:1.3rem;margin-top:52px;padding-top:20px;border-top:1px solid var(--line)}
p{margin:8px 0 0;max-width:68ch}
ul{margin:0;padding:0;list-style:none}
.soft{color:var(--soft)}
.big{display:flex;flex-wrap:wrap;gap:16px 56px;margin-top:28px}
.big b{display:block;font-size:3rem;line-height:1.1;font-weight:600;letter-spacing:-.03em}
.map{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:4px;max-width:560px;margin-top:20px}
.map li{aspect-ratio:1;border-radius:6px;padding:8%;display:flex;flex-direction:column;justify-content:space-between;background:var(--none);font-size:.8rem;line-height:1.1}
.map li:hover{outline:2px solid var(--fg);outline-offset:1px}
.map b{font-size:1.15rem;font-weight:600}
.map .s0{color:var(--soft)}.map .s0 b{font-weight:400}
.map .s1{background:var(--s1);color:var(--on1)}.map .s2{background:var(--s2);color:var(--on2)}
.map .s3{background:var(--s3);color:var(--on3)}.map .s4{background:var(--s4);color:var(--on4)}
.pairs{margin-top:16px;max-width:560px}
.pairs li{display:flex;justify-content:space-between;gap:20px;padding:8px 0;border-top:1px solid var(--line)}
.pairs li:first-child{border-top:0}
.key{display:flex;align-items:center;gap:8px;color:var(--soft)}
.key i{width:12px;height:12px;border-radius:3px}.key i+i,.key i:nth-of-type(2){margin-left:12px}
.claude{background:var(--claude)}.chatgpt{background:var(--chatgpt)}
.bars{margin-top:12px}
.bars li{display:grid;grid-template-columns:3.2em 7.2em minmax(0,1fr) 2.4em;gap:12px;align-items:center;padding:5px 0}
.bars li:hover{background:var(--none)}
.bars b,td{font-variant-numeric:tabular-nums}.bars b{text-align:right;font-weight:600}
.bar{display:flex;gap:2px;height:16px}.bar i{height:100%}.bar i:last-child{border-radius:0 4px 4px 0}
.cols{display:flex;align-items:flex-end;gap:2px;height:120px;margin-top:20px;border-bottom:1px solid var(--line)}
.cols li{flex:1;max-width:24px;background:var(--claude);border-radius:4px 4px 0 0}
.ends{max-width:none;display:flex;justify-content:space-between;color:var(--soft);font-size:.88rem}
details{margin-top:16px}summary{cursor:pointer;font-weight:600}
.wide{overflow-x:auto}table{border-collapse:collapse;margin-top:12px}th,td{text-align:left;padding:6px 24px 6px 0;border-top:1px solid var(--line);font-weight:400}thead th{border:0;color:var(--soft)}
:focus-visible{outline:2px solid var(--fg);outline-offset:3px;border-radius:4px}
@media (max-width:560px){.bars li{grid-template-columns:3.2em minmax(0,1fr) 2.4em}.bars .soft{display:none}.map b{font-size:.95rem}}
`;

/** The last 30 days, one column a day, the days with nothing included. */
function days(website: Website, now: Date): string {
  const at = new Map(website.days.map((d) => [d.day, d.count]));
  const list = Array.from({ length: 30 }, (_, i) => {
    const day = new Date(now.getTime() - (29 - i) * 86_400_000).toISOString().slice(0, 10);
    return { day, count: at.get(day) ?? 0 };
  });
  const most = Math.max(1, ...list.map((d) => d.count));
  return `<h2>Day by day</h2>
<p class="soft">Through the website, the last 30 days. The best day had ${downloads(Math.max(...list.map((d) => d.count)))}.</p>
<ul class="cols" aria-label="Downloads a day">${list
    .map(
      (d) =>
        `<li style="height:${((d.count / most) * 100).toFixed(1)}%" title="${shortDay(d.day)}: ${downloads(d.count)}"><span hidden>${d.count}</span></li>`,
    )
    .join('')}</ul>
<p class="ends"><span>${shortDay(list[0]!.day)}</span><span>${shortDay(list[29]!.day)}</span></p>`;
}

export function renderDownloads(input: {
  rows: readonly ReleaseRow[];
  website: Website | null;
  last: Since | null;
  now: Date;
}): string {
  const { rows, website, last, now } = input;
  const total = totalOf(rows);
  const all = total.claude + total.chatgpt;
  const counted = website ? sum(website.cantons.map((c) => c.claude + c.chatgpt)) : 0;
  const cantons = !website
    ? '<p>The website’s counts couldn’t be read this time. GitHub’s are below.</p>'
    : counted === 0
      ? `<p>Nothing counted yet. Each download through the website shows here, on its canton.</p>${map(website)}`
      : map(website);
  const when = now.toLocaleString('en-GB', {
    timeZone: 'Europe/Zurich',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="claude:viewport-fit-sides" content="cover">
<title>Taxpresso Downloads</title>
<meta name="claude:search" content="How many times Taxpresso, the free Swiss tax helper, was downloaded: a map of Switzerland with a count on each canton, the last 30 days, where the link was, and each version on GitHub. A plain statistics page. Also a download tracker or dashboard.">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Geist:wght@400;600;700&display=swap" rel="stylesheet">
<style>${STYLE}</style>
</head>
<body>
<main>
<h1>Taxpresso downloads</h1>
<p class="soft">${when}, Swiss time.</p>
<div class="big">
<div><b>${all}</b>on GitHub, all versions${last ? `<br><span class="soft">${last.more} more since ${shortDay(last.day)}</span>` : ''}</div>
<div><b>${website ? counted : '?'}</b>through the website, with the canton</div>
</div>

<h2>By canton</h2>
${cantons}
${website && counted ? days(website, now) : ''}
${website?.from.length ? `<h2>Where the link was</h2>\n${pairs(website.from)}` : ''}

<h2>By version, on GitHub</h2>
${bars(rows)}

<h2>How to read this</h2>
<p>A download through the website also counts on GitHub, so don’t add the two numbers up.</p>
<p>GitHub counts every download: people, robots, and our own checks after each release. The website leaves out robots and our automatic checks.</p>
<p>GitHub never says where a download comes from. Someone who takes the file on GitHub’s releases page has no canton here.</p>
<p>The canton is an estimate from the internet address. On a mobile network, or through a company’s, it can be the wrong one.</p>
</main>
</body>
</html>
`;
}
