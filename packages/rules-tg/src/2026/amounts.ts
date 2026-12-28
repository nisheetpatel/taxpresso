// Thurgau's deduction amounts, tax year 2026. The tax office's 2026 guide couldn't be fetched
// (docs/sources/tg/NOTES.md, Gaps), so every value is read in the law and the ordinances in force in
// 2026, with the tax office's practice (Thurgauer Steuerpraxis, StP) of 2026 as a second source:
// - tg-na-law-steuergesetz: the tax law (StG, RB 640.1), in force since 1 January 2025;
// - tg-na-law-steuerverordnung: the ordinance (StV, RB 640.11);
// - tg-na-law-berufskostenverordnung: the ordinance on professional costs (BKV, RB 640.21);
// - tg-2026-law-kalte-progression: the ordinance on the cold progression (VAKP, RB 640.13), whose
//   last adjustment, 1 January 2025, holds for 2026;
// - ch-2026-ifd-progression-deductions and ch-2026-ifd-instructions-personnes-physiques: the federal
//   amounts of 2026, which the law takes over for pillar 3a and professional training.
import type { TgAmounts } from '../amounts.js';

const LAW = 'tg-na-law-steuergesetz';
const ORD = 'tg-na-law-steuerverordnung';
const BKV = 'tg-na-law-berufskostenverordnung';
const VAKP = 'tg-2026-law-kalte-progression';
const FED = 'ch-2026-ifd-instructions-personnes-physiques';

export const AMOUNTS_2026: TgAmounts = {
  travel: {
    value: {
      max: 600_000,
      bikePerYear: 70_000,
      car: [
        { km: 3_000, perKm: 60 },
        { km: 5_000, perKm: 50 },
        { km: null, perKm: 40 },
      ],
      motorbikePerKm: 40,
    },
    source: `${LAW} § 29 Abs. 1 Ziff. 1 (p. 16: Maximalbetrag von Fr. 6'000); ${BKV} § 1 Abs. 1 (p. 1); tg-na-stp-29-3-auto`,
  },
  meals: {
    value: { perDay: 1_500, perYear: 320_000, halfPerDay: 750, halfPerYear: 160_000 },
    source: `${BKV} § 2 Abs. 2 (p. 2)`,
  },
  otherFlat: {
    value: { rateBp: 300, min: 200_000, max: 400_000 },
    source: `${BKV} § 4a Abs. 1 (p. 3)`,
  },
  sideJob: {
    value: { rateBp: 2_000, min: 80_000, max: 240_000 },
    source: `${BKV} § 4b (p. 3)`,
  },
  debtInterestExtra: {
    value: 5_000_000,
    source: `${LAW} § 34 Abs. 1 Ziff. 3 (p. 18)`,
  },
  pillar3a: {
    value: { withFund: 725_800, withoutFundMax: 3_628_800, withoutFundShareBp: 2_000 },
    source: `${LAW} § 34 Abs. 1 Ziff. 7 (p. 18); ${FED} p. 7 (chiffre 13)`,
  },
  insurance: {
    value: { married: 700_000, other: 350_000, perChild: 100_000 },
    source: `${LAW} § 34 Abs. 1 Ziff. 9 (p. 18)`,
  },
  childcare: {
    value: { shareBp: 7_500, max: 1_010_000 },
    source: `${LAW} § 34 Abs. 1 Ziff. 13 (p. 19); ${ORD} § 11c Abs. 1 (p. 7)`,
  },
  party: {
    value: 1_000_000,
    source: `${LAW} § 34 Abs. 1 Ziff. 14 (p. 19)`,
  },
  training: {
    value: 1_300_000,
    source: `${LAW} § 34 Abs. 1 Ziff. 16 (p. 19: bis zu dem für die direkte Bundessteuer massgebenden Betrag); ch-2026-ifd-progression-deductions p. 2 (art. 33 al. 1 let. j)`,
  },
  medicalThresholdBp: {
    value: 500,
    source: `${LAW} § 34 Abs. 1 Ziff. 10 (p. 19)`,
  },
  donations: {
    value: { over: 20_000, max: 800_000, shareBp: 2_000 },
    source: `${LAW} § 34 Abs. 1 Ziff. 11 (p. 19); tg-na-stp-34-23-zuwendungen (2.2)`,
  },
  custody: {
    value: { perMille: 2, max: 600_000 },
    source: `${ORD} § 10a Abs. 1 (p. 6); tg-na-stp-34-6-vermoegensverwaltung (2.)`,
  },
  child: {
    value: { base: 740_000, training: 850_000, trainingFrom20: 1_060_000 },
    source: `${LAW} § 36 Abs. 2 Ziff. 1 (p. 20); ${VAKP} § 1 Abs. 1 Ziff. 1 (p. 1)`,
  },
  old: {
    value: {
      amount: 420_000,
      aboveMarried: 2_430_000,
      aboveOther: 1_690_000,
      step: 100_000,
      less: 20_000,
    },
    source: `${LAW} § 36 Abs. 2 Ziff. 3 (p. 20); ${VAKP} § 1 Abs. 1 Ziff. 3 (p. 1); tg-2026-tariff-estv-kantonsblatt p. 12 (je Person Fr. 4 200)`,
  },
  wealthFree: {
    value: { married: 20_000_000, other: 10_000_000, perChild: 10_000_000 },
    source: `${LAW} § 53 Abs. 1 (p. 25)`,
  },
  childCredit: {
    value: 10_000,
    source: `${LAW} § 188a Abs. 2 (p. 67)`,
  },
};
