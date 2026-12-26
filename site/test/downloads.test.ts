// The downloads page of the maintainers (site/scripts/downloads.mjs): GitHub's counts and the
// website's, added up. Made-up numbers; nothing is fetched here.
import { describe, expect, it } from 'vitest';
import { CANTONS } from '../../api/download.mjs';
import {
  TILES,
  byRelease,
  renderDownloads,
  sinceLast,
  totalOf,
  websiteOf,
} from '../src/downloads.ts';

const releases = [
  {
    tag_name: 'v0.2.0',
    published_at: '2026-11-25T21:28:45Z',
    draft: false,
    assets: [
      { name: 'taxpresso-0.2.0.mcpb', download_count: 4 },
      { name: 'taxpresso.mcpb', download_count: 9 },
    ],
  },
  {
    tag_name: 'v0.2.2',
    published_at: '2026-11-29T07:19:38Z',
    draft: false,
    assets: [
      { name: 'taxpresso-0.2.2.mcpb', download_count: 3 },
      { name: 'taxpresso.mcpb', download_count: 32 },
      { name: 'taxpresso-chatgpt-0.2.2.zip', download_count: 2 },
      { name: 'taxpresso-chatgpt.zip', download_count: 8 },
      { name: 'notes.txt', download_count: 100 },
    ],
  },
  { tag_name: 'v9.9.9', published_at: null, draft: true, assets: [] },
];

const website = {
  cantons: [
    { name: 'Geneva', claude: 7, chatgpt: 2 },
    { name: 'Vaud', claude: 1, chatgpt: 0 },
    { name: 'Outside Switzerland', claude: 3, chatgpt: 0 },
  ],
  from: [
    { name: 'Website', count: 11 },
    { name: 'GitHub', count: 2 },
  ],
  days: [
    { day: '2026-12-27', count: 9 },
    { day: '2026-12-29', count: 4 },
  ],
};

const now = new Date('2026-12-29T12:00:00Z');

describe('the downloads page', () => {
  it('adds up each published release, by app, the newest first', () => {
    const rows = byRelease(releases);
    expect(rows).toEqual([
      { version: '0.2.2', day: '2026-11-29', claude: 35, chatgpt: 10 },
      { version: '0.2.0', day: '2026-11-25', claude: 13, chatgpt: 0 },
    ]);
    expect(totalOf(rows)).toEqual({ claude: 48, chatgpt: 10 });
  });

  it('compares with the last count of an earlier day', () => {
    const history = [
      { day: '2026-12-26', claude: 40, chatgpt: 9 },
      { day: '2026-12-28', claude: 45, chatgpt: 10 },
      { day: '2026-12-29', claude: 47, chatgpt: 10 },
    ];
    expect(sinceLast({ claude: 48, chatgpt: 10 }, history, '2026-12-29')).toEqual({
      day: '2026-12-28',
      more: 3,
    });
    expect(sinceLast({ claude: 48, chatgpt: 10 }, [], '2026-12-29')).toBeNull();
  });

  it('reads Vercel’s answers: one row a value, and refuses a shape it doesn’t know', () => {
    // As the live service answered on 26 December 2026: the column is named after the property.
    const row = (name: string, count: number, property = 'canton') => ({
      [`eventData/${property}`]: name,
      count,
      visitors: 1,
    });
    expect(
      websiteOf({
        claude: [row('Vaud', 1), row('Geneva', 7)],
        chatgpt: [row('Geneva', 2), row('Uri', 1)],
        from: [row('GitHub', 2, 'from'), row('Website', 9, 'from')],
        days: [{ timestamp: '2026-12-27T00:00:00.000Z', count: 11, visitors: 8 }],
      }),
    ).toEqual({
      cantons: [
        { name: 'Geneva', claude: 7, chatgpt: 2 },
        { name: 'Vaud', claude: 1, chatgpt: 0 },
        { name: 'Uri', claude: 0, chatgpt: 1 },
      ],
      from: [
        { name: 'Website', count: 9 },
        { name: 'GitHub', count: 2 },
      ],
      days: [{ day: '2026-12-27', count: 11 }],
    });
    const none = { claude: [], chatgpt: [], from: [], days: [] };
    expect(() => websiteOf({ ...none, claude: [{ canton: 'Vaud', count: 1 }] })).toThrow(/shape/);
  });

  it('gives every canton one tile of its own', () => {
    expect(TILES.map((t) => t.code).sort()).toEqual(Object.keys(CANTONS).sort());
    expect(new Set(TILES.map((t) => `${t.row}/${t.column}`)).size).toBe(26);
  });

  it('shows each canton’s count, and says what the numbers can’t', () => {
    const html = renderDownloads({ rows: byRelease(releases), website, last: null, now });
    expect(html).toContain('<b>58</b>');
    expect(html).toMatch(/title="Geneva: 9 downloads, 7 for Claude and 2 for ChatGPT"/);
    expect(html).toMatch(/title="Zurich: 0 downloads"/);
    expect(html).toContain('Outside Switzerland');
    expect(html).toContain('GitHub never says where');
    expect(html).not.toMatch(/undefined|NaN|[–—]/);
  });

  it('draws the ten newest versions, the older ones on one line, and all of them in the table', () => {
    const rows = Array.from({ length: 13 }, (_, i) => ({
      version: `0.${20 - i}.0`,
      day: '2026-12-01',
      claude: 1,
      chatgpt: 1,
    }));
    const html = renderDownloads({ rows, website, last: null, now });
    const drawn = /<ul class="bars">(.*?)<\/ul>/s.exec(html)![1]!;
    expect(drawn.match(/<li /g)).toHaveLength(11);
    expect(drawn).toContain('title="Older: 6 downloads, 3 for Claude and 3 for ChatGPT"');
    expect(html.match(/<tr><th scope="row">/g)).toHaveLength(13);
  });

  it('works before anything is counted, and without the website’s numbers', () => {
    const none = { cantons: [], from: [], days: [] };
    const empty = renderDownloads({ rows: byRelease(releases), website: none, last: null, now });
    expect(empty).toContain('Nothing counted yet');
    const without = renderDownloads({ rows: byRelease(releases), website: null, last: null, now });
    expect(without).toContain('The website’s counts couldn’t be read');
    for (const html of [empty, without]) expect(html).not.toMatch(/undefined|NaN/);
  });

  it('never lets a name from outside write into the page', () => {
    const odd = { ...website, cantons: [{ name: '<script>x</script>', claude: 1, chatgpt: 0 }] };
    const html = renderDownloads({ rows: byRelease(releases), website: odd, last: null, now });
    expect(html).not.toContain('<script>x');
  });
});
