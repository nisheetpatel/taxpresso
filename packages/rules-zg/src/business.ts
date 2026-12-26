// Self-employment, the simple case, in Zug (packages/rules-ch, business/ has the engine): where a
// business goes on form K, for the tax year 2026.
//
// The net result of the signed accounts (the Gewerbebogen), or of the simple statement for a
// business without commercial accounts, is line 115 (116 for the spouse), a side activity too
// (zg-2025-guide-wegleitung p. 21); the owner's own AHV/IV/EO contributions are a cost in it
// (zg-na-form-einfache-aufstellung-selbstaendige p. 1). The losses of the seven previous business
// years come off the income (StG § 28); the guide doesn't name their line: they go to 258, where it
// sends the deductions of the law that have no line of their own (p. 39). Allowances the fund pays
// directly are 155 and 156 (p. 22); the business assets 620 and 621, the business debts with the
// provisions 642 and 643 (p. 45).
import { businessKeys, type BusinessTerms, type SelfEmploymentLaw } from '@taxpresso/rules-ch';
import type { RubricCode, WealthCode } from './rubrics.js';

const GUIDE = 'zg-2025-guide-wegleitung';
const LAW = 'zg-2026-law-steuergesetz';
const STATEMENT = 'zg-na-form-einfache-aufstellung-selbstaendige';

export const ZG_BUSINESS: SelfEmploymentLaw<RubricCode> = {
  name: {
    en: 'the canton of Zug',
    fr: 'le canton de Zoug',
    de: 'der Kanton Zug',
    it: 'il Canton Zugo',
  },
  lines: {
    main: { p1: '115', p2: '116' },
    losses: { p1: '258', p2: '258' },
    household: ['258'],
  },
  allowances: { p1: '155', p2: '156' },
  wealth: 'apart',
  sources: {
    result: `${GUIDE} p. 21; ${LAW} § 17 and 26 (p. 11 and 19)`,
    avs: `${STATEMENT} p. 1`,
    losses: `${LAW} § 28 (p. 21); zg-na-law-steuerbuch-28-verluste; ${GUIDE} p. 39`,
    wealth: `${GUIDE} p. 45; ${LAW} § 47 and 48 (p. 32)`,
  },
  notes: [
    {
      en: 'Send your signed accounts with the return, or the simple statement for a business without commercial accounts (Einfache Aufstellung). Your own AVS contributions are a cost in them. Taxpresso doesn’t fill in the Gewerbebogen or that statement. The provisions in your balance sheet go with your business’s debts.',
      fr: 'Joignez à la déclaration vos comptes signés, ou le relevé simple pour une activité sans comptabilité commerciale (Einfache Aufstellung). Vos propres cotisations AVS y sont une charge. Taxpresso ne remplit ni le Gewerbebogen ni ce relevé. Les provisions de votre bilan vont avec les dettes de votre activité.',
      de: 'Reich mit der Steuererklärung deine unterschriebene Jahresrechnung ein, oder die einfache Aufstellung, wenn du keine kaufmännische Buchhaltung führst. Deine eigenen AHV-Beiträge sind darin ein Aufwand. Den Gewerbebogen und diese Aufstellung füllt Taxpresso nicht aus. Die Rückstellungen in deiner Bilanz gehören zu den Geschäftsschulden.',
      it: 'Allega alla dichiarazione i tuoi conti firmati, oppure il prospetto semplice per un’attività senza contabilità commerciale (Einfache Aufstellung). I tuoi contributi AVS vi sono un costo. Taxpresso non compila né il Gewerbebogen né quel prospetto. Gli accantonamenti del tuo bilancio vanno con i debiti dell’attività.',
    },
  ],
  lossesOpen: {
    en: 'Zug’s guide doesn’t name the line for a business’s losses of earlier years. Taxpresso puts them on 258 (Weitere Abzüge), the line for the deductions that have none of their own. The tax office can confirm it.',
    fr: 'Le guide de Zoug ne dit pas sur quelle ligne vont les pertes commerciales des années précédentes. Taxpresso les met au 258 (Weitere Abzüge), la ligne des déductions qui n’ont pas la leur. L’administration fiscale peut le confirmer.',
    de: 'Die Zuger Wegleitung sagt nicht, in welches Feld die Geschäftsverluste früherer Jahre gehören. Taxpresso setzt sie bei Code 258 (Weitere Abzüge) ein, dem Feld für Abzüge ohne eigenen Code. Die Steuerverwaltung kann das bestätigen.',
    it: 'La guida di Zugo non dice in quale riga vanno le perdite dell’attività degli anni precedenti. Taxpresso le mette alla riga 258 (Weitere Abzüge), quella delle deduzioni senza una riga propria. L’ufficio delle contribuzioni può confermarlo.',
  },
};

/** The wealth lines of each spouse: the assets of a business and its debts. */
export const ZG_BUSINESS_WEALTH = {
  assets: { p1: '620', p2: '621' },
  debts: { p1: '642', p2: '643' },
} as const satisfies Record<string, Record<'p1' | 'p2', WealthCode>>;

const TERMS: BusinessTerms = {
  'business.turnover': [
    'Einnahmen aus Warenverkauf und für geleistete Arbeit',
    `${STATEMENT} p. 1`,
  ],
  'business.costs_other': ['Andere geschäftsbedingte Ausgaben', `${STATEMENT} p. 1`],
  'business.depreciation': ['Abschreibungen', `${STATEMENT} p. 1`],
  'business.current_assets': ['Total Vermögenswerte (620/621)', `${STATEMENT} p. 1`],
  'business.fixed_assets': ['Total Vermögenswerte (620/621)', `${STATEMENT} p. 1`],
  'business.liabilities': [
    'Total Geschäftsschulden, inkl. Rückstellungen (642/643)',
    `${STATEMENT} p. 1; ${GUIDE} p. 45`,
  ],
  'business.losses_icc': ['Verluste aus Vorjahren (§ 28 StG)', `${LAW} § 28 (p. 21)`],
  'business.losses_ifd': ['Verluste aus Vorjahren (§ 28 StG)', `${LAW} § 28 (p. 21)`],
  'avs.contributions_year': [
    'AHV / IV / EO / ALV / FAK für den Inhaber oder die Inhaberin',
    `${STATEMENT} p. 1`,
  ],
  'avs.contributions_earlier': [
    'AHV / IV / EO / ALV / FAK für den Inhaber oder die Inhaberin',
    `${STATEMENT} p. 1`,
  ],
  'avs.family_allowances': ['Kinder- und Familienzulagen (155/156)', `${GUIDE} p. 22`],
};

/** The business's ledger keys, with Zug's terms. */
export const ZG_BUSINESS_KEYS = businessKeys(TERMS);
