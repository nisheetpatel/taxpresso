// Self-employment, the simple case, in Vaud (packages/rules-ch, business/ has the engine): where a
// business goes on the Vaud return, for the tax year 2026.
//
// The net result of the business year is code 180, or 185 beside a salary (vd-2025-guide p. 24;
// LI art. 21); the owner's own AVS/AI/APG contributions are a cost of the business
// (vd-2025-guide-independants p. 19 and 20). The losses of the seven previous business years are
// never taken off that result, but declared at code 186 (p. 26; LI art. 35). Family allowances paid
// to the owner go to code 195 (vd-2025-guide p. 24 and 25). The business assets are code 465, its
// debts code 615 through annex 02 (vd-2025-guide-independants p. 7 and 28; vd-2025-guide p. 40).
import { businessKeys, type BusinessTerms, type SelfEmploymentLaw } from '@taxpresso/rules-ch';
import type { RubricCode, WealthCode } from './rubrics.js';

const GUIDE = 'vd-2025-guide';
const SELF = 'vd-2025-guide-independants';
const LAW = 'vd-2026-law-li';

export const VD_BUSINESS: SelfEmploymentLaw<RubricCode> = {
  name: { en: 'Vaud', fr: 'le canton de Vaud', de: 'der Kanton Waadt', it: 'il Canton Vaud' },
  lines: {
    main: { p1: '180', p2: '180' },
    side: { p1: '185', p2: '185' },
    losses: { p1: '186', p2: '186' },
  },
  allowances: { p1: '195', p2: '195' },
  wealth: 'apart',
  sources: {
    result: `${GUIDE} p. 24; ${LAW} art. 21 (p. 11)`,
    avs: `${SELF} p. 19 and 20`,
    losses: `${SELF} p. 26; ${GUIDE} p. 24; ${LAW} art. 35 (p. 21)`,
    wealth: `${SELF} p. 7 and 28; ${GUIDE} p. 40`,
  },
  notes: [
    {
      en: 'Send your accounts and Vaud’s questionnaire for the self-employed (questionnaire pour indépendants) with the return. Your own AVS contributions go on its page 1, letter C, and are a cost of the business. The interest on business debts stays in your accounts, and annex 02 names it.',
      fr: 'Joignez à la déclaration vos comptes et le questionnaire vaudois pour les indépendants. Vos propres cotisations AVS figurent à sa page 1, lettre C, et sont une charge de l’activité. Les intérêts des dettes commerciales restent dans vos comptes, et l’annexe 02 les mentionne.',
      de: 'Reich mit der Steuererklärung deinen Abschluss und den Waadtländer Fragebogen für Selbständige (questionnaire pour indépendants) ein. Deine eigenen AHV-Beiträge stehen dort auf Seite 1, Buchstabe C, und sind ein Aufwand des Geschäfts. Die Zinsen auf Geschäftsschulden bleiben in deinem Abschluss, der Anhang 02 nennt sie.',
      it: 'Allega alla dichiarazione i tuoi conti e il questionario vodese per gli indipendenti (questionnaire pour indépendants). I tuoi contributi AVS figurano alla sua pagina 1, lettera C, e sono un costo dell’attività. Gli interessi dei debiti commerciali restano nei tuoi conti e l’allegato 02 li indica.',
    },
  ],
};

/** The wealth lines: the assets of a business and its debts. */
export const VD_BUSINESS_WEALTH = { assets: '465', debts: '615' } as const satisfies Record<
  string,
  WealthCode
>;

const TERMS: BusinessTerms = {
  'business.turnover': ['Chiffre d’affaires', `${GUIDE} p. 24`],
  'business.costs_staff': ['Salaires et charges sociales', `${SELF} p. 19 and 20`],
  'business.interest': ['Intérêts des dettes commerciales', `${SELF} p. 19`],
  'business.current_assets': ['Autres actifs d’exploitation (code 465)', `${GUIDE} p. 40`],
  'business.fixed_assets': ['Autres actifs d’exploitation (code 465)', `${GUIDE} p. 40`],
  'business.liabilities': ['Dettes commerciales (code 615)', `${SELF} p. 28`],
  'business.losses_icc': ['Perte commerciale non compensée (code 186)', `${GUIDE} p. 24`],
  'business.losses_ifd': ['Perte commerciale non compensée (code 186)', `${GUIDE} p. 24`],
  'avs.contributions_year': ['Cotisations AVS/AI/APG de l’exploitant', `${SELF} p. 20`],
  'avs.contributions_earlier': ['Cotisations AVS/AI/APG de l’exploitant', `${SELF} p. 20`],
  'avs.family_allowances': ['Allocations familiales (code 195)', `${GUIDE} p. 25`],
};

/** The business's ledger keys, with Vaud's terms. */
export const VD_BUSINESS_KEYS = businessKeys(TERMS);
