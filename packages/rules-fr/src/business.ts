// Self-employment, the simple case, in Fribourg (packages/rules-ch, business/ has the engine): where
// a business goes on the return, for the tax year 2026.
//
// The net result of the accounts goes from annex 05 to code 1.210 (1.220 beside a job, with annex
// 03: fr-2025-guide-instructions-generales p. 9 and 10; fr-na-guide-annexe-05-independants p. 1).
// The return has no code for the losses of the seven previous business years (LICD art. 32): the
// instructions of annex 05 treat them there (p. 2), so they come off before 1.210. Nor does it have
// one for the owner's own AVS/AI/APG contributions: a cost of the business, as in the federal
// questionnaire. Allowances the fund pays go to 1.130 (guide p. 9), the business assets to 3.570
// (p. 23) and the business debts to 4.220 (p. 27). That line takes business interest too; the
// interest is in the accounts already, so only the debts are put there.
//
// Pillar 3a without a pension fund: 20 % of the income "tel qu'il apparaît dans la déclaration
// d'impôt (codes 1.110 à 1.420)" (guide p. 25), so after the losses.
import { businessKeys, type BusinessTerms, type SelfEmploymentLaw } from '@taxpresso/rules-ch';
import type { RubricCode, WealthCode } from './rubrics.js';

const GUIDE = 'fr-2025-guide-instructions-generales';
const ANNEX = 'fr-na-guide-annexe-05-independants';
const LAW = 'fr-2025-law-licd-consolidee';
const FEDERAL_FORM = 'ch-2026-form-selbstaendige-vereinfacht-15a';

export const FR_BUSINESS: SelfEmploymentLaw<RubricCode> = {
  name: {
    en: 'the canton of Fribourg',
    fr: 'le canton de Fribourg',
    de: 'der Kanton Freiburg',
    it: 'il Canton Friburgo',
  },
  lines: {
    main: { p1: '1.210', p2: '1.210' },
    side: { p1: '1.220', p2: '1.220' },
  },
  allowances: { p1: '1.130', p2: '1.130' },
  wealth: 'apart',
  sources: {
    result: `${GUIDE} p. 9 and 10; ${ANNEX} p. 1; ${LAW} art. 19 and 64 (p. 10 and 38)`,
    avs: `${LAW} art. 28 and 34 (p. 19 and 23); ${FEDERAL_FORM} (Ziffer 8 d)`,
    losses: `${LAW} art. 32 (p. 21); ${ANNEX} p. 2`,
    wealth: `${GUIDE} p. 23 and 27; ${LAW} art. 60 and 68 (p. 36 and 40)`,
  },
  lossesLower3a: `${GUIDE} p. 25 (code 4.130)`,
  notes: [
    {
      en: 'Send your balance sheet and income statement with the return, and fill in annex 05 (annex 03 for a business beside a job) from them. Taxpresso doesn’t fill in the annexes. The interest of your business debts is a cost in your accounts: Taxpresso puts only the debts on 4.220, not the interest, so it doesn’t count twice.',
      fr: 'Joignez à la déclaration le bilan et le compte de pertes et profits, et remplissez l’annexe 05 (l’annexe 03 pour une activité accessoire) à partir d’eux. Taxpresso ne remplit pas les annexes. Les intérêts de vos dettes commerciales sont une charge dans vos comptes : Taxpresso met seulement les dettes au 4.220, pas les intérêts, pour ne pas les compter deux fois.',
      de: 'Reich mit der Steuererklärung Bilanz und Erfolgsrechnung ein und füll damit den Anhang 05 aus (Anhang 03 für eine Tätigkeit neben einer Stelle). Die Anhänge füllt Taxpresso nicht aus. Die Zinsen deiner Geschäftsschulden sind in der Buchhaltung ein Aufwand: Taxpresso setzt bei 4.220 nur die Schulden ein, nicht die Zinsen, damit sie nicht doppelt zählen.',
      it: 'Allega alla dichiarazione il bilancio e il conto economico, e compila con essi l’allegato 05 (l’allegato 03 per un’attività accessoria). Taxpresso non compila gli allegati. Gli interessi dei debiti dell’attività sono un costo nei tuoi conti: Taxpresso mette al 4.220 solo i debiti, non gli interessi, così non contano due volte.',
    },
  ],
  lossesOpen: {
    en: 'Fribourg’s return has no code for a business’s losses of earlier years; the instructions deal with them in annex 05. Taxpresso takes them off your result before code 1.210, and so off the income your pillar 3a limit is measured on. The tax office (Service cantonal des contributions) can confirm it.',
    fr: 'La déclaration fribourgeoise n’a pas de code pour les pertes commerciales des années précédentes ; les instructions en parlent à l’annexe 05. Taxpresso les déduit de votre résultat avant le code 1.210, donc aussi du revenu sur lequel se mesure la limite du pilier 3a. Le Service cantonal des contributions peut le confirmer.',
    de: 'Die Freiburger Steuererklärung hat keinen Code für die Geschäftsverluste früherer Jahre; die Wegleitung behandelt sie beim Anhang 05. Taxpresso zieht sie vor dem Code 1.210 vom Ergebnis ab, also auch von dem Einkommen, an dem sich die Limite der Säule 3a misst. Die Kantonale Steuerverwaltung kann das bestätigen.',
    it: 'La dichiarazione friburghese non ha un codice per le perdite dell’attività degli anni precedenti; le istruzioni ne parlano all’allegato 05. Taxpresso le deduce dal risultato prima del codice 1.210, quindi anche dal reddito su cui si misura il limite del pilastro 3a. Il Servizio cantonale delle contribuzioni può confermarlo.',
  },
};

/** The wealth lines: the assets and the debts of the household's businesses. */
export const FR_BUSINESS_WEALTH = {
  assets: '3.570',
  debts: '4.220',
} as const satisfies Record<string, WealthCode>;

const TERMS: BusinessTerms = {
  'business.turnover': ['Chiffre d’affaires (recettes)', `${ANNEX} p. 1`],
  'business.costs_other': ['Dépenses de l’activité', `${ANNEX} p. 1`],
  'business.depreciation': ['Amortissements', `${ANNEX} p. 2`],
  'business.current_assets': [
    'Fortune mobilière placée dans l’exploitation (3.570)',
    `${GUIDE} p. 23`,
  ],
  'business.fixed_assets': [
    'Fortune mobilière placée dans l’exploitation (3.570)',
    `${GUIDE} p. 23`,
  ],
  'business.liabilities': ['Dettes commerciales (4.220)', `${GUIDE} p. 27`],
  'business.losses_icc': ['Pertes commerciales des sept exercices précédents', `${ANNEX} p. 2`],
  'business.losses_ifd': ['Pertes commerciales des sept exercices précédents', `${ANNEX} p. 2`],
  'avs.family_allowances': ['Allocations familiales pour indépendants-es (1.130)', `${GUIDE} p. 9`],
};

/** The business's ledger keys, with Fribourg's terms. */
export const FR_BUSINESS_KEYS = businessKeys(TERMS);
