// Every text of the server in four languages, read from the source: a German or an Italian one that
// is the English one again, or is put together from English parts (`${x.en}`, 'en'), was copied and
// never translated. The type (Text) asks for the four languages; this asks that they are four.
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { UNLISTED, type HouseholdInput } from '@taxpresso/rules-ch';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { CANTONS } from '../src/cantons.js';
import { householdOf } from './home-households.js';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const sourcesIn = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const at = path.join(dir, e.name);
    if (e.isDirectory()) return sourcesIn(at);
    return e.name.endsWith('.ts') ? [at] : [];
  });
const FILES = [
  ...readdirSync(path.join(ROOT, 'packages')).flatMap((p) =>
    sourcesIn(path.join(ROOT, 'packages', p, 'src')),
  ),
  ...sourcesIn(path.join(ROOT, 'extension/src')),
];

/** Words that are the same in both languages. */
const SAME = new Set([
  "'Bank'",
  "'Bern'",
  "'Basel-Landschaft'",
  "'Basel-Stadt'",
  "'St. Gallen'",
  "'Ticino'",
  "'Aargau'",
  "'Solothurn'",
  "'Thurgau'",
  '`Bürgergemeinde ${chf(citizens.amount)}`',
]);

type Four = Record<'en' | 'fr' | 'de' | 'it', ts.Expression>;

/** The texts of a file: t(en, fr, de, it) and { en, fr, de, it }. */
function textsOf(file: ts.SourceFile): Four[] {
  const found: Four[] = [];
  const walk = (n: ts.Node) => {
    if (
      ts.isCallExpression(n) &&
      ts.isIdentifier(n.expression) &&
      ['t', 'text', 'w'].includes(n.expression.text) &&
      n.arguments.length === 4
    ) {
      const [en, fr, de, it] = n.arguments;
      found.push({ en: en!, fr: fr!, de: de!, it: it! });
    }
    if (ts.isObjectLiteralExpression(n)) {
      const own = new Map(
        n.properties
          .filter(ts.isPropertyAssignment)
          .map((p) => [p.name.getText(file), p.initializer]),
      );
      const [en, fr, de, it] = ['en', 'fr', 'de', 'it'].map((l) => own.get(l));
      if (en && fr && de && it && !ts.isObjectLiteralExpression(en)) found.push({ en, fr, de, it });
    }
    ts.forEachChild(n, walk);
  };
  walk(file);
  return found;
}

/** Whether an expression reads the English of something: `x.en`, or 'en' passed on. */
function leansOnEnglish(text: ts.Expression): boolean {
  let found = false;
  const walk = (n: ts.Node) => {
    if (ts.isPropertyAccessExpression(n) && n.name.text === 'en') found = true;
    if (ts.isStringLiteral(n) && n !== text && n.text === 'en') found = true;
    ts.forEachChild(n, walk);
  };
  walk(text);
  return found;
}

/** A word said twice in a row, a German or Italian "of" too many, or an English word left in. */
const stumbles = (lang: string, text: string) =>
  /(?<!\p{L})(?!(?:die|der|das|vous|nous) )(\p{L}{2,}) \1(?!\p{L})/iu.test(text) ||
  (lang === 'de' && /\bvon des\b/.test(text)) ||
  (lang === 'it' && /\bdi del(?:la|lo|l’)?(?!\p{L})/u.test(text)) ||
  ((lang === 'de' || lang === 'it') && /\b(?:the|of|counted|your|with|paid)\b/.test(text));

/** What a result says in German or Italian that is English, or a hole where words should be. */
function said(x: unknown, out = new Set<string>()): Set<string> {
  if (Array.isArray(x)) for (const y of x) said(y, out);
  else if (x && typeof x === 'object') {
    const o = x as Record<string, unknown>;
    if (typeof o.en === 'string' && typeof o.fr === 'string') {
      for (const lang of ['en', 'fr', 'de', 'it']) {
        const own = o[lang];
        if (typeof own !== 'string') out.add(`${lang} missing: ${o.en}`);
        else if (/undefined|NaN|\[object|\$\{/.test(own)) out.add(`${lang}: ${own}`);
        else if (stumbles(lang, own)) out.add(`${lang}: ${own}`);
        else if (
          (lang === 'de' || lang === 'it') &&
          own === o.en &&
          own !== o.fr &&
          /[a-z]{4}/i.test(own)
        )
          out.add(`${lang}: ${own}`);
      }
    } else for (const y of Object.values(o)) said(y, out);
  }
  return out;
}

describe('the texts in German and Italian', () => {
  it('are never the English ones again, nor made of English parts', () => {
    const wrong = FILES.flatMap((f) => {
      const file = ts.createSourceFile(f, readFileSync(f, 'utf8'), ts.ScriptTarget.Latest, true);
      return textsOf(file).flatMap((words) =>
        (['de', 'it'] as const).flatMap((lang) => {
          const own = words[lang].getText(file);
          const english = words.en.getText(file);
          const copied =
            own === english &&
            english !== words.fr.getText(file) &&
            /[a-z]{4}/i.test(own.replace(/\$\{[^}]*\}/g, '')) &&
            !SAME.has(own);
          if (!copied && !leansOnEnglish(words[lang])) return [];
          const line = file.getLineAndCharacterOfPosition(words[lang].getStart(file)).line + 1;
          return [`${path.relative(ROOT, f)}:${line} ${lang}: ${own.slice(0, 80)}`];
        }),
      );
    });
    expect(wrong).toEqual([]);
  });

  it('name every line of the forms', () => {
    // The newest cantons have a form for 2026 only.
    for (const { filing, rules } of Object.values(CANTONS))
      for (const year of rules.taxYears) filing.formMap(year);
    expect([...UNLISTED].sort()).toEqual([]);
  });

  for (const c of Object.values(CANTONS)) {
    if (!c.rules.home || !c.plan) continue;
    it(`leave nothing in English on a return in ${c.code}, with and without a home`, () => {
      const { single, family, home } = householdOf(c);
      const amt = (francs: number) => ({ value: francs * 100 });
      const owing = (h: HouseholdInput): HouseholdInput => ({
        ...h,
        home: { ...home(h), upkeep: amt(9_000) },
        household: { ...h.household, debts: amt(400_000), debtInterest: amt(8_000) },
      });
      // Costs above their limits, childcare past the limit for one child and under it for another.
      const spending = (h: HouseholdInput): HouseholdInput => ({
        ...h,
        ...(h.children
          ? {
              children: h.children.map((x, i) => ({
                ...x,
                childcare: amt(i ? 3_000 : 40_000),
              })),
            }
          : {}),
        household: { ...h.household, medicalCosts: amt(12_000), donations: amt(60_000) },
      });
      const homes = [single, family, spending(single), spending(family), owing(single)];
      for (const h of [...homes, owing(family)])
        expect([...said(c.plan!.computeReturn(h))]).toEqual([]);
    });
  }
});
