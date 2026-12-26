// The church tax shared by a family's churches, case by case as StG § 249 Abs. 3 to 4bis writes it.
import { describe, expect, it } from 'vitest';
import { churchShares, type Confession } from '../src/index.js';

const shares = (adults: Confession[], children: Confession[] = []) =>
  Object.fromEntries(churchShares(adults, children).map((s) => [s.church, `${s.part}/${s.of}`]));
const fraction = (s: string | undefined) => {
  const [a, b] = (s ?? '0/1').split('/').map(Number);
  return a! / b!;
};

describe('whose church tax', () => {
  it('someone alone pays the whole tax of their church, or none', () => {
    expect(shares(['reformed'])).toEqual({ reformed: '1/1' });
    expect(shares(['none'])).toEqual({});
  });

  it('a: a spouse and the children of one confession, two thirds; c: the other spouse, one third', () => {
    const s = shares(['reformed', 'catholic'], ['reformed', 'reformed']);
    expect(fraction(s.reformed)).toBeCloseTo(2 / 3, 10);
    expect(fraction(s.catholic)).toBeCloseTo(1 / 3, 10);
    // The other spouse of no church: that third is owed to no one.
    expect(fraction(shares(['catholic', 'none'], ['catholic']).catholic)).toBeCloseTo(2 / 3, 10);
    expect(fraction(shares(['catholic', 'none'], ['none']).catholic)).toBeCloseTo(1 / 3, 10);
  });

  it('b: a couple without children, half each', () => {
    expect(shares(['reformed', 'catholic'])).toEqual({ reformed: '1/2', catholic: '1/2' });
    expect(shares(['none', 'christ_catholic'])).toEqual({ christ_catholic: '1/2' });
  });

  it('b: a parent alone whose children are of another confession or none, half', () => {
    expect(fraction(shares(['catholic'], ['none']).catholic)).toBe(0.5);
    expect(fraction(shares(['none'], ['reformed']).reformed)).toBe(0.5);
    expect(fraction(shares(['catholic'], ['catholic', 'catholic']).catholic)).toBe(1);
  });

  it('d: children alone of a confession, one third', () => {
    expect(fraction(shares(['none', 'none'], ['reformed']).reformed)).toBeCloseTo(1 / 3, 10);
  });

  it('children of different confessions share the children’s part by their number (Abs. 4)', () => {
    const s = shares(['none', 'none'], ['reformed', 'reformed', 'catholic']);
    expect(fraction(s.reformed)).toBeCloseTo(2 / 9, 10);
    expect(fraction(s.catholic)).toBeCloseTo(1 / 9, 10);
  });

  it('a family of one church pays its whole tax', () => {
    expect(fraction(shares(['reformed', 'reformed'], ['reformed']).reformed)).toBe(1);
  });
});
