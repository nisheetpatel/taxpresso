// A number asked on the page: buttons for a small count, a field to type anything longer in.
import { describe, expect, it } from 'vitest';
import { byButtons, initialDraft, numberOf } from './Ask';
import type { Question } from './types';

const q = (change: Partial<Question>): Question =>
  ({ id: 'x', text: '?', type: 'number', min: 0, max: 366, ...change }) as Question;

describe('a number asked', () => {
  it('has buttons only for a small count', () => {
    expect(byButtons(q({ max: 9 }))).toBe(true); // children
    expect(byButtons(q({ max: 20 }))).toBe(true); // bank accounts
    expect(byButtons(q({ min: 1, max: 11 }))).toBe(true); // months worked
    expect(byButtons(q({ max: 366 }))).toBe(false); // days with lunch away from home
    expect(byButtons(q({ min: 1, max: 100 }))).toBe(false); // the work rate
    expect(byButtons(q({ min: 1000, max: 2026 }))).toBe(false); // the year a home was built
  });

  it('starts at the least for a count, empty for a field, and at what is known already', () => {
    expect(initialDraft(q({ min: 1, max: 12 }))).toBe(1);
    expect(initialDraft(q({ min: 1000, max: 2026 }))).toBeUndefined();
    expect(initialDraft(q({ value: 220 }))).toBe('220');
    expect(initialDraft(q({ max: 9, value: 2 }))).toBe(2);
  });

  it('takes a whole number within its limits, as people type it', () => {
    expect(numberOf(q({ min: 1, max: 100 }), '80')).toBe(80);
    expect(numberOf(q({ min: 1, max: 100 }), ' 80 % ')).toBe(80);
    expect(numberOf(q({ min: 1, max: 2000 }), "1'200 m²")).toBe(1200);
    expect(numberOf(q({ min: 1, max: 100 }), '0')).toBeUndefined();
    expect(numberOf(q({ min: 1000, max: 2026 }), '19')).toBeUndefined();
    expect(numberOf(q({}), '12.5')).toBeUndefined();
    expect(numberOf(q({}), 'ten')).toBeUndefined();
    expect(numberOf(q({}), '')).toBeUndefined();
  });
});
