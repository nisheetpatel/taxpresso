// The website's download address (api/download.mjs): it always sends the browser to the latest
// release's file, and counts the download by canton. Nothing here goes out: a fake stands in for
// Vercel's `track`.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import handler, { CANTONS, placeOf, sourceOf } from '../../api/download.mjs';
import { CANTONS as WORKING, NEXT_CANTONS } from '../src/cantons.ts';
import {
  CHATGPT_DOWNLOAD_URL,
  CHATGPT_RELEASE_FILE_URL,
  DOWNLOAD_URL,
  LANGS,
  RELEASE_FILE_URL,
  downloadPath,
} from '../src/content.ts';

const BROWSER =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Safari/605.1.15';

const inGeneva = {
  'user-agent': BROWSER,
  'x-vercel-ip-country': 'CH',
  'x-vercel-ip-country-region': 'GE',
  'x-forwarded-for': '192.0.2.7',
  referer: 'https://www.taxpresso.ch/fr/download/',
  cookie: 'a=b',
};

interface FakeRes {
  statusCode: number;
  headers: Record<string, string>;
  ended: boolean;
  setHeader(name: string, value: string): void;
  end(): void;
}

const fakeRes = (): FakeRes => ({
  statusCode: 200,
  headers: {},
  ended: false,
  setHeader(name, value) {
    this.headers[name.toLowerCase()] = value;
  },
  end() {
    this.ended = true;
  },
});

const env = { VERCEL_ENV: 'production' };

async function ask(
  file: string,
  headers: Record<string, string> = inGeneva,
  { method = 'GET', track = vi.fn().mockResolvedValue(undefined), wait = 1000 } = {},
) {
  const res = fakeRes();
  await handler({ method, url: `/api/download?file=${file}`, headers }, res, { env, track, wait });
  return { res, track };
}

describe('the download address', () => {
  it('sends the browser to the latest release’s file, for each app, and is never cached', async () => {
    for (const [file, url] of [
      ['claude', RELEASE_FILE_URL],
      ['chatgpt', CHATGPT_RELEASE_FILE_URL],
    ] as const) {
      const { res } = await ask(file);
      expect(res.statusCode, file).toBe(307);
      expect(res.headers.location, file).toBe(url);
      expect(res.headers['cache-control'], file).toBe('no-store');
      expect(res.ended, file).toBe(true);
    }
  });

  it('knows the file by the address the visitor asked for, too', async () => {
    const res = fakeRes();
    const track = vi.fn().mockResolvedValue(undefined);
    await handler({ method: 'GET', url: CHATGPT_DOWNLOAD_URL, headers: inGeneva }, res, {
      env,
      track,
    });
    expect(res.headers.location).toBe(CHATGPT_RELEASE_FILE_URL);
    expect(track.mock.calls[0]?.[1]).toMatchObject({ app: 'ChatGPT', canton: 'Geneva' });
  });

  it('is what both download links of the site reach', async () => {
    const vercel = JSON.parse(
      await readFile(path.join(import.meta.dirname, '..', '..', 'vercel.json'), 'utf8'),
    ) as { redirects: { source: string }[]; rewrites: object[] };
    expect(vercel.rewrites).toEqual([
      { source: DOWNLOAD_URL, destination: '/api/download?file=claude' },
      { source: CHATGPT_DOWNLOAD_URL, destination: '/api/download?file=chatgpt' },
    ]);
    // A redirect would answer first, and nothing would be counted.
    const redirected = vercel.redirects.map((r) => r.source);
    expect(redirected).not.toContain(DOWNLOAD_URL);
    expect(redirected).not.toContain(CHATGPT_DOWNLOAD_URL);
  });

  it('counts the app, the canton, the language and where the link was, and nothing else', async () => {
    const { track } = await ask('claude');
    expect(track).toHaveBeenCalledTimes(1);
    const [name, data, options] = track.mock.calls[0] as [string, object, { headers: object }];
    expect(name).toBe('Download');
    expect(data).toEqual({
      app: 'Claude',
      canton: 'Geneva',
      country: 'CH',
      from: 'Website',
      language: 'fr',
    });
    // Vercel tells one visitor from another by these two, as for a page view; no cookie goes along.
    expect(options.headers).toEqual({
      'user-agent': BROWSER,
      'x-forwarded-for': '192.0.2.7',
    });
    expect(JSON.stringify(data)).not.toContain('192.0.2.7');
  });

  it('reports to the site’s public address: a single deployment’s asks for a login', async () => {
    const vars: Record<string, string> = { VERCEL_ENV: 'production', VERCEL_URL: 'x.vercel.app' };
    const seen: (string | undefined)[] = [];
    const track = vi.fn(() => {
      seen.push(vars.VERCEL_WEB_ANALYTICS_ENDPOINT);
      return Promise.resolve();
    });
    await handler(
      { method: 'GET', url: '/api/download?file=claude', headers: inGeneva },
      fakeRes(),
      {
        env: vars,
        track,
      },
    );
    expect(seen).toEqual(['https://www.taxpresso.ch/_vercel/insights/event']);
  });

  it('counts nothing on a test deployment', async () => {
    const track = vi.fn().mockResolvedValue(undefined);
    const res = fakeRes();
    await handler({ method: 'GET', url: '/api/download?file=claude', headers: inGeneva }, res, {
      env: { VERCEL_ENV: 'preview' },
      track,
    });
    expect(track).not.toHaveBeenCalled();
    expect(res.headers.location).toBe(RELEASE_FILE_URL);
  });

  it('never keeps anyone from the file: counting may fail, or take too long', async () => {
    const boom = await ask('claude', inGeneva, {
      track: vi.fn().mockRejectedValue(new Error('x')),
    });
    expect(boom.res.headers.location).toBe(RELEASE_FILE_URL);
    const thrown = await ask('claude', inGeneva, {
      track: vi.fn(() => {
        throw new Error('x');
      }),
    });
    expect(thrown.res.headers.location).toBe(RELEASE_FILE_URL);
    const stuck = await ask('chatgpt', inGeneva, {
      track: vi.fn(() => new Promise<never>(() => {})),
      wait: 10,
    });
    expect(stuck.res.headers.location).toBe(CHATGPT_RELEASE_FILE_URL);
    // An address that isn't one of ours, or no headers at all: still the file.
    const odd = await ask('https://evil.example', {});
    expect(odd.res.headers.location).toBe(RELEASE_FILE_URL);
  });

  it('leaves out robots, link previews, command lines, prefetching and header checks', async () => {
    for (const ua of [
      'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
      'Mozilla/5.0 (Macintosh) facebookexternalhit/1.1',
      'Mozilla/5.0 (X11; Linux x86_64) HeadlessChrome/140.0 Safari/537.36',
      'curl/8.7.1',
      'python-requests/2.32',
      '',
    ]) {
      const { res, track } = await ask('claude', { ...inGeneva, 'user-agent': ua });
      expect(track, ua).not.toHaveBeenCalled();
      expect(res.headers.location, ua).toBe(RELEASE_FILE_URL);
    }
    const early = await ask('claude', { ...inGeneva, 'sec-purpose': 'prefetch;prerender' });
    expect(early.track).not.toHaveBeenCalled();
    const head = await ask('claude', inGeneva, { method: 'HEAD' });
    expect(head.track).not.toHaveBeenCalled();
    expect(head.res.headers.location).toBe(RELEASE_FILE_URL);
  });
});

describe('where a download comes from', () => {
  it('knows the 26 cantons by the names the site uses', () => {
    expect(Object.keys(CANTONS)).toHaveLength(26);
    for (const c of [...WORKING, ...NEXT_CANTONS]) expect(CANTONS[c.code], c.code).toBe(c.name.en);
  });

  it('says the canton, or plainly that it isn’t known', () => {
    const at = (country?: string, region?: string) =>
      placeOf({
        ...(country && { 'x-vercel-ip-country': country }),
        ...(region && { 'x-vercel-ip-country-region': region }),
      });
    expect(at('CH', 'VD')).toEqual({ canton: 'Vaud', country: 'CH' });
    expect(at('CH', 'CH-ZH')).toEqual({ canton: 'Zurich', country: 'CH' });
    expect(at('CH')).toEqual({ canton: 'Switzerland, canton unknown', country: 'CH' });
    expect(at('CH', 'XX')).toEqual({ canton: 'Switzerland, canton unknown', country: 'CH' });
    // Germany's Berlin is "BE", and so is the canton of Bern.
    expect(at('DE', 'BE')).toEqual({ canton: 'Outside Switzerland', country: 'DE' });
    expect(at()).toEqual({ canton: 'Unknown', country: 'Unknown' });
  });

  it('tells the site, in its language, from GitHub, another site and a direct link', () => {
    for (const { lang, path: p } of LANGS)
      expect(sourceOf(`https://www.taxpresso.ch${downloadPath(p)}`), lang).toEqual({
        from: 'Website',
        language: lang,
      });
    expect(sourceOf('https://taxpresso.ch/')).toEqual({ from: 'Website' });
    expect(sourceOf('https://github.com/')).toEqual({ from: 'GitHub' });
    expect(sourceOf('https://www.reddit.com/r/x')).toEqual({ from: 'Another site' });
    expect(sourceOf('https://nottaxpresso.ch/fr/')).toEqual({ from: 'Another site' });
    expect(sourceOf(undefined)).toEqual({ from: 'Direct link' });
    expect(sourceOf('not an address')).toEqual({ from: 'Direct link' });
  });
});
