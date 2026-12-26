// Every label a person reads when checking a value or opening "How it's worked out" is written in
// the four languages of the dashboard. A missing one used to show its English instead: a user in
// Zurich was asked "Paid into pillar 3a, is that right?" in the middle of a German page.
import * as ch from '@taxpresso/rules-ch';
import { describe, expect, it } from 'vitest';
import * as ge from '../src/index.js';

/** The labels of an exported table, by path; `label` fields only, not the engine's notes. */
function labels(value: unknown, at: string, seen = new Set<unknown>()): [string, object][] {
  if (!value || typeof value !== 'object' || seen.has(value)) return [];
  seen.add(value);
  return Object.entries(value).flatMap(([key, v]: [string, unknown]) =>
    key === 'label' && v && typeof v === 'object' && 'en' in v
      ? [[at, v] as [string, object]]
      : labels(v, `${at}.${key}`, seen),
  );
}

describe('labels', () => {
  it.each([
    ['shared', ch],
    ['Geneva', ge],
  ])('%s: each one is in English, French, German and Italian', (_, tables) => {
    const all = Object.entries(tables).flatMap(([name, v]) => labels(v, name));
    expect(all.length).toBeGreaterThan(50);
    const missing = all
      .filter(([, l]) => !['en', 'fr', 'de', 'it'].every((lang) => lang in l))
      .map(([where]) => where);
    expect(missing).toEqual([]);
  });
});
