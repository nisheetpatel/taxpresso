// Self-employment, the simple case, in Bern (packages/rules-ch, business/ has the engine): where a
// business goes on the Bern return, for the tax year 2026.
//
// One Formular 9 for each business; the blank form is not in the library, so its lines carry the
// guide's section names (be-2025-wegleitung-np-de p. 43 to 76): the taxable result (Steuerbarer
// Erfolg, p. 62), whether the activity is a main or a side one (p. 43); the owner's own AHV/IV/EO
// contributions are among the staff costs (p. 56), so they are inside it; the losses of the seven
// previous business years (p. 71; StG Art. 35), worked out apart for the canton and the
// Confederation; and the equity at the close of the business year (p. 76; StG Art. 72 Abs. 2).
import { businessKeys, type BusinessTerms, type SelfEmploymentLaw } from '@taxpresso/rules-ch';
import type { RubricCode } from './rubrics.js';

const GUIDE = 'be-2025-wegleitung-np-de';
const LAW = 'be-2026-stg-de';

export const BE_BUSINESS: SelfEmploymentLaw<RubricCode> = {
  name: {
    en: 'the canton of Bern',
    fr: 'le canton de Berne',
    de: 'der Kanton Bern',
    it: 'il Canton Berna',
  },
  lines: {
    main: { p1: '9-erfolg', p2: '9-erfolg' },
    losses: { p1: '9-verlust', p2: '9-verlust' },
  },
  // "Auch Familienzulagen [...] für selbstständig Erwerbstätige deklarieren Sie hier" (p. 115).
  allowances: { p1: '2.23-taggelder', p2: '2.23-taggelder' },
  wealth: 'equity',
  sources: {
    result: `${GUIDE} p. 43 and 62; ${LAW} Art. 21 (p. 13) and Art. 32 (p. 23)`,
    avs: `${GUIDE} p. 56`,
    losses: `${GUIDE} p. 71; ${LAW} Art. 35 (p. 25)`,
    wealth: `${GUIDE} p. 76; ${LAW} Art. 72 Abs. 2 (p. 44)`,
  },
  notes: [
    {
      en: 'Fill in Formular 9 from your accounts. Taxpresso doesn’t have the blank form: it gives the result, the losses and the equity under the names of the canton’s guide. Your own AVS contributions belong to the staff costs there.',
      fr: 'Remplissez la formule 9 (Formular 9) à partir de vos comptes. Taxpresso n’a pas la formule vierge\u00a0: il donne le résultat, les pertes et le capital propre sous les noms du guide du canton. Vos propres cotisations AVS y font partie des charges de personnel.',
      de: 'Füll das Formular 9 anhand deines Abschlusses aus. Taxpresso hat das leere Formular nicht: Es gibt das Ergebnis, die Verluste und das Eigenkapital unter den Namen der Wegleitung. Deine eigenen AHV-Beiträge gehören dort zum Personalaufwand.',
      it: 'Compila il modulo 9 (Formular 9) in base ai tuoi conti. Taxpresso non ha il modulo vuoto: dà il risultato, le perdite e il capitale proprio con i nomi della guida del Cantone. I tuoi contributi AVS vi fanno parte delle spese per il personale.',
    },
  ],
};

const TERMS: BusinessTerms = {
  'business.turnover': ['Betrieblicher Ertrag aus Lieferungen und Leistungen', `${GUIDE} p. 50`],
  'business.financial_income': ['Finanzertrag', `${GUIDE} p. 51`],
  'business.costs_goods': ['Materialaufwand', `${GUIDE} p. 55`],
  'business.costs_staff': ['Personalaufwand', `${GUIDE} p. 56`],
  'business.costs_other': ['Übriger betrieblicher Aufwand', `${GUIDE} p. 57`],
  'business.interest': ['Finanzaufwand', `${GUIDE} p. 58`],
  'business.depreciation': ['Abschreibungen', `${GUIDE} p. 59`],
  'business.current_assets': ['Umlaufvermögen', `${GUIDE} p. 73`],
  'business.fixed_assets': ['Anlagevermögen', `${GUIDE} p. 74`],
  'business.liabilities': ['Fremdkapital', `${GUIDE} p. 75`],
  'business.losses_icc': ['Verlustverrechnung', `${GUIDE} p. 71`],
  'business.losses_ifd': ['Verlustverrechnung', `${GUIDE} p. 71`],
  'avs.contributions_year': ['Personalaufwand (AHV/IV/EO)', `${GUIDE} p. 56`],
  'avs.contributions_earlier': ['Personalaufwand (AHV/IV/EO)', `${GUIDE} p. 56`],
  'avs.family_allowances': ['Taggelder, Familienzulagen', `${GUIDE} p. 115`],
};

/** The business's ledger keys, with Bern's terms. */
export const BE_BUSINESS_KEYS = businessKeys(TERMS);
