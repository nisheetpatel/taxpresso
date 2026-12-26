// The tables of tax at source are big (one row a franc in some cantons): only the extension reads
// them, by a path of their own (@taxpresso/rules-ch/source-tax-tables). The website bundles the tax
// engine for the browser and has no use for them, so nothing it imports may lead to them.
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const TABLES = 'packages/rules-ch/src/source-tax/tables.ts';

/** The file an import stands for; undefined for a package from npm, a built-in or a data file. */
function fileOf(from: string, name: string): string | undefined {
  if (name.startsWith('.')) {
    const file = path.join(path.dirname(from), name.replace(/\.js$/, '.ts'));
    return file.endsWith('.ts') && existsSync(file) ? file : undefined;
  }
  const [, pkg, sub] = /^@taxpresso\/([a-z0-9-]+)(?:\/(.+))?$/.exec(name) ?? [];
  if (!pkg) return undefined;
  const { exports } = JSON.parse(
    readFileSync(path.join(ROOT, 'packages', pkg, 'package.json'), 'utf8'),
  ) as { exports: Record<string, string> };
  const target = exports[sub ? `./${sub}` : '.'];
  return target ? path.join(ROOT, 'packages', pkg, target) : undefined;
}

/** Every source file a file brings along, itself included; types alone bring nothing. */
function reach(entries: string[]): Set<string> {
  const seen = new Set<string>();
  const todo = entries.map((e) => path.join(ROOT, e));
  while (todo.length) {
    const file = todo.pop()!;
    if (seen.has(file)) continue;
    seen.add(file);
    const text = readFileSync(file, 'utf8');
    for (const m of text.matchAll(
      /^(?:import|export)\s+(?!type\b)(?:[^;'"]*?\sfrom\s+)?['"]([^'"]+)['"]/gm,
    )) {
      const next = fileOf(file, m[1]!);
      if (next) todo.push(next);
    }
  }
  return new Set([...seen].map((f) => path.relative(ROOT, f)));
}

describe('who reads the tables of tax at source', () => {
  it('the extension does', () => {
    expect(reach(['extension/src/source-tax.ts']).has(TABLES)).toBe(true);
  });

  it('nothing the website bundles does', () => {
    const files = reach([
      'packages/rules-ch/src/index.ts',
      'packages/optimizer/src/index.ts',
      'extension/src/cantons.ts',
      'extension/src/pillar3a-right.ts',
    ]);
    expect(files.size).toBeGreaterThan(50);
    expect([...files].filter((f) => /source-tax\/(tables|pack)\.ts$/.test(f))).toEqual([]);
  });

  it('may leave out what it doesn’t use, like the cantons’ texts on the ordinary assessment', () => {
    // Read by esbuild: a module nothing is used of is dropped. No module here does anything on import.
    const pkg = JSON.parse(
      readFileSync(path.join(ROOT, 'packages/rules-ch/package.json'), 'utf8'),
    ) as { sideEffects?: boolean };
    expect(pkg.sideEffects).toBe(false);
  });
});
