// Neuchâtel's deduction amounts, tax year 2026. The general guide for 2026 is not published yet;
// the canton printed the 2026 table of deductions ("Aperçu des déductions pour l'année 2026") in its
// guide for departures and deaths (ne-2026-guide-depart-deces-pp p. 4 and 5). Each amount is cited
// there and in the law that sets it, in force on 1 January 2026: LCdir (ne-na-law-lcdir) and its
// regulation RELCdir (ne-na-law-relcdir). The 230 working days are the guide's of 2025.
import type { NeAmounts } from '../amounts.js';

const LAW = 'ne-na-law-lcdir';
const RULES = 'ne-na-law-relcdir';
const TABLE = 'ne-2026-guide-depart-deces-pp p. 4';

export const AMOUNTS_2026: NeAmounts = {
  bikePerYear: {
    value: 70_000,
    source: `${RULES} art. 27 al. 4 (p. 6); ${TABLE} (6.4)`,
  },
  vehicle: {
    value: {
      car: [
        [10_000, 60],
        [15_000, 40],
        [Number.POSITIVE_INFINITY, 30],
      ],
      motorbikePerKm: 40,
    },
    source: `${RULES} art. 27 al. 3 and 4 (p. 6); ${TABLE} (6.4)`,
  },
  yearDays: {
    value: 230,
    source: 'ne-2025-guide-instructions-generales-pp p. 37 (annexe 2, colonne de gauche)',
  },
  meals: {
    value: { perDay: 1_500, perYear: 320_000, halfPerDay: 750, halfPerYear: 160_000 },
    source: `${RULES} art. 28 al. 7 (p. 7); ${TABLE} (6.4)`,
  },
  professionalFlat: {
    value: { rateBp: 300, min: 200_000, max: 400_000, lowSalary: 2_000_000, lowRateBp: 1_000 },
    source: `${RULES} art. 29 al. 3 (p. 7 and 8); ${TABLE} (6.4)`,
  },
  sideJobFlat: {
    value: { rateBp: 2_000, min: 80_000, max: 240_000 },
    source: `${RULES} art. 32 al. 2 (p. 8); ${TABLE} (6.5)`,
  },
  insurance: {
    value: {
      married: 490_000,
      marriedNone: 612_500,
      other: 250_000,
      otherNone: 312_500,
      perPerson: 80_000,
    },
    source: `${LAW} art. 36 al. 1 let. g (p. 19 and 20); ${TABLE} (6.8)`,
  },
  twoEarner: {
    value: { rateBp: 2_500, max: 120_000 },
    source: `${LAW} art. 36 al. 2 (p. 20); ${TABLE} (6.9)`,
  },
  pillar3a: {
    value: { withFund: 725_800, withoutFundMax: 3_628_800, withoutFundShareBp: 2_000 },
    source: `${LAW} art. 36 al. 1 let. f (p. 19); ${TABLE} (6.1); ch-2026-ifd-instructions-personnes-physiques p. 7 (chiffre 13)`,
  },
  debtInterestExtra: {
    value: 5_000_000,
    source: `${LAW} art. 36 al. 1 let. a (p. 19)`,
  },
  party: {
    value: 520_000,
    source: `${LAW} art. 36 al. 1 let. j (p. 20); ${TABLE} (6.12)`,
  },
  childcare: {
    value: 2_040_000,
    source: `${LAW} art. 36 al. 3 (p. 20); ${TABLE} (6.13)`,
  },
  training: {
    value: 1_240_000,
    source: `${LAW} art. 36 al. 1 let. k (p. 20); ${TABLE} (6.14)`,
  },
  medicalThresholdBp: {
    value: 500,
    source: `${LAW} art. 36 al. 1 let. h (p. 20); ${TABLE} (6.17)`,
  },
  donations: {
    value: { shareBp: 500, min: 10_000 },
    source: `${LAW} art. 36 al. 1 let. i (p. 20); ${TABLE} (6.18)`,
  },
  modest: {
    value: {
      family: { amount: 380_000, limit: 4_800_000, cut: 20_000, step: 100_000 },
      single: { amount: 210_000, limit: 2_600_000, cut: 10_000, step: 100_000 },
    },
    source: `${LAW} art. 38 (p. 21); ne-2026-guide-depart-deces-pp p. 4 (7.1), p. 5 and 6`,
  },
  children: {
    value: { under4: 620_000, under14: 670_000, from14: 820_000 },
    source: `${LAW} art. 39d al. 1 (p. 24); ne-2026-guide-depart-deces-pp p. 4 (7.2), p. 5`,
  },
  childRebate: {
    value: 20_000,
    source: `${LAW} art. 40c (p. 29); ne-2025-guide-instructions-generales-pp p. 51`,
  },
};
