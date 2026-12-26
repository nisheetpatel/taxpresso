// Writes the figures of the pages' written examples (src/*-example.ts) from the engine: run it after a
// change of rates or cantons, then `npx prettier --write site/src`. Usage: node site/calc/example.mjs
import { readFile, writeFile } from 'node:fs/promises';
import { bundle } from './build.mjs';

const code = Buffer.from(await bundle('engine.ts')).toString('base64');
const { CODES, communes, everywhere, pairEverywhere, taxIn } = await import(
  `data:text/javascript;base64,${code}`
);
/** Replaces parts of a written example; each must be there once. */
async function write(name, parts) {
  const file = new URL(`../src/${name}-example.ts`, import.meta.url);
  let text = await readFile(file, 'utf8');
  for (const [pattern, value] of parts) {
    const found = text.match(new RegExp(pattern, 'g'))?.length;
    if (found !== 1) throw new Error(`${name}: ${pattern} is there ${found ?? 0} times.`);
    text = text.replace(pattern, () => value);
  }
  await writeFile(file, text);
}
const q = (text) => `'${text.replaceAll("'", "\\'")}'`;
const list = (rows) => `rows: [\n${rows.join('\n')}\n  ],\n} as const`;
const ROWS = /rows: \[[\s\S]*\],\n\} as const/;

await write('three-a', [
  [
    ROWS,
    list(
      everywhere({ canton: 'GE', salaries: [100_000], children: 0 }).map(
        (r) => `{ canton: '${r.canton}', tax: ${r.tax}, saving: ${r.saving} },`,
      ),
    ),
  ],
]);
await write('married', [
  [
    ROWS,
    list(
      pairEverywhere({ canton: 'GE', salaries: [100_000, 80_000] }).map(
        (r) => `{ canton: '${r.canton}', more: ${r.more} },`,
      ),
    ),
  ],
]);

const all = CODES.flatMap((canton) =>
  communes(canton).map(({ slug, name }) => ({ canton, name, tax: taxIn(canton, slug, 100_000) })),
);
const count = (some) => new Set(some.map((p) => p.canton + p.name.split(',')[0])).size;
const place = (p) => `{ name: ${q(p.name)}, tax: ${p.tax} }`;
const rows = CODES.map((canton) =>
  all.filter((p) => p.canton === canton).sort((a, b) => a.tax - b.tax),
).sort((a, b) => a[0].tax - b[0].tax);
await write('communes', [
  [/count: \d+/, `count: ${count(all)}`],
  ...[
    ['GE', 'Genève'],
    ['ZH', 'Zürich'],
    ['TI', 'Bellinzona'],
  ].map(([canton, name]) => {
    const { tax } = all.find((p) => p.canton === canton && p.name === name);
    const [less, more] = [(p) => p.tax < tax, (p) => p.tax > tax].map((f) => count(all.filter(f)));
    return [
      new RegExp(`\\{ canton: '${canton}', name: '${name}'[^}]*\\}`),
      `{ canton: '${canton}', name: '${name}', tax: ${tax}, less: ${less}, more: ${more} }`,
    ];
  }),
  [
    ROWS,
    list(
      rows.map(
        (own) =>
          `{ canton: '${own[0].canton}', low: ${place(own[0])}, high: ${place(own.at(-1))} },`,
      ),
    ),
  ],
]);

// The page for people taxed at source.
const asking = Buffer.from(await bundle('ask-engine.ts')).toString('base64');
const { asked, askedEverywhere, difference } = await import(
  `data:text/javascript;base64,${asking}`
);
const pay = { canton: 'GE', salaries: [90_000] };
await write('ask', [
  [/\bneed: \d+,\n {2}\/\*\*/, `need: ${asked(pay).need},\n  /**`],
  [/after: -?\d+/, `after: ${difference(pay, 7258)}`],
  [ROWS, list(askedEverywhere(pay).map((r) => `{ canton: '${r.canton}', need: ${r.need} },`))],
]);

// The payout page.
const paying = Buffer.from(await bundle('payout-engine.ts')).toString('base64');
const payout = await import(`data:text/javascript;base64,${paying}`);
const out = { canton: 'GE', amount: 500_000, married: false };
const paid = payout.CODES.flatMap((canton) =>
  payout.communes(canton).map(({ slug, name }) => ({
    canton,
    name,
    tax: payout.payoutTax({ ...out, canton, commune: slug }).tax,
  })),
).sort((a, b) => a.tax - b.tax);
const end = (key, p) => [
  new RegExp(`${key}: \\{[^}]*\\}`),
  `${key}: { canton: '${p.canton}', name: ${q(p.name)}, tax: ${p.tax} }`,
];
await write('payout', [
  [
    /years: \[[^\]]*\]/,
    `years: [${payout.YEARS.map((n) => payout.spread(out, n).tax).join(', ')}]`,
  ],
  end('low', paid[0]),
  end('high', paid.at(-1)),
  [
    ROWS,
    list(payout.payoutEverywhere(out).map((r) => `{ canton: '${r.canton}', tax: ${r.tax} },`)),
  ],
]);
