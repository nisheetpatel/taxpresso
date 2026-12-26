// The official terms of the Jura return that the generic texts need (packages/rules-ch, terms.ts):
// what was given for each line with a limit, by the rule that set it (LimitApplied.rule), the names
// of the taxes, the tax office and asking for more time, the plans' words, and the official
// documents each rule links to. Terms as the 2025 guide prints the codes of the return
// (ju-2025-guide-general) and the extension of the deadline as its form does
// (ju-2025-form-prolongation). The extension builds the final check's words from them, with the
// canton's name and software from its registry.
import type { CantonTerms } from '@taxpresso/rules-ch';
import { JU_OFFICIAL_DOCUMENTS } from './official-documents.js';
import { anyRubric } from './rubrics.js';

export const JU_TERMS: CantonTerms = {
  label: (code) => anyRubric(code)?.label,
  given: {
    commute: 'Frais de déplacement',
    meals: 'Repas pris hors du domicile',
    'professional.flat': 'Dépenses professionnelles',
    'professional.other': 'Dépenses professionnelles générales',
    pillar3a: 'Prévoyance individuelle liée (pilier 3a)',
    training: 'Frais de formation et de perfectionnement professionnels',
    debt_interest: 'Intérêts passifs privés',
    insurance: 'Assurances et intérêts de l’épargne',
    party: 'Versements aux partis politiques',
    childcare: 'Frais de garde des enfants',
    medical: 'Frais médicaux',
    donations: 'Dons',
    pensioner: 'Déduction pour rentiers AVS/AI',
    home_upkeep: 'frais d’entretien d’immeubles',
  },
  taxes: {
    icc: 'impôts d’Etat et communal',
    ifd: 'impôt fédéral direct',
    both: 'impôts d’Etat et communal et impôt fédéral direct',
  },
  salaryCertificate: 'certificat de salaire',
  taxOffice: 'Service des contributions',
  moreTime: 'prolongation de délai',
  // More time to file: online or on the form, for a fee.
  moreTimeSource: 'ju-2025-form-prolongation p. 1',
  securitiesList: 'état des titres (formule 5A)',
  priceList: 'liste des cours',
  pillar3a: 'prévoyance individuelle liée (pilier 3a)',
  pensionBuyIn: 'rachat de cotisations (2e pilier)',
  pillar3aCatchUp: 'rachat dans le pilier 3a',
  sourceTax: 'impôt à la source',
  sourceTaxAssessment: 'TOU (taxation ordinaire ultérieure)',
  /** The official Jura documents, for the links of each rule cited. */
  documents: JU_OFFICIAL_DOCUMENTS,
};
