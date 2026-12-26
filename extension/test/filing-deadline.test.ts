// "Do I have to hand something in, and when?": said in the chat and on "File" from the first
// answer, from the canton's own documents (../src/return-due.ts). Invented people.
import { FILING_DEADLINES, SUPPORTED_CANTONS } from '@taxpresso/rules-ch';
import { officialLinks } from '@taxpresso/rules-ge';
import { describe, expect, it } from 'vitest';
import { CANTONS } from '../src/cantons.js';
import { connect } from './source-tax-households.js';

type Answers = readonly [id: string, value: unknown][];

/** Someone who works in Zurich, with the permit and the yearly pay given. */
const atWork = (residence: string): Answers => [
  ['canton', 'ZH'],
  ['commune', 'Uster'],
  ['civil_status', 'single'],
  ['children', 0],
  ['moved', 'no'],
  ['income_sources:p1', ['salary']],
  ['residence:p1', residence],
];

async function seen(answers: Answers, today = '2026-12-26', gross?: number) {
  const t = await connect({ today: () => today });
  try {
    for (const [id, value] of answers) await t.call('answer_question', { id, value });
    if (gross !== undefined) await t.fact('plan.gross_salary', gross);
    const status = (await t.call('get_status')).text;
    const said = async (lang: string) => (await t.state(lang)).filingDeadline;
    return {
      status,
      line: /^Filing deadline: .*$/m.exec(status)?.[0],
      en: await said('en'),
      fr: await said('fr'),
      de: await said('de'),
      it: await said('it'),
    };
  } finally {
    await t.close();
  }
}

describe('when the return is due', () => {
  it('is said once the canton is known, and not before', async () => {
    const nobody = await seen([]);
    expect(nobody.line).toBeUndefined();
    expect(nobody.en).toBeUndefined();
    const zurich = await seen([['canton', 'ZH']]);
    expect(zurich.line).toMatch(
      /Your 2026 return is due by 31 March 2027\..*\(Fristerstreckung\).*\[zh-na-efiling-zstb-132-1\]/,
    );
    expect(zurich.de).toMatch(/Deine Steuererklärung 2026 ist bis am 31\. März 2027 fällig\./);
  });

  it('says that the day is last year’s where the canton hasn’t given this year’s', async () => {
    const zug = await seen([['canton', 'ZG']]);
    expect(zug.en).toMatch(
      /around 30 April 2027: that was the day for 2025\. If your return shows another date, that one counts\./,
    );
  });

  it('says it is printed on the return where the canton gives no day', async () => {
    const lucerne = await seen([['canton', 'LU']]);
    expect(lucerne.en).toMatch(/^The day your 2026 return is due is printed on it\./);
    expect(lucerne.en).not.toMatch(/2027/);
  });

  it('says how long a canton waits by itself', async () => {
    expect((await seen([['canton', 'VD']])).fr).toMatch(/jusqu’au 30 juin/);
    expect((await seen([['canton', 'BL']])).en).toMatch(/two more months/);
  });

  it('is nothing for someone who leaves Switzerland: their return comes before', async () => {
    const gone = await seen([
      ['canton', 'ZH'],
      ['civil_status', 'single'],
      ['moved', 'leaving_switzerland'],
    ]);
    expect(gone.line).toBeUndefined();
    expect(gone.en).toBeUndefined();
  });

  it('says that someone taxed at source may have no return to file, until the permit is known', async () => {
    const open = await seen([['canton', 'ZH']]);
    expect(open.en).toMatch(/If tax is taken from your pay at source .* no return to file/);
    expect(open.line).toContain('no return to file');
    const swiss = await seen(atWork('swiss'), undefined, 80_000);
    expect(swiss.en).toMatch(/due by 31 March 2027/);
    expect(swiss.en).not.toContain('at source');
  });

  it('gives no day to someone taxed at source whose return is only a choice', async () => {
    const choice = await seen(atWork('permit_other'), undefined, 80_000);
    expect(choice.line).toBeUndefined();
    expect(choice.en).toBeUndefined();
    // Above CHF 120,000 it is compulsory (LIFD art. 89 al. 1 let. a): a return like any other.
    const compulsory = await seen(atWork('permit_other'), undefined, 140_000);
    expect(compulsory.en).toMatch(/due by 31 March 2027/);
  });

  it('once the year is over, is among the facts instead of a line of its own', async () => {
    const before = await seen([['canton', 'ZH']], '2027-02-01');
    expect(before.line).toBeUndefined();
    expect(before.status).toMatch(/^Facts: .*Your 2026 return is due by 31 March 2027/m);
    const after = await seen([['canton', 'ZH']], '2027-04-01');
    expect(after.en).toMatch(/^Your 2026 return was due by 31 March 2027, unless you asked/);
  });

  it('reads well in every canton and language, and cites a document Taxpresso lists', async () => {
    for (const canton of SUPPORTED_CANTONS) {
      const s = await seen([['canton', canton]]);
      const all = [s.en, s.fr, s.de, s.it];
      expect(new Set(all).size, canton).toBe(4);
      expect(all.join(' '), canton).not.toMatch(/undefined|[–—ß]/);
      const [link] = officialLinks(FILING_DEADLINES[canton].source, {
        ...CANTONS[canton].terms?.documents,
      });
      expect(link?.url, canton).toMatch(/^https:/);
    }
  }, 60_000);
});
