// Self-employment, the simple case, in St. Gallen (packages/rules-ch, business/ has the engine):
// where a business goes on Formular 1, for the tax year 2026.
//
// The net result of the accounts, or of the statement for a business without a duty to keep them, is
// line 112 (114 for the spouse), beside a job too (sg-2025-guide-wegleitung p. 15 and 16); the
// owner's own AHV/IV/EO contributions are a cost in it (p. 17). Family allowances the fund pays are
// never in the result, they go on 142 (p. 17 and 19). The losses of the seven previous business years
// come off the income (StG Art. 42); the guide doesn't name their line: they go on 222, the other
// deductions, which it describes by examples only (p. 29). The business assets are 316, without the
// real estate (p. 34), the business debts 506.
//
// Pillar 3a without a pension fund: 20 % of the business's result after the losses of earlier years
// (sg-na-deductions-saeule-3a p. 8). The other cantons' documents don't say.
import { businessKeys, type BusinessTerms, type SelfEmploymentLaw } from '@taxpresso/rules-ch';
import type { RubricCode, WealthCode } from './rubrics.js';

const GUIDE = 'sg-2025-guide-wegleitung';
const RETURN = 'sg-2025-form-steuererklaerung';
const LAW = 'sg-2026-law-steuergesetz';

export const SG_BUSINESS: SelfEmploymentLaw<RubricCode> = {
  name: {
    en: 'the canton of St. Gallen',
    fr: 'le canton de Saint-Gall',
    de: 'der Kanton St. Gallen',
    it: 'il Canton San Gallo',
  },
  lines: {
    main: { p1: '112', p2: '114' },
    losses: { p1: '222', p2: '222' },
    household: ['142', '222'],
  },
  allowances: { p1: '142', p2: '142' },
  wealth: 'apart',
  sources: {
    result: `${GUIDE} p. 15 and 16; ${LAW} Art. 67 (p. 30)`,
    avs: `${GUIDE} p. 17`,
    losses: `${LAW} Art. 42 (p. 21); ${GUIDE} p. 29 (16.5)`,
    wealth: `${GUIDE} p. 33 and 34; ${LAW} Art. 68 (p. 30)`,
  },
  lossesLower3a: 'sg-na-deductions-saeule-3a p. 8 (6.3)',
  notes: [
    {
      en: 'Send your balance sheet and income statement with the return, with your private account and the depreciation table. Without a duty to keep accounts, send a statement of your assets, debts, income, expenses and private withdrawals: the federal form 15a serves for it. Taxpresso doesn’t fill it in.',
      fr: 'Joignez à la déclaration votre bilan et votre compte de résultat, avec le compte privé et le tableau des amortissements. Sans obligation de tenir une comptabilité, joignez un relevé des actifs, des dettes, des recettes, des dépenses et des prélèvements privés : le formulaire fédéral 15a sert à cela. Taxpresso ne le remplit pas.',
      de: 'Reich mit der Steuererklärung Bilanz und Erfolgsrechnung ein, mit Privatkonto und Abschreibungstabelle. Ohne Buchführungspflicht reichst du eine Aufstellung über Aktiven, Schulden, Einnahmen, Ausgaben und Privatentnahmen ein; dafür gibt es das Formular 15a des Bundes. Taxpresso füllt es nicht aus.',
      it: 'Allega alla dichiarazione il bilancio e il conto economico, con il conto privato e la tabella degli ammortamenti. Senza obbligo di tenere la contabilità, allega un prospetto di attivi, debiti, entrate, uscite e prelievi privati: serve il modulo federale 15a. Taxpresso non lo compila.',
    },
  ],
  // The return has one column; the tax office works out the federal tax from it (p. 49).
  oneAmount: true,
  lossesOpen: {
    en: 'St. Gallen’s guide doesn’t name the line for a business’s losses of earlier years. Taxpresso puts them on 222 (Übrige Abzüge), the line for other deductions. The tax office can confirm it.',
    fr: 'Le guide de Saint-Gall ne dit pas sur quelle ligne vont les pertes commerciales des années précédentes. Taxpresso les met au 222 (Übrige Abzüge), la ligne des autres déductions. L’administration fiscale peut le confirmer.',
    de: 'Die St. Galler Wegleitung sagt nicht, in welches Feld die Geschäftsverluste früherer Jahre gehören. Taxpresso setzt sie bei Code 222 (Übrige Abzüge) ein. Das Steueramt kann das bestätigen.',
    it: 'La guida di San Gallo non dice in quale riga vanno le perdite dell’attività degli anni precedenti. Taxpresso le mette alla riga 222 (Übrige Abzüge), quella delle altre deduzioni. L’ufficio delle imposte può confermarlo.',
  },
};

/** The wealth lines: the assets and the debts of the household's businesses. */
export const SG_BUSINESS_WEALTH = {
  assets: '316',
  debts: '506',
} as const satisfies Record<string, WealthCode>;

const TERMS: BusinessTerms = {
  'business.costs_other': ['Betriebsunkosten', `${GUIDE} p. 17`],
  'business.interest': ['Zinsen für Fremdkapital', `${GUIDE} p. 17`],
  'business.current_assets': ['Aktiven gemäss Schlussbilanz (316)', `${RETURN} p. 4`],
  'business.fixed_assets': ['Aktiven gemäss Schlussbilanz (316)', `${RETURN} p. 4`],
  'business.liabilities': ['Geschäftsschulden (506)', `${RETURN} p. 4`],
  'business.losses_icc': ['Verluste aus den Vorjahren (Art. 42 StG)', `${LAW} Art. 42 (p. 21)`],
  'business.losses_ifd': ['Verluste aus den Vorjahren (Art. 42 StG)', `${LAW} Art. 42 (p. 21)`],
  'avs.contributions_year': ['Persönliche Beiträge an die AHV/IV/EO', `${GUIDE} p. 17`],
  'avs.contributions_earlier': ['Persönliche Beiträge an die AHV/IV/EO', `${GUIDE} p. 17`],
  'avs.family_allowances': [
    'Von Ausgleichskassen direkt ausbezahlte Familienzulagen (142)',
    `${GUIDE} p. 17 and 19`,
  ],
};

/** The business's ledger keys, with St. Gallen's terms. */
export const SG_BUSINESS_KEYS = businessKeys(TERMS);
