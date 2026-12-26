// Self-employment, the simple case, in Lucerne (packages/rules-ch, business/ has the engine): where
// a business goes on the Lucerne return, for the tax year 2026.
//
// The net result of the signed accounts, or of the questionnaire for a business without them, is
// line 110 (111 for the spouse), or 114 (115) for a side occupation (lu-2026-guide-wegleitung p. 21
// and 22); the owner's own AHV/IV/EO contributions are booked in the accounts, 284 and 285 take only
// what isn't (p. 31); the losses of the seven previous business years are line 290, never inside 110
// to 119 (p. 31 and 44); allowances the fund pays directly are 145 (p. 22); the business assets go to
// 430 and 431, and its debts to 462 with the private ones (p. 36).
//
// The federal tax starts from the return's Nettoeinkommen (./ifd.ts): where the losses left differ
// between the two taxes, the difference is put right there, on a line of Taxpresso's own.
import { businessKeys, type BusinessTerms, type SelfEmploymentLaw } from '@taxpresso/rules-ch';
import type { RubricCode, WealthCode } from './rubrics.js';

const GUIDE = 'lu-2026-guide-wegleitung';
const LAW = 'lu-2026-law-steuergesetz';
const MANUAL = 'lu-2026-other-steuerbuch-band2';

export const LU_BUSINESS: SelfEmploymentLaw<RubricCode> = {
  name: {
    en: 'the canton of Lucerne',
    fr: 'le canton de Lucerne',
    de: 'der Kanton Luzern',
    it: 'il Canton Lucerna',
  },
  lines: {
    main: { p1: '110', p2: '111' },
    side: { p1: '114', p2: '115' },
    losses: { p1: '290', p2: '290' },
    household: ['290', '145'],
  },
  allowances: { p1: '145', p2: '145' },
  wealth: 'apart',
  sources: {
    result: `${GUIDE} p. 21 and 22; ${LAW} § 25 (p. 12)`,
    avs: `${GUIDE} p. 31 (284 to 286); ${MANUAL} p. 41`,
    losses: `${GUIDE} p. 31 and 44; ${LAW} § 38 (p. 21)`,
    wealth: `${GUIDE} p. 36`,
  },
  notes: [
    {
      en: 'Send your signed accounts with the return, or the questionnaire for the self-employed (Fragebogen für Selbständigerwerbende). Your own AVS contributions are a cost in them, so don’t put them on 284 or 285 as well. Taxpresso doesn’t fill in that questionnaire.',
      fr: 'Joignez à la déclaration vos comptes signés, ou le questionnaire pour les indépendants (Fragebogen für Selbständigerwerbende). Vos propres cotisations AVS y sont une charge : ne les mettez pas aussi au 284 ou 285. Taxpresso ne remplit pas ce questionnaire.',
      de: 'Reich mit der Steuererklärung deine unterschriebene Jahresrechnung ein, oder den Fragebogen für Selbständigerwerbende. Deine eigenen AHV-Beiträge sind darin ein Aufwand, setz sie also nicht auch bei Ziffer 284 oder 285 ein. Den Fragebogen füllt Taxpresso nicht aus.',
      it: 'Allega alla dichiarazione i tuoi conti firmati, oppure il questionario per gli indipendenti (Fragebogen für Selbständigerwerbende). I tuoi contributi AVS vi sono un costo: non metterli anche alla cifra 284 o 285. Taxpresso non compila quel questionario.',
    },
  ],
};

/** The wealth lines: each spouse's business assets, and the debts with the private ones. */
export const LU_BUSINESS_WEALTH = {
  assets: { p1: '430', p2: '431' },
  debts: '462',
} as const satisfies { assets: Record<'p1' | 'p2', WealthCode>; debts: WealthCode };

const TERMS: BusinessTerms = {
  'business.turnover': ['Umsatz (Erlös)', `${GUIDE} p. 43`],
  'business.costs_other': ['Geschäftsaufwand', `${GUIDE} p. 46`],
  'business.depreciation': ['Abschreibungen', `${GUIDE} p. 44`],
  'business.current_assets': ['Bewegliches Betriebsvermögen (430/431)', `${GUIDE} p. 36 and 47`],
  'business.fixed_assets': ['Bewegliches Betriebsvermögen (430/431)', `${GUIDE} p. 36 and 47`],
  'business.liabilities': ['Schulden (462)', `${GUIDE} p. 36`],
  'business.losses_icc': ['Verrechenbare Geschäftsverluste (290)', `${GUIDE} p. 31 and 44`],
  'business.losses_ifd': ['Verrechenbare Geschäftsverluste (290)', `${GUIDE} p. 31 and 44`],
  'avs.contributions_year': ['Persönliche AHV-Beiträge', `${MANUAL} p. 41`],
  'avs.contributions_earlier': ['Persönliche AHV-Beiträge', `${MANUAL} p. 41`],
  'avs.family_allowances': [
    'Von Ausgleichskassen direkt ausbezahlte Zulagen (145)',
    `${GUIDE} p. 22`,
  ],
};

/** The business's ledger keys, with Lucerne's terms. */
export const LU_BUSINESS_KEYS = businessKeys(TERMS);
