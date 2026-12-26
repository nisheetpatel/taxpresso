// Self-employment, the simple case, in Basel-Landschaft (packages/rules-ch, business/ has the
// engine): where a business goes on the Basel-Landschaft return, for the tax year 2026.
//
// The net result of the signed accounts, or of one of the questionnaires for the self-employed, is
// line 150 (155 for the spouse), or 160 (165) for a side occupation (bl-2026-wegleitung p. 13 to
// 15); the owner's own AHV/IV/EO contributions are booked in the accounts (bl-na-steuerbuch p. 187);
// the losses of the seven previous business years are line 670, "Übrige Abzüge" (p. 34); family
// allowances paid to the owner go to 380 (p. 13); the business assets to 869 (p. 44) and the
// business debts to 892 (p. 45).
import { businessKeys, type BusinessTerms, type SelfEmploymentLaw } from '@taxpresso/rules-ch';
import type { RubricCode, WealthCode } from './rubrics.js';

const GUIDE = 'bl-2026-wegleitung';
const LAW = 'bl-na-steuergesetz-331';
const MANUAL = 'bl-na-steuerbuch';

export const BL_BUSINESS: SelfEmploymentLaw<RubricCode> = {
  name: {
    en: 'the canton of Basel-Landschaft',
    fr: 'le canton de Bâle-Campagne',
    de: 'der Kanton Basel-Landschaft',
    it: 'il Canton Basilea Campagna',
  },
  lines: {
    main: { p1: '150', p2: '155' },
    side: { p1: '160', p2: '165' },
    losses: { p1: '670', p2: '670' },
    household: ['670', '380'],
  },
  allowances: { p1: '380', p2: '380' },
  wealth: 'apart',
  sources: {
    result: `${GUIDE} p. 13 to 15; ${LAW} § 24 (p. 13)`,
    avs: `${MANUAL} p. 187`,
    losses: `${GUIDE} p. 34; ${LAW} § 89 (p. 56)`,
    wealth: `${GUIDE} p. 44 and 45`,
  },
  notes: [
    {
      en: 'Send your signed accounts with the return, or the questionnaire for the self-employed (Fragebogen für Selbständigerwerbende). Your own AVS contributions are a cost in them. Taxpresso doesn’t fill in that questionnaire.',
      fr: 'Joignez à la déclaration vos comptes signés, ou le questionnaire pour les indépendants (Fragebogen für Selbständigerwerbende). Vos propres cotisations AVS y sont une charge. Taxpresso ne remplit pas ce questionnaire.',
      de: 'Reich mit der Steuererklärung deine unterschriebene Jahresrechnung ein, oder den Fragebogen für Selbständigerwerbende. Deine eigenen AHV-Beiträge sind darin ein Aufwand. Den Fragebogen füllt Taxpresso nicht aus.',
      it: 'Allega alla dichiarazione i tuoi conti firmati, oppure il questionario per gli indipendenti (Fragebogen für Selbständigerwerbende). I tuoi contributi AVS vi sono un costo. Taxpresso non compila quel questionario.',
    },
  ],
};

/** The wealth lines: the assets of a business and its debts. */
export const BL_BUSINESS_WEALTH = { assets: '869', debts: '892' } as const satisfies Record<
  string,
  WealthCode
>;

const TERMS: BusinessTerms = {
  'business.turnover': ['Bruttoeinnahmen', `${GUIDE} p. 15`],
  'business.costs_other': ['Gewinnungskosten', `${GUIDE} p. 15`],
  'business.depreciation': ['Abschreibungen', `${GUIDE} p. 14`],
  'business.current_assets': ['Aktiven gemäss Bilanz (860)', `${GUIDE} p. 44`],
  'business.fixed_assets': ['Aktiven gemäss Bilanz (860)', `${GUIDE} p. 44`],
  'business.liabilities': ['Geschäftliche Schulden (892)', `${GUIDE} p. 45`],
  'business.losses_icc': ['Verrechenbare Geschäftsverluste (670)', `${GUIDE} p. 34`],
  'business.losses_ifd': ['Verrechenbare Geschäftsverluste (670)', `${GUIDE} p. 34`],
  'avs.contributions_year': ['Persönliche AHV-, IV- und EO-Beiträge', `${MANUAL} p. 187`],
  'avs.contributions_earlier': ['Persönliche AHV-, IV- und EO-Beiträge', `${MANUAL} p. 187`],
  'avs.family_allowances': ['Familienzulagen (380)', `${GUIDE} p. 13`],
};

/** The business's ledger keys, with Basel-Landschaft's terms. */
export const BL_BUSINESS_KEYS = businessKeys(TERMS);
