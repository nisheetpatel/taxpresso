// Jura's scales for 2026: the unit rates (taux unitaires) as the yearly decree indexes them, never
// the older amounts printed in the law itself (LI art. 2a to 2d; docs/sources/ju/NOTES.md). A unit
// tax is multiplied by the State's rate (quotité) for the State and by the commune's for the
// commune (LI art. 2).
import type { BracketScale, Cited } from '@taxpresso/rules-ch';

/** The State's quotité, in hundredths: 2.85. */
export const STATE_RATE_2026: Cited<number> = {
  source:
    'ju-2026-communal-rates p. 1 to 3 ("Quotité de l’Etat : 2,85"); ju-2026-tariff p. 1 to 3; ju-2026-law-li art. 2 al. 3 (p. 1)',
  value: 285,
};

/**
 * Income of a married couple living together, and of a widowed, divorced, separated or single
 * person who keeps their own household alone with children they support (or a dependent person):
 * thousandths of a percent (0.880 % -> 880).
 */
export const INCOME_FAMILY_2026: Cited<BracketScale> = {
  source: 'ju-2026-arrete-indexation art. 1 al. 2 (LI art. 35 al. 1), p. 4',
  value: {
    denominator: 100_000,
    brackets: [
      [12_600, 0],
      [18_800, 880],
      [28_100, 2_269],
      [48_400, 3_242],
      [90_600, 4_122],
      [203_100, 4_771],
      [437_600, 5_697],
      [Number.POSITIVE_INFINITY, 5_789],
    ],
  },
};

/** Income of everyone else. */
export const INCOME_SINGLE_2026: Cited<BracketScale> = {
  source: 'ju-2026-arrete-indexation art. 1 al. 2 (LI art. 35 al. 2), p. 4',
  value: {
    denominator: 100_000,
    brackets: [
      [6_900, 0],
      [14_700, 1_667],
      [28_700, 3_149],
      [50_500, 4_029],
      [92_700, 4_909],
      [205_200, 5_558],
      [Number.POSITIVE_INFINITY, 5_789],
    ],
  },
};

/** Wealth, in hundredths of a per mille (0.50 ‰ -> 50), taxed from CHF 58,000 on, then in full. */
export const WEALTH_2026: Cited<BracketScale & { from: number }> = {
  source: 'ju-2026-arrete-indexation art. 3 al. 2 (LI art. 48), p. 5',
  value: {
    from: 58_000,
    denominator: 100_000,
    brackets: [
      [112_000, 50],
      [449_000, 75],
      [842_000, 95],
      [1_685_000, 110],
      [Number.POSITIVE_INFINITY, 120],
    ],
  },
};
