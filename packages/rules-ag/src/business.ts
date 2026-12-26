// Self-employment, the simple case, in Aargau (packages/rules-ch, business/ has the engine): where a
// business goes on the return, for the tax year 2026. The main form isn't published: the numbers are
// the sections of the guide (./rubrics.ts).
//
// The net result of the accounts is 2.1, with the Fragebogen für selbstständig Erwerbende of eTAX
// AARGAU (ag-2025-guide-wegleitung p. 14 and 15), beside a job too: the guide makes no difference
// between a main and a side occupation (p. 14). The owner's own AHV/IV/EO contributions are a cost in
// it: 15.1 is only for people without an activity (p. 27). Family allowances the accounts don't show
// go on 2.3 (p. 16). The losses of the seven previous business years come off the income (StG § 38);
// the guide doesn't name their line: they go on 15.6, the other deductions (p. 30). The business
// assets are 22.2, at book value (p. 40), the business debts are in 34, the total of all debts
// (p. 41).
import { businessKeys, type BusinessTerms, type SelfEmploymentLaw } from '@taxpresso/rules-ch';
import type { RubricCode } from './rubrics.js';

const GUIDE = 'ag-2025-guide-wegleitung';
const LAW = 'ag-na-law-steuergesetz';
const FEDERAL_FORM = 'ch-2026-form-selbstaendige-vereinfacht-15a';

export const AG_BUSINESS: SelfEmploymentLaw<RubricCode> = {
  name: {
    en: 'the canton of Aargau',
    fr: 'le canton d’Argovie',
    de: 'der Kanton Aargau',
    it: 'il Canton Argovia',
  },
  lines: {
    main: { p1: '2.1', p2: '2.1' },
    losses: { p1: '15.6', p2: '15.6' },
    household: ['15.6'],
  },
  allowances: { p1: '2.3', p2: '2.3' },
  wealth: 'apart',
  sources: {
    result: `${GUIDE} p. 14 and 15 (2., 2.1); ${LAW} § 27 and 59 (p. 14 and 34)`,
    avs: `${LAW} § 36 (p. 22); ${GUIDE} p. 27 (15.1); ${FEDERAL_FORM} (Ziffer 8 d)`,
    losses: `${LAW} § 38 (p. 24)`,
    wealth: `${GUIDE} p. 40 and 41 (22.2, 34.); ${LAW} § 60 (p. 35)`,
  },
  // The return has no federal column; the tax office works out the federal tax from it (guide p. 42).
  oneAmount: true,
  notes: [
    {
      en: 'Send your balance sheet and income statement with the return, with your private account and the depreciation table, and fill in the questionnaire for the self-employed (Fragebogen für selbstständig Erwerbende) in eTAX AARGAU for what your accounts don’t show. Taxpresso doesn’t fill it in.',
      fr: 'Joignez à la déclaration votre bilan et votre compte de résultat, avec le compte privé et le tableau des amortissements, et remplissez dans eTAX AARGAU le questionnaire pour indépendants (Fragebogen für selbstständig Erwerbende) pour ce que vos comptes ne montrent pas. Taxpresso ne le remplit pas.',
      de: 'Reich mit der Steuererklärung Bilanz und Erfolgsrechnung ein, mit Privatkonto und Abschreibungstabelle, und füll in eTAX AARGAU den Fragebogen für selbstständig Erwerbende aus, soweit die Angaben nicht aus der Buchhaltung hervorgehen. Taxpresso füllt ihn nicht aus.',
      it: 'Allega alla dichiarazione il bilancio e il conto economico, con il conto privato e la tabella degli ammortamenti, e compila in eTAX AARGAU il questionario per indipendenti (Fragebogen für selbstständig Erwerbende) per ciò che i tuoi conti non mostrano. Taxpresso non lo compila.',
    },
  ],
  lossesOpen: {
    en: 'Aargau’s guide doesn’t name the line for a business’s losses of earlier years. Taxpresso puts them on 15.6 (Weitere Abzüge), the line for other deductions. Check in eTAX AARGAU whether the questionnaire for the self-employed asks for them instead, so they don’t count twice. The tax office can confirm it.',
    fr: 'Le guide argovien ne dit pas sur quelle ligne vont les pertes commerciales des années précédentes. Taxpresso les met au 15.6 (Weitere Abzüge), la ligne des autres déductions. Vérifiez dans eTAX AARGAU si le questionnaire pour indépendants les demande à la place, pour ne pas les compter deux fois. L’administration fiscale peut le confirmer.',
    de: 'Die Aargauer Wegleitung sagt nicht, in welche Ziffer die Geschäftsverluste früherer Jahre gehören. Taxpresso setzt sie bei 15.6 (Weitere Abzüge) ein. Prüf in eTAX AARGAU, ob stattdessen der Fragebogen für selbstständig Erwerbende danach fragt, damit sie nicht doppelt zählen. Das Steueramt kann das bestätigen.',
    it: 'La guida argoviese non dice in quale riga vanno le perdite dell’attività degli anni precedenti. Taxpresso le mette alla riga 15.6 (Weitere Abzüge), quella delle altre deduzioni. Controlla in eTAX AARGAU se le chiede invece il questionario per indipendenti, così non contano due volte. L’ufficio delle imposte può confermarlo.',
  },
};

/** The wealth lines: the assets of the household's businesses, and their debts with the others. */
export const AG_BUSINESS_WEALTH = {
  assets: '22.2',
  debts: '34',
} as const satisfies Record<string, RubricCode>;

const TERMS: BusinessTerms = {
  'business.current_assets': ['Geschäftsaktiven (22.2)', `${GUIDE} p. 40`],
  'business.fixed_assets': ['Geschäftsaktiven (22.2)', `${GUIDE} p. 40`],
  'business.liabilities': ['Geschäftsschulden (34)', `${GUIDE} p. 41`],
  'business.losses_icc': ['Verluste aus den 7 Vorjahren (§ 38 StG)', `${LAW} § 38 (p. 24)`],
  'business.losses_ifd': ['Verluste aus den 7 Vorjahren (§ 38 StG)', `${LAW} § 38 (p. 24)`],
  'avs.family_allowances': ['Familienzulagen (2.3)', `${GUIDE} p. 16`],
};

/** The business's ledger keys, with Aargau's terms. */
export const AG_BUSINESS_KEYS = businessKeys(TERMS);
