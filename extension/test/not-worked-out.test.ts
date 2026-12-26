// The income is given and the tax still can't be worked out, or only in part (../src/estimate.ts,
// stoppedReasons and boundOf). Never "no income figure yet", never the income asked for again; a
// tax with something left out says whether it is a ceiling or a floor, and what is missing.
import { describe, expect, it } from 'vitest';
import { boundOf } from '../src/estimate.js';
import { PEOPLE } from './scenarios/people.js';
import { walk } from './scenarios/runner.js';

const person = (id: string) => PEOPLE.find((p) => p.id === id)!;
const text = { en: 'x', fr: 'x' };

describe('a tax that can’t be worked out although the income is given', () => {
  it('says which part and why, in the status and the next step', async () => {
    const w = await walk(person('ti-widowed-this-year'));
    expect(w.next.id).toBe('stopped');
    expect(w.next.text).toMatch(/^Your tax can’t be worked out yet\. Your spouse died during/);
    expect(w.next.claude).toContain('Never ask for the income again');
    expect(w.status).toContain('not worked out for their situation yet');
    expect(w.status).not.toContain('no income figure yet');
  });

  it('still asks for the income when none is given', async () => {
    const w = await walk({ ...person('ti-widowed-this-year'), rough: [] });
    expect(w.next.id).toBe('income');
    expect(w.status).toContain('no income figure yet');
  });
});

describe('a tax with something left out', () => {
  it('is a ceiling when only a deduction is missing: Vaud’s 2026 amounts for public transport', async () => {
    const w = await walk(person('vd-four-children'));
    expect(w.tax).toMatch(/^Total: at most CHF /m);
    expect(w.tax).toContain('Travel to work (code 140) is left out');
    expect(w.status).toMatch(/tax: at most CHF [\d,]+ \(estimate\)/);
  });

  it('is a floor when only a tax is missing: spouses of different churches in Zug', async () => {
    const w = await walk(person('zg-family'));
    expect(w.tax).toMatch(/^Total: at least CHF /m);
    expect(w.tax).toContain('StG § 169 Abs. 2');
    expect(w.tax).not.toContain('No church tax');
    expect(w.status).toMatch(/tax: at least CHF [\d,]+ \(estimate\)/);
  });

  it('is neither when both are', () => {
    const r = { total: 100, complete: true };
    expect(boundOf(r)).toBeUndefined();
    expect(boundOf({ ...r, ceiling: [text] })).toBe('most');
    expect(boundOf({ ...r, complete: false })).toBe('least');
    expect(boundOf({ ...r, complete: false, ceiling: [text] })).toBeUndefined();
    expect(boundOf({ ...r, total: null, ceiling: [text] })).toBeUndefined();
  });
});
