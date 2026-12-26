// Self-employment, the simple case, in Ticino (packages/rules-ch, business/ has the engine): where a
// business goes on Modulo 1, for the tax year 2026.
//
// The net result of the signed accounts, or of Modulo 10 without commercial accounts, is 2.1, or 2.2
// for a business beside a job; a loss keeps its minus sign there (ti-2025-guide-istruzioni-pf-pdf
// p. 13 and 14). The owner's own AVS/AI/IPG contributions are a cost in it (ti-2025-form-modulo-10
// p. 2, 8 c). The losses of the seven previous business years (LT art. 30) are not in that column:
// they have a box of their own on the left of line 2 (guide p. 15), here the line '2'. The movable
// business assets are 31.2 and the business debts 33.2, by way of Modulo 5 (p. 36). Business
// interest stays in the accounts: 13.3 takes only what isn't in line 2 already (p. 27).
//
// The guide names family allowances only with a salary (p. 13), and the return has no line for those
// the compensation fund pays a self-employed person: they go on 6.3, the taxable income that finds
// no place in the lines before it (p. 21).
import { businessKeys, type BusinessTerms, type SelfEmploymentLaw } from '@taxpresso/rules-ch';
import type { RubricCode, WealthCode } from './rubrics.js';

const GUIDE = 'ti-2025-guide-istruzioni-pf-pdf';
const M10 = 'ti-2025-form-modulo-10';
const LAW = 'ti-2026-law-lt-640-100';

export const TI_BUSINESS: SelfEmploymentLaw<RubricCode> = {
  name: {
    en: 'the canton of Ticino',
    fr: 'le canton du Tessin',
    de: 'der Kanton Tessin',
    it: 'il Canton Ticino',
  },
  lines: {
    main: { p1: '2.1', p2: '2.1' },
    side: { p1: '2.2', p2: '2.2' },
    losses: { p1: '2', p2: '2' },
    household: ['2', '6.3'],
  },
  allowances: { p1: '6.3', p2: '6.3' },
  wealth: 'apart',
  sources: {
    result: `${GUIDE} p. 14 and 15; ${LAW} art. 17, 26 and 51 (p. 7, 12 and 22)`,
    avs: `${M10} p. 2 (8 c); ${GUIDE} p. 25 (10.1)`,
    losses: `${GUIDE} p. 15; ${LAW} art. 30 (p. 13)`,
    wealth: `${GUIDE} p. 36; ${LAW} art. 44 and 52 (p. 20 and 22)`,
  },
  // The return has one column; the authority derives the federal tax from it (guide p. 47).
  oneAmount: true,
  notes: [
    {
      en: 'Send your signed balance sheet and income statement with the return. Without commercial accounts, fill in Modulo 10 and attach it instead. Taxpresso doesn’t fill it in. The debts of your business also go on Modulo 5, letter B; their interest is a cost in your accounts, so leave 13.3 empty.',
      fr: 'Joignez à la déclaration le bilan et le compte de résultat signés. Sans comptabilité commerciale, remplissez le Modulo 10 et joignez-le à la place. Taxpresso ne le remplit pas. Les dettes de votre activité vont aussi au Modulo 5, lettre B ; leurs intérêts sont une charge dans vos comptes, laissez donc le 13.3 vide.',
      de: 'Reich mit der Steuererklärung die unterschriebene Bilanz und Erfolgsrechnung ein. Ohne kaufmännische Buchhaltung füllst du stattdessen den Modulo 10 aus und legst ihn bei. Taxpresso füllt ihn nicht aus. Die Schulden deines Geschäfts gehören auch in den Modulo 5, Buchstabe B; ihre Zinsen sind in der Buchhaltung ein Aufwand, lass also 13.3 leer.',
      it: 'Allega alla dichiarazione il bilancio e il conto economico firmati. Senza contabilità commerciale, compila e allega invece il Modulo 10. Taxpresso non lo compila. I debiti della tua attività vanno anche nel Modulo 5, lettera B; i loro interessi sono un costo nei tuoi conti, quindi lascia vuota la cifra 13.3.',
    },
  ],
  lossesOpen: {
    en: 'Ticino’s return takes a business’s losses of earlier years in a box on the left of line 2, outside the income column. The guide doesn’t say which total they come off. Taxpresso takes them off the total income (8), so the total on the form can be higher by that amount; the taxable income is the same.',
    fr: 'La déclaration tessinoise prend les pertes commerciales des années précédentes dans une case à gauche de la ligne 2, hors de la colonne des revenus. Le guide ne dit pas de quel total elles sont déduites. Taxpresso les déduit du total des revenus (8) ; le total du formulaire peut donc être plus élevé de ce montant, mais le revenu imposable est le même.',
    de: 'Die Tessiner Steuererklärung nimmt die Geschäftsverluste früherer Jahre in einem Feld links von Ziffer 2 auf, ausserhalb der Einkommensspalte. Die Wegleitung sagt nicht, von welchem Total sie abgehen. Taxpresso zieht sie vom Total der Einkünfte (8) ab; das Total im Formular kann also um diesen Betrag höher sein, das steuerbare Einkommen ist gleich.',
    it: 'La dichiarazione ticinese riporta le perdite dell’attività degli anni precedenti in uno spazio a sinistra della cifra 2, fuori dalla colonna dei redditi. Le istruzioni non dicono da quale totale vanno dedotte. Taxpresso le deduce dal totale dei redditi (8); il totale del modulo può quindi essere più alto di quell’importo, ma il reddito imponibile è lo stesso.',
  },
};

/** The wealth lines: the assets and the debts of the household's businesses. */
export const TI_BUSINESS_WEALTH = {
  assets: '31.2',
  debts: '33.2',
} as const satisfies Record<string, WealthCode>;

const TERMS: BusinessTerms = {
  'business.turnover': ['Cifra d’affari', `${M10} p. 1 (1 f)`],
  'business.costs_goods': ['Merci e materiali impiegati', `${M10} p. 1 (2 e)`],
  'business.costs_other': ['Spese generali', `${M10} p. 1 (6)`],
  'business.depreciation': ['Ammortamenti', `${M10} p. 2 (8 n, 9)`],
  'business.interest': ['Interessi per debiti commerciali', `${M10} p. 2 (8 g)`],
  'business.current_assets': ['Attivi mobiliari del bilancio (31.2)', `${GUIDE} p. 36`],
  'business.fixed_assets': ['Attivi mobiliari del bilancio (31.2)', `${GUIDE} p. 36`],
  'business.liabilities': ['Debiti della ditta individuale (33.2)', `${GUIDE} p. 36`],
  'business.losses_icc': ['Perdite dei sette esercizi precedenti', `${GUIDE} p. 15`],
  'business.losses_ifd': ['Perdite dei sette esercizi precedenti', `${GUIDE} p. 15`],
  'avs.contributions_year': ['Contributi AVS/AI/IPG per il/la contribuente', `${M10} p. 2 (8 c)`],
  'avs.contributions_earlier': [
    'Contributi AVS/AI/IPG per il/la contribuente',
    `${M10} p. 2 (8 c)`,
  ],
  'avs.family_allowances': ['Ogni altro reddito imponibile (6.3)', `${GUIDE} p. 21`],
};

/** The business's ledger keys, with Ticino's terms. */
export const TI_BUSINESS_KEYS = businessKeys(TERMS);
