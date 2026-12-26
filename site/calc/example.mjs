// Prints the rows of src/three-a-example.ts, src/married-example.ts and src/communes-example.ts from the engine. Usage: node site/calc/example.mjs
import { bundle } from './build.mjs';

const code = Buffer.from(await bundle('engine.ts')).toString('base64');
const { CODES, communes, everywhere, pairEverywhere, taxIn } = await import(
  `data:text/javascript;base64,${code}`
);
for (const r of everywhere({ canton: 'GE', salaries: [100_000], children: 0 }))
  console.log(`    { canton: '${r.canton}', tax: ${r.tax}, saving: ${r.saving} },`);
for (const r of pairEverywhere({ canton: 'GE', salaries: [100_000, 80_000] }))
  console.log(
    `    { canton: '${r.canton}', more: ${r.more} }, // ${r.apart.join(' + ')}, ${r.married}`,
  );

const all = CODES.flatMap((canton) =>
  communes(canton).map(({ slug, name }) => ({ canton, name, tax: taxIn(canton, slug, 100_000) })),
);
const count = (some) => new Set(some.map((p) => p.canton + p.name.split(',')[0])).size;
console.log(`  count: ${count(all)},`);
for (const [canton, name] of [
  ['GE', 'Genève'],
  ['ZH', 'Zürich'],
  ['TI', 'Bellinzona'],
]) {
  const { tax } = all.find((p) => p.canton === canton && p.name === name);
  const [less, more] = [(p) => p.tax < tax, (p) => p.tax > tax].map((f) => count(all.filter(f)));
  console.log(
    `    { canton: '${canton}', name: '${name}', tax: ${tax}, less: ${less}, more: ${more} },`,
  );
}
const place = (p) => `{ name: '${p.name}', tax: ${p.tax} }`;
const rows = CODES.map((canton) =>
  all.filter((p) => p.canton === canton).sort((a, b) => a.tax - b.tax),
).sort((a, b) => a[0].tax - b[0].tax);
for (const own of rows)
  console.log(
    `    { canton: '${own[0].canton}', low: ${place(own[0])}, high: ${place(own.at(-1))} },`,
  );

// The page for people taxed at source (src/ask-example.ts).
const asking = Buffer.from(await bundle('ask-engine.ts')).toString('base64');
const { asked, askedEverywhere, difference } = await import(
  `data:text/javascript;base64,${asking}`
);
const pay = { canton: 'GE', salaries: [90_000] };
console.log(`  need: ${asked(pay).need},\n  after: ${difference(pay, 7258)},`);
for (const r of askedEverywhere(pay))
  console.log(`    { canton: '${r.canton}', need: ${r.need} },`);

// The payout page (src/payout-example.ts).
const paying = Buffer.from(await bundle('payout-engine.ts')).toString('base64');
const payout = await import(`data:text/javascript;base64,${paying}`);
const out = { canton: 'GE', amount: 500_000, married: false };
console.log(`  years: [${payout.YEARS.map((n) => payout.spread(out, n).tax).join(', ')}],`);
const paid = payout.CODES.flatMap((canton) =>
  payout.communes(canton).map(({ slug, name }) => ({
    canton,
    name,
    tax: payout.payoutTax({ ...out, canton, commune: slug }).tax,
  })),
).sort((a, b) => a.tax - b.tax);
for (const [key, p] of [
  ['low', paid[0]],
  ['high', paid.at(-1)],
])
  console.log(`  ${key}: { canton: '${p.canton}', name: '${p.name}', tax: ${p.tax} },`);
for (const r of payout.payoutEverywhere(out))
  console.log(`    { canton: '${r.canton}', tax: ${r.tax} },`);
