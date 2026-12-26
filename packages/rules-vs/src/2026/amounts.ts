// Valais deduction amounts, tax year 2026: the canton's own table of the year
// (vs-2026-deductions-forfaitaires, dated 7 November 2025), one page, which prints the 2026 amounts
// with their form codes; the tax law in force in 2026 (vs-2026-law-loi-fiscale) for what isn't
// indexed; and the 2025 guide and form where the 2026 ones, which come out early in 2027, are the only
// other place (the km bands, the flat amounts of the professional costs, the securities' costs).
import type { VsAmounts } from '../amounts.js';

const TABLE = 'vs-2026-deductions-forfaitaires p. 1';
const LAW = 'vs-2026-law-loi-fiscale';
const GUIDE = 'vs-2025-guide-declaration';
const FORM = 'vs-2025-form-personnes-physiques';

export const AMOUNTS_2026: VsAmounts = {
  commute: {
    value: { bikePerYear: 70_000, motorbikePerKm: 40 },
    source: `${GUIDE} p. 27 (1. Frais de déplacement); ${FORM} p. 11 (annexe 5, 1.); ch-2026-ifd-instructions-personnes-physiques p. 6`,
  },
  carPerKm: {
    value: [
      [15_000, 75],
      [17_500, 65],
      [20_000, 60],
      [25_000, 55],
      [30_000, 45],
      [40_000, 40],
    ],
    source: `${TABLE} (Article 22: 0.75 par km jusqu’à 15’000 km); ${GUIDE} p. 27 (Voiture); ${LAW} art. 22 (p. 20)`,
  },
  drivingDays: {
    value: 220,
    source: `${GUIDE} p. 27 (une moyenne de 220 jours de travail par an)`,
  },
  meals: {
    value: { perDay: 1_500, perYear: 320_000, halfPerDay: 750, halfPerYear: 160_000 },
    source: `${TABLE} (Article 22: 15.- par jour, 3'200.- max.); ${FORM} p. 11 (annexe 5, 2.); ${GUIDE} p. 28`,
  },
  professionalFlat: {
    value: { rateBp: 300, min: 200_000, max: 400_000 },
    source: `${FORM} p. 11 (annexe 5, 5.); ${GUIDE} p. 29; ch-2026-ifd-instructions-personnes-physiques p. 6`,
  },
  sideJobFlat: {
    value: { rateBp: 2_000, min: 80_000, max: 240_000 },
    source: `${TABLE} (Article 22: activité lucrative accessoire); ${GUIDE} p. 13`,
  },
  pillar3a: {
    value: { withFund: 725_800, withoutFundMax: 3_628_800, withoutFundShareBp: 2_000 },
    source: `${TABLE} (Déductions maximales pour le pilier 3a); ${LAW} art. 29 al. 1 let. f (p. 24); ch-2026-ifd-instructions-personnes-physiques p. 7 (chiffre 13)`,
  },
  debtInterestExtra: {
    value: 5_000_000,
    source: `${LAW} art. 29 al. 1 let. a (p. 23)`,
  },
  securitiesFlat: {
    value: { perMille: 1, max: 100_000 },
    source: `${GUIDE} p. 26 (Déduction forfaitaire)`,
  },
  insurance: {
    value: { married: 760_000, other: 380_000, perChild: 113_000 },
    source: `${TABLE} (2560); ${LAW} art. 29 al. 1 let. g (p. 24)`,
  },
  child: {
    value: { under6: 786_000, from6: 894_000, from16: 1_193_000, fromThird: 124_000 },
    source: `${TABLE} (2510); ${LAW} art. 31 al. 1 let. b (p. 26 and 27)`,
  },
  childcare: {
    value: 1_000_000,
    source: `${TABLE} (2512); ${LAW} art. 29 al. 1 let. l (p. 25)`,
  },
  ownChildcare: {
    value: 313_000,
    source: `${TABLE} (2512a); ${LAW} art. 29 al. 1 let. l (p. 25); ${GUIDE} p. 34 (2512a)`,
  },
  twoEarner: {
    value: 700_000,
    source: `${TABLE} (2520); ${LAW} art. 29 al. 2 (p. 26)`,
  },
  workingPensioner: {
    value: 700_000,
    source: `${TABLE} (2566); ${LAW} art. 31 al. 1 let. j (p. 28)`,
  },
  medicalThresholdBp: {
    value: 200,
    source: `${LAW} art. 29 al. 1 let. j (p. 25); ${GUIDE} p. 37 (2565)`,
  },
  donationsMaxBp: {
    value: 2_000,
    source: `${LAW} art. 29 al. 1 let. i (p. 25); ${GUIDE} p. 39 (2570)`,
  },
  party: {
    value: 2_093_000,
    source: `${TABLE} (2570); ${LAW} art. 29 al. 1 let. m (p. 25)`,
  },
  training: {
    value: 1_255_000,
    source: `${TABLE} (2581); ${LAW} art. 29 al. 1 let. n (p. 25); ${GUIDE} p. 40`,
  },
  modestIncome: {
    value: [
      [2_125_000, 2_125_000],
      [2_283_000, 1_912_500],
      [2_441_000, 1_700_000],
      [2_599_000, 1_487_500],
      [2_757_000, 1_275_000],
      [2_915_000, 1_062_500],
      [3_073_000, 850_000],
      [3_231_000, 637_500],
      [3_389_000, 425_000],
      [3_547_000, 212_500],
    ],
    source: `${TABLE} (Art. 32, al. 3, lit. b); ${LAW} art. 32 al. 3 let. b and c (p. 30), art. 178 al. 3 let. b and c (p. 103)`,
  },
  pensionerAlone: {
    value: {
      wealthUnder: 10_000_000,
      steps: [
        [3_000_000, 300_000],
        [4_000_000, 200_000],
        [5_000_000, 100_000],
      ],
    },
    source: `${TABLE} (Art. 32 al. 3 let. d); ${LAW} art. 32 al. 3 let. d (p. 30)`,
  },
  taxCut: {
    value: { shareBp: 3_500, min: 68_000, max: 490_000 },
    source: `${TABLE} (Article 32, al. 3, lit. a) et 178); ${LAW} art. 32 al. 3 let. a and c (p. 30), art. 178 al. 3 let. a and c (p. 103)`,
  },
  childRebate: {
    value: 30_000,
    source: `${TABLE} (Article 31 a); ${LAW} art. 31a (p. 28)`,
  },
  minimumTax: {
    value: 1_000,
    source: `${LAW} art. 32 al. 6 (p. 31)`,
  },
  wealthDeduction: {
    value: { family: 9_000_000, other: 4_500_000 },
    source: `${TABLE} (3900); ${LAW} art. 59 al. 1 (p. 40)`,
  },
  personalTax: {
    value: 2_400,
    source: `${LAW} art. 177 (p. 102); ch-na-simulateur-fiscal (Valais, 2026: CHF 24 in every commune)`,
  },
};
