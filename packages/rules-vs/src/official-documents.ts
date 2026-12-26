// The official Valais documents Taxpresso cites (SPEC.md 7b), with the URL of each as listed in
// docs/sources/vs/manifest.json. Data only: the extension never opens these links itself (C2); the
// user’s browser does, when they click one. A test keeps every entry equal to the manifest
// (test/sources.test.ts).
import type { OfficialDocument } from '@taxpresso/rules-ch';

export type { OfficialDocument } from '@taxpresso/rules-ch';

export const VS_OFFICIAL_DOCUMENTS: Readonly<Record<string, OfficialDocument>> = {
  'vs-2025-efiling-vstax': {
    title: "VSTax - Remplir la déclaration d'impôts facilement",
    url: 'https://www.vs.ch/fr/web/ext-cant-gouv-scc-vstax',
    pdf: false,
  },
  'vs-2025-form-personnes-physiques': {
    title: 'DÉCLARATION 2025 Personnes physiques (impôts cantonal, communal, impôt fédéral direct)',
    url: 'https://www.vs.ch/documents/d/scc/declaration_2025_fr',
    pdf: true,
  },
  'vs-2025-guide-declaration': {
    title: "Guide de la déclaration d'impôts 2025",
    url: 'https://www.vs.ch/documents/d/scc/guide-2025_f_final',
    pdf: true,
  },
  'vs-2025-guide-simplifie': {
    title: "Guide « simplifié » de la déclaration d'impôts 2025",
    url: 'https://www.vs.ch/documents/d/scc/guide_simplifie_2025_f',
    pdf: true,
  },
  'vs-2025-tariff-canton-communes-page': {
    title: 'Barèmes canton communes',
    url: 'https://www.vs.ch/fr/web/scc/baremes-canton-communes',
    pdf: false,
  },
  'vs-2026-afc-feuille-cantonale': {
    title: 'Feuille cantonale Valais, impôt sur le revenu et la fortune des personnes physiques',
    url: 'https://www.estv2.admin.ch/stp/kb/vs-fr.pdf',
    pdf: true,
  },
  'vs-2026-afc-prestations-capital': {
    title:
      'Imposition des prestations en capital de la prévoyance professionnelle (2e pilier) et du pilier 3a, période fiscale 2026',
    url: 'https://www.estv2.admin.ch/stp/sm/kapitalleistungen-saeulen-de-fr.pdf',
    pdf: true,
  },
  'vs-2026-afc-valeur-locative': {
    title: 'Imposition de la valeur locative, période fiscale 2026',
    url: 'https://www.estv2.admin.ch/stp/sm/eigenmietwert-de-fr.pdf',
    pdf: true,
  },
  'vs-2026-deductions-forfaitaires': {
    title: 'Déductions forfaitaires 2026 (période fiscale 2026)',
    url: 'https://www.vs.ch/documents/d/scc/deductions-forfaitaires-2026',
    pdf: true,
  },
  'vs-2026-law-loi-fiscale': {
    title: 'Loi fiscale du 10 mars 1976 (LF), RS 642.1, état au 1er janvier 2026, avec ses annexes',
    url: 'https://lex.vs.ch/api/fr/versions/3446/pdf_file_with_annexes',
    pdf: true,
  },
  'vs-2026-law-steuergesetz-de': {
    title: 'Steuergesetz vom 10. März 1976 (StG), SGS 642.1, Stand 1. Januar 2026',
    url: 'https://www.lexfind.ch/tolv/257554/de',
    pdf: true,
  },
  'vs-2026-source-tariff-ascii': {
    title:
      "Barèmes de l'impôt à la source 2026 du canton du Valais, fichier pour programmes de salaires (tar26vs)",
    url: 'https://www.estv2.admin.ch/qst/2026/loehne/tar26vs.zip',
    pdf: false,
  },
  'vs-2026-source-tax-baremes-page': {
    title: 'Barèmes source',
    url: 'https://www.vs.ch/web/scc/baremes-source',
    pdf: false,
  },
  'vs-2026-tariff-canton-communes-page': {
    title: 'Barèmes canton communes',
    url: 'https://www.vs.ch/fr/web/scc/baremes-canton-communes',
    pdf: false,
  },
  'vs-na-communal-rates-page': {
    title: 'Barèmes canton communes (coefficients et indexations des communes)',
    url: 'https://www.vs.ch/fr/web/scc/baremes-canton-communes',
    pdf: false,
  },
  'vs-na-efiling-faq': {
    title: 'FAQ - Généralités (VSTax)',
    url: 'https://www.vs.ch/fr/web/ext-cant-gouv-scc-vstax/faq',
    pdf: false,
  },
  'vs-na-law-emoluments': {
    title: 'Arrêté fixant les émoluments du Service cantonal des contributions, RS 642.104',
    url: 'https://www.lexfind.ch/tolv/244418/fr',
    pdf: true,
  },
  'vs-na-law-lf-amendment-2024': {
    title: 'Loi fiscale (LF), modification du 12.09.2024 (Réf.-2024-014)',
    url: 'https://lex.vs.ch/frontend/materials/1124?locale=fr',
    pdf: false,
  },
  'vs-na-law-lree': {
    title:
      "Loi sur les rapports entre les Eglises et l'Etat dans le canton du Valais (LREE), RS 180.1",
    url: 'https://lex.vs.ch/api/fr/versions/1674/pdf_file',
    pdf: true,
  },
  'vs-na-law-ordonnance-confiscatoire': {
    title:
      "Ordonnance concernant la fixation du caractère confiscatoire de l'impôt sur la fortune, RS 642.300",
    url: 'https://lex.vs.ch/api/fr/versions/1925/pdf_file',
    pdf: true,
  },
  'vs-na-law-ralf': {
    title: "Règlement d'application de la loi fiscale (RALF), RS 642.100",
    url: 'https://lex.vs.ch/api/fr/versions/2742/pdf_file',
    pdf: true,
  },
  'vs-na-tou-request': {
    title: 'Demander une taxation ordinaire ultérieure (TOU)',
    url: 'https://www.vs.ch/web/scc/tou-2024',
    pdf: false,
  },
};

/**
 * With the one document of another canton that Valais's rules cite: Ticino's circular, which prints
 * the federal table of annuities (packages/rules-ch, capital/annuities.ts).
 */
export const VS_CITED_DOCUMENTS: Readonly<Record<string, OfficialDocument>> = {
  ...VS_OFFICIAL_DOCUMENTS,
  'ti-na-circolare-3-2009-prestazioni-capitale': {
    title: "Circolare n. 3/2009, Modalità d'imposizione delle liquidazioni in capitale",
    url: 'https://www4.ti.ch/fileadmin/DFE/DC/DOC-CIRC/circ_2009_03.pdf',
    pdf: true,
  },
};
