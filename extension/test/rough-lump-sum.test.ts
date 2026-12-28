// "I took 350,000 out of my pension fund": the rough amount someone says is enough for an estimate
// of its separate tax, in every canton, until its attestation is in (docs/design/simple.md, "The
// first figure"). Synthetic people only.
import { describe, expect, it } from 'vitest';
import { finalCheckInput } from '../src/final-check.js';
import { makeWorkspace } from './helpers.js';
import { connect } from './source-tax-households.js';
import type { Workspace } from '../src/workspace.js';

const TOWNS = {
  GE: 'Genève',
  VD: 'Lausanne',
  ZH: 'Zürich',
  BE: 'Bern',
  AG: 'Aarau',
  ZG: 'Zug',
  BS: 'Basel',
  BL: 'Liestal',
  SG: 'St. Gallen',
  LU: 'Luzern',
  FR: 'Fribourg',
  TI: 'Lugano',
  JU: 'Delémont',
  NE: 'Neuchâtel',
  VS: 'Sierre',
  SO: 'Olten',
  TG: 'Frauenfeld',
} as const;
type Canton = keyof typeof TOWNS;

async function retired(canton: Canton): Promise<Workspace> {
  const ws = await makeWorkspace();
  await ws.answer('canton', canton, 'chat');
  await ws.answer('commune', TOWNS[canton], 'chat');
  await ws.answer('civil_status', 'single', 'chat');
  await ws.answer('children', 0, 'chat');
  await ws.answer('income_sources:p1', ['pension'], 'chat');
  await ws.setPlan('p1', 'plan.pension_income', 60_000, 'chat');
  await ws.answer('special', ['pension_capital'], 'chat');
  await ws.answer('pension_capital:p1', ['pillar2'], 'chat');
  // Ticino's and Valais's rate depends on the age and the sex when it was paid.
  if (canton === 'TI' || canton === 'VS') {
    await ws.answer('capital_age:p1', 65, 'chat');
    await ws.answer('capital_column:p1', 'men', 'chat');
  }
  return ws;
}

/** The lump sum's attestation, with the values the user confirmed. */
async function attestation(ws: Workspace, amount: string) {
  const { document } = await ws.addDocument(
    Buffer.from(`%PDF-1.7 synthetic attestation of ${amount}`),
    'attestation.pdf',
    'dashboard',
  );
  await ws.proposeExtraction(
    document.id,
    { kind: 'lpp_capital_attestation', taxYear: ws.taxYear, person: 'p1' },
    [
      { key: 'capital.amount', value: amount, page: 1 },
      { key: 'capital.date', value: `30.06.${ws.taxYear}`, page: 1 },
      { key: 'capital.reason', value: 'retirement', page: 1 },
    ],
  );
  await ws.confirmDocument(document.id, 'dashboard');
}
const capital = (ws: Workspace) => ws.estimate().result?.capital;
const notes = (ws: Workspace) =>
  ws
    .estimate()
    .notes.map((n) => n.en)
    .join('\n');

describe.each(Object.keys(TOWNS) as Canton[])('in %s, a rough lump sum', (canton) => {
  it('gives its separate tax, the same as its attestation will', async () => {
    const ws = await retired(canton);
    const before = ws.estimate().result!.total;
    expect(capital(ws)).toBeUndefined();
    expect(notes(ws)).toContain('no attestation read yet');

    await ws.setPlan('p1', 'plan.capital_pillar2', 350_000, 'chat');
    const rough = capital(ws)!;
    expect(rough.amount.amount).toBe(350_000_00);
    expect(rough.amount.estimates?.length).toBeGreaterThan(0);
    expect(rough.icc!.tax.amount).toBeGreaterThan(1_000_00);
    expect(rough.ifd!.tax.amount).toBeGreaterThan(1_000_00);
    // Its own tax: never in the total of the income tax.
    expect(ws.estimate().result!.total).toBe(before);
    expect(notes(ws)).toContain('the lump sum you said is used as an estimate');
    expect(notes(ws)).not.toContain('no attestation read yet for a lump sum');
    // What an attestation leaves out isn't said of a paper that isn't there.
    const said = ws
      .estimate()
      .result!.assumptions.map((x) => x.en)
      .join(' ');
    expect(said).not.toMatch(/attestation without its date|reason for the payment/);
    expect(notes(ws)).toContain('for retirement, a home or self-employment');

    await attestation(ws, '350’000.00');
    const read = capital(ws)!;
    expect(read.total!.amount).toBe(rough.total!.amount);
    expect(read.amount.estimates ?? []).toEqual([]);
    expect(notes(ws)).not.toContain('the lump sum you said');
  });
});

describe('a rough lump sum', () => {
  it('counts one from the pension fund and one from pillar 3a, and gives way to the attestation of each', async () => {
    const ws = await retired('LU');
    await ws.answer('pension_capital:p1', ['pillar2', 'pillar3a'], 'chat');
    await ws.setPlan('p1', 'plan.capital_pillar2', 200_000, 'chat');
    await ws.setPlan('p1', 'plan.capital_pillar3a', 50_000, 'chat');
    expect(capital(ws)!.amount.amount).toBe(250_000_00);
    await attestation(ws, '210’000.00');
    expect(capital(ws)!.amount.amount).toBe(260_000_00);
    // Taken back: only the attestation is left.
    await ws.setPlan('p1', 'plan.capital_pillar3a', 0, 'chat');
    expect(capital(ws)!.amount.amount).toBe(210_000_00);
  });

  it('is never filed: the final check asks for the attestation’s amount', async () => {
    const ws = await retired('ZH');
    await ws.setPlan('p1', 'plan.capital_pillar2', 350_000, 'chat');
    const values = finalCheckInput(ws).values.filter((v) => v.amount === 350_000_00);
    expect(values).toHaveLength(1);
    expect(values[0]).toMatchObject({ status: 'estimate', person: 'p1' });
    expect(values[0]!.final.en).toContain('attestation');
  });

  it('is what the assistant asks for when someone took one out and gave no amount', async () => {
    const { call, fact } = await connect();
    for (const [id, value] of [
      ['canton', 'VD'],
      ['commune', 'Lausanne'],
      ['civil_status', 'single'],
      ['special', ['pension_capital']],
      ['pension_capital:p1', ['pillar2']],
    ] as const)
      expect((await call('answer_question', { id, value })).error, id).toBeFalsy();
    await fact('plan.pension_income', 60_000, 'p1');
    expect((await call('compute_tax')).text).toMatch(/roughly how much[^\n]*plan\.capital_pillar2/);

    const saved = await call('set_fact', {
      key: 'plan.capital_pillar2',
      person: 'p1',
      value: 350_000,
    });
    expect(saved.text).toContain('Saved as an estimate until its document is in');
    const after = (await call('compute_tax')).text;
    expect(after).not.toContain('roughly how much');
    expect(after).toMatch(/Pension capital[^\n]*350’000/);
  });

  it('asks for the answer that goes with it when only the amount was said', async () => {
    const { call } = await connect();
    await call('answer_question', { id: 'canton', value: 'VD' });
    const saved = await call('set_fact', {
      key: 'plan.capital_pillar3a',
      person: 'p1',
      value: 80_000,
    });
    expect(saved.text).toContain('answer_question');
    expect(saved.text).toContain('special');
    expect(saved.text).toContain('pension_capital:p1');
  });
});
