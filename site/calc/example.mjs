// Prints the rows of src/three-a-example.ts and src/married-example.ts from the engine. Usage: node site/calc/example.mjs
import { bundle } from './build.mjs';

const code = Buffer.from(await bundle('engine.ts')).toString('base64');
const { everywhere, pairEverywhere } = await import(`data:text/javascript;base64,${code}`);
for (const r of everywhere({ canton: 'GE', salaries: [100_000], children: 0 }))
  console.log(`    { canton: '${r.canton}', tax: ${r.tax}, saving: ${r.saving} },`);
for (const r of pairEverywhere({ canton: 'GE', salaries: [100_000, 80_000] }))
  console.log(
    `    { canton: '${r.canton}', more: ${r.more} }, // ${r.apart.join(' + ')}, ${r.married}`,
  );
