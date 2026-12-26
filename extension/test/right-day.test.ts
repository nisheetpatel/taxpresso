// The right day for someone leaving Switzerland and for a return that is late. Leaving Geneva, the
// return of the year goes to the tax office with the departure form, at least 15 days before
// (ge-2025-guide-declaration-pp p. 54); the 2025 return was due by 31 March 2026 (p. 4 and 12).
import { describe, expect, it } from 'vitest';
import { PEOPLE, SKIP } from './scenarios/people.js';
import { walk } from './scenarios/runner.js';

const person = (id: string) => PEOPLE.find((p) => p.id === id)!;
const facts = (status: string) => /^Facts: .*$/m.exec(status)?.[0] ?? '';

describe('someone leaving Switzerland on 30 September', () => {
  it('before: what to bring and when, and plans that end on that day', async () => {
    const w = await walk(person('ge-leaving-in-september'), '2026-08-20');
    expect(facts(w.status)).toMatch(
      /You leave Switzerland on 30 September 2026: go to the tax office at least 15 days before, with its departure form \(questionnaire de départ\) and the 2026 return, filled in up to that day\./,
    );
    // Their return comes first: its documents, never "after 31 December".
    expect(w.next.id).toBe('documents');
    expect(w.status).toMatch(/Bank statements on the day you leave Switzerland/);
    expect(w.status).not.toMatch(/after 31 December|before 31 December/);
    expect(w.optimizations).toMatch(/^Before 30 September 2026: pillar 3a/m);
    expect(w.optimizations).toMatch(/if the room is paid in by 30 September 2026/);
    expect(w.optimizations).toMatch(/Pension fund buy-in .*, before 30 September 2026:/);
    expect(w.optimizations).not.toMatch(/31 December/);
  });

  it('after: the day has passed, and there is nothing left to pay in', async () => {
    const w = await walk(person('ge-leaving-in-september'), '2026-10-01');
    expect(facts(w.status)).toMatch(
      /You left Switzerland on 30 September 2026\. The tax office asks for .* at least 15 days before leaving: if it doesn’t have them yet, contact it now\./,
    );
    expect(w.status).toMatch(/there is nothing left to pay in/);
    expect(w.optimizations).toMatch(/^They left Switzerland on 30 September 2026\./);
    expect(w.optimizations).not.toMatch(/room left|less to pay|Estimated/);
    expect(w.finalCheck).not.toMatch(/before you leave/);
  });
});

describe('the 2025 return in Geneva', () => {
  it('says when it is due, then that the day has passed', async () => {
    const early = await walk(person('ge-2025-late-filer'), '2026-03-31');
    expect(facts(early.status)).toMatch(
      /Your 2025 return is due by 31 March 2026\. If you need longer, ask for more time before then/,
    );
    const late = await walk(person('ge-2025-late-filer'), '2026-04-01');
    expect(facts(late.status)).toMatch(
      /Your 2025 return was due by 31 March 2026, unless you asked for more time/,
    );
  });
});

describe('a B permit in Basel, married', () => {
  const couple = person('bs-mixed-couple');
  it('is not told that tax at source isn’t supported before the spouse’s permit is known', async () => {
    const w = await walk(couple);
    expect(w.asked.find((a) => a.id === 'residence:p1')!.reply).not.toMatch(/Not supported/);
    expect(w.notSupported).toEqual([]);
  });
  it('is told that both are taxed at source once the spouse has a B permit too', async () => {
    const w = await walk({ ...couple, answers: { ...couple.answers, 'residence:p2': 'permit_other' } }); // prettier-ignore
    expect(w.asked.find((a) => a.id === 'residence:p2')!.reply).not.toMatch(/Not supported/);
    expect(w.notSupported).toEqual([]);
    expect(facts(w.status)).toMatch(/You’re both taxed at source/);
    expect(w.status).toMatch(/It is set against the tax: CHF [\d,]+ (is left to pay|comes back)/);
  });
  it('is told no balance when the spouse’s permit is skipped', async () => {
    const w = await walk({ ...couple, answers: { ...couple.answers, 'residence:p2': SKIP } }); // prettier-ignore
    expect(w.notSupported).toEqual([]);
    expect(facts(w.status)).toMatch(
      /Whether your spouse or partner is taxed at source isn’t known yet/,
    );
    expect(w.status).toMatch(/what is left to pay or comes back shows once every amount withheld/);
    expect(w.status).not.toMatch(/It is set against the tax: CHF/);
  });
});
