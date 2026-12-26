// The official terms of the Neuchâtel return that the generic texts need (packages/rules-ch,
// terms.ts): what was given for each line with a limit, by the rule that set it
// (LimitApplied.rule), the names of the taxes, the tax office and asking for more time, the plans'
// words, and the official documents each rule links to. Terms as the 2025 guide prints them
// (ne-2025-guide-instructions-generales-pp); more time to file is asked for before the due date, on
// the Guichet unique, on www.ne.ch/impots or with the form (p. 11). The extension builds the final
// check's words from them, with the canton's name and software from its registry.
import type { CantonTerms } from '@taxpresso/rules-ch';
import { NE_OFFICIAL_DOCUMENTS } from './official-documents.js';
import { anyRubric } from './rubrics.js';

export const NE_TERMS: CantonTerms = {
  label: (code) => anyRubric(code)?.label,
  given: {
    commute: 'Frais de déplacements professionnels',
    meals: 'Repas pris hors du domicile',
    'professional.flat': 'Autres frais professionnels',
    'professional.other': 'Autres frais professionnels',
    pillar3a: 'Prévoyance individuelle liée (3ème pilier A)',
    training: 'Frais de formation et de perfectionnement',
    debt_interest: 'Intérêts passifs',
    insurance: 'Primes d’assurances et intérêts des capitaux d’épargne',
    two_earner: 'Déduction sur l’un des revenus du travail des conjoints',
    party: 'Versements aux partis politiques',
    childcare: 'Frais de garde',
    medical: 'Frais médicaux',
    donations: 'Versements bénévoles (dons)',
    home_upkeep: 'frais d’entretien d’immeubles',
  },
  taxes: {
    icc: 'impôt direct cantonal et communal',
    ifd: 'impôt fédéral direct',
    both: 'impôt direct cantonal et communal et impôt fédéral direct',
  },
  salaryCertificate: 'certificat de salaire',
  taxOffice: 'Service des contributions',
  moreTime: 'prolongation de délai',
  // Before the due date printed on the return: Guichet unique, www.ne.ch/impots or the form.
  moreTimeSource: 'ne-2025-guide-instructions-generales-pp p. 11',
  securitiesList: 'titres et autres placements privés (annexe 1)',
  priceList: 'liste des cours',
  pillar3a: 'prévoyance individuelle liée (3ème pilier A)',
  pensionBuyIn: 'rachat d’années d’assurance (2ème pilier)',
  pillar3aCatchUp: 'rachat dans le pilier 3a',
  sourceTax: 'impôt à la source',
  sourceTaxAssessment: 'TOU (taxation ordinaire ultérieure)',
  /** The official Neuchâtel documents, for the links of each rule cited. */
  documents: NE_OFFICIAL_DOCUMENTS,
};
