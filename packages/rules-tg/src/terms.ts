// The official terms of Thurgau that the generic texts need (packages/rules-ch, terms.ts): what was
// given for each line with a limit, by the rule that set it (LimitApplied.rule), the names of the two
// taxes, the tax office and asking for more time, the plans' words, and the official documents each
// rule links to. Terms of the tax law and of the tax office's practice (Thurgauer Steuerpraxis): the
// 2026 guide and forms couldn't be fetched (docs/sources/tg/NOTES.md, Gaps). The extension builds the
// final check's words from them, with the canton's name and software from its registry.
import type { CantonTerms } from '@taxpresso/rules-ch';
import { TG_OFFICIAL_DOCUMENTS } from './official-documents.js';
import { federalRubric, wealthRubric } from './rubrics.js';

export const TG_TERMS: CantonTerms = {
  label: (code) => federalRubric(code)?.label ?? wealthRubric(code)?.label,
  given: {
    commute: 'Fahrkosten zwischen Wohn- und Arbeitsstätte',
    meals: 'Mehrkosten für Verpflegung',
    'professional.flat': 'Übrige Berufskosten, Pauschale',
    'professional.other': 'Effektive übrige Berufskosten',
    pillar3a: 'Säule 3a',
    training: 'Kosten der berufsorientierten Aus- und Weiterbildung',
    debt_interest: 'Private Schuldzinsen',
    insurance: 'Versicherungsprämien und Zinsen von Sparkapitalien',
    party: 'Zuwendungen an politische Parteien',
    childcare: 'Kosten für die Drittbetreuung von Kindern',
    medical: 'Krankheits- und Unfallkosten',
    donations: 'Freiwillige Zuwendungen',
    home_upkeep: 'Liegenschaftsunterhalt',
  },
  taxes: {
    icc: 'Staats- und Gemeindesteuern',
    ifd: 'direkte Bundessteuer',
    both: 'Staats- und Gemeindesteuern und direkte Bundessteuer',
  },
  salaryCertificate: 'Lohnausweis',
  // The return goes to the commune's tax office, which also grants more time (StP 155 Nr. 1 and 2).
  taxOffice: 'Gemeindesteueramt',
  moreTime: 'Fristerstreckung',
  moreTimeSource: 'tg-na-stp-155-2-fristerstreckung (1.)',
  // StG § 156 Abs. 1 Ziff. 3: "Verzeichnisse über sämtliche Wertschriften, Forderungen und Schulden".
  securitiesList: 'Wertschriftenverzeichnis',
  priceList: 'Kursliste',
  pillar3a: 'Säule 3a',
  pensionBuyIn: 'Einkauf in die berufliche Vorsorge (2. Säule)',
  pillar3aCatchUp: 'Einkauf in die Säule 3a',
  sourceTax: 'Quellensteuer',
  sourceTaxAssessment: 'NOV (nachträgliche ordentliche Veranlagung)',
  /** The official Thurgau documents, for the links of each rule cited. */
  documents: TG_OFFICIAL_DOCUMENTS,
};
