// The official Neuchâtel documents Taxpresso cites (SPEC.md 7b), with the URL of each as listed in
// docs/sources/ne/manifest.json. Data only: the extension never opens these links itself (C2); the
// user’s browser does, when they click one. A test keeps every entry equal to the manifest
// (test/sources.test.ts).
import type { OfficialDocument } from '@taxpresso/rules-ch';

export type { OfficialDocument } from '@taxpresso/rules-ch';

export const NE_OFFICIAL_DOCUMENTS: Readonly<Record<string, OfficialDocument>> = {
  'ne-2025-coefficients-decree-fo50': {
    title:
      "Décret modifiant le décret fixant les coefficients de l'impôt cantonal direct et de l'impôt communal direct dus par les personnes physiques",
    url: 'https://www.ne.ch/legislation-jurisprudence/pubfo/ld/Documents/2025/5__D__D_Coefficients_Impots.pdf',
    pdf: true,
  },
  'ne-2025-guide-instructions-generales-pp': {
    title: "Instructions générales pour remplir la déclaration d'impôt des personnes physiques",
    url: 'https://www.ne.ch/sites/default/files/2025-10/SCCO_I754_InstructionsGenerales_PP.pdf',
    pdf: true,
  },
  'ne-2025-tariff-fortune-pp': {
    title:
      'Barème de référence détaillé sur la fortune - Périodes fiscales 2021 et suivantes (splitting à 52%)',
    url: 'https://www.ne.ch/sites/default/files/2025-07/SCCO_bareme_fortune_PP_des2021.pdf',
    pdf: true,
  },
  'ne-2025-tariff-revenu-pp': {
    title:
      'Barème de référence détaillé sur le revenu - Périodes fiscales 2024 à 2026 (splitting à 52%)',
    url: 'https://www.ne.ch/sites/default/files/2025-07/SCCO_bareme_revenu_PP_2024.pdf',
    pdf: true,
  },
  'ne-2026-deductions-is-overview': {
    title:
      "Aperçu des bases de calcul pour les barèmes cantonaux de l'impôt à la source année fiscale 2026",
    url: 'https://www.ne.ch/sites/default/files/2026-01/SCCO_Deductions_incluses_IS_2026.pdf',
    pdf: true,
  },
  'ne-2026-guide-depart-deces-pp': {
    title: "Instructions générales personnes physiques - Départ à l'étranger ou décès",
    url: 'https://www.ne.ch/sites/default/files/2025-10/SCCO_I759_InstructionsGeneralesIntermediaires_PP.pdf',
    pdf: true,
  },
  'ne-2026-source-tariff-ascii': {
    title:
      "Barèmes de l'impôt à la source 2026 du canton de Neuchâtel, fichier pour programmes de salaires (tar26ne)",
    url: 'https://www.estv2.admin.ch/qst/2026/loehne/tar26ne.zip',
    pdf: false,
  },
  'ne-2026-tariff-afc-feuille-cantonale': {
    title: 'Feuille cantonale Neuchâtel, état en février 2026',
    url: 'https://www.estv2.admin.ch/stp/kb/ne-fr.pdf',
    pdf: true,
  },
  'ne-2026-tariff-afc-taux-coefficients': {
    title: "Taux et coefficients d'impôts, état de la législation au 1er janvier 2026",
    url: 'https://www.estv2.admin.ch/stp/ds/e-steuersatz-steuerfuss-fr.pdf',
    pdf: true,
  },
  'ne-na-coefficients-decree-rsn-631-00': {
    title:
      "Décret fixant les coefficients de l'impôt cantonal direct et de l'impôt communal direct dus par les personnes physiques",
    url: 'https://rsn.ne.ch/DATA/program/books/rsne/pdf/631.00.pdf',
    pdf: true,
  },
  'ne-na-efiling-clictax-page': {
    title: 'Clic & Tax',
    url: 'https://www.ne.ch/themes/impots/clic-tax',
    pdf: false,
  },
  'ne-na-efiling-guide-gu-clictax': {
    title: "Retourner la déclaration d'impôt par internet ?",
    url: 'https://www.ne.ch/sites/default/files/2025-09/SCCO_Guide_transmissionDI_GU_CT.pdf',
    pdf: true,
  },
  'ne-na-law-lcdir': {
    title: 'Loi sur les contributions directes (LCdir)',
    url: 'https://rsn.ne.ch/DATA/program/books/rsne/pdf/6310.pdf',
    pdf: true,
  },
  'ne-na-law-perception': {
    title:
      "Règlement concernant la perception de l'impôt cantonal direct, de l'impôt communal direct et de leurs contributions annexes (RSN 631.03)",
    url: 'https://www.lexfind.ch/tolv/254393/fr',
    pdf: true,
  },
  'ne-na-law-reglement-is': {
    title: "Règlement concernant l'imposition à la source (RSN 631.31)",
    url: 'https://www.lexfind.ch/tolv/262848/fr',
    pdf: true,
  },
  'ne-na-law-relcdir': {
    title:
      "Règlement général d'application de la loi sur les contributions directes (RELCdir, RSN 631.01)",
    url: 'https://www.lexfind.ch/tolv/254368/fr',
    pdf: true,
  },
  'ne-na-other-documents-liens-utiles': {
    title: 'Documents, attestations et liens utiles - impôt des personnes physiques',
    url: 'https://www.ne.ch/themes/impots/documents-et-liens-utiles',
    pdf: false,
  },
  'ne-na-other-personal-tax-page': {
    title: 'Impôt des personnes physiques',
    url: 'https://www.ne.ch/themes/impots/impot-des-personnes-physiques',
    pdf: false,
  },
  'ne-na-other-scco-page': {
    title: 'Service des contributions',
    url: 'https://www.ne.ch/autorites/dffi/scco',
    pdf: false,
  },
  'ne-na-source-is-overview-page': {
    title: 'Impôt à la source et frontaliers',
    url: 'https://www.ne.ch/themes/impots/impot-la-source-et-frontaliers',
    pdf: false,
  },
  'ne-na-source-tou-form': {
    title: 'Demande de taxation ordinaire ultérieure (TOU)',
    url: 'https://www.ne.ch/sites/default/files/2025-09/SCCO_DemandeTOU_IS.pdf',
    pdf: true,
  },
  'ne-na-source-tou-page': {
    title: 'Taxation ordinaire ultérieure (TOU)',
    url: 'https://www.ne.ch/themes/impots/impot-la-source-et-frontaliers/taxation-ordinaire-ulterieure-tou',
    pdf: false,
  },
  'ne-na-tariff-coefficients-baremes-page': {
    title: 'Coefficients et barèmes',
    url: 'https://www.ne.ch/themes/impots/coefficients-et-baremes',
    pdf: false,
  },
};
