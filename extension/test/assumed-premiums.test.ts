// Health premiums nobody gave yet: counted in the estimate as the federal tax calculator does, said
// so, and never in what is filed (workspace.ts, assumedFacts). Synthetic household, temporary
// folder.
import { mkdtemp } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { ASSUMED_PREMIUMS } from '@taxpresso/rules-ch';
import { describe, expect, it } from 'vitest';
import { CantonRegistry } from '../src/cantons.js';
import { readConfig } from '../src/config.js';
import { copyPanelView, engineItems } from '../src/copy-panel.js';
import { Workspace } from '../src/workspace.js';

async function household(canton: 'GE' | 'ZH', answers: Record<string, unknown> = {}) {
  const root = await mkdtemp(path.join(os.tmpdir(), 'taxpresso-premiums-'));
  const config = {
    ...readConfig({ TAXPRESSO_VAULT_PATH: path.join(root, 'Taxpresso') }),
    today: () => '2026-12-20',
  };
  const ws = new Workspace(config, new CantonRegistry(2026));
  await ws.ready();
  const all: Record<string, unknown> = {
    canton,
    civil_status: 'married',
    children: 2,
    commune: canton === 'GE' ? 'meyrin' : 'Winterthur',
    moved: 'no',
    'income_sources:p1': ['salary'],
    ...(answers.civil_status === 'single' ? {} : { 'income_sources:p2': ['salary'] }),
    ...answers,
  };
  for (const [id, value] of Object.entries(all)) await ws.answer(id, value, 'chat');
  await ws.setPlan('p1', 'plan.gross_salary', 100_000, 'chat');
  return ws;
}

const notes = (ws: Workspace) =>
  ws
    .estimate()
    .notes.map((n) => n.en)
    .join('\n');
const facts = (ws: Workspace) => JSON.stringify(ws.estimate().result);

describe('health premiums nobody gave yet', () => {
  for (const canton of ['GE', 'ZH'] as const) {
    it(`${canton}: lower the first tax, as an estimate the notes explain`, async () => {
      const ws = await household(canton);
      const known = ws.knownEstimate().result!.total!;
      expect(ws.estimate().result!.total!).toBeLessThan(known);
      expect(facts(ws)).toContain(ASSUMED_PREMIUMS);
      expect(notes(ws)).toMatch(/No health premiums yet: .*CHF 380 a month .*CHF 100 /);
      // The plans' savings rest on the same tax.
      const h = ws.planInput();
      const premiums = (h.other?.known ?? h.known)?.household?.healthPremiums;
      expect(premiums).toMatchObject({ value: 1_152_000, status: 'estimate' });
    });

    it(`${canton}: are never in what is filed`, async () => {
      const ws = await household(canton);
      expect(JSON.stringify(ws.knownEstimate())).not.toContain(ASSUMED_PREMIUMS);
      expect(
        ws
          .knownEstimate()
          .notes.map((n) => n.en)
          .join(),
      ).not.toMatch(/health premiums/);
      expect(JSON.stringify([copyPanelView(ws, 'en'), engineItems(ws)])).not.toContain(
        ASSUMED_PREMIUMS,
      );
    });

    it(`${canton}: give way to the insurer’s figure, 0 included`, async () => {
      const ws = await household(canton);
      const before = ws.estimate().result!.total!;
      const { document } = await ws.addDocument(
        new TextEncoder().encode('%PDF-1.7 synthetic premiums'),
        'premiums.pdf',
        'dashboard',
      );
      await ws.proposeExtraction(
        document.id,
        { kind: 'health_premiums', taxYear: 2026, person: 'household' },
        [{ key: 'health.premiums', value: '0.00', page: 1 }],
      );
      expect(facts(ws)).not.toContain(ASSUMED_PREMIUMS);
      expect(notes(ws)).not.toMatch(/No health premiums yet/);
      expect(ws.estimate().result!.total!).toBeGreaterThan(before);
      expect(ws.estimate().result!.total).toBe(ws.knownEstimate().result!.total);
    });
  }

  it('are not assumed for a year someone came or left: they pay for part of it', async () => {
    const ws = await household('GE', { civil_status: 'single', moved: 'from_abroad' });
    expect(notes(ws)).not.toMatch(/No health premiums yet/);
  });
});
