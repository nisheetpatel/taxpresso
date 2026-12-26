// When a return is due, from each canton's own documents (../src/filing-deadline.ts).
import { describe, expect, it } from 'vitest';
import { FILING_DEADLINES, filingDeadline, SUPPORTED_CANTONS } from '../src/index.js';

describe('when the return is due', () => {
  it.each([
    ['GE', '2027-03-31'],
    ['ZH', '2027-03-31'],
    ['BE', '2027-03-15'],
    ['AG', '2027-03-31'],
    ['BS', '2027-03-31'],
    ['JU', '2027-02-28'],
    ['VS', '2027-03-31'],
    ['TG', '2027-04-30'],
  ] as const)('%s: the day its documents give, in the year after', (canton, date) => {
    expect(filingDeadline(canton, 2026)).toMatchObject({ kind: 'day', date });
  });

  it.each([
    ['VD', '2027-03-15'],
    ['ZG', '2027-04-30'],
    ['FR', '2027-03-31'],
    ['TI', '2027-04-30'],
  ] as const)('%s: last year’s day, and it says so', (canton, date) => {
    expect(filingDeadline(canton, 2026)).toMatchObject({ kind: 'last_known', date, of: 2025 });
    expect(filingDeadline(canton, 2025).kind).toBe('day');
  });

  it.each(['BL', 'SG', 'LU', 'NE', 'SO'] as const)(
    '%s: printed on the return, never a guess',
    (canton) => {
      const due = filingDeadline(canton, 2026);
      expect(due.kind).toBe('printed');
      expect(due.date).toBeUndefined();
    },
  );

  it('is later for the self-employed where the canton says so', () => {
    expect(filingDeadline('BE', 2026, { selfEmployed: true }).date).toBe('2027-05-15');
    expect(filingDeadline('AG', 2026, { selfEmployed: true }).date).toBe('2027-06-30');
    expect(filingDeadline('ZH', 2026, { selfEmployed: true }).date).toBe('2027-03-31');
  });

  it('is in the letter for someone who arrived in Bern from abroad', () => {
    expect(filingDeadline('BE', 2026, { arrival: true }).kind).toBe('printed');
    expect(filingDeadline('ZH', 2026, { arrival: true }).kind).toBe('day');
  });

  it('names a document of its own canton', () => {
    for (const canton of SUPPORTED_CANTONS) {
      expect(FILING_DEADLINES[canton].source).toMatch(new RegExp(`^${canton.toLowerCase()}-`));
    }
  });
});
