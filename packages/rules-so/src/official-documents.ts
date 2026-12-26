// The official Solothurn documents Taxpresso cites (SPEC.md 7b), with the URL of each as listed in
// docs/sources/so/manifest.json. Data only: the extension never opens these links itself (C2); the
// user's browser does, when they click one. A test keeps every entry equal to the manifest
// (test/sources.test.ts).
import type { OfficialDocument } from '@taxpresso/rules-ch';

export type { OfficialDocument } from '@taxpresso/rules-ch';

export const SO_OFFICIAL_DOCUMENTS: Readonly<Record<string, OfficialDocument>> = {
  'so-2026-law-steuergesetz': {
    title: 'Gesetz über die Staats- und Gemeindesteuern (StG), BGS 614.11, Stand 1. Januar 2025',
    url: 'https://bgs.so.ch/api/de/versions/5504/pdf_file',
    pdf: true,
  },
  'so-2026-law-vollzugsverordnung': {
    title:
      'Vollzugsverordnung zum Gesetz über die Staats- und Gemeindesteuern (VVStG), BGS 614.12, Stand 1. April 2026',
    url: 'https://bgs.so.ch/api/de/versions/5632/pdf_file_with_annexes',
    pdf: true,
  },
  'so-2026-tariff-steuerverordnung-20': {
    title:
      'Steuerverordnung Nr. 20: Anpassung von Tarifstufen, allgemeinen Abzügen und Sozialabzügen an die Teuerung, BGS 614.159.20, Stand 1. Januar 2026',
    url: 'https://bgs.so.ch/api/de/versions/5578/pdf_file_with_annexes',
    pdf: true,
  },
  'so-2026-law-steuerverordnung-13-berufskosten': {
    title: 'Steuerverordnung Nr. 13: Abzüge für Berufskosten, BGS 614.159.13, Stand 1. Januar 2026',
    url: 'https://bgs.so.ch/api/de/versions/5577/pdf_file_with_annexes',
    pdf: true,
  },
  'so-2026-law-steuerverordnung-15-mietwert': {
    title:
      'Steuerverordnung Nr. 15: Bemessung des Mietwertes der eigenen Wohnung, BGS 614.159.15, Stand 1. April 2026',
    url: 'https://bgs.so.ch/api/de/versions/5639/pdf_file_with_annexes',
    pdf: true,
  },
  'so-na-law-steuerverordnung-16-liegenschaftskosten': {
    title:
      'Steuerverordnung Nr. 16: Unterhalts-, Betriebs- und Verwaltungskosten von Liegenschaften im Privatvermögen, BGS 614.159.16, Stand 1. Januar 2020',
    url: 'https://bgs.so.ch/api/de/versions/4884/pdf_file_with_annexes',
    pdf: true,
  },
  'so-na-law-steuerverordnung-3-quellensteuer': {
    title:
      'Steuerverordnung Nr. 3: Erhebung der Quellensteuer, BGS 614.159.03, Stand 1. Januar 2025',
    url: 'https://bgs.so.ch/api/de/versions/5537/pdf_file_with_annexes',
    pdf: true,
  },
  'so-na-law-steuerverordnung-10-bezug': {
    title:
      'Steuerverordnung Nr. 10 über Bezug, Fälligkeit und Verzinsung der Haupt- und Nebensteuern, BGS 614.159.10, Stand 1. Januar 2024',
    url: 'https://bgs.so.ch/api/de/versions/5385/pdf_file_with_annexes',
    pdf: true,
  },
  'so-na-law-steuerverordnung-12-berufliche-vorsorge': {
    title: 'Steuerverordnung Nr. 12: Berufliche Vorsorge, BGS 614.159.12, Stand 1. Januar 2001',
    url: 'https://bgs.so.ch/api/de/versions/3414/pdf_file_with_annexes',
    pdf: true,
  },
  'so-na-law-steuerverordnung-14-naturalbezuege': {
    title:
      'Steuerverordnung Nr. 14: Bewertung der Naturalbezüge bei unselbständiger Erwerbstätigkeit, BGS 614.159.14, Stand 1. Januar 2007',
    url: 'https://bgs.so.ch/api/de/versions/481/pdf_file_with_annexes',
    pdf: true,
  },
  'so-na-efiling-steuerverordnung-21-etax': {
    title:
      'Steuerverordnung Nr. 21: Elektronisches Einreichen der Steuererklärung, BGS 614.159.21, Stand 1. April 2025',
    url: 'https://bgs.so.ch/api/de/versions/5539/pdf_file_with_annexes',
    pdf: true,
  },
  'so-na-law-steuerverordnung-23-einheitsbezug': {
    title: 'Steuerverordnung Nr. 23: Einheitsbezug, BGS 614.159.23, Stand 1. April 2025',
    url: 'https://bgs.so.ch/api/de/versions/5533/pdf_file_with_annexes',
    pdf: true,
  },
  'so-na-law-steuerverordnung-2-grundstueckgewinn': {
    title:
      'Steuerverordnung Nr. 2: Organisation des kantonalen Steuerwesens für die Veranlagung der Grundstückgewinnsteuer, BGS 614.159.02, Stand 1. April 2026',
    url: 'https://bgs.so.ch/api/de/versions/5634/pdf_file_with_annexes',
    pdf: true,
  },
  'so-na-law-vollzugsverordnung-dbst': {
    title:
      'Vollzugsverordnung zum Bundesgesetz über die direkte Bundessteuer, BGS 613.31, Stand 1. April 2026',
    url: 'https://bgs.so.ch/api/de/versions/5630/pdf_file_with_annexes',
    pdf: true,
  },
  'so-na-law-verordnung-katasterschaetzung': {
    title: 'Verordnung über die Katasterschätzung, BGS 212.478.42, Stand 1. April 2025',
    url: 'https://bgs.so.ch/api/de/versions/5532/pdf_file_with_annexes',
    pdf: true,
  },
  'so-na-law-weisung-ii-katasterschaetzung': {
    title:
      'Allgemeine Revision der Katasterschätzung: Weisung II (Bewertung überbauter Grundstücke), BGS 212.478.452',
    url: 'https://bgs.so.ch/api/de/versions/181/pdf_file_with_annexes',
    pdf: true,
  },
  'so-2026-estv-kantonsblatt': {
    title: 'Kantonsblatt Solothurn (Steuern der natürlichen und der juristischen Personen)',
    url: 'https://www.estv2.admin.ch/stp/kb/so-de.pdf',
    pdf: true,
  },
  'so-2026-estv-steuerfuss': {
    title: 'Steuersatz und Steuerfuss (Dossier Steuerinformationen, E. Steuerbegriffe)',
    url: 'https://www.estv2.admin.ch/stp/ds/e-steuersatz-steuerfuss-de.pdf',
    pdf: true,
  },
  'so-2026-estv-kapitalleistungen': {
    title:
      'Besteuerung der Kapitalleistungen aus beruflicher Vorsorge (2. Säule) und aus gebundener Selbstvorsorge (Säule 3a), Steuerperiode 2026',
    url: 'https://www.estv2.admin.ch/stp/sm/kapitalleistungen-saeulen-de-fr.pdf',
    pdf: true,
  },
  'so-2026-estv-eigenmietwert': {
    title: 'Besteuerung des Eigenmietwertes, Steuerperiode 2026',
    url: 'https://www.estv2.admin.ch/stp/sm/eigenmietwert-de-fr.pdf',
    pdf: true,
  },
  'so-2026-source-tariff-ascii': {
    title: 'Quellensteuertarif 2026 des Kantons Solothurn, ASCII-Datei der ESTV',
    url: 'https://www.estv2.admin.ch/qst/2026/loehne/tar26so.zip',
    pdf: false,
  },
};
