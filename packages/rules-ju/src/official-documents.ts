// The official Jura documents Taxpresso cites (SPEC.md 7b), with the URL of each as listed in
// docs/sources/ju/manifest.json. Data only: the extension never opens these links itself (C2); the
// user’s browser does, when they click one. A test keeps every entry equal to the manifest
// (test/sources.test.ts).
import type { OfficialDocument } from '@taxpresso/rules-ch';

export type { OfficialDocument } from '@taxpresso/rules-ch';

export const JU_OFFICIAL_DOCUMENTS: Readonly<Record<string, OfficialDocument>> = {
  'ju-2025-guide-general': {
    title: 'Guide général 2025',
    url: 'https://www.jura.ch/Htdocs/Files/v/81cc78891c5f1637d43c7c3fa46061ce931b57ab3a48c0e43a09d8c662c2395d.pdf',
    pdf: true,
  },
  'ju-2025-guide-independants': {
    title: 'Guide complémentaire pour indépendants et agriculteurs - Edition 2025-2026',
    url: 'https://www.jura.ch/fr/Autorites/Administration/DFI/CTR/Formulaires/Formulaires-personnes-physiques/Annee-fiscale-2025/Annee-fiscale-2025.html',
    pdf: false,
  },
  'ju-2025-form-di': {
    title: '2025 Déclaration des personnes physiques',
    url: 'https://www.jura.ch/Htdocs/Files/v/b8eb5154874812aefd2c62a333ad8c9dbeed0dbd5409e61cf224720ff5fc22ef.pdf',
    pdf: true,
  },
  'ju-2025-formulaires-annexes': {
    title: 'Année fiscale 2025 (formulaires personnes physiques)',
    url: 'https://www.jura.ch/fr/Autorites/Administration/DFI/CTR/Formulaires/Formulaires-personnes-physiques/Annee-fiscale-2025/Annee-fiscale-2025.html',
    pdf: false,
  },
  'ju-2025-form-prolongation': {
    title: 'Demande de prolongation de délai, DI 2025',
    url: 'https://www.jura.ch/Htdocs/Files/v/8302cd67c048a1eed78ecf8681035f7bfd23736f0d53d493315adc5349e37be9.pdf',
    pdf: true,
  },
  'ju-2025-tariff': {
    title: 'Tarifs 2025',
    url: 'https://www.jura.ch/Htdocs/Files/v/e6fe53576403ce15f90889bc56bb5a2b3d3dad0293e7e8efed628b2fa8c93d1f.pdf',
    pdf: true,
  },
  'ju-2026-tariff': {
    title: 'Tarifs 2026',
    url: 'https://www.jura.ch/Htdocs/Files/v/d9d8907ed4713bdad1db05fe7f5500e9ef8413ca7de3fae335e3ecad1a72d247.pdf',
    pdf: true,
  },
  'ju-2025-communal-rates': {
    title: "QUOTITES D'IMPOT DES COMMUNES ET TAUX IMPOTS 2025",
    url: 'https://www.jura.ch/Htdocs/Files/v/b4857e03e3089589e6b260324a123de49d2188c8f7f67b920139aab558cd60f1.pdf',
    pdf: true,
  },
  'ju-2026-communal-rates': {
    title: "QUOTITES D'IMPOT DES COMMUNES ET TAUX IMPOTS 2026",
    url: 'https://www.jura.ch/Htdocs/Files/v/df8873b29ac94b19ca37ba3cd2342e441d1d36d69901ca072f0552c0edab3822.pdf',
    pdf: true,
  },
  'ju-2025-deductions-arrete': {
    title: 'Compensation du renchérissement, année fiscale 2025 (RSJU 641.111.23)',
    url: 'https://www.jura.ch/fr/Autorites/Administration/DFI/CTR/Personnes-physiques/Personnes-physiques.html',
    pdf: false,
  },
  'ju-2026-deductions-arrete': {
    title: 'Compensation du renchérissement, année fiscale 2026 (RSJU 641.111.24)',
    url: 'https://www.jura.ch/fr/Autorites/Administration/DFI/CTR/Personnes-physiques/Personnes-physiques.html',
    pdf: false,
  },
  'ju-2025-source-tax-tou-form': {
    title: 'Demande de taxation ordinaire ultérieure 2025 (TOU)',
    url: 'https://www.jura.ch/Htdocs/Files/v/f2704f0a9ef813d691e3e0e3ab185ab082bd77e84336c4202db3ab741ea4dff9.pdf',
    pdf: true,
  },
  'ju-2026-source-tax-bareme-a0-h1-h8': {
    title: 'Barèmes A0/H1-H8 (édition 2026)',
    url: 'https://www.jura.ch/Htdocs/Files/v/cf585fb4d187e35f4ff03e76e14404a3ea845b04295d721e93992098ab648f80.pdf',
    pdf: true,
  },
  'ju-na-source-tax-overview': {
    title: 'Impôt à la source',
    url: 'https://www.jura.ch/DFI/CTR/Impots-speciaux/Impot-a-la-source.html',
    pdf: false,
  },
  'ju-2025-efiling-juratax-online': {
    title: 'JuraTax en ligne (JuraTax Online 2025)',
    url: 'https://www.jura.ch/fr/Autorites/Administration/DFI/CTR/JuraTax/JuraTax.html',
    pdf: false,
  },
  'ju-2025-efiling-juratax-logiciel': {
    title: 'JuraTax Logiciel 2025',
    url: 'https://guichet.jura.ch/fr/Juratax/Juratax-Logiciel.html',
    pdf: false,
  },
  'ju-na-fiduciary-guichet': {
    title: 'Guichet virtuel pour les fiduciaires',
    url: 'https://www.jura.ch/fr/Autorites/Administration/DFI/CTR/Guichet-virtuel-pour-les-fiduciaires/Guichet-virtuel-pour-les-fiduciaires.html',
    pdf: false,
  },
  'ju-na-law-li-641-11': {
    title: "Loi d'impôt (LI)",
    url: 'https://rsju.jura.ch/extranet/groups/public/documents/rsju_page/6loi_641.11.hcsp',
    pdf: false,
  },
  'ju-2026-law-li': {
    title: "Loi d'impôt (LI), RSJU 641.11, version in force on 1 January 2026",
    url: 'https://www.lexfind.ch/tolv/258218/fr',
    pdf: true,
  },
  'ju-2025-arrete-indexation': {
    title:
      'Arrêté portant adaptation des déductions et des taux unitaires, année fiscale 2025 (RSJU 641.111.23)',
    url: 'https://www.lexfind.ch/tolv/251683/fr',
    pdf: true,
  },
  'ju-2026-arrete-indexation': {
    title:
      'Arrêté portant adaptation des déductions et des taux unitaires, année fiscale 2026 (RSJU 641.111.24)',
    url: 'https://www.lexfind.ch/tolv/259611/fr',
    pdf: true,
  },
  'ju-2025-service-contributions-page': {
    title: 'Service des contributions',
    url: 'https://www.jura.ch/fr/Autorites/Administration/DFI/CTR/Service-des-contributions-CTR.html',
    pdf: false,
  },
  'ju-2026-calendrier-fiscal': {
    title: 'Calendrier fiscal des personnes physiques',
    url: 'https://www.jura.ch/fr/Autorites/Administration/DFI/CTR/Personnes-physiques/Calendrier-fiscal/Calendrier-fiscal.html',
    pdf: false,
  },
  'ju-2026-source-tariff-ascii': {
    title:
      "Barèmes de l'impôt à la source 2026 du canton du Jura, fichier pour programmes de salaires (tar26ju)",
    url: 'https://www.estv2.admin.ch/qst/2026/loehne/tar26ju.zip',
    pdf: false,
  },
  'ju-na-personnes-physiques': {
    title: 'Personnes physiques',
    url: 'https://www.jura.ch/fr/Autorites/Administration/DFI/CTR/Personnes-physiques/Personnes-physiques.html',
    pdf: false,
  },
  'ju-na-ordonnance-frais-professionnels': {
    title:
      "Ordonnance relative à l'évaluation des frais professionnels liés à une activité lucrative dépendante, RSJU 641.312.56",
    url: 'https://www.lexfind.ch/tolv/213211/fr',
    pdf: true,
  },
  'ju-na-ordonnance-entretien-immeubles': {
    title: "Ordonnance relative à la déduction des frais d'entretien d'immeubles, RSJU 641.312.51",
    url: 'https://www.lexfind.ch/tolv/234664/fr',
    pdf: true,
  },
  'ju-na-ordonnance-impot-source': {
    title: "Ordonnance sur l'imposition à la source, RSJU 641.711",
    url: 'https://www.lexfind.ch/tolv/193822/fr',
    pdf: true,
  },
  'ju-na-ordonnance-calcul-dans-le-temps': {
    title:
      "Ordonnance concernant le calcul dans le temps de l'impôt dû par les personnes physiques, RSJU 641.311.1",
    url: 'https://www.lexfind.ch/tolv/46146/fr',
    pdf: true,
  },
  'ju-na-decret-taxation': {
    title:
      "Décret concernant la taxation en matière d'impôts directs de l'Etat et des communes, RSJU 641.511",
    url: 'https://www.lexfind.ch/tolv/45964/fr',
    pdf: true,
  },
  'ju-na-ordonnance-prevoyance': {
    title:
      'Ordonnance relative au traitement fiscal de la prévoyance professionnelle, RSJU 641.262',
    url: 'https://www.lexfind.ch/tolv/206399/fr',
    pdf: true,
  },
};
