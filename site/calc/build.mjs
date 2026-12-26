// Bundles the pillar 3a page's script: the tax engine of the twelve cantons (engine.ts) and the
// form around it (main.ts), as one file from the site's own address, loaded by that page only.
// What a sum doesn't need is left out: the questions, the forms, the vault and the server's settings.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const here = path.dirname(fileURLToPath(import.meta.url));

const without = {
  name: 'without-the-app',
  setup(b) {
    b.onResolve(
      { filter: /^@taxpresso\/(questionnaire|filing-[a-z]+|ledger|intake)$|\/config\.js$/ },
      (a) => ({ path: a.path, namespace: 'left-out' }),
    );
    b.onLoad({ filter: /.*/, namespace: 'left-out' }, () => ({
      contents: 'module.exports = {}',
      loader: 'js',
    }));
  },
};

/** The text of the bundle: `entry` is main.ts for the page, engine.ts for its numbers at build time. */
export async function bundle(entry) {
  const r = await build({
    entryPoints: [path.join(here, entry)],
    bundle: true,
    minify: true,
    format: 'esm',
    platform: 'browser',
    target: 'es2022',
    charset: 'utf8',
    legalComments: 'none',
    write: false,
    logLevel: 'error',
    plugins: [without],
  });
  return r.outputFiles[0].text;
}
