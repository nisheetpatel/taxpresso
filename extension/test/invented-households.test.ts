// Invented households with random answers, in every canton: whatever they say, no tool fails, no text
// for the chat or the dashboard shows what only a program would write, the dashboard's total is the
// chat's, and what pillar 3a saves stays within the tax and the payment. The answers are drawn from
// a seed, so a failure repeats; a larger run is one number away (HOUSEHOLDS=50 npx vitest run …).
//
// It found "Fribourg tax guide 2025, p. 9: self-employment, undefined" (26 December 2026).
import { SUPPORTED_CANTONS, type SupportedCanton } from '@taxpresso/rules-ch';
import { describe, expect, it } from 'vitest';
import type { DashboardState } from '../src/api.js';
import { CANTONS } from '../src/cantons.js';
import { connect } from './source-tax-households.js';

const EACH = Number(process.env.HOUSEHOLDS ?? 2);
const LANGUAGES = ['en', 'fr', 'de', 'it'] as const;
/** What a missing value or an unfilled sentence looks like. German's "null" (zero) is a word. */
const LEAKED =
  /\bundefined\b|\bNaN\b|\[object |\bInfinity\b|\{[a-z]\w*\}|TypeError|is not a function/i;

type Pick = <T>(from: readonly T[]) => T;

/** Mulberry32: small, seeded, the same on every machine. */
function seeded(seed: number): { chance: (p: number) => boolean; pick: Pick } {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
  return {
    chance: (p) => next() < p,
    pick: (from) => from[Math.floor(next() * from.length)]!,
  };
}

interface Question {
  id: string;
  type: string;
  options?: { value: string; notSupported?: boolean }[];
}

/** Every string in a value with its path, addresses and file paths left out. */
function strings(value: unknown, path = ''): [string, string][] {
  if (typeof value === 'string') return /url|path|csrf/i.test(path) ? [] : [[path, value]];
  if (!value || typeof value !== 'object') return [];
  return Object.entries(value).flatMap(([k, v]) => strings(v, `${path}.${k}`));
}

async function household(canton: SupportedCanton, seed: number): Promise<string[]> {
  const { chance, pick } = seeded(seed);
  const said: string[] = [];
  const wrong: string[] = [];
  const { call, state, close } = await connect();
  const tell = async (name: string, args: Record<string, unknown> = {}) => {
    const reply = await call(name, args);
    const leak = LEAKED.exec(reply.text);
    if (leak)
      wrong.push(`${name}: …${reply.text.slice(Math.max(0, leak.index - 80), leak.index + 40)}`);
    return reply;
  };

  const communes = CANTONS[canton].communes(2026);
  const answer = (q: Question): unknown => {
    const open = (q.options ?? []).filter((o) => !o.notSupported || chance(0.1));
    const values = open.map((o) => o.value);
    const base = q.id.split(':')[0]!;
    if (base === 'canton') return canton;
    if (base === 'commune') return pick(communes).name;
    if (base === 'children') return pick([0, 0, 1, 2, 3]);
    if (base === 'employers') return pick([1, 1, 2]);
    if (q.type === 'yesno') return pick(['yes', 'no', 'no']);
    if (q.type === 'multi') {
      const some = values.filter((v) => v !== 'none' && chance(0.3));
      return some.length || !values.includes('none') ? some : ['none'];
    }
    if (values.length) return pick(values);
    if (q.type === 'money') return pick([0, 350, 1_200, 4_800, 12_000, 65_000]);
    if (q.type === 'date') return pick(['2026-03-01', '2026-06-15', '2026-11-30']);
    return pick([0, 1, 2, 30, 100, 1975]);
  };

  const asked = new Set<string>();
  const until = chance(0.3) ? pick([3, 6, 9]) : 60;
  while (asked.size < until) {
    const { structured } = await tell('next_questions');
    const next = (structured.questions as Question[]).find((q) => !asked.has(q.id));
    if (!next) break;
    asked.add(next.id);
    const value = answer(next);
    const { error } = await tell('answer_question', { id: next.id, value });
    if (!error) said.push(`${next.id}=${JSON.stringify(value)}`);
  }
  for (const [key, chf] of [
    ['plan.gross_salary', pick([18_000, 45_000, 78_000, 104_000, 165_000, 420_000])],
    ['plan.capital_pillar2', pick([20_000, 150_000, 600_000])],
  ] as const) {
    if (!chance(key === 'plan.gross_salary' ? 0.8 : 0.2)) continue;
    const { error } = await tell('set_fact', { key, person: 'p1', value: chf });
    if (!error) said.push(`${key}=${chf}`);
  }

  const tax = await tell('compute_tax');
  for (const tool of ['get_status', 'list_optimizations', 'final_check', 'get_form_values'])
    await tell(tool);

  let shown: DashboardState | undefined;
  for (const lang of LANGUAGES) {
    const view = await state(lang);
    shown ??= view;
    for (const [path, text] of strings(view))
      if (LEAKED.test(text)) wrong.push(`dashboard ${lang} ${path}: ${text.slice(0, 160)}`);
  }

  await close();

  const { estimate, plan } = shown!;
  if (estimate.computed && typeof estimate.total === 'number') {
    const total = /^Total: (?:about |at least |at most )?CHF (\d[\d’]*(?:\.\d\d)?)/m.exec(
      tax.text,
    )?.[1];
    const inChat = Number(total?.replaceAll('’', '')) * 100;
    // Nothing they live on is known yet: no tax is theirs, in the dashboard or in the chat.
    const shows = shown!.journey.hasFigures;
    if (total === undefined ? shows : !(Math.abs(inChat - estimate.total) <= 100))
      wrong.push(`total: CHF ${total} in the chat, ${estimate.total / 100} in the dashboard`);
    if (estimate.total < 0) wrong.push(`a tax below zero: ${estimate.total / 100}`);
    const saves = plan?.result?.saving?.totalCentimes ?? 0;
    const paid = plan?.result?.roomCentimes ?? 0;
    if (saves < 0 || saves > estimate.total + 100 || saves > paid * 0.55)
      wrong.push(`3a: ${saves / 100} saved on ${paid / 100}, of a tax of ${estimate.total / 100}`);
  }
  return wrong.map((w) => `${w}\n  (seed ${seed}: ${said.join(', ')})`);
}

describe('invented households, whatever they answer', () => {
  it.each(SUPPORTED_CANTONS)('%s', { timeout: 20_000 + EACH * 10_000 }, async (canton) => {
    const wrong: string[] = [];
    for (let i = 0; i < EACH; i++) {
      wrong.push(...(await household(canton, SUPPORTED_CANTONS.indexOf(canton) * 1_000 + i)));
    }
    expect(wrong).toEqual([]);
  });
});
