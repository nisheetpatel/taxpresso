// Self-employment, the simple case, in Thurgau (packages/rules-ch, business/ has the engine): what
// Thurgau's documents say about a business, for the tax year 2026.
//
// The income is the net result of the accounts of the business year that ended in the year (StG § 20,
// § 56 Abs. 2), after every justified cost, the interest of business debts in full (§ 30; StP 30 Nr.
// 1). The losses of the seven previous business years come off the business's and all other income
// while the business goes on (§ 32; StP 32 Nr. 1 ch. 2). The movable assets count for the wealth tax
// at the value of the income tax (§ 45, § 47 Abs. 2; StP 43 Nr. 2).
//
// Pillar 3a without a pension fund: 20 % of the year's own result, the losses of earlier years not
// taken off first, as the worked example shows (StP 32 Nr. 1 ch. 4.2: a profit of 25,000, a loss of
// 61,000 brought forward, a deduction of 5,000).
import { businessKeys, type BusinessTerms, type SelfEmploymentLaw } from '@taxpresso/rules-ch';

const LAW = 'tg-na-law-steuergesetz';
const COSTS = 'tg-na-stp-30-1-geschaeftsaufwand';
const LOSSES = `${LAW} § 32 (p. 17); tg-na-stp-32-1-verluste`;
const WEALTH = `${LAW} § 45 and § 47 (p. 24); tg-na-stp-43-2-geschaeftsvermoegen`;
const AVS = 'tg-na-stp-34-13-saeulen-1-und-2';

export const TG_BUSINESS: SelfEmploymentLaw = {
  name: {
    en: 'the canton of Thurgau',
    fr: 'le canton de Thurgovie',
    de: 'der Kanton Thurgau',
    it: 'il Canton Turgovia',
  },
  lines: {
    main: { p1: 'selbstaendig-p1', p2: 'selbstaendig-p2' },
    losses: { p1: 'verluste', p2: 'verluste' },
    household: ['familienzulagen', 'verluste'],
  },
  allowances: { p1: 'familienzulagen', p2: 'familienzulagen' },
  wealth: 'apart',
  sources: {
    result: `${LAW} § 20 (p. 9), § 30 (p. 16) and § 56 (p. 26)`,
    avs: `${COSTS}; ${AVS}`,
    losses: LOSSES,
    wealth: WEALTH,
  },
  lossesKeep3a: 'tg-na-stp-32-1-verluste (4.2)',
  notes: [
    {
      en: 'Send your signed balance sheet and income statement with the return. With simplified accounts, send statements of your income and expenses, your assets and debts, and what you took out and put in privately (StG § 156). Taxpresso doesn’t fill in the return’s forms on your business.',
      fr: 'Joignez à la déclaration votre bilan et votre compte de résultat signés. Avec une comptabilité simplifiée, joignez des relevés des recettes et des dépenses, de l’état de la fortune, et des prélèvements et apports privés (StG § 156). Taxpresso ne remplit pas les formulaires de la déclaration sur votre activité.',
      de: 'Reich mit der Steuererklärung die unterzeichnete Bilanz und Erfolgsrechnung ein. Bei vereinfachter Buchführung reichst du Aufstellungen über Einnahmen und Ausgaben, über die Vermögenslage sowie über Privatentnahmen und Privateinlagen ein (StG § 156). Die Formulare der Steuererklärung zu deinem Geschäft füllt Taxpresso nicht aus.',
      it: 'Allega alla dichiarazione il bilancio e il conto economico firmati. Con una contabilità semplificata, allega prospetti di entrate e uscite, dello stato patrimoniale e dei prelievi e apporti privati (StG § 156). Taxpresso non compila i moduli della dichiarazione sulla tua attività.',
    },
  ],
  // Both taxes are assessed from one return.
  oneAmount: true,
};

/** The wealth lines: the assets and the debts of the household's businesses. */
export const TG_BUSINESS_WEALTH = { assets: 'v-geschaeft', debts: 'geschaeftsschulden' } as const;

const TERMS: BusinessTerms = {
  'business.costs_other': ['Geschäftsmässig begründeter Aufwand', COSTS],
  'business.interest': ['Zinsen auf Geschäftsschulden', COSTS],
  'business.current_assets': ['Geschäftsvermögen', WEALTH],
  'business.fixed_assets': ['Geschäftsvermögen', WEALTH],
  'business.liabilities': ['Geschäftsschulden', `${LAW} § 49 (p. 25)`],
  'business.losses_icc': ['Verlustüberschüsse aus Vorjahren', LOSSES],
  'business.losses_ifd': ['Verlustüberschüsse aus Vorjahren', LOSSES],
  'avs.contributions_year': ['Persönliche Beiträge an die AHV/IV/EO', AVS],
  'avs.contributions_earlier': ['Persönliche Beiträge an die AHV/IV/EO', AVS],
  'avs.family_allowances': ['Familienzulagen', `${LAW} § 19 (p. 8)`],
};

/** The business's ledger keys, with the terms of Thurgau's documents. */
export const TG_BUSINESS_KEYS = businessKeys(TERMS);
