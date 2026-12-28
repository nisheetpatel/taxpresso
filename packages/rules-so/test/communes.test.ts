// The communes: 104, by their federal number, each with a Steuerfuss, its churches' and a personal
// tax; and as the questionnaire offers them.
import { describe, expect, it } from 'vitest';
import {
  communeByRef,
  communeOfAnswer,
  communeOptions,
  communesFor,
  rules,
  slugOf,
} from '../src/index.js';

const all = communesFor(2026).value;

describe('Solothurn’s communes', () => {
  it('are 104, each once', () => {
    expect(all).toHaveLength(104);
    expect(new Set(all.map((c) => c.bfs)).size).toBe(104);
    expect(new Set(all.map((c) => slugOf(c.name))).size).toBe(104);
  });
  it('go from Kammersrohr’s 65 % to Bolken’s 145 %', () => {
    const sorted = [...all].sort((a, b) => a.rateBp - b.rateBp);
    expect([sorted[0]!.name, sorted[0]!.rateBp]).toEqual(['Kammersrohr', 6_500]);
    expect([sorted.at(-1)!.name, sorted.at(-1)!.rateBp]).toEqual(['Bolken', 14_500]);
  });
  it('are found by number or name, and nothing else', () => {
    expect(communeByRef(2026, 2601)?.name).toBe('Solothurn');
    expect(communeByRef(2026, 'solothurn')?.bfs).toBe(2601);
    expect(communeByRef(2026, 'Bern')).toBeUndefined();
    expect(communeOfAnswer(2026, '2601')).toBe(2601);
    expect(communeOfAnswer(2026, '351')).toBeUndefined();
    expect(communeOptions(2026)).toHaveLength(104);
  });
  it('reach the extension with their number and rate in percent', () => {
    const c = rules.communes(2026).find((x) => x.bfs === 2601)!;
    expect(c).toMatchObject({ slug: 'solothurn', name: 'Solothurn', rates: { value: [112] } });
  });
});
