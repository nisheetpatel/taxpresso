import { describe, expect, it } from 'vitest';
import { pillar3aPlan } from '../src/index.js';

const CHF = (n: number) => n * 100;

describe('pillar 3a before 31 December', () => {
  it('gives the room left from the 2026 caps, with or without a pension fund', () => {
    const plan = pillar3aPlan({
      couple: true,
      children: 0,
      people: [
        { person: 'p1', hasPensionFund: true, paidCentimes: CHF(2000) },
        { person: 'p2', hasPensionFund: false, paidCentimes: 0, netCentimes: CHF(50_000) },
      ],
    });
    expect(plan.people.map((p) => [p.capCentimes, p.roomCentimes])).toEqual([
      [CHF(7258), CHF(5258)],
      [CHF(10_000), CHF(10_000)], // 20 % of 50,000
    ]);
    expect(plan.roomCentimes).toBe(CHF(15_258));
  });

  it('shows the maximum when the cap depends on an unknown income, and no saving without any income', () => {
    const plan = pillar3aPlan({
      couple: false,
      children: 0,
      people: [{ person: 'p1', hasPensionFund: false, paidCentimes: 0 }],
    });
    expect(plan.people[0]).toMatchObject({ capCentimes: CHF(36_288), capIsMaximum: true });
    expect(plan.saving).toBeUndefined();
  });

  it('computes the saving as the engine run twice (single, Meyrin, CHF 85,000 net)', () => {
    const plan = pillar3aPlan({
      couple: false,
      children: 0,
      commune: 'meyrin',
      people: [{ person: 'p1', hasPensionFund: true, paidCentimes: 0, netCentimes: CHF(85_000) }],
    });
    // By hand, from the official documents (Geneva's 2026 scale and amounts: ge-2026-rcepf art. 17
    // and art. 6 al. 2; Meyrin 2026: privileged share 29 %, centimes 42; federal 2026). Health
    // premiums not given: the federal calculator's 4,560, below Geneva's limit, above the 1,800 of
    // the federal one.
    // ICC without 3a: 85,000 - 1,817 (flat, max) - 4,560 = 78,623; base 7,015.15 + 893 x 14.20 % =
    // 126.806 -> 126.80: 7,141.95; centimes 47.5 %: 3,392.45; reduction 12 % x 10,534.40 = 1,264.15;
    // home care 71.40; cantonal 9,341.65; communal 2,999.65: 12,341.30. With 3a 7,258: 71,365; base
    // 3,149.00 + 22,924 x 13.20 % = 3,025.968 -> 3,025.95: 6,174.95; centimes 2,933.10; reduction
    // 1,092.95; home care 61.75; cantonal 8,076.85; communal 2,593.45: 10,670.30. Saving 1,671.00.
    // IFD: 85,000 - 2,550 (3 %) - 1,800 = 80,650 at 80,600: 1,152.54 + 44 x 5.94 = 1,413.90 ->
    // 1,413.85; with 3a 73,392 at 73,300: 612.00 + 153 x 2.97 = 1,066.41 -> 1,066.40. Saving 347.45.
    // Total 2,018.45.
    expect(plan.saving?.totalCentimes).toBe(CHF(2_018.45));
    expect(plan.saving!.totalCentimes).toBeGreaterThan(CHF(1500));
    expect(plan.saving!.totalCentimes).toBeLessThan(CHF(3000));
    // What the plan assumes, in whatever order: flat deductions only and the commune of residence's
    // rate. Nothing about the scale any more: it is Geneva's official 2026 one.
    expect([...plan.assumptions].sort()).toEqual(['flat_deductions_only', 'home_commune_rate']);
  });

  it('says what a smaller payment saves: the engine run again for each amount', () => {
    const h = (paid: number) => ({
      couple: false,
      children: 0,
      commune: 'meyrin' as const,
      people: [
        {
          person: 'p1' as const,
          hasPensionFund: true,
          paidCentimes: CHF(paid),
          netCentimes: CHF(85_000),
        },
      ],
    });
    const { saving } = pillar3aPlan(h(0));
    expect(saving!.smaller!.map((s) => s.paidInCentimes)).toEqual([1_000, 3_000, 5_000].map(CHF));
    for (const { paidInCentimes, savingCentimes } of saving!.smaller!) {
      const rest = pillar3aPlan(h(paidInCentimes / 100)).saving!.totalCentimes;
      expect(savingCentimes).toBe(saving!.totalCentimes - rest);
    }
    // Only what is less than the room left.
    expect(pillar3aPlan(h(4_000)).saving!.smaller!.map((s) => s.paidInCentimes)).toEqual(
      [1_000, 3_000].map(CHF),
    );
    expect(pillar3aPlan(h(6_500)).saving!.smaller).toBeUndefined();
  });

  it('never saves more than it costs, and more income never saves less (monotonic)', () => {
    let previous = 0;
    for (const net of [40_000, 60_000, 80_000, 100_000, 140_000, 200_000]) {
      const plan = pillar3aPlan({
        couple: false,
        children: 0,
        people: [{ person: 'p1', hasPensionFund: true, paidCentimes: 0, netCentimes: CHF(net) }],
      });
      const saving = plan.saving!.totalCentimes;
      expect(saving).toBeLessThan(plan.roomCentimes);
      expect(saving).toBeGreaterThanOrEqual(previous);
      previous = saving;
    }
  });

  it('saves less for the same income when a couple splits it', () => {
    const one = (couple: boolean) =>
      pillar3aPlan({
        couple,
        children: 0,
        people: [{ person: 'p1', hasPensionFund: true, paidCentimes: 0, netCentimes: CHF(90_000) }],
      }).saving!.totalCentimes;
    expect(one(true)).toBeLessThan(one(false));
  });
});
