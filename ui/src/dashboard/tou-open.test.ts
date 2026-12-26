// What the dashboard says while something is open about the ordinary assessment after tax at source:
// a range instead of a verdict, a saving that is the least there can be, the day they deregister
// instead of a date, and never "final" (extension/test/source-tax-open.test.ts has the household).
import { describe, expect, it } from 'vitest';
import { onlyWith, touDay } from './i18n-planning';
import { messages as openMessages } from './i18n-tou-open';
import { openDifference } from './Planning';
import { atSourceLines, factText } from './TaxCard';
import type { State } from './types';

const LANGUAGES = ['en', 'fr', 'de', 'it'] as const;
const plain = (s: string) => s.replace(/\u00a0/g, ' ');

describe('the comparison while how the pay came is open', () => {
  const say = (low: number, high?: number) => {
    const open = {
      needs: [],
      lowCentimes: low,
      ...(high === undefined ? {} : { highCentimes: high }),
    };
    const { text, hint, good } = openDifference(open, 'en');
    return { text: plain(text), ...(hint ? { hint: plain(hint) } : {}), ...(good ? { good } : {}) };
  };

  it('gives no verdict when it can go either way', () => {
    expect(say(-201_000).text).toBe('Not settled yet');
    expect(say(-201_000).hint).toBe(
      '≈ CHF 2’010 more with the same pay every month, better otherwise',
    );
    expect(say(-201_000, 34_000).hint).toBe('From ≈ CHF 2’010 more to ≈ CHF 340 back');
    expect(say(-201_000, 34_000).good).toBeUndefined();
  });

  it('gives the side both ends are on, never how much for sure', () => {
    expect(say(50_000)).toEqual({ text: '≈ CHF 500 back or more', good: true });
    expect(say(50_000, 90_000)).toEqual({ text: '≈ CHF 500 to CHF 900 back', good: true });
    expect(say(-236_000, -204_000)).toEqual({ text: '≈ CHF 2’040 to CHF 2’360 more' });
  });

  it('is said in every language', () => {
    for (const lang of LANGUAGES) {
      for (const open of [
        { needs: [], lowCentimes: -201_000 },
        { needs: [], lowCentimes: -201_000, highCentimes: 34_000 },
        { needs: [], lowCentimes: 50_000, highCentimes: 90_000 },
      ]) {
        const { text, hint } = openDifference(open, lang);
        expect(`${text} ${hint ?? ''}`).not.toMatch(/[{}]|undefined/);
      }
    }
  });
});

it('a saving is the least there can be, or none yet', () => {
  for (const lang of LANGUAGES) {
    const open = { open: ['months'], costsMore: false };
    const none = onlyWith(lang, {
      touNet: { ...open, paidCentimes: -90_000, allCentimes: -10_000 },
    });
    expect(none).toMatch(/TOU/);
    expect(none).not.toMatch(/\d/);
    const least = onlyWith(lang, {
      touNet: { ...open, paidCentimes: -90_000, allCentimes: 60_000 },
    });
    expect(least).toMatch(/600/);
    expect(least).toMatch(/at least|au moins|mindestens|almeno/);
  }
});

it('the last day of someone who leaves is the day they deregister, never a date', () => {
  const tou = { deadline: '2026-11-30', deadlineOn: 'departure' as const, deadlinePassed: false };
  for (const lang of LANGUAGES) {
    expect(touDay(tou, lang)).not.toMatch(/\d/);
    expect(touDay({ ...tou, deadlinePassed: true }, lang)).toMatch(/30/);
    const fact = {
      id: 'tou_chosen_request',
      vars: { date: '2026-11-30', departure: true as const },
    };
    const text = factText(fact, { planning: undefined } as unknown as State, lang);
    expect(text).toContain(touDay(tou, lang));
    expect(text).not.toMatch(/2026|30/);
  }
});

it('past the deadline, the tax withheld is not called final while it may be compulsory', () => {
  const state = (passed: boolean) =>
    ({
      taxYear: 2026,
      journey: {
        atSource: {
          withheldCentimes: 938_280,
          estimate: false,
          complete: true,
          how: 'open',
          ...(passed ? { passed } : {}),
        },
      },
    }) as unknown as State;
  for (const lang of LANGUAGES) {
    const [text] = atSourceLines(state(true), 'close', lang);
    expect(plain(text!)).toMatch(/obligat|compulsory|obbligat/);
    expect(plain(text!)).not.toMatch(/final|définitif|endgültig|definitiv/);
    expect(atSourceLines(state(false), 'close', lang)[0]).not.toBe(text);
  }
});

it('names the tax year: the question is open until 31 March of the next one', () => {
  for (const lang of LANGUAGES) {
    const all = JSON.stringify(openMessages[lang]);
    expect(all).not.toMatch(/this year|cette année|dieses Jahr|quest’anno/i);
    expect(openMessages[lang].monthsWorked).toContain('{year}');
  }
});
