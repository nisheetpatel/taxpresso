// Self-employment, the simple case, in Solothurn (packages/rules-ch, business/ has the engine): what
// its law says, for the tax year 2026. The return's form and its guide could not be had, so the
// lines are the law's (./rubrics.ts).
//
// The net result of the accounts is taxed as any income from work (StG § 23, § 75 Abs. 2 and 3), in a
// main or a side occupation alike; the owner's own AHV/IV/EO contributions come off it: they are a
// deduction of the law too (§ 41 Abs. 1 Bst. g), never counted twice. The losses of the seven previous
// business years come off the income that is left after the costs and the general deductions (§ 37,
// VVStG § 17). The business wealth is the equity at the close of the business year (§ 77 Abs. 2).
//
// A business in another commune than the owner's home shares the income between the two (§ 250):
// refused (packages/rules-ch, businessReturn).
import { businessKeys, type BusinessTerms, type SelfEmploymentLaw } from '@taxpresso/rules-ch';
import type { RubricCode } from './rubrics.js';

const NB = '\u00a0';
const LAW = 'so-2026-law-steuergesetz';
const VV = 'so-2026-law-vollzugsverordnung';
const LOSSES = `${LAW} § 37 Abs. 1 (p. 20); ${VV} § 17 (p. 4 and 5)`;
const EQUITY = `${LAW} § 66 Abs. 1 (p. 32), § 77 Abs. 2 (p. 35)`;

export const SO_BUSINESS: SelfEmploymentLaw<RubricCode> = {
  name: {
    en: 'the canton of Solothurn',
    fr: 'le canton de Soleure',
    de: 'der Kanton Solothurn',
    it: 'il Canton Soletta',
  },
  lines: {
    main: { p1: 'selbstaendig', p2: 'selbstaendig' },
    losses: { p1: 'verluste', p2: 'verluste' },
    household: ['verluste'],
  },
  allowances: { p1: 'familienzulagen', p2: 'familienzulagen' },
  wealth: 'equity',
  // The values to type give the canton's losses; whether the form has the federal ones isn't known.
  oneAmount: true,
  sources: {
    result: `${LAW} § 23 (p. 9 and 10), § 34 (p. 18), § 75 (p. 35)`,
    avs: `${LAW} § 41 Abs. 1 Bst. g (p. 21)`,
    losses: LOSSES,
    wealth: EQUITY,
  },
  notes: [
    {
      en: 'Send your balance sheet and income statement with the return, or your records of what came in and went out. Your own AVS contributions already come off the result here, so don’t deduct them a second time.',
      fr: `Joignez à la déclaration votre bilan et votre compte de résultat, ou vos relevés de recettes et de dépenses. Vos propres cotisations AVS sont déjà déduites du résultat ici${NB}: ne les déduisez pas une deuxième fois.`,
      de: 'Reich mit der Steuererklärung Bilanz und Erfolgsrechnung ein, oder deine Aufzeichnungen über Einnahmen und Ausgaben. Deine eigenen AHV-Beiträge sind hier schon vom Ergebnis abgezogen, zieh sie also nicht ein zweites Mal ab.',
      it: 'Allega alla dichiarazione il bilancio e il conto economico, oppure le tue registrazioni di entrate e uscite. I tuoi contributi AVS sono già dedotti dal risultato qui: non dedurli una seconda volta.',
    },
  ],
};

/** The wealth line: the equity of the household's businesses. */
export const SO_BUSINESS_WEALTH = 'geschaeftsvermoegen' satisfies RubricCode;

const TERMS: BusinessTerms = {
  'business.current_assets': ['Geschäftsaktiven', EQUITY],
  'business.fixed_assets': ['Geschäftsaktiven', EQUITY],
  'business.liabilities': ['Geschäftsschulden', EQUITY],
  'business.losses_icc': ['Verluste aus sieben Geschäftsjahren', LOSSES],
  'business.losses_ifd': ['Verluste aus sieben Geschäftsjahren', LOSSES],
  'avs.family_allowances': ['Familienzulagen', `${LAW} § 21 (p. 9)`],
};

/** The business's ledger keys, with the terms of Solothurn's law. */
export const SO_BUSINESS_KEYS = businessKeys(TERMS);
