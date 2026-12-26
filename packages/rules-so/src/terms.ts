// The official terms of the Solothurn return that the generic texts need (packages/rules-ch, terms.ts):
// what was given for each line with a limit, by the rule that set it (LimitApplied.rule), the names
// of the two taxes, the tax office and asking for more time, the plans' words, and the official
// documents each rule links to. The return's form and its guide could not be had: the terms are the
// law's and its ordinances' (docs/sources/so/NOTES.md). The extension builds the final check's words
// from them, with the canton's name and software from its registry.
import type { CantonTerms } from '@taxpresso/rules-ch';
import { SO_OFFICIAL_DOCUMENTS } from './official-documents.js';
import { rubric } from './rubrics.js';

export const SO_TERMS: CantonTerms = {
  label: (code) => rubric(code)?.label,
  given: {
    commute: 'Fahrkosten zwischen Wohn- und Arbeitsstätte',
    meals: 'Mehrkosten für auswärtige Verpflegung',
    'professional.other': 'Übrige Berufskosten',
    pillar3a: 'Beiträge an die gebundene Selbstvorsorge (Säule 3a)',
    training: 'Kosten der berufsorientierten Aus- und Weiterbildung',
    debt_interest: 'Private Schuldzinsen',
    insurance: 'Versicherungsprämien und Zinsen von Sparkapitalien',
    party: 'Mitgliederbeiträge und Zuwendungen an politische Parteien',
    childcare: 'Kosten für die Drittbetreuung von Kindern',
    medical: 'Krankheits- und Unfallkosten',
    donations: 'Freiwillige Leistungen an gemeinnützige Institutionen',
    home_upkeep: 'Unterhaltskosten der Liegenschaft',
  },
  taxes: {
    icc: 'Staats- und Gemeindesteuern',
    ifd: 'direkte Bundessteuer',
    both: 'Staats- und Gemeindesteuern und direkte Bundessteuer',
  },
  salaryCertificate: 'Lohnausweis',
  taxOffice: 'Kantonales Steueramt',
  moreTime: 'Fristerstreckung',
  moreTimeSource: 'so-2026-law-vollzugsverordnung § 52 (p. 14)',
  securitiesList: 'Verzeichnis der Wertschriften und Forderungen',
  priceList: 'Kursliste',
  pillar3a: 'Säule 3a',
  pensionBuyIn: 'Einkauf in die berufliche Vorsorge',
  pillar3aCatchUp: 'Einkauf in die Säule 3a',
  sourceTax: 'Quellensteuer',
  sourceTaxAssessment: 'NOV (nachträgliche ordentliche Veranlagung)',
  /** The official Solothurn documents, for the links of each rule cited. */
  documents: SO_OFFICIAL_DOCUMENTS,
};
