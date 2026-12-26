// The official terms of the Valais return that the generic texts need (packages/rules-ch, terms.ts):
// what was given for each line with a limit, by the rule that set it (LimitApplied.rule), the names
// of the taxes, the tax office and asking for more time, the plans' words, and the official documents
// each rule links to. Terms as the 2025 form and guide print them (vs-2025-form-personnes-physiques,
// vs-2025-guide-declaration). The extension builds the final check's words from them, with the
// canton's name and software from its registry.
import type { CantonTerms } from '@taxpresso/rules-ch';
import { VS_OFFICIAL_DOCUMENTS } from './official-documents.js';
import { rubric, wealthRubric } from './rubrics.js';

export const VS_TERMS: CantonTerms = {
  label: (code) => (rubric(code) ?? wealthRubric(code))?.label,
  given: {
    commute: 'Frais de déplacement jusqu’au lieu de travail',
    meals: 'Repas pris hors du domicile',
    'professional.flat': 'Autres dépenses professionnelles',
    'professional.other': 'Autres dépenses professionnelles',
    pillar3a: 'Prévoyance individuelle liée (pilier 3a)',
    training: 'Frais de formation et de perfectionnement',
    debt_interest: 'Intérêts des dettes privées',
    insurance: 'Primes d’assurance vie, maladie et accidents',
    party: 'Dons en faveur d’un parti politique',
    childcare: 'Frais de garde des enfants jusqu’à 14 ans par des tiers',
    medical: 'Frais de maladie et de guérison',
    donations: 'Prestations bénévoles versées à des personnes morales',
    home_upkeep: 'frais d’entretien d’immeubles',
  },
  taxes: {
    icc: 'impôts cantonal et communal',
    ifd: 'impôt fédéral direct',
    both: 'impôts cantonal et communal et impôt fédéral direct',
  },
  salaryCertificate: 'certificat de salaire',
  taxOffice: 'Service cantonal des contributions, SCC',
  moreTime: 'prolongation de délai',
  // More time to file: the fee paid with the slip that comes with the return.
  moreTimeSource: 'vs-2025-guide-declaration p. 8',
  securitiesList: 'état des titres (annexe 3)',
  priceList: 'liste des cours',
  pillar3a: 'prévoyance individuelle liée (pilier 3a)',
  pensionBuyIn: 'rachat des années d’assurance (2e pilier)',
  pillar3aCatchUp: 'rachat dans le pilier 3a',
  sourceTax: 'impôt à la source',
  sourceTaxAssessment: 'TOU (taxation ordinaire ultérieure)',
  /** The official documents of Valais, for the links of each rule cited. */
  documents: VS_OFFICIAL_DOCUMENTS,
};
