// What must hold for every made-up person of ./people.ts, whatever their canton and their story.
// Each rule reads what the server's tools said during the person's walk (./runner.ts).
//
// A rule someone breaks today, because of a real bug, names them with the reason: their case runs
// as `it.fails`, so the suite stays green and turns red the day the bug is fixed (then take their
// name off the list). Everyone else must keep the rule.
//
// To read the walks: TAXPRESSO_SCENARIOS_OUT=<folder> writes each as <id>.md (and .json).
// TAXPRESSO_SCENARIOS_DIST=1 walks them through the built server over stdio (after `pnpm build`).
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { PEOPLE, type Person } from './people.js';
import { transcript, walk, type Walk } from './runner.js';

const OUT = process.env.TAXPRESSO_SCENARIOS_OUT;
const walks = new Map<string, Walk>();

beforeAll(async () => {
  if (OUT) mkdirSync(OUT, { recursive: true });
  for (const person of PEOPLE) {
    const w = await walk(person);
    walks.set(person.id, w);
    if (!OUT) continue;
    writeFileSync(path.join(OUT, `${person.id}.md`), transcript(w));
    writeFileSync(path.join(OUT, `${person.id}.json`), JSON.stringify(w));
  }
}, 300_000);

type Who = 'p1' | 'p2';

const line = (text: string, start: string) =>
  text.split('\n').find((l) => l.startsWith(start)) ?? '';
/** The income a person or their spouse said they had. */
const sources = (w: Walk, who: Who): string[] => {
  const a = w.asked.find((q) => q.id === `income_sources:${who}`)?.answer;
  if (Array.isArray(a)) return a as string[];
  return a && typeof a === 'object' && 'means' in a ? (a.means as string[]) : [];
};
const people = (w: Walk): Who[] =>
  w.asked.some((q) => q.id === 'income_sources:p2') ? ['p1', 'p2'] : ['p1'];
const earns = (w: Walk, who: Who) =>
  sources(w, who).some((s) => s === 'salary' || s === 'self_employment');
const plan3a = (w: Walk) =>
  w.structured.optimizations.pillar3a as {
    people?: { person: Who; capCentimes: number; roomCentimes: number }[];
    roomCentimes?: number;
    saving?: { totalCentimes: number };
  };
const showsSaving = (w: Walk) => /^Estimated (tax )?saving/m.test(w.optimizations);
/** Every text the tools gave, by name. */
const texts = (w: Walk): [string, string][] => [
  ...w.asked.map((a): [string, string] => [`question ${a.id}`, `${a.text}\n${a.reply}`]),
  ...w.saved.map((s): [string, string] => [s.what, s.reply]),
  ['get_status', `${w.statusBefore}\n${w.status}`],
  ['list_optimizations', w.optimizations],
  ['compute_tax', w.tax],
  ['get_form_values', [w.form, ...w.formSections].join('\n')],
  ['final_check', w.finalCheck],
];

/** What breaks the rule for this person: nothing, or a sentence. */
type Rule = (w: Walk) => string | undefined;

function holds(
  name: string,
  rule: Rule,
  options: { of?: (p: Person) => boolean; broken?: { by: string[]; because: string } } = {},
) {
  const about = PEOPLE.filter(options.of ?? (() => true));
  const broken = new Set(options.broken?.by);
  describe(name, () => {
    it(`holds for ${about.length - broken.size} people`, () => {
      const breaks = about
        .filter((p) => !broken.has(p.id))
        .flatMap((p) => {
          const why = rule(walks.get(p.id)!);
          return why ? [`${p.id}: ${why}`] : [];
        });
      expect(breaks).toEqual([]);
    });
    for (const id of broken) {
      it.fails(`${id}: ${options.broken!.because}`, () => {
        expect(about.map((p) => p.id)).toContain(id);
        expect(rule(walks.get(id)!)).toBeUndefined();
      });
    }
  });
}

const outsideGeneva = (p: Person) => p.canton !== 'GE';

describe('the catalogue', () => {
  it('has made-up people in all twelve cantons, and outside them', () => {
    expect(new Set(PEOPLE.map((p) => p.id)).size).toBe(PEOPLE.length);
    expect(PEOPLE.length).toBeGreaterThanOrEqual(60);
    expect(new Set(PEOPLE.map((p) => p.canton)).size).toBe(13);
  });
});

// --- Every walk goes through -------------------------------------------------------------------

holds(
  'their rough figures and their papers are taken',
  (w) => w.saved.find((s) => s.error)?.reply,
  // 2025 is over: rough figures are refused there, on purpose, and the reply says what to do.
  { of: (p) => p.id !== 'ge-2025-late-filer' },
);

holds('no text has an unfilled gap', (w) => {
  for (const [name, text] of texts(w)) {
    const gap =
      /\{(assistant|year|n|cantons|amount)\}|\bundefined\b|\bNaN\b|\[object Object\]/.exec(text);
    if (gap) return `${name}: ${gap[0]}`;
  }
  return undefined;
});

// --- Nobody is asked what can't apply to them --------------------------------------------------

holds('nobody is asked a question that can’t apply to them', (w) => {
  const ids = w.asked.map((a) => a.id);
  const base = (id: string) => id.split(':')[0]!;
  const never = new Set(w.person.neverAsk);
  const asked = ids.find((id) => never.has(base(id)));
  if (asked) return asked;
  const civil = w.asked.find((a) => a.id === 'civil_status')?.answer;
  const couple = civil === 'married' || civil === 'registered_partnership';
  const spouse = ids.find((id) => id.endsWith(':p2'));
  if (!couple && spouse) return spouse;
  for (const who of people(w)) {
    if (sources(w, who).includes('salary')) continue;
    const job = ids.find((id) => /^(employers|commute|meal_days|work_commune|work_rate)/.test(id) && id.endsWith(`:${who}`)); // prettier-ignore
    if (job) return job;
  }
  return undefined;
});

holds(
  'what a question calls not supported stays so to the end',
  (w) =>
    w.notSupported.length === 0
      ? w.asked.find((a) => /^Not supported yet:/m.test(a.reply.split('\nNext question:')[0]!))?.id
      : undefined,
  {
    broken: {
      by: ['bs-mixed-couple'],
      because:
        'tax at source is called not supported before the spouse’s permit is known; a Swiss spouse settles it',
    },
  },
);

// --- What isn't supported is said wherever a figure is -----------------------------------------

holds('compute_tax names what it leaves out as not supported', (w) =>
  /^Total: /m.test(w.tax) ? w.notSupported.find((n) => !w.tax.includes(n)) : undefined,
);

holds(
  'list_optimizations never shows a saving without what isn’t supported',
  (w) =>
    showsSaving(w) && w.notSupported.length && !w.notSupported.some((n) => w.optimizations.includes(n)) // prettier-ignore
      ? line(w.optimizations, 'Estimated')
      : undefined,
  {
    broken: {
      by: [
        'zh-b-permit-full-year',
        'be-side-business',
        'vd-owner',
        'bl-inheritance',
        'fr-moved-within',
        'ag-lump-sum',
      ],
      because: 'the saving comes alone: the tool never reads what isn’t supported',
    },
  },
);

holds(
  'compute_tax says when alimony isn’t in the tax, and never that such a tax is too high',
  (w) => {
    if (!sources(w, 'p1').includes('alimony')) return undefined;
    if (!/Alimony and child support/.test(w.tax)) return 'alimony is left out without a word';
    return /so the tax shown is higher than it will be/.exec(w.tax)?.[0];
  },
  {
    broken: {
      by: ['ge-single-mother'],
      because: 'the alimony received is left out, so the tax may be too low, not too high',
    },
  },
);

// --- There is always a next step, and it moves on ----------------------------------------------

holds('get_status always has a next step, for the assistant and for the person', (w) =>
  /^Next step: \S/m.test(w.status) && /next step, as the dashboard shows it: \S/.test(w.status)
    ? undefined
    : 'no next step',
);

holds('compute_tax gives a total, or says why there is none', (w) =>
  /^Total: |^Not computed: |^No tax computed yet: /m.test(w.tax) ? undefined : w.tax.slice(0, 200),
);

holds(
  'nobody who gave their income is asked for it again',
  (w) => (w.saved.length > 0 && w.next.id === 'income' ? w.next.text : undefined),
  {
    broken: {
      by: [
        'be-family-biel-french',
        'vd-four-children',
        'vd-widow-still-working',
        'bl-unemployed-half-year',
        'ti-sick-pay',
        'ti-widowed-this-year',
        'zg-family',
      ],
      because: 'a tax that can’t be computed is taken for an income not given yet, for ever',
    },
  },
);

holds(
  'compute_tax sends to next_questions only when a question is left',
  (w) =>
    w.tax.includes('Ask with next_questions') && /, 0 to go/.test(w.status) ? w.tax : undefined,
  {
    broken: {
      by: ['valais-resident', 'frontalier'],
      because: 'the canton is answered (another one), yet compute_tax asks for it',
    },
  },
);

// --- One canton at a time ----------------------------------------------------------------------

holds(
  'no Geneva term or assumption outside Geneva',
  (w) => {
    for (const [name, text] of texts(w)) {
      const m = /City of Geneva assumed|GeTax|État des titres|\bAFC\b|\bICC\b|rubric 14\.00/.exec(
        text,
      );
      if (m) return `${name}: ${m[0]}`;
    }
    return undefined;
  },
  {
    of: outsideGeneva,
    broken: {
      by: ['valais-resident', 'frontalier', 'zh-two-incomes-crypto', 'zg-high-earner-crypto'],
      because:
        'an unsupported canton falls back to the City of Geneva and GeTax; the securities line is Geneva’s',
    },
  },
);

holds(
  'nobody in Vaud is told that TOU is Geneva’s: Vaud has its own',
  (w) => /TOU \(taxation ordinaire ultérieure\) is Geneva’s/.exec(w.optimizations)?.[0],
  {
    of: (p) => p.canton === 'VD',
    broken: {
      by: ['vd-four-children', 'vd-owner', 'vd-phd-student', 'vd-widow-still-working'],
      because: 'one sentence says TOU is Geneva’s and then names Vaud’s TOU',
    },
  },
);

// --- Pillar 3a: who can pay in, and how much ---------------------------------------------------

holds(
  'pillar 3a has no room for someone who earns nothing (OPP3 art. 7 al. 1 and 2, ch-na-law-opp3 p. 6)',
  (w) => {
    const who = people(w).find(
      (p) => !earns(w, p) && (plan3a(w).people?.find((x) => x.person === p)?.roomCentimes ?? 0) > 0,
    );
    return who && `${who} earns nothing, yet: ${line(w.optimizations, who === 'p1' ? '- you: room' : '- your spouse or partner: room')}`; // prettier-ignore
  },
  {
    broken: {
      by: [
        'ge-one-salary-couple',
        'vd-four-children',
        'ag-one-earner-three-children',
        'ge-retired-alone',
        'ge-asset-rich-no-income',
        'zh-retired-couple',
        'be-disability-pension',
        'bs-retired-single',
        'ti-retired-couple',
        'ti-widowed-this-year',
      ],
      because:
        'the full limit is given to a spouse at home, a pensioner or someone living off savings',
    },
  },
);

/** The yearly salary from which a pension fund is compulsory (ch-na-law-lpp p. 3, art. 7 al. 1). */
const LPP_THRESHOLD = 22_680;

holds(
  'a salary too low for a pension fund has the 20 % limit, or the assumption is said',
  (w) => {
    const salary = w.person.rough?.find((r) => r.key === 'plan.gross_salary')?.value;
    const p1 = plan3a(w).people?.find((x) => x.person === 'p1');
    if (typeof salary !== 'number' || salary > LPP_THRESHOLD || !p1) return undefined;
    return p1.capCentimes > salary * 20 && !/pension fund (is )?assumed/.test(w.optimizations)
      ? line(w.optimizations, '- you: room')
      : undefined;
  },
  {
    broken: {
      by: [
        'ge-student-side-job',
        'zh-student-side-job',
        'zh-apprentice',
        'fr-apprentice',
        'sg-low-income',
      ],
      because: 'every employee is taken to have a pension fund, and nothing says so',
    },
  },
);

holds('a saving is never more than what is paid in', (w) => {
  const { saving, roomCentimes } = plan3a(w);
  return saving && saving.totalCentimes > (roomCentimes ?? 0) ? 'more than the room' : undefined;
});

holds(
  'a saving that needs TOU says so in the person’s next step',
  (w) => {
    const tou = w.structured.optimizations.tou as { needsTou?: boolean };
    return tou.needsTou && w.next.id === 'save' && !/TOU/.test(w.next.text)
      ? w.next.text
      : undefined;
  },
  {
    broken: {
      by: ['ge-b-permit-single', 'ge-arrived-in-may', 'ge-researcher-l-permit'],
      because: 'the dashboard promises the saving; the TOU it needs can cost more than it saves',
    },
  },
);

// --- Once the year is over ---------------------------------------------------------------------

describe('in January, once the year is over', () => {
  const january = (id: string) =>
    walk(
      PEOPLE.find((p) => p.id === id)!,
      '2027-01-15',
    );

  it('the next step no longer offers a saving before 31 December', async () => {
    const w = await january('ge-family-two-salaries');
    expect(w.next.id).toBe('documents');
  });

  // isYearOver compares with the release's year, not with today (extension/src/year-over.ts).
  it.fails('list_optimizations no longer says to pay in before 31 December 2026', async () => {
    const w = await january('ge-family-two-salaries');
    expect(w.optimizations).not.toMatch(/^Before 31 December 2026|paid in by 31 December/m);
  });
});

// --- Known gaps with no rule to check yet ------------------------------------------------------

describe('still to build', () => {
  it.todo('an international civil servant is asked whether that salary is exempt, not taxed on it');
  it.todo(
    'someone leaving Switzerland is told their return is due before they leave, not in January',
  );
  it.todo('someone who hasn’t filed last year’s return is told the date it was due');
  it.todo('someone who lives abroad and works here can say so, a G permit included');
  it.todo('someone whose spouse died during the year is asked about it outside Ticino');
});
