// The dashboard in German and Italian: no text left in English. The invented households, and one
// household each in Zurich and Ticino, are played to the end; then the whole state the dashboard
// reads is taken in every language and compared, text by text. A text that German or Italian shares
// with English while French has its own was never translated. (Names, codes and the official form's
// own French labels are the same in all four, so they don't count.)
import { cp, mkdtemp, readFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/client';
import { InMemoryTransport } from '@modelcontextprotocol/server';
import { describe, expect, it } from 'vitest';
import { createApi, dashboardState } from '../src/api.js';
import { readConfig } from '../src/config.js';
import { Dashboard } from '../src/dashboard.js';
import { createTaxpressoServer } from '../src/server.js';
import { TaxYears } from '../src/years.js';
import { makeUiDir } from './helpers.js';

const KIT_DIR = fileURLToPath(new URL('../../test/fixtures/households/', import.meta.url));
const json = async (...parts: string[]) =>
  JSON.parse(await readFile(path.join(KIT_DIR, ...parts), 'utf8')) as unknown;

/** Texts that are rightly the same as in English. */
const SAME = new Set<string>([
  // Cantons named in German or Italian first.
  'Aargau',
  'Basel-Landschaft',
  'Basel-Stadt',
  'Bern',
  'Solothurn',
  'St. Gallen',
  'Thurgau',
  'Ticino',
  'Zug',
  // "Partner" is German and Italian too, and TOU is the procedure's short name in Geneva.
  'Partner: TOU',
]);

type Call = (name: string, args?: Record<string, unknown>) => Promise<unknown>;

async function open(year: number) {
  const root = await mkdtemp(path.join(os.tmpdir(), 'taxpresso-languages-'));
  const uiDir = await makeUiDir();
  const years = new TaxYears(
    readConfig({ TAXPRESSO_VAULT_PATH: path.join(root, 'Taxpresso'), TAXPRESSO_UI_DIR: uiDir }),
  );
  const dashboard = new Dashboard({ dir: path.join(uiDir, 'dashboard'), api: createApi(years) });
  const server = createTaxpressoServer({ years, dashboard });
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  await server.connect(serverSide);
  const client = new Client({ name: 'languages', version: '0' });
  await client.connect(clientSide);
  const call: Call = async (name, args = {}) => {
    const r = await client.callTool({ name, arguments: args });
    expect(r.isError, `${name}: ${JSON.stringify(r.content)}`).toBeFalsy();
    return r.structuredContent;
  };
  await call('open_tax_year', { year });
  await years.current.ready();
  return { years, call };
}

const answerAll = async (call: Call, answers: Record<string, unknown>) => {
  for (let i = 0; i < 90; i++) {
    const { questions } = (await call('next_questions')) as { questions: { id: string }[] };
    const q = questions[0];
    if (!q || !(q.id in answers)) return;
    await call('answer_question', { id: q.id, value: answers[q.id] });
  }
};

/** A filing kit of 2025, its documents in and Claude's readings proposed (half of them wait). */
async function kit(slug: string) {
  const { years, call } = await open(2025);
  const h = (await json(slug, 'household.json')) as {
    answers: Record<string, unknown>;
    answersByYear?: Record<string, Record<string, unknown>>;
  };
  const answers = { ...h.answers, ...h.answersByYear?.['2025'] };
  await cp(path.join(KIT_DIR, slug, 'documents'), years.current.vault.dir, { recursive: true });
  await call('ingest_vault');
  await answerAll(call, answers);
  const { documents } = (await call('list_documents')) as {
    documents: { id: string; filename: string }[];
  };
  const { years: read } = (await json(slug, 'extracted.json')) as {
    years: Record<
      string,
      {
        file: string;
        read: string;
        owner?: string;
        kind: string;
        taxYear?: number;
        person?: string;
        values?: unknown[];
      }[]
    >;
  };
  for (const r of read['2025']!) {
    const id = documents.find((d) => d.filename === r.file)!.id;
    if (r.read === 'barcode' && r.owner) await call('set_document_owner', { id, person: r.owner });
    if (r.read === 'claude')
      await call('propose_extraction', {
        id,
        document: { kind: r.kind, taxYear: r.taxYear, person: r.person },
        values: r.values,
      });
  }
  await answerAll(call, answers);
  return years;
}

type Where = { path: string; text: string };

/** Every text of `state` that is still the English one while French has its own. */
function untranslated(en: unknown, fr: unknown, own: unknown, lang: 'de' | 'it', at = ''): Where[] {
  if (typeof own === 'string') {
    const left = own === en && typeof fr === 'string' && own !== fr && /[a-z]{3}/i.test(own);
    return left && !SAME.has(own) ? [{ path: at, text: own }] : [];
  }
  if (Array.isArray(own))
    return own.flatMap((x, i) =>
      untranslated((en as unknown[])?.[i], (fr as unknown[])?.[i], x, lang, `${at}[]`),
    );
  if (own && typeof own === 'object') {
    const o = own as Record<string, unknown>;
    // A text the page picks the language of itself.
    if (typeof o.en === 'string' && typeof o.fr === 'string')
      return typeof o[lang] === 'string' || o.en === o.fr ? [] : [{ path: at, text: o.en }];
    return Object.entries(o).flatMap(([k, v]) =>
      untranslated(
        (en as Record<string, unknown>)?.[k],
        (fr as Record<string, unknown>)?.[k],
        v,
        lang,
        `${at}.${k}`,
      ),
    );
  }
  return [];
}

function leftInEnglish(years: TaxYears): string[] {
  const state = (lang: 'en' | 'fr' | 'de' | 'it') =>
    dashboardState(years.current, lang, 'csrf', years);
  const [en, fr] = [state('en'), state('fr')];
  const found = (['de', 'it'] as const).flatMap((lang) =>
    untranslated(en, fr, state(lang), lang).map((x) => `${lang} ${x.path}: ${x.text}`),
  );
  return [...new Set(found)].sort();
}

describe('the dashboard in German and Italian', () => {
  for (const slug of ['temoin-lancy', 'fictif-thonex', 'modele-onex', 'exemplo-meyrin'])
    it(`leaves nothing in English: ${slug}`, async () => {
      expect(leftInEnglish(await kit(slug))).toEqual([]);
    });
});
