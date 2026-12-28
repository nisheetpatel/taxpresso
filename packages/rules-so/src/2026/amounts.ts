// Solothurn's deduction amounts, tax year 2026. Every value is read in the documents cited next to it:
// - so-2026-tariff-steuerverordnung-20 (Steuerverordnung Nr. 20) § 1ter: the deductions the canton
//   adjusts to prices, as they stand from 1 January 2026;
// - so-2026-law-steuerverordnung-13-berufskosten (Nr. 13): the costs of work, as they stand from the
//   same day;
// - so-2026-law-steuergesetz (StG): the amounts that aren't indexed;
// - so-2026-law-vollzugsverordnung (VVStG): the income under which a pensioner's income is low.
import { ifdParamsFor } from '@taxpresso/rules-ch';
import type { SoAmounts } from '../amounts.js';

const LAW = 'so-2026-law-steuergesetz';
const VV = 'so-2026-law-vollzugsverordnung';
const NR20 = 'so-2026-tariff-steuerverordnung-20';
const NR13 = 'so-2026-law-steuerverordnung-13-berufskosten';

const FEDERAL = ifdParamsFor(2026);

export const AMOUNTS_2026: SoAmounts = {
  commuteMax: {
    value: 720_000,
    source: `${NR20} § 1ter Abs. 1 Bst. a (p. 2); ${LAW} § 33 Abs. 1 Bst. a (p. 17)`,
  },
  commuteBike: { value: 70_000, source: `${NR13} § 3 Abs. 1 Bst. b and c (p. 2)` },
  commuteKm: {
    value: { car: 75, motorbike: 40 },
    source: `${NR13} § 3 Abs. 1 Bst. d Ziff. 1 and 2 (p. 2)`,
  },
  meals: {
    value: { perDay: 1_500, perYear: 320_000, halfPerDay: 750, halfPerYear: 160_000 },
    source: `${NR13} § 4 Abs. 1 (p. 3)`,
  },
  professionalFlat: {
    value: { rateBp: 300, min: 200_000, max: 400_000 },
    source: `${NR13} § 6 Abs. 1 (p. 4)`,
  },
  sideJobFlat: {
    value: { rateBp: 2_000, min: 80_000, max: 240_000 },
    source: `${NR13} § 7 Abs. 1 (p. 4)`,
  },
  pillar3a: {
    value: FEDERAL.pillar3a.value,
    source: `${LAW} § 41 Abs. 1 Bst. i (p. 21); ${FEDERAL.pillar3a.source}`,
  },
  insurance: {
    value: { married: 520_000, other: 260_000, perChild: 70_000, raiseBp: 5_000 },
    source: `${NR20} § 1ter Abs. 1 Bst. i (p. 2); ${LAW} § 41 Abs. 2 and 3 (p. 22)`,
  },
  twoEarner: {
    value: 100_000,
    source: `${NR20} § 1ter Abs. 1 Bst. b (p. 2); ${LAW} § 41 Abs. 1 Bst. c (p. 21)`,
  },
  debtInterestExtra: {
    value: 5_000_000,
    source: `${LAW} § 41 Abs. 1 Bst. a (p. 21); ${VV} § 20 Abs. 4 (p. 5)`,
  },
  medicalThresholdBp: { value: 500, source: `${LAW} § 41 Abs. 1 Bst. k (p. 21)` },
  donations: {
    value: { min: 10_000, shareBp: 2_000 },
    source: `${NR20} § 1ter Abs. 1 Bst. d (p. 2); ${LAW} § 41 Abs. 1 Bst. l (p. 22)`,
  },
  partyMax: {
    value: 2_060_000,
    source: `${NR20} § 1ter Abs. 1 Bst. e (p. 2); ${LAW} § 41 Abs. 1 Bst. n (p. 22)`,
  },
  childcare: {
    value: 2_580_000,
    source: `${NR20} § 1ter Abs. 1 Bst. c (p. 2); ${LAW} § 41 Abs. 1 Bst. d (p. 21)`,
  },
  trainingMax: {
    value: 1_240_000,
    source: `${NR20} § 1ter Abs. 1 Bst. h (p. 2); ${LAW} § 41 Abs. 1 Bst. p (p. 22)`,
  },
  child: {
    value: 930_000,
    source: `${NR20} § 1ter Abs. 2 Bst. a (p. 2); ${LAW} § 43 Abs. 1 Bst. a (p. 23)`,
  },
  pensioner: {
    value: { couple: 3_820_000, other: 3_000_000, max: 520_000 },
    source: `${NR20} § 1ter Abs. 2 Bst. d (p. 3); ${VV} § 25 (p. 6); ${LAW} § 43 Abs. 1 Bst. f (p. 24)`,
  },
  wealthFree: {
    value: { family: 10_000_000, other: 6_000_000, perChild: 2_000_000 },
    source: `${LAW} § 71 Abs. 1 (p. 33 and 34)`,
  },
  wealthFreeDoubledTo: {
    value: 20_000_000,
    source: `${LAW} § 71 Abs. 2 (p. 34); ${VV} § 36 (p. 8)`,
  },
};
