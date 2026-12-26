import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { demo, STEPS, type Recording } from './transport-demo';

const recording = (lang: string) =>
  JSON.parse(
    readFileSync(new URL(`../../../site/demo/states/${lang}.json`, import.meta.url), 'utf8'),
  ) as Recording;
const open = () => {
  const confirmed = vi.fn();
  const asked = vi.fn();
  const load = vi.fn((lang: string) => Promise.resolve(recording(lang)));
  const d = demo({ lang: 'en', load, confirmed, asked });
  const send = (method: 'GET' | 'POST', path: string, query = {}, body?: Record<string, unknown>) =>
    d.transport.send({ method, path, query, ...(body && { body }) });
  return { d, send, confirmed, asked, load };
};

describe('the demo on the website', () => {
  it.each(['en', 'fr', 'de', 'it'])('has every step in %s, and nobody’s folder', (lang) => {
    const r = recording(lang);
    for (const step of STEPS) {
      expect(r[step].lang).toBe(lang);
      expect(r[step].taxYear).toBe(2026);
      expect(r[step].csrf).toBe('');
    }
    expect(JSON.stringify(r)).not.toMatch(/\/Users\/|\/home\/|\/var\/folders|\/tmp\//);
  });

  it('tells one story: a tax, what pillar 3a takes off it, and that much less', () => {
    const r = recording('en');
    const tax = (state: Recording['paid']) =>
      (state.estimate?.computed ? state.estimate.total : undefined) ?? Number.NaN;
    const saving = r.confirmed.plan?.result?.saving?.totalCentimes ?? 0;
    expect(saving).toBeGreaterThan(0);
    expect(tax(r.confirmed) - tax(r.paid)).toBe(saving);
    expect([r.start, r.read, r.confirmed, r.paid].map((s) => s.page.current)).toEqual([
      'start',
      'tax',
      'save',
      'file',
    ]);
  });

  it('shows the step it is at, in the language asked for, loaded once', async () => {
    const { d, send, load } = open();
    expect(await send('GET', '/state')).toMatchObject({ lang: 'en', page: { current: 'start' } });
    d.step = 'read';
    expect(await send('GET', '/state')).toMatchObject({ page: { current: 'tax' } });
    for (const lang of ['fr', 'de', 'it'])
      expect(await send('GET', '/state', { lang })).toMatchObject({ lang });
    expect(load).toHaveBeenCalledTimes(4);
  });

  it('goes on when the values are confirmed, and only then', async () => {
    const { d, send, confirmed } = open();
    await expect(send('POST', '/documents/confirm', {}, { id: 'x' })).rejects.toThrow('demo');
    d.step = 'read';
    expect(await send('POST', '/documents/confirm', {}, { id: 'x' })).toMatchObject({
      page: { current: 'save' },
    });
    expect(d.step).toBe('confirmed');
    expect(confirmed).toHaveBeenCalledOnce();
  });

  it('ticks a line as entered, with the counts, and lets go of it', async () => {
    const { d, send } = open();
    d.step = 'paid';
    const before = recording('en').paid.copyPanel;
    const section = before.sections.findIndex((s) => s.groups[0]!.rows.some((r) => r.enterable));
    const row = before.sections[section]!.groups[0]!.rows.find((r) => r.enterable)!;
    const after = (await send(
      'POST',
      '/form/entered',
      {},
      { id: row.id, entered: true },
    )) as Recording['paid'];
    expect(after.copyPanel.entered).toBe(before.entered + 1);
    expect(after.copyPanel.sections[section]!.entered).toBe(before.sections[section]!.entered + 1);
    const undone = (await send(
      'POST',
      '/form/entered',
      {},
      { id: row.id, entered: false },
    )) as Recording['paid'];
    expect(undone.copyPanel).toEqual(before);
  });

  it('says it is a demo for everything else, in the page’s language', async () => {
    const { send } = open();
    await expect(send('POST', '/answer', { lang: 'de' }, { id: 'canton' })).rejects.toThrow(
      'erfundenen Person',
    );
    await expect(send('POST', '/year', {}, { year: 2025 })).rejects.toThrow('invented person');
  });

  it('hands a request to the conversation beside it', async () => {
    const { d, asked } = open();
    expect(await d.transport.ask!('Check my return')).toBe(true);
    expect(asked).toHaveBeenCalledWith('Check my return');
  });
});
