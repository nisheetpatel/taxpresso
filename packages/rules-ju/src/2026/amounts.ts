// Jura deduction amounts, tax year 2026. The 2026 guide is not published yet; every amount below is
// set by a text in force in 2026, read in the documents cited next to it:
// - ju-2026-arrete-indexation: the decree of 24 February 2026, which indexes the law's amounts;
// - ju-2026-law-li: the tax law, for the rules that carry no indexed amount;
// - ju-na-ordonnance-frais-professionnels: professional costs, current;
// - ch-2026-ifd-instructions-personnes-physiques: the federal pillar 3a limits for 2026.
// One amount is not set by a published 2026 text: the car's rate per km, which the tax office fixes
// (ordinance art. 7 al. 4). It is the 2025 guide's, and the result says so (./../explain.ts).
import type { JuAmounts } from '../amounts.js';

const DECREE = 'ju-2026-arrete-indexation art. 1 al. 1';
const LAW = 'ju-2026-law-li';
const COSTS = 'ju-na-ordonnance-frais-professionnels';
const GUIDE = 'ju-2025-guide-general';

export const AMOUNTS_2026: JuAmounts = {
  professionalFlat: {
    value: { rateBp: 2_000, max: 410_000 },
    source: `${DECREE}, LI art. 24 let. a (p. 1); ${COSTS} art. 5 (p. 2)`,
  },
  bikePerYear: {
    value: 70_000,
    source: `${COSTS} art. 6 al. 2 (p. 2); ch-2026-ifd-instructions-personnes-physiques p. 6; ch-2026-ifd-progression-deductions p. 1`,
  },
  carPerKm: {
    value: [
      [8_000, 70],
      [15_000, 65],
      [Number.POSITIVE_INFINITY, 60],
    ],
    source: `${COSTS} art. 7 al. 4 (p. 3); ${GUIDE} p. 28, p. 54`,
  },
  motorbikePerKm: {
    value: 40,
    source: `${COSTS} art. 6 al. 2 (p. 2); ch-2026-ifd-instructions-personnes-physiques p. 6; ch-2026-ifd-progression-deductions p. 1`,
  },
  yearDays: { value: 225, source: `${COSTS} art. 3 (p. 1)` },
  meals: {
    value: { perDay: 1_500, perYear: 320_000, halfPerDay: 750, halfPerYear: 160_000 },
    source: `${COSTS} art. 6 al. 2, art. 8 al. 3 and 4 (p. 2 to 4); ${GUIDE} p. 54`,
  },
  generalCosts: { value: 200_000, source: `${COSTS} art. 11 al. 1 and 2 (p. 4 and 5)` },
  sideJobFlat: {
    value: { rateBp: 2_000, min: 80_000, max: 240_000 },
    source: `${COSTS} art. 14 al. 1 (p. 5)`,
  },
  twoEarner: { value: 270_000, source: `${DECREE}, LI art. 32 al. 2 (p. 2)` },
  pillar3a: {
    value: { withFund: 725_800, withoutFundMax: 3_628_800, withoutFundShareBp: 2_000 },
    source: `${LAW} art. 31 let. b (p. 20); ch-2026-ifd-instructions-personnes-physiques p. 7 (chiffre 13)`,
  },
  insurance: {
    value: {
      married: 680_000,
      other: 340_000,
      child: 102_000,
      young: 340_000,
      notContributing: 79_000,
    },
    source: `${DECREE}, LI art. 31 let. d (p. 1); ${GUIDE} p. 30`,
  },
  debtInterestExtra: { value: 5_000_000, source: `${LAW} art. 32 al. 1 let. a (p. 21)` },
  party: { value: 1_060_000, source: `${DECREE}, LI art. 32 al. 1 let. h (p. 2)` },
  training: { value: 1_200_000, source: `${LAW} art. 32 al. 1 let. i (p. 22)` },
  childcare: { value: 1_060_000, source: `${DECREE}, LI art. 32 al. 1 let. g (p. 2)` },
  medicalThresholdBp: { value: 500, source: `${LAW} art. 32 al. 1 let. e (p. 21)` },
  donationsBp: { value: 1_000, source: `${LAW} art. 32 al. 1 let. d (p. 21)` },
  visitingRights: { value: 180_000, source: `${DECREE}, LI art. 34 al. 1 let. b (p. 2)` },
  workingParent: { value: 270_000, source: `${DECREE}, LI art. 34 al. 1 let. h (p. 3)` },
  children: {
    value: { each: 570_000, eachFromThree: 640_000 },
    source: `${DECREE}, LI art. 34 al. 1 let. d (p. 2)`,
  },
  pensioner: {
    value: {
      one: 890_000,
      two: 1_030_000,
      limitMarried: 3_710_000,
      limitOther: 2_900_000,
      cut: 54_000,
      step: 86_000,
      wealthBp: 300,
      wealthFreeMarried: 11_400_000,
      wealthFreeOther: 5_700_000,
    },
    source: `${DECREE}, LI art. 34 al. 1 let. g (p. 3), art. 3 al. 1, LI art. 47 (p. 5); ${GUIDE} p. 36 and 37 (code 670)`,
  },
  married: { value: 370_000, source: `${DECREE}, LI art. 34 al. 1 let. i (p. 3)` },
  wealth: {
    value: { married: 5_700_000, other: 2_850_000, child: 2_850_000 },
    source: 'ju-2026-arrete-indexation art. 3 al. 1, LI art. 47 (p. 5)',
  },
};
