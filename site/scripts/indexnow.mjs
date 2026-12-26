#!/usr/bin/env node
// Dev tool, never shipped: tells the search engines that take IndexNow (Bing, whose index ChatGPT's
// search and Copilot read, Seznam, Naver, Yandex) which pages of the website are new or changed.
// It sends the public addresses in the live sitemap and nothing else. No account: the key is a
// public file of the site (site/src/indexnow.ts), which shows that the site is ours.
//
//   node site/scripts/indexnow.mjs [--only /en/3a/,/de/3a/]      after a deploy that changes pages
import { parseArgs } from 'node:util';
import { BASE_URL } from '../src/content.ts';
import { INDEXNOW_KEY } from '../src/indexnow.ts';

const { values: args } = parseArgs({ options: { only: { type: 'string' } } });
const keyLocation = `${BASE_URL}/${INDEXNOW_KEY}.txt`;
const get = async (url) => {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  return res.text();
};
if ((await get(keyLocation)).trim() !== INDEXNOW_KEY)
  throw new Error(`${keyLocation} doesn't hold the key: deploy the site first.`);
const sitemap = await get(`${BASE_URL}/sitemap.xml`);
const only = args.only?.split(',').map((p) => new URL(p, BASE_URL).href);
const urlList = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)]
  .map((m) => m[1])
  .filter((url) => !only || only.includes(url));
if (!urlList.length) throw new Error('No page of the sitemap matches.');
const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'content-type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host: new URL(BASE_URL).host, key: INDEXNOW_KEY, keyLocation, urlList }),
});
console.log(`${urlList.length} pages: HTTP ${res.status} ${res.statusText}`);
// 200: taken. 202: taken, the key is still to be checked.
if (![200, 202].includes(res.status)) process.exitCode = 1;
