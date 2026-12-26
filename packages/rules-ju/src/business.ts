// Self-employment, the simple case, in Jura (packages/rules-ch, business/ has the engine): where a
// business goes on the return, for the tax year 2026.
//
// The net result of the accounts goes to code 140, or 170 beside a job (ju-2025-guide-general p. 20
// and 21; ju-2025-form-di p. 2). The return has a line for the losses of earlier years (180) and one
// for the owner's own AVS/AI/APG contributions (182), both taken off, and one for the family
// allowances of the self-employed (190). The business assets go to 720 to 735, the business debts
// to 810 (guide p. 40 and 41); the interest is in the accounts already, so only the debts are put
// there. The guide for the self-employed is not in the sources library (docs/sources/ju/NOTES.md,
// Gaps).
//
// Pillar 3a without a pension fund: 20 % of the "revenu provenant de l'activité lucrative" (guide
// p. 30), the federal limit.
import { businessKeys, type BusinessTerms, type SelfEmploymentLaw } from '@taxpresso/rules-ch';
import type { RubricCode, WealthCode } from './rubrics.js';

const GUIDE = 'ju-2025-guide-general';
const FORM = 'ju-2025-form-di';
const LAW = 'ju-2026-law-li';

export const JU_BUSINESS: SelfEmploymentLaw<RubricCode> = {
  name: {
    en: 'the canton of Jura',
    fr: 'le canton du Jura',
    de: 'der Kanton Jura',
    it: 'il Canton Giura',
  },
  lines: {
    main: { p1: '140', p2: '140' },
    side: { p1: '170', p2: '170' },
    avs: { p1: '182', p2: '182' },
    losses: { p1: '180', p2: '180' },
  },
  // One amount on the return for both taxes: line 180 has the canton's losses (form p. 2).
  oneAmount: true,
  allowances: { p1: '190', p2: '190' },
  wealth: 'apart',
  sources: {
    result: `${GUIDE} p. 20 (codes 140 and 170); ${LAW} art. 56 al. 2 (p. 37)`,
    avs: `${FORM} p. 2 (code 182); ${LAW} art. 31 let. a (p. 20)`,
    losses: `${LAW} art. 29 al. 1 (p. 19); ${FORM} p. 2 (code 180)`,
    wealth: `${GUIDE} p. 40 and 41 (codes 720 to 735, 810)`,
  },
  notes: [
    {
      en: 'Send your balance sheet and income statement with the return, and fill in the form for the self-employed from them. Taxpresso doesn’t fill in that form. The interest of your business debts is a cost in your accounts: Taxpresso puts only the debts on 810, not the interest on 535, so it doesn’t count twice.',
      fr: 'Joignez à la déclaration le bilan et le compte de pertes et profits, et remplissez la formule des indépendants à partir d’eux. Taxpresso ne la remplit pas. Les intérêts de vos dettes commerciales sont une charge dans vos comptes : Taxpresso met seulement les dettes au 810, pas les intérêts au 535, pour ne pas les compter deux fois.',
      de: 'Reich mit der Steuererklärung Bilanz und Erfolgsrechnung ein und füll damit das Formular für Selbständige aus. Dieses Formular füllt Taxpresso nicht aus. Die Zinsen deiner Geschäftsschulden sind in der Buchhaltung ein Aufwand: Taxpresso setzt nur die Schulden bei 810 ein, nicht die Zinsen bei 535, damit sie nicht doppelt zählen.',
      it: 'Allega alla dichiarazione il bilancio e il conto economico, e compila con essi il modulo per gli indipendenti. Taxpresso non lo compila. Gli interessi dei debiti dell’attività sono un costo nei tuoi conti: Taxpresso mette solo i debiti all’810, non gli interessi al 535, così non contano due volte.',
    },
  ],
};

/** The wealth lines: the assets and the debts of the household's businesses. */
export const JU_BUSINESS_WEALTH = {
  assets: '735',
  debts: '810',
} as const satisfies Record<string, WealthCode>;

const TERMS: BusinessTerms = {
  'business.turnover': ['Chiffre d’affaires (recettes)', `${GUIDE} p. 20 (code 140)`],
  'business.costs_other': ['Frais généraux', `${GUIDE} p. 20 (code 140)`],
  'business.depreciation': ['Amortissements', `${GUIDE} p. 20 (code 140)`],
  'business.current_assets': ['Autres actifs commerciaux (735)', `${GUIDE} p. 40`],
  'business.fixed_assets': ['Autres actifs commerciaux (735)', `${GUIDE} p. 40`],
  'business.liabilities': ['Dettes commerciales (810)', `${GUIDE} p. 41`],
  'business.losses_icc': ['Pertes commerciales non absorbées (180)', `${FORM} p. 2`],
  'business.losses_ifd': ['Pertes commerciales non absorbées (180)', `${FORM} p. 2`],
  'avs.family_allowances': [
    'Allocations familiales pour indépendants-es (190)',
    `${FORM} p. 2 (code 190)`,
  ],
};

/** The business's ledger keys, with Jura's terms. */
export const JU_BUSINESS_KEYS = businessKeys(TERMS);
