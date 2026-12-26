#!/usr/bin/env node
// Dev tool, never shipped: how many people download Taxpresso, and from which cantons. It adds up
// GitHub's download counts (public) and the website's own (api/download.mjs, kept in Vercel Web
// Analytics), prints them, and writes a page and the day's totals into private/, which git ignores.
//
//   node site/scripts/downloads.mjs [--out <folder>]
//
// The website's counts are read with Vercel's own command-line tool, signed in on this computer
// (`npx vercel login` once). Without it, GitHub's counts still show.
import { execFile } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { parseArgs, promisify } from 'node:util';
import { EVENT } from '../../api/download.mjs';
import { byRelease, renderDownloads, sinceLast, totalOf, websiteOf } from '../src/downloads.ts';

const run = promisify(execFile);
const root = path.join(import.meta.dirname, '..', '..');
const { values: args } = parseArgs({ options: { out: { type: 'string' } } });
const out = path.resolve(args.out ?? path.join(root, 'private'));

/** The day the website began to count, and Vercel's limit for a day-by-day answer. */
const FIRST_DAY = '2026-12-26';
const MOST_DAYS = 60;
/** Pinned, and old enough: never the version published this morning. */
const VERCEL = 'vercel@69.0.0';

const now = new Date();
const dayOf = (date) => date.toISOString().slice(0, 10);
const daysFrom = (date, n) => dayOf(new Date(date.getTime() + n * 86_400_000));

async function readReleases() {
  const res = await fetch(
    'https://api.github.com/repos/nisheetpatel/taxpresso/releases?per_page=100',
    { headers: { accept: 'application/vnd.github+json', 'user-agent': 'taxpresso-downloads' } },
  );
  if (!res.ok) throw new Error(`GitHub answered ${res.status}.`);
  return res.json();
}

/** Which Vercel project: site/.vercel/project.json, of this folder or of the main checkout. */
async function readProject() {
  const { stdout } = await run('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], {
    cwd: root,
  });
  for (const base of [root, path.dirname(stdout.trim())]) {
    try {
      return JSON.parse(await readFile(path.join(base, 'site/.vercel/project.json'), 'utf8'));
    } catch {
      // Not in this one.
    }
  }
  throw new Error('site/.vercel/project.json is missing (run `npx vercel link` in site/).');
}

async function readWebsite() {
  const project = await readProject();
  const ask = async (by, since, app) => {
    const query = {
      projectId: project.projectId,
      teamId: project.orgId,
      since,
      until: daysFrom(now, 1),
      limit: '100',
      by,
      filter: `eventName eq '${EVENT}'${app ? ` and eventData/app eq '${app}'` : ''}`,
    };
    const { stdout } = await run(
      'npx',
      [
        '--yes',
        VERCEL,
        'api',
        '/v1/query/web-analytics/events/aggregate',
        '--raw',
        ...Object.entries(query).flatMap(([key, value]) => ['-q', `${key}=${value}`]),
      ],
      { cwd: out, timeout: 90_000 },
    );
    return JSON.parse(stdout).data;
  };
  const recent = [FIRST_DAY, daysFrom(now, -MOST_DAYS)].sort().at(-1);
  const canton = 'eventData/canton';
  // The first on its own: npx fetches the tool the first time.
  const claude = await ask(canton, FIRST_DAY, 'Claude');
  const [chatgpt, from, days] = await Promise.all([
    ask(canton, FIRST_DAY, 'ChatGPT'),
    ask('eventData/from', FIRST_DAY),
    ask('day', recent),
  ]);
  return websiteOf({ claude, chatgpt, from, days });
}

await mkdir(out, { recursive: true });
const rows = byRelease(await readReleases());
const total = totalOf(rows);
let website = null;
try {
  website = await readWebsite();
} catch (error) {
  console.error(`The website's counts couldn't be read: ${error.message.split('\n')[0]}`);
}

const kept = path.join(out, 'downloads-history.json');
const history = JSON.parse(await readFile(kept, 'utf8').catch(() => '[]'));
const today = dayOf(now);
const last = sinceLast(total, history, today);
const snapshots = [...history.filter((s) => s.day !== today), { day: today, ...total }];
await writeFile(kept, `${JSON.stringify(snapshots, null, 2)}\n`);
const page = path.join(out, 'downloads.html');
await writeFile(page, renderDownloads({ rows, website, last, now }));

const all = total.claude + total.chatgpt;
console.log(`GitHub, all versions: ${all} (Claude ${total.claude}, ChatGPT ${total.chatgpt})`);
if (last) console.log(`  ${last.more} more since ${last.day}`);
for (const r of rows.slice(0, 5)) console.log(`  ${r.version}: ${r.claude} + ${r.chatgpt}`);
if (website) {
  const counted = totalOf(website.cantons);
  console.log(`Through the website: ${counted.claude + counted.chatgpt}`);
  for (const c of website.cantons) console.log(`  ${c.name}: ${c.claude} + ${c.chatgpt}`);
}
console.log(page);
