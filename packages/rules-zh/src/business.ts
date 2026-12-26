// Self-employment, the simple case, in Zurich (packages/rules-ch, business/ has the engine): where a
// business goes on the Zurich return, for the tax year 2026.
//
// The result comes from Hilfsblatt A (StA Form. 328 for simple records, 329 for commercial
// accounts) and goes to line 120 or 121 for a main occupation, 122 or 123 for a side one
// (zh-2025-guide-natuerliche-personen p. 10; zh-2025-form-steuererklaerung-hauptformular p. 2). The
// losses of the seven previous years come off inside Hilfsblatt A (zh-2025-guide-hilfsblatt-a-321
// p. 2, G; StG § 29). The owner's own AHV/IV/EO contributions are added back there and deducted on
// line 280, in both columns (guide p. 16; StG § 31 Abs. 1 lit. d and f): Zurich alone does so. The
// wealth is one line, 430, the equity at the end of the business year (guide p. 22; StG § 51).
import { businessKeys, type BusinessTerms, type SelfEmploymentLaw } from '@taxpresso/rules-ch';
import type { RubricCode } from './rubrics.js';

const GUIDE = 'zh-2025-guide-natuerliche-personen';
const HILFSBLATT = 'zh-2025-guide-hilfsblatt-a-321';
const LAW = 'zh-2026-law-steuergesetz-631-1-stand-2026';

export const ZH_BUSINESS: SelfEmploymentLaw<RubricCode> = {
  name: {
    en: 'the canton of Zurich',
    fr: 'le canton de Zurich',
    de: 'der Kanton Zürich',
    it: 'il Canton Zurigo',
  },
  lines: {
    main: { p1: '120', p2: '121' },
    side: { p1: '122', p2: '123' },
    avs: { p1: '280', p2: '280' },
  },
  // Daily and family allowances not paid through an employer (guide p. 12).
  allowances: { p1: '142', p2: '143' },
  wealth: 'equity',
  sources: {
    result: `${GUIDE} p. 10; ${LAW} § 18 (p. 8) and § 27 (p. 15)`,
    avs: `${GUIDE} p. 16; ${LAW} § 31 Abs. 1 lit. d and f (p. 17)`,
    losses: `${HILFSBLATT} p. 2 (G); ${LAW} § 29 (p. 16)`,
    wealth: `${GUIDE} p. 22; ${LAW} § 51 (p. 26)`,
  },
  notes: [
    {
      en: 'Fill in Hilfsblatt A from your accounts first: its result goes to the return. Your own AVS contributions are added back there and deducted on line 280.',
      fr: 'Remplissez d’abord la feuille annexe (Hilfsblatt A) à partir de vos comptes\u00a0: son résultat va dans la déclaration. Vos propres cotisations AVS y sont rajoutées et se déduisent à la ligne 280.',
      de: 'Füll zuerst das Hilfsblatt A anhand deines Abschlusses aus: Sein Ergebnis kommt in die Steuererklärung. Deine eigenen AHV-Beiträge werden dort aufgerechnet und auf Zeile 280 abgezogen.',
      it: 'Compila prima il foglio ausiliario (Hilfsblatt A) in base ai tuoi conti: il suo risultato va nella dichiarazione. I tuoi contributi AVS vi sono riaggiunti e si deducono alla riga 280.',
    },
  ],
};

const TERMS: BusinessTerms = {
  'business.losses_icc': ['Verlustvorträge', `${HILFSBLATT} p. 2 (G)`],
  'business.losses_ifd': ['Verlustvorträge', `${HILFSBLATT} p. 2 (G)`],
  'avs.contributions_year': ['AHV-/IV-/EO-Beiträge', `${GUIDE} p. 16`],
  'avs.contributions_earlier': ['AHV-/IV-/EO-Beiträge früherer Jahre', `${GUIDE} p. 16`],
  'avs.family_allowances': ['Familienzulagen', `${GUIDE} p. 12`],
};

/** The business's ledger keys, with Zurich's terms. */
export const ZH_BUSINESS_KEYS = businessKeys(TERMS);
