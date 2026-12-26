// Prints the rows of src/three-a-example.ts from the engine. Usage: node site/calc/example.mjs
import { bundle } from './build.mjs';

const code = Buffer.from(await bundle('engine.ts')).toString('base64');
const { everywhere } = await import(`data:text/javascript;base64,${code}`);
for (const r of everywhere({ canton: 'GE', salaries: [100_000], children: 0 }))
  console.log(`    { canton: '${r.canton}', tax: ${r.tax}, saving: ${r.saving} },`);
