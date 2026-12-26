// The website's download address (/download/taxpresso.mcpb and /download/taxpresso-chatgpt.zip, by
// vercel.json's rewrites): it sends the browser to the latest release's file on GitHub, and counts
// the download in Vercel Web Analytics, where the visits are counted too: the app, the canton or
// country, the site's language and where the link was. The canton is Vercel's estimate from the IP
// address; the count holds no IP address, and no cookie is set or read.
//
// Counting never keeps anyone from the file: whatever goes wrong there, the redirect goes out.
// Read the counts with scripts/downloads.mjs, or in Vercel: Analytics, Events, "Download".
import { track as vercelTrack } from '@vercel/analytics/server';

const LATEST = 'https://github.com/nisheetpatel/taxpresso/releases/latest/download/';
const FILES = {
  claude: { app: 'Claude', url: `${LATEST}taxpresso.mcpb` },
  chatgpt: { app: 'ChatGPT', url: `${LATEST}taxpresso-chatgpt.zip` },
};

export const EVENT = 'Download';

/**
 * Where the counts go. Vercel's package would post them to this deployment's own address
 * (VERCEL_URL), which asks for a login on this project: they would be lost without a word.
 */
const COUNTER = 'https://www.taxpresso.ch/_vercel/insights/event';

/** The 26 cantons, by the region part of their ISO 3166-2 code, as the site names them in English. */
export const CANTONS = {
  AG: 'Aargau',
  AI: 'Appenzell Innerrhoden',
  AR: 'Appenzell Ausserrhoden',
  BE: 'Bern',
  BL: 'Basel-Landschaft',
  BS: 'Basel-Stadt',
  FR: 'Fribourg',
  GE: 'Geneva',
  GL: 'Glarus',
  GR: 'Graubünden',
  JU: 'Jura',
  LU: 'Lucerne',
  NE: 'Neuchâtel',
  NW: 'Nidwalden',
  OW: 'Obwalden',
  SG: 'St. Gallen',
  SH: 'Schaffhausen',
  SO: 'Solothurn',
  SZ: 'Schwyz',
  TG: 'Thurgau',
  TI: 'Ticino',
  UR: 'Uri',
  VD: 'Vaud',
  VS: 'Valais',
  ZG: 'Zug',
  ZH: 'Zurich',
};

/** The canton and country Vercel worked out for the request (its x-vercel-ip-* headers). */
export function placeOf(headers) {
  const country = String(headers['x-vercel-ip-country'] || '').toUpperCase();
  if (!/^[A-Z]{2}$/.test(country)) return { canton: 'Unknown', country: 'Unknown' };
  if (country !== 'CH') return { canton: 'Outside Switzerland', country };
  const region = String(headers['x-vercel-ip-country-region'] || '')
    .toUpperCase()
    .replace(/^CH-/, '');
  const canton = Object.hasOwn(CANTONS, region) ? CANTONS[region] : 'Switzerland, canton unknown';
  return { canton, country };
}

/** Where the link was, from the referring address: only the kind of place, never the address. */
export function sourceOf(referer) {
  let url;
  try {
    url = new URL(referer);
  } catch {
    return { from: 'Direct link' };
  }
  if (/^(www\.)?taxpresso\.ch$/.test(url.hostname)) {
    const language = /^\/(en|fr|de|it|es|pt)\//.exec(url.pathname)?.[1];
    return { from: 'Website', ...(language && { language }) };
  }
  return { from: url.hostname === 'github.com' ? 'GitHub' : 'Another site' };
}

const ROBOT =
  /bot|crawl|spider|slurp|preview|headless|lighthouse|facebookexternalhit|embedly|whatsapp|monitor/i;

/** Someone's browser asking for the file: no robot, link preview, command line or prefetch. */
function isPerson(method, headers) {
  const ua = String(headers['user-agent'] || '');
  if (method !== 'GET' || !ua.startsWith('Mozilla/') || ROBOT.test(ua)) return false;
  return !/prefetch|prerender/i.test(`${headers['sec-purpose'] || ''} ${headers.purpose || ''}`);
}

/** Counts one download, giving up after `wait` milliseconds. Never throws. */
async function count(app, headers, { env, track, wait }) {
  let timer;
  try {
    env.VERCEL_WEB_ANALYTICS_ENDPOINT = COUNTER;
    // Vercel tells one visitor from another by these two, as for a page view.
    const visitor = {
      'user-agent': headers['user-agent'],
      'x-forwarded-for': headers['x-forwarded-for'],
    };
    const data = { app, ...placeOf(headers), ...sourceOf(headers.referer) };
    await Promise.race([
      track(EVENT, data, { headers: visitor }),
      new Promise((resolve) => {
        timer = setTimeout(resolve, wait);
      }),
    ]);
  } catch {
    // Not counted. The file matters more.
  } finally {
    clearTimeout(timer);
  }
}

export default async function handler(
  req,
  res,
  { env = process.env, track = vercelTrack, wait = 1000 } = {},
) {
  const headers = req.headers || {};
  const file = /[?&]file=chatgpt\b|taxpresso-chatgpt\.zip/.test(req.url || '')
    ? FILES.chatgpt
    : FILES.claude;
  if (env.VERCEL_ENV === 'production' && isPerson(req.method, headers))
    await count(file.app, headers, { env, track, wait });
  res.statusCode = 307;
  res.setHeader('location', file.url);
  res.setHeader('cache-control', 'no-store');
  res.end();
}
