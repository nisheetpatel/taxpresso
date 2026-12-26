// The income is given and the tax still can't be worked out, or only in part (../src/estimate.ts,
// stoppedReasons and boundOf). Never "no income figure yet", never the income asked for again; a
// tax with something left out says whether it is a ceiling or a floor, and what is missing.
import { asksOnly } from '@taxpresso/rules-ch';
import { describe, expect, it } from 'vitest';
import { boundOf, estimateView } from '../src/estimate.js';
import { journey } from '../src/journey.js';
import { makeUiDir, makeWorkspace } from './helpers.js';
import { PEOPLE } from './scenarios/people.js';
import { walk } from './scenarios/runner.js';

const person = (id: string) => PEOPLE.find((p) => p.id === id)!;
const text = { en: 'x', fr: 'x', de: 'x', it: 'x' };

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

describe('a tax that only waits for an answer', () => {
  it('shows at once in Ticino without the work rate, with full time counted, and the question goes on', async () => {
    const ws = await makeWorkspace(await makeUiDir());
    for (const [id, value] of Object.entries({
      canton: 'TI',
      civil_status: 'single',
      children: 0,
      commune: 'Lugano',
      moved: 'no',
      'income_sources:p1': ['salary'],
      'employers:p1': 1,
      'residence:p1': 'swiss',
    }))
      await ws.answer(id, value, 'dashboard');
    const { document } = await ws.addDocument(
      new TextEncoder().encode('%PDF-1.7 synthetic certificate'),
      'certificate.pdf',
      'dashboard',
    );
    await ws.proposeExtraction(
      document.id,
      { kind: 'salary_certificate', taxYear: 2026, person: 'p1' },
      [
        { key: 'salary.gross', value: "90'000.00", page: 1 },
        { key: 'salary.net', value: "80'000.00", page: 1 },
      ],
    );
    await ws.confirmDocument(document.id, 'dashboard');
    const e = estimateView(ws, 'en');
    expect(e).not.toHaveProperty('stopped');
    expect(e).not.toHaveProperty('asks');
    expect(e.computed && e.taken).toContain('No work rate yet: full-time work is counted.');
    expect(e.computed && e.total).toBeGreaterThan(0);
    const j = journey(ws);
    expect(j.next.id).toBe('questions');
    expect(j.stages.find((s) => s.id === 'tax')?.status).toBe('estimate');
    await ws.answer('work_rate:p1', 100, 'dashboard');
    const done = estimateView(ws, 'en');
    expect(done.computed && done.taken.join()).not.toMatch(/work rate/);
    expect(done.computed && done.total).toBe(e.computed && e.total);
  });

  it('is told from its reasons: each one starts with "Say" or "Give"', () => {
    const t = (en: string) => ({ ...text, en });
    expect(asksOnly([t('Say how old each child was.'), t('Give the gross income.')])).toBe(true);
    expect(
      asksOnly([t('Say how old each child was.'), t('Self-employment is not supported.')]),
    ).toBe(false);
    expect(asksOnly([])).toBe(false);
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
