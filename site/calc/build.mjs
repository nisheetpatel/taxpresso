// Bundles the pillar 3a page's script: the tax engine of the cantons that work (engine.ts) and the
// form around it (main.ts), as one file from the site's own address, loaded by that page only.
// What a sum doesn't need is left out: the questions, the forms, the vault and the server's settings.
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { inflateRawSync } from 'node:zlib';
import { build } from 'esbuild';
import ts from 'typescript';

const here = path.dirname(fileURLToPath(import.meta.url));

/** The rules packages of the cantons, but Geneva's, which has an engine of its own. */
const OTHERS = (await readdir(path.join(here, '../../packages'))).flatMap(
  (d) => /^rules-(?!ch$|ge$)([a-z]{2})$/.exec(d)?.[1] ?? [],
);
const ofCantons = (file) => new RegExp(String.raw`rules-(${OTHERS.join('|')})[/\\]src[/\\]${file}`);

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

/**
 * The cantons' source-tax tables are packed for node:zlib (rules-ch, source-tax/pack.ts), which a
 * browser doesn't have: they are unpacked here, and what reads them gets their bytes as they are.
 */
const unpacked = {
  name: 'unpacked-tables',
  setup(b) {
    b.onLoad({ filter: /source-tax[/\\]tariffs\.json$/ }, async (a) => {
      const data = JSON.parse(await readFile(a.path, 'utf8'));
      // The page compares without church tax: a file that always has it in (Jura) isn't read.
      if (data.church && !data.church.includes('N'))
        return { contents: JSON.stringify({ church: data.church }), loader: 'json' };
      // Geneva's file has a form of its own, which isn't deflated.
      if ('minimum' in data)
        data.rates = inflateRawSync(Buffer.from(data.rates, 'base64')).toString('base64');
      return { contents: JSON.stringify(data), loader: 'json' };
    });
    b.onResolve({ filter: /^node:zlib$/ }, () => ({ path: 'zlib', namespace: 'browser' }));
    b.onLoad({ filter: /.*/, namespace: 'browser' }, () => ({
      contents:
        'export const inflateRawSync = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));' +
        'export const deflateRawSync = undefined;',
      loader: 'js',
    }));
  },
};

/**
 * What a page never reads, so that a phone doesn't load it: the pages work out 2026 only, Geneva's
 * own source-tax tables serve one page (`asks`), for 2026, and a page shows figures: never the
 * engine's explanations, the forms' lines nor the list of official documents (calc.test.ts
 * compares the figures with the engine's).
 */
const unread = (asks, pays) => ({
  name: 'unread',
  setup(b) {
    b.onLoad({ filter: ofCantons(String.raw`2025[/\\]communes\.ts$`) }, async (a) => {
      const names = [...(await readFile(a.path, 'utf8')).matchAll(/^export const (\w+)/gm)];
      if (!names.length) throw new Error(`${a.path}: no list to leave out`);
      const empty = names.map(([, n]) => `export const ${n} = { source: '', value: [] };`);
      return { contents: empty.join('\n'), loader: 'js' };
    });
    // The names of the forms' lines, in German and Italian.
    b.onLoad({ filter: /rules-ch[/\\]src[/\\]words[/\\]label-list\.ts$/ }, () => ({
      contents: 'export const LABELS = {};',
      loader: 'js',
    }));
    // The explanations: sentences, or functions that give one.
    b.onLoad({ filter: /rules-[a-z]{2}[/\\]src[/\\](engine[/\\])?explain\.ts$/ }, async (a) => {
      const names = [
        ...(await readFile(a.path, 'utf8')).matchAll(/^export (?:const|function) (\w+)/gm),
      ];
      if (!names.length) throw new Error(`${a.path}: no text to leave out`);
      return {
        contents: [
          "const none = { en: '', fr: '', de: '', it: '' };",
          'const any = new Proxy(() => none, {',
          "  get: (_, k) => (k === Symbol.toPrimitive ? () => '' : typeof k === 'string' ? any : undefined),",
          '});',
          ...names.map(([, n]) => `export const ${n} = any;`),
        ].join('\n'),
        loader: 'js',
      };
    });
    // The tax on a lump sum from the 2nd pillar or pillar 3a, a tax apart that one page shows
    // (`pays`): the cantons' laws, and the engine they share, which then gives the return
    // as it is.
    const laws = (options, load) => pays || b.onLoad(options, load);
    laws({ filter: ofCantons(String.raw`capital\.ts$`) }, async (a) => {
      const names = [
        ...(await readFile(a.path, 'utf8')).matchAll(/^export (?:const|function) (\w+)/gm),
      ];
      if (!names.length) throw new Error(`${a.path}: no law to leave out`);
      return {
        contents: names.map(([, n]) => `export const ${n} = {};`).join('\n'),
        loader: 'js',
      };
    });
    laws({ filter: /rules-ch[/\\]src[/\\]capital[/\\]in-canton\.ts$/ }, async (a) => {
      const passes = {
        lumpSumReturn: '(input, _law, compute) => compute(input)',
        lumpSumView: '(view) => view',
        lumpSumLines: '() => []',
      };
      const names = [
        ...(await readFile(a.path, 'utf8')).matchAll(/^export (?:const|function) (\w+)/gm),
      ].map(([, n]) => n);
      for (const n of Object.keys(passes))
        if (!names.includes(n)) throw new Error(`${a.path}: no ${n} to pass through`);
      return {
        contents: names.map((n) => `export const ${n} = ${passes[n] ?? '{}'};`).join('\n'),
        loader: 'js',
      };
    });
    // The list of official documents, and Geneva's links to them.
    b.onLoad(
      { filter: /rules-[a-z]{2}[/\\]src[/\\](law[/\\])?official-documents\.ts$/ },
      async (a) => {
        const source = await readFile(a.path, 'utf8');
        const names = [...source.matchAll(/^export (const|function) (\w+)/gm)];
        if (!names.length) throw new Error(`${a.path}: no list to leave out`);
        const empty = names.map(
          ([, kind, n]) => `export const ${n} = ${kind === 'const' ? '{}' : '() => []'};`,
        );
        return { contents: empty.join('\n'), loader: 'js' };
      },
    );
    const tables = asks ? '2025' : '20\\d\\d';
    const filter = new RegExp(
      `data[/\\\\]ge[/\\\\]${tables}[/\\\\]source-tax[/\\\\]tariffs\\.json$`,
    );
    b.onLoad({ filter }, () => ({ contents: '{"church":[],"tariffs":{}}', loader: 'json' }));
  },
});

const LANGUAGES = 'de en fr it';

/** The parts of an engine's file that only say something, in the app's four languages. */
function sentences(source) {
  const found = [];
  const visit = (node) => {
    // t('...', '...', '...', '...'): one text in four languages (rules-ch, core/text.ts).
    if (
      ts.isCallExpression(node) &&
      ts.isIdentifier(node.expression) &&
      node.expression.text === 't' &&
      node.arguments.length === 4
    )
      return void found.push([node, `t('','','','')`]);
    // { en: '...', fr: '...', de: '...', it: '...' }
    if (
      ts.isObjectLiteralExpression(node) &&
      node.properties.length === 4 &&
      node.properties.every(
        (x) =>
          ts.isPropertyAssignment(x) &&
          (ts.isStringLiteralLike(x.initializer) || ts.isTemplateExpression(x.initializer)),
      ) &&
      node.properties
        .map((x) => x.name.getText(source))
        .sort()
        .join(' ') === LANGUAGES
    )
      return void found.push([node, `{en:'',fr:'',de:'',it:''}`]);
    ts.forEachChild(node, visit);
  };
  visit(source);
  return found;
}

/**
 * The engines explain every figure as they go, in four languages: half of their text. These pages
 * show the figures alone, so the sentences stay out (calc.test.ts compares every figure).
 */
const unsaid = {
  name: 'unsaid',
  setup(b) {
    b.onLoad({ filter: /packages[/\\]rules-[a-z]{2}[/\\]src[/\\].*\.ts$/ }, async (a) => {
      const text = await readFile(a.path, 'utf8');
      const source = ts.createSourceFile(a.path, text, ts.ScriptTarget.Latest);
      let [out, from] = ['', 0];
      for (const [node, instead] of sentences(source)) {
        out += text.slice(from, node.getStart(source)) + instead;
        from = node.end;
      }
      return { contents: out + text.slice(from), loader: 'ts' };
    });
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
    plugins: [
      without,
      unread(entry.startsWith('ask'), entry.startsWith('payout')),
      unpacked,
      unsaid,
    ],
    // pack.ts hands the packed text to inflateRawSync through Buffer: here it goes as it is.
    define: { 'Buffer.from': '__text' },
    banner: { js: 'const __text=(s)=>s;' },
  });
  return r.outputFiles[0].text;
}
