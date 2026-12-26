import { describe, expect, it } from 'vitest';
import { lumpSumTariff } from '../src/index.js';

const T = {
  steps: [
    [25_000, 300],
    [25_000, 400],
  ],
  above: 600,
} as const;

describe('a lump-sum tariff in steps', () => {
  it('taxes each step at its own rate, the rest at the last one', () => {
    // 750 + 1,000 + 600.
    expect(lumpSumTariff(T, 60_000_00).numerator).toBe(2_350_00 * 10_000);
    expect(lumpSumTariff(T, 25_000_00).numerator).toBe(750_00 * 10_000);
    expect(lumpSumTariff(T, 0).numerator).toBe(0);
  });
  it('says only the steps the amount reaches', () => {
    expect(lumpSumTariff(T, 25_000_00).how.en).toMatch(/^CHF 25.000\.00 x 3.%$/);
    expect(lumpSumTariff(T, 60_000_00).how.en).toMatch(/ x 3.% \+ .* x 4.% \+ .* x 6.%$/);
  });
});
