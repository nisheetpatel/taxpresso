// Self-employment, the simple case, in Valais (packages/rules-ch, business/ has the engine): where a
// business goes on the return, for the tax year 2026.
//
// The result of the balance sheet and income statement, or of a statement of receipts and expenses,
// goes to code 100 (100a for person 2); the losses of the seven previous business years that earlier
// years didn't take are 110, the owner's own AVS contributions 120, and what is left is 140
// (vs-2025-form-personnes-physiques p. 2; LF art. 27). Family allowances the fund pays directly are
// 220. The business equipment, without buildings, is 3020 (vs-2025-guide-declaration p. 44) and the
// business debts 3600, by way of annex 4: their interest stays in the accounts (form p. 10, note 3).
// 410 and 411, with a flat 20 %, are for earnings beside a job without accounts: a business always
// has them, so Taxpresso puts it on 100.
import { businessKeys, type BusinessTerms, type SelfEmploymentLaw } from '@taxpresso/rules-ch';
import type { RubricCode, WealthCode } from './rubrics.js';

const NB = '\u00a0';
const GUIDE = 'vs-2025-guide-declaration';
const FORM = 'vs-2025-form-personnes-physiques';
const LAW = 'vs-2026-law-loi-fiscale';

export const VS_BUSINESS: SelfEmploymentLaw<RubricCode> = {
  name: {
    en: 'the canton of Valais',
    fr: 'le canton du Valais',
    de: 'der Kanton Wallis',
    it: 'il Canton Vallese',
  },
  lines: {
    main: { p1: '100', p2: '100a' },
    losses: { p1: '110', p2: '110a' },
    avs: { p1: '120', p2: '120a' },
  },
  allowances: { p1: '220', p2: '220a' },
  wealth: 'apart',
  // One column: the authority derives the federal tax from it.
  oneAmount: true,
  sources: {
    result: `${FORM} p. 2 (code 100); ${GUIDE} p. 12, 60 and 61; ${LAW} art. 23 and 62 (p. 20 and 42)`,
    avs: `${FORM} p. 2 (code 120); ${GUIDE} p. 31; ${LAW} art. 29 al. 1 let. d (p. 24)`,
    losses: `${FORM} p. 2 (code 110); ${LAW} art. 27 (p. 22)`,
    wealth: `${GUIDE} p. 44 and 68; ${FORM} p. 4 and 10 (codes 3020 and 3600); ${LAW} art. 56, 57 and 66 (p. 39, 40 and 44)`,
  },
  notes: [
    {
      en: 'Send your signed balance sheet and income statement with the return, or a statement of receipts and expenses if you don’t have to keep accounts. If your own AVS contributions are already a cost in them, leave 120 empty and put the result after them on 100: Taxpresso shows the two apart. The interest of your business debts is a cost in your accounts too, so only the debts go on annex 4.',
      fr: `Joignez à la déclaration le bilan et le compte de pertes et profits signés, ou un relevé de vos recettes et dépenses si vous n’êtes pas astreint à tenir des livres. Si vos propres cotisations AVS y sont déjà une charge, laissez le 120 vide et mettez au 100 le résultat après elles${NB}: Taxpresso montre les deux à part. Les intérêts de vos dettes commerciales sont aussi une charge dans vos comptes${NB}: seules les dettes vont à l’annexe 4.`,
      de: 'Reich mit der Steuererklärung die unterschriebene Bilanz und Erfolgsrechnung ein, oder eine Aufstellung deiner Einnahmen und Ausgaben, wenn du keine Bücher führen musst. Sind deine eigenen AHV-Beiträge darin schon ein Aufwand, lass 120 leer und setz bei 100 das Ergebnis danach ein: Taxpresso zeigt beides getrennt. Auch die Zinsen deiner Geschäftsschulden sind in der Buchhaltung ein Aufwand, in den Anhang 4 gehören also nur die Schulden.',
      it: 'Allega alla dichiarazione il bilancio e il conto economico firmati, oppure un elenco delle entrate e delle uscite se non sei tenuto alla contabilità. Se i tuoi contributi AVS vi sono già un costo, lascia vuoto il 120 e metti al 100 il risultato dopo di essi: Taxpresso mostra i due a parte. Anche gli interessi dei debiti dell’attività sono un costo nei tuoi conti, quindi nell’allegato 4 vanno solo i debiti.',
    },
  ],
};

/** The wealth lines: the assets and the debts of the household's businesses. */
export const VS_BUSINESS_WEALTH = {
  assets: '3020',
  debts: '3600',
} as const satisfies Record<string, WealthCode>;

const TERMS: BusinessTerms = {
  'business.turnover': ['Recettes', `${GUIDE} p. 60 (1.1)`],
  'business.costs_other': ['Frais généraux', `${GUIDE} p. 62 (4.1)`],
  'business.depreciation': ['Amortissements', `${LAW} art. 24 (p. 20)`],
  'business.current_assets': ['Matériel d’exploitation (3020)', `${GUIDE} p. 44`],
  'business.fixed_assets': ['Matériel d’exploitation (3020)', `${GUIDE} p. 44`],
  'business.liabilities': ['Dettes commerciales (3600)', `${FORM} p. 4 and 10 (annexe 4)`],
  'business.losses_icc': ['Pertes commerciales non absorbées (110)', `${FORM} p. 2`],
  'business.losses_ifd': ['Pertes commerciales non absorbées (110)', `${FORM} p. 2`],
  'avs.contributions_year': ['Cotisations personnelles AVS (120)', `${FORM} p. 2`],
  'avs.contributions_earlier': ['Cotisations personnelles AVS (120)', `${FORM} p. 2`],
  'avs.family_allowances': [
    'Allocations familiales et de naissance, activité indépendante (220)',
    `${FORM} p. 2`,
  ],
};

/** The business's ledger keys, with Valais' terms. */
export const VS_BUSINESS_KEYS = businessKeys(TERMS);
