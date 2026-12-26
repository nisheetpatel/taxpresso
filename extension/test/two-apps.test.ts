// Claude and ChatGPT open at once, or a chat and Cowork: two copies of Taxpresso on one folder.
// Whatever one saves, the other sees, and nothing either of them saved is lost.
import { readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { CantonRegistry } from '../src/cantons.js';
import { buildStatus, statusText } from '../src/status.js';
import { Workspace } from '../src/workspace.js';
import { makeWorkspace } from './helpers.js';

const beside = (ws: Workspace) => new Workspace(ws.config, new CantonRegistry(ws.taxYear));
const answers = (ws: Workspace) =>
  Object.fromEntries(ws.ledger.view().map((f) => [f.key, f.value]));

describe('two apps on one folder', () => {
  it('keep each other’s answers', async () => {
    const claude = await makeWorkspace();
    const chatgpt = beside(claude);
    await claude.ready();
    await chatgpt.ready();
    await claude.answer('canton', 'GE', 'chat');
    await chatgpt.answer('civil_status', 'single', 'chat');
    await claude.answer('children', 0, 'chat');
    await chatgpt.ready();
    await claude.ready();
    for (const ws of [claude, chatgpt, beside(claude)]) {
      await ws.ready();
      expect(answers(ws)).toMatchObject({
        'profile.canton': 'GE',
        'profile.civil_status': 'single',
        'profile.children_count': 0,
      });
    }
  });

  it('keep them when both save at the same moment', async () => {
    const claude = await makeWorkspace();
    const chatgpt = beside(claude);
    await claude.answer('canton', 'GE', 'chat');
    await Promise.all([
      claude.answer('civil_status', 'single', 'chat'),
      chatgpt.answer('children', 0, 'dashboard'),
      claude.skip('commune'),
      chatgpt.addDocument(Buffer.from('%PDF-1.4 one'), 'one.pdf', 'dashboard'),
      claude.addDocument(Buffer.from('%PDF-1.4 two'), 'two.pdf', 'chat'),
    ]);
    const fresh = beside(claude);
    await fresh.ready();
    expect(answers(fresh)).toMatchObject({
      'profile.canton': 'GE',
      'profile.civil_status': 'single',
      'profile.children_count': 0,
    });
    expect(fresh.skipped).toContain('commune');
    expect(fresh.documents.map((d) => d.filename).sort()).toEqual(['one.pdf', 'two.pdf']);
  });

  it('one file landing is one document, whoever sorts it', async () => {
    const claude = await makeWorkspace();
    const chatgpt = beside(claude);
    await claude.answer('canton', 'GE', 'chat');
    await writeFile(path.join(claude.vault.dir, 'salary.pdf'), '%PDF-1.4 salary');
    const found = await Promise.all([
      claude.scan('you', { auto: true }),
      chatgpt.scan('you', { auto: true }),
    ]);
    expect(found.flat()).toHaveLength(1);
  });

  it('a figure worked out before the other app’s answer is worked out again', async () => {
    const claude = await makeWorkspace();
    const chatgpt = beside(claude);
    await claude.answer('canton', 'GE', 'chat');
    await claude.answer('civil_status', 'single', 'chat');
    await claude.answer('children', 0, 'chat');
    await claude.answer('commune', 'Carouge', 'chat');
    await claude.setPlan('p1', 'plan.gross_salary', 90000, 'chat');
    await chatgpt.ready();
    const before = chatgpt.estimate().result;
    await claude.setPlan('p1', 'plan.gross_salary', 120000, 'chat');
    await chatgpt.ready();
    expect(chatgpt.estimate().result).not.toEqual(before);
  });

  it('a save that failed is not remembered as saved', async () => {
    const ws = await makeWorkspace();
    await ws.answer('canton', 'GE', 'chat');
    const save = ws.vault.saveLedger.bind(ws.vault);
    ws.vault.saveLedger = () => Promise.reject(new Error('disk full'));
    await expect(ws.answer('civil_status', 'single', 'chat')).rejects.toThrow('disk full');
    ws.vault.saveLedger = save;
    await ws.ready();
    expect(answers(ws)).not.toHaveProperty('profile.civil_status');
  });

  it('a folder deleted while the app runs is an empty return, not a return that comes back', async () => {
    const ws = await makeWorkspace();
    await ws.answer('canton', 'GE', 'chat');
    await rm(ws.vault.dir, { recursive: true });
    await ws.ready();
    expect(ws.ledger.view()).toEqual([]);
  });

  it('a file damaged while the app runs is restored, and said once', async () => {
    const ws = await makeWorkspace();
    await ws.answer('canton', 'GE', 'chat');
    const file = path.join(ws.vault.dir, 'ledger.json');
    await writeFile(file, '{"version":1,');
    await ws.ready();
    expect(answers(ws)).toMatchObject({ 'profile.canton': 'GE' });
    expect(ws.activity()[0]).toMatchObject({ what: 'restored' });
    expect(statusText(buildStatus(ws, { dashboardRunning: false }))).toMatch(
      /^A damaged file in the Taxpresso folder was put back from its copy: ledger\.json\. .*[Tt]ell the user/m,
    );
    expect(JSON.parse(await readFile(file, 'utf8'))).toMatchObject({ version: 1 });
  });
});
