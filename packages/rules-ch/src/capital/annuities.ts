// What a lump sum is worth as a yearly annuity (rente viagère, rendita vitalizia), by the age and sex
// of the person who receives it: the Federal Tax Administration's own table for converting lump sums
// into annuities ("Tabella per la conversione di prestazioni in capitale in rendite vitalizie", valid
// for lump sums received after 1 January 2006), as Ticino annexes it to its circular 3/2009
// (ti-na-circolare-3-2009-prestazioni-capitale p. 15). Ticino and Valais read their rate on lump sums
// from the 2nd pillar and pillar 3a at that annuity (packages/rules-ti and rules-vs, capital.ts).
import { roundTo } from '../core/calc.js';
import type { Cited } from '../core/cited.js';
import type { CapitalBenefitInput, CapitalInput, EnginePerson } from '../core/types.js';

export type AnnuityColumn = 'men' | 'women';

/** Centimes a year for each CHF 1,000 of capital: [Uomo, Donna], from age 0 to 104. */
// prettier-ignore
export const ANNUITY_PER_THOUSAND: Cited<readonly (readonly [number, number])[]> = {
  source: 'ti-na-circolare-3-2009-prestazioni-capitale p. 15 (Tabella per la conversione)',
  value: [
    [2270, 2249], [2279, 2257], [2288, 2265], [2298, 2274], [2307, 2283], // 0
    [2317, 2292], [2327, 2302], [2338, 2312], [2349, 2322], [2360, 2332], // 5
    [2372, 2343], [2384, 2355], [2397, 2366], [2410, 2378], [2424, 2390], // 10
    [2438, 2403], [2452, 2416], [2467, 2430], [2483, 2444], [2498, 2459], // 15
    [2515, 2475], [2531, 2490], [2548, 2507], [2566, 2524], [2584, 2542], // 20
    [2602, 2560], [2622, 2579], [2642, 2599], [2663, 2619], [2684, 2641], // 25
    [2707, 2663], [2731, 2686], [2756, 2710], [2782, 2734], [2809, 2760], // 30
    [2838, 2787], [2868, 2815], [2900, 2844], [2933, 2874], [2968, 2906], // 35
    [3004, 2939], [3043, 2973], [3083, 3009], [3126, 3046], [3171, 3085], // 40
    [3218, 3126], [3268, 3168], [3321, 3213], [3377, 3260], [3437, 3309], // 45
    [3500, 3361], [3566, 3416], [3637, 3474], [3711, 3535], [3790, 3600], // 50
    [3874, 3669], [3962, 3741], [4057, 3819], [4157, 3902], [4264, 3990], // 55
    [4378, 4084], [4500, 4185], [4630, 4293], [4769, 4409], [4918, 4533], // 60
    [5077, 4667], [5248, 4812], [5432, 4968], [5629, 5138], [5842, 5321], // 65
    [6071, 5521], [6317, 5738], [6583, 5976], [6871, 6236], [7182, 6521], // 70
    [7518, 6834], [7882, 7178], [8276, 7558], [8703, 7978], [9166, 8443], // 75
    [9668, 8958], [10213, 9530], [10803, 10166], [11444, 10872], [12140, 11657], // 80
    [12894, 12528], [13712, 13493], [14599, 14562], [15558, 15741], [16595, 17037], // 85
    [17713, 18458], [18917, 20008], [20213, 21692], [21606, 23514], [23096, 25476], // 90
    [24691, 27576], [26399, 29816], [28233, 32203], [30211, 34740], [32340, 37438], // 95
    [34618, 40345], [37035, 43416], [39589, 46646], [42280, 50029], [45105, 53560], // 100
  ],
};

/** Centimes a year for CHF 1,000 received at an age, in completed years. */
export function annuityPerThousand(age: number, column: AnnuityColumn): number {
  const row = ANNUITY_PER_THOUSAND.value[age];
  if (!row) throw new RangeError(`Age ${age}: the table goes from 0 to 104.`);
  return row[column === 'men' ? 0 : 1];
}

type Annuitant = NonNullable<CapitalInput['annuitant']>;

/** The annuities per CHF 1,000 a person's lump sum may give: one when the answers settle it. */
function factorsOf(who: Annuitant[EnginePerson] | undefined) {
  const { age, column } = who ?? {};
  const columns: AnnuityColumn[] = column ? [column] : ['men', 'women'];
  const rows =
    age === undefined
      ? ANNUITY_PER_THOUSAND.value.map((_, a) => a)
      : [Math.min(age, ANNUITY_PER_THOUSAND.value.length - 1)];
  const all = rows.flatMap((a) => columns.map((c) => annuityPerThousand(a, c)));
  return { low: Math.min(...all), high: Math.max(...all) };
}

/** A year's lump sums as one yearly annuity, in centimes. */
export interface YearlyAnnuity {
  /** Each lump sum with its annuity for CHF 1,000. */
  each: { b: CapitalBenefitInput; factor: number }[];
  /** All of them; without an age or a column, the lowest the table gives. */
  low: number;
  /** The highest: the same when every age and column is known. */
  high: number;
  /**
   * With one age asked per person, the one at the last payment: the lowest it could be if their
   * birthday came between two payments.
   */
  younger: number;
}

/** Each lump sum's annuity by the age and column of its person, added up. */
export function yearlyAnnuity(
  benefits: readonly CapitalBenefitInput[],
  annuitant: Annuitant | undefined,
): YearlyAnnuity {
  const at = (which: 'low' | 'high') =>
    benefits.map((b) => ({ b, factor: factorsOf(annuitant?.[b.person])[which] }));
  const yearly = (list: ReturnType<typeof at>) =>
    list.reduce((s, x) => s + roundTo(x.b.amount.value * x.factor, 100_000, 1), 0);
  const each = at('low');
  // Paid before the person's last one of the year: they may have been a year younger.
  const last = (person: EnginePerson) =>
    benefits.reduce((d, b) => (b.person === person && (b.date ?? '') > d ? b.date! : d), '');
  const younger = each.map((x) => {
    const age = annuitant?.[x.b.person]?.age;
    return age && x.b.date && x.b.date < last(x.b.person)
      ? { ...x, factor: factorsOf({ ...annuitant?.[x.b.person], age: age - 1 }).low }
      : x;
  });
  return { each, low: yearly(each), high: yearly(at('high')), younger: yearly(younger) };
}
