// Self-employment, the simple case, in Basel-Stadt (packages/rules-ch, business/ has the engine):
// where a business goes on the Basel-Stadt return, for the tax year 2026.
//
// The net result of the signed accounts, or of a list of income and costs, is line 150 (155 for the
// spouse), or 160 (165) for a side occupation (bs-2026-guide-wegleitung-b p. 20 and 21); the
// owner's own AHV/IV/EO contributions come off in the accounts (p. 21); the losses of the seven
// previous business years are line 650, one amount for both columns' household (p. 35); family
// allowances paid to the owner go to 280 and 285 (p. 20); the balance sheet's assets to 840 and the
// business debts to 872 (p. 42).
import { businessKeys, type BusinessTerms, type SelfEmploymentLaw } from '@taxpresso/rules-ch';
import type { RubricCode, WealthCode } from './rubrics.js';

const GUIDE = 'bs-2026-guide-wegleitung-b';
const LAW = 'bs-na-law-stg';

export const BS_BUSINESS: SelfEmploymentLaw<RubricCode> = {
  name: { en: 'Basel-Stadt', fr: 'Bâle-Ville', de: 'Basel-Stadt', it: 'Basilea Città' },
  lines: {
    main: { p1: '150', p2: '155' },
    side: { p1: '160', p2: '165' },
    losses: { p1: '650', p2: '650' },
    household: ['650'],
  },
  // Printed 280 for person 1 and 285 for person 2.
  allowances: { p1: '280', p2: '280' },
  wealth: 'apart',
  sources: {
    result: `${GUIDE} p. 20 and 21; ${LAW} § 19 (p. 7) and § 28 (p. 12)`,
    avs: `${GUIDE} p. 21`,
    losses: `${GUIDE} p. 35; ${LAW} § 30 (p. 13)`,
    wealth: `${GUIDE} p. 42`,
  },
  notes: [
    {
      en: 'Send your signed accounts with the return, or a signed list of your business’s income, costs, assets and debts. Your own AVS contributions are a cost in them. List the business’s debts in form S (Schuldenverzeichnis), part B.',
      fr: 'Joignez à la déclaration vos comptes signés, ou une liste signée des recettes, des charges, des actifs et des dettes de votre activité. Vos propres cotisations AVS y sont une charge. Inscrivez les dettes de l’activité dans le formulaire S (Schuldenverzeichnis), partie B.',
      de: 'Reich mit der Steuererklärung deine unterschriebene Jahresrechnung ein, oder eine unterschriebene Aufstellung der Einnahmen, Ausgaben, Vermögenswerte und Schulden deines Geschäfts. Deine eigenen AHV-Beiträge sind darin ein Aufwand. Trag die Geschäftsschulden im Formular S (Schuldenverzeichnis), Teil B, ein.',
      it: 'Allega alla dichiarazione i tuoi conti firmati, oppure un elenco firmato delle entrate, delle spese, degli attivi e dei debiti della tua attività. I tuoi contributi AVS vi sono un costo. Iscrivi i debiti dell’attività nel modulo S (Schuldenverzeichnis), parte B.',
    },
  ],
};

/** The wealth lines: the assets of a business and its debts. */
export const BS_BUSINESS_WEALTH = { assets: '840', debts: '872' } as const satisfies Record<
  string,
  WealthCode
>;

const TERMS: BusinessTerms = {
  'business.turnover': ['Einnahmen', `${GUIDE} p. 20`],
  'business.costs_staff': ['Löhne an das Geschäftspersonal', `${GUIDE} p. 21`],
  'business.interest': ['Zinsen auf Geschäftsschulden', `${GUIDE} p. 21`],
  'business.depreciation': ['Geschäftsmässige Abschreibungen', `${GUIDE} p. 21`],
  'business.current_assets': ['Aktiven gemäss Bilanz (840)', `${GUIDE} p. 42`],
  'business.fixed_assets': ['Aktiven gemäss Bilanz (840)', `${GUIDE} p. 42`],
  'business.liabilities': ['Geschäftsschulden (872)', `${GUIDE} p. 42`],
  'business.losses_icc': ['Verrechenbare Geschäftsverluste der Vorjahre (650)', `${GUIDE} p. 35`],
  'business.losses_ifd': ['Verrechenbare Geschäftsverluste der Vorjahre (650)', `${GUIDE} p. 35`],
  'avs.contributions_year': ['Persönliche Beiträge an die AHV, IV und EO', `${GUIDE} p. 21`],
  'avs.contributions_earlier': ['Persönliche Beiträge an die AHV, IV und EO', `${GUIDE} p. 21`],
  'avs.family_allowances': ['Familienzulagen (280/285)', `${GUIDE} p. 20`],
};

/** The business's ledger keys, with Basel-Stadt's terms. */
export const BS_BUSINESS_KEYS = businessKeys(TERMS);
