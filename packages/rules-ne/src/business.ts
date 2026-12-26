// Self-employment, the simple case, in Neuchâtel (packages/rules-ch, business/ has the engine):
// where a business goes on the return, for the tax year 2026.
//
// The net result of the accounts goes from annex 6 to 1.21 for the person of column A, 1.22 for the
// one of column B, and 1.24 for a business beside a job (ne-2025-guide-instructions-generales-pp
// p. 16 to 18; LCdir art. 21). The owner's own AVS/AI/APG contributions are a cost of the business
// (LCdir art. 36 al. 1 let. d; the guide's income for pillar 3a is the result after them, p. 35).
// The losses of the seven previous business years have a line of their own, 6.6 (p. 40; LCdir
// art. 34). Family allowances the fund pays the owner go to 1.13 (p. 17). The wealth of a business is
// its equity (LCdir art. 119 al. 2), on the same line as its result.
//
// Pillar 3a: no deduction when the business makes a loss (guide p. 35). The documents don't say that
// losses of earlier years lower the income it is measured on.
import { businessKeys, type BusinessTerms, type SelfEmploymentLaw } from '@taxpresso/rules-ch';
import type { RubricCode, WealthCode } from './rubrics.js';

const GUIDE = 'ne-2025-guide-instructions-generales-pp';
const LAW = 'ne-na-law-lcdir';

export const NE_BUSINESS: SelfEmploymentLaw<RubricCode> = {
  name: {
    en: 'the canton of Neuchâtel',
    fr: 'le canton de Neuchâtel',
    de: 'der Kanton Neuenburg',
    it: 'il Canton Neuchâtel',
  },
  lines: {
    main: { p1: '1.21', p2: '1.22' },
    side: { p1: '1.24', p2: '1.24' },
    losses: { p1: '6.6', p2: '6.6' },
  },
  allowances: { p1: '1.13', p2: '1.13' },
  wealth: 'equity',
  sources: {
    result: `${GUIDE} p. 17 and 18 (chiffres 1.21, 1.22, 1.24); ${LAW} art. 21 (p. 10)`,
    avs: `${LAW} art. 36 al. 1 let. d (p. 19); ${GUIDE} p. 35`,
    losses: `${GUIDE} p. 40 (chiffre 6.6); ${LAW} art. 34 al. 1 (p. 18)`,
    wealth: `${GUIDE} p. 16; ${LAW} art. 49 al. 1 (p. 32), art. 119 al. 2 (p. 59)`,
  },
  notes: [
    {
      en: 'Send your balance sheet and income statement with the return, and fill in annex 6 (annexe 6) from them. Taxpresso doesn’t fill in the annexes. The interest of your business debts is a cost in your accounts, so it doesn’t go on line 6.2.',
      fr: 'Joignez à la déclaration le bilan et le compte de pertes et profits, et remplissez l’annexe 6 à partir d’eux. Taxpresso ne remplit pas les annexes. Les intérêts de vos dettes commerciales sont une charge dans vos comptes, ils ne vont donc pas au chiffre 6.2.',
      de: 'Reich mit der Steuererklärung Bilanz und Erfolgsrechnung ein und füll damit den Anhang 6 (annexe 6) aus. Die Anhänge füllt Taxpresso nicht aus. Die Zinsen deiner Geschäftsschulden sind in der Buchhaltung ein Aufwand und gehören deshalb nicht auf Ziffer 6.2.',
      it: 'Allega alla dichiarazione il bilancio e il conto economico, e compila con essi l’allegato 6 (annexe 6). Taxpresso non compila gli allegati. Gli interessi dei debiti dell’attività sono un costo nei tuoi conti, quindi non vanno alla cifra 6.2.',
    },
  ],
};

/** The wealth lines: the equity of each person's business, a main one or one beside a job. */
export const NE_BUSINESS_WEALTH = {
  main: { p1: '1.21', p2: '1.22' },
  side: { p1: '1.24', p2: '1.24' },
} as const satisfies Record<string, Record<'p1' | 'p2', WealthCode>>;

const TERMS: BusinessTerms = {
  'business.turnover': ['Chiffre d’affaires (annexe 6)', `${GUIDE} p. 17`],
  'business.losses_icc': ['Report de perte (6.6)', `${GUIDE} p. 40`],
  'business.losses_ifd': ['Report de perte (6.6)', `${GUIDE} p. 40`],
  'avs.family_allowances': [
    'Allocations familiales versées par la caisse (1.13)',
    `${GUIDE} p. 17`,
  ],
};

/** The business's ledger keys, with Neuchâtel's terms. */
export const NE_BUSINESS_KEYS = businessKeys(TERMS);
