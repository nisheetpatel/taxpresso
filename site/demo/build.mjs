// Bundles the demo page's two scripts: the conversation (chat.ts), and the real dashboard of the
// app on its recording (ui/src/demo), which runs in a frame.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const here = path.dirname(fileURLToPath(import.meta.url));

/** The bundled files of one entry, by extension: { js, css }. */
async function bundle(entry) {
  const r = await build({
    entryPoints: [entry],
    outdir: here,
    bundle: true,
    minify: true,
    format: 'esm',
    platform: 'browser',
    target: 'es2022',
    charset: 'utf8',
    legalComments: 'none',
    write: false,
    logLevel: 'error',
    define: { __TAXPRESSO_DISTRIBUTION__: '"mcpb"' },
  });
  return Object.fromEntries(r.outputFiles.map((f) => [path.extname(f.path).slice(1), f.text]));
}

export const chatScript = async () => (await bundle(path.join(here, 'chat.ts'))).js;
export const dashboardFiles = () =>
  bundle(path.join(here, '..', '..', 'ui', 'src', 'demo', 'main.tsx'));
