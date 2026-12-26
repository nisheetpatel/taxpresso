// The official documents the rules on tax at source cite (SPEC.md 7b), in every canton whose law is
// here, with the title and URL of each as listed in docs/sources/manifest.json. Data only: the
// extension never opens these links itself (C2); the user's browser does, when they click one. A test
// keeps every entry equal to the manifest, and the list complete (test/source-tax/laws.test.ts).
import type { OfficialDocument } from '../terms.js';

export const SOURCE_TAX_DOCUMENTS: Readonly<Record<string, OfficialDocument>> = {
  'ch-na-is-circulaire-45': {
    title:
      "Circulaire no 45: Imposition à la source du revenu de l'activité lucrative des travailleurs",
    url: 'https://www.estv.admin.ch/dam/fr/sd-web/I3YyTvU3ThVA/dbst-ks-2019-1-045-d-fr.pdf',
    pdf: true,
  },
  'ch-na-is-circulaire-45-annexe-3-modeles': {
    title: 'Circulaire no 45, annexe III: Aperçu des cantons avec modèle mensuel et modèle annuel',
    url: 'https://www.estv.admin.ch/dam/fr/sd-web/GZkIZ1vnmJmI/dbst-ks-2019-1-045-d-anhang3-fr.pdf',
    pdf: true,
  },
  'ch-na-is-recordformat-salaires': {
    title:
      "Structure et formats d'enregistrement des barèmes de l'impôt à la source pour l'importation dans les systèmes de comptabilité salariale (dès 2025)",
    url: 'https://www.estv.admin.ch/dam/fr/sd-web/AvojuyFCZY95/qst-tarife-recordformate-loehne-2025-fr.pdf',
    pdf: true,
  },
  'ch-na-law-lifd': {
    title: "Loi fédérale sur l'impôt fédéral direct (LIFD), RS 642.11",
    url: 'https://www.fedlex.admin.ch/filestore/fedlex.data.admin.ch/eli/cc/1991/1184_1184_1184/20260902/fr/pdf-a/fedlex-data-admin-ch-eli-cc-1991-1184_1184_1184-20260902-fr-pdf-a.pdf',
    pdf: true,
  },
  'ch-na-ordonnance-impot-source': {
    title:
      "Ordonnance du DFF sur l'imposition à la source dans le cadre de l'impôt fédéral direct (OIS, RS 642.118.2)",
    url: 'https://fedlex.data.admin.ch/filestore/fedlex.data.admin.ch/eli/cc/2018/274/20250110/fr/pdf-a/fedlex-data-admin-ch-eli-cc-2018-274-20250110-fr-pdf-a.pdf',
    pdf: true,
  },
  'ag-2026-law-quellensteuerverordnung': {
    title: 'Verordnung über die Quellensteuer (QStV-AG)',
    url: 'https://gesetzessammlungen.ag.ch/api/de/versions/3911/pdf_file',
    pdf: true,
  },
  'ag-2026-source-tariff-ascii': {
    title: 'Quellensteuertarife 2026 des Kantons Aargau, Datei für Lohnprogramme (tar26ag)',
    url: 'https://www.estv2.admin.ch/qst/2026/loehne/tar26ag.zip',
    pdf: false,
  },
  'ag-na-law-steuergesetz': {
    title: 'Steuergesetz (StG)',
    url: 'https://gesetzessammlungen.ag.ch/api/de/versions/4018/pdf_file',
    pdf: true,
  },
  'ag-na-source-tax-nov-beantragen': {
    title: 'Nachträgliche ordentliche Veranlagung beantragen',
    url: 'https://www.ag.ch/de/smartserviceportal/dienstleistungen?dl=nachtraegliche-ordentliche-veranlagung-beantragen-08fb882a-157a-4b9d-8a40-6c690d107e06_de',
    pdf: false,
  },
  'ag-na-source-tax-quellensteuerpflichtige-personen': {
    title: 'Quellensteuerpflichtige Personen',
    url: 'https://www.ag.ch/de/themen/steuern-finanzen/steuern/qellensteuern-abwickeln/quellensteuerpflichtige-personen',
    pdf: false,
  },
  'be-2025-nov-antrag-ansaessig-de': {
    title: 'Antrag nachträgliche ordentliche Veranlagung (NOV) für Ansässige',
    url: 'https://www.sv.fin.be.ch/content/dam/sv_fin/dokumente/de/formulare/quellensteuer/aktuelles_steuerjahr/form_qst_antrag-nov-ansaessig_de.pdf',
    pdf: true,
  },
  'be-2025-nov-info-de': {
    title: 'Nachträgliche ordentliche Veranlagung (NOV), Aktuelles aus Ihrer Steuerverwaltung 2025',
    url: 'https://www.sv.fin.be.ch/content/dam/sv_fin/dokumente/de/info_10minuten/info-nov_de.pdf',
    pdf: true,
  },
  'be-2026-source-tariff-ascii': {
    title: 'Quellensteuertarife 2026 des Kantons Bern, Datei für Lohnprogramme (tar26be)',
    url: 'https://www.estv2.admin.ch/qst/2026/loehne/tar26be.zip',
    pdf: false,
  },
  'be-na-law-quellensteuerverordnung': {
    title: 'Quellensteuerverordnung (QSV) vom 16.09.2020 (Stand 01.01.2021), BSG 661.711.1',
    url: 'https://www.belex.sites.be.ch/api/de/versions/2017/pdf_file',
    pdf: true,
  },
  'be-na-source-tax-taxinfo-nov-auf-antrag': {
    title: 'Nachträgliche ordentliche Veranlagung auf Antrag',
    url: 'https://www.taxinfo.sv.fin.be.ch/taxinfo/0f9796b7-81dc-4504-95cc-8a31400e94f4',
    pdf: false,
  },
  'be-na-source-tax-taxinfo-nov-obligatorisch': {
    title: 'Obligatorische nachträgliche ordentliche Veranlagung',
    url: 'https://www.taxinfo.sv.fin.be.ch/taxinfo/1ddebd20-de30-4181-9913-0cb49aeea127',
    pdf: false,
  },
  'bl-2026-source-tariff-ascii': {
    title:
      'Quellensteuertarife 2026 des Kantons Basel-Landschaft, Datei für Lohnprogramme (tar26bl)',
    url: 'https://www.estv2.admin.ch/qst/2026/loehne/tar26bl.zip',
    pdf: false,
  },
  'bl-2026-source-tax-wegleitung-tarife': {
    title:
      'Quellensteuer für ausländische Arbeitnehmer/innen gültig ab 1. Januar 2026, Wegleitung und Tarife (Ausgabe 2026)',
    url: 'https://bl-api.webcloud7.ch/politik-und-behorden/direktionen/finanz-und-kirchendirektion/steuerverwaltung/quellensteuer/quellensteuer-dokumente-faq-und-weitere/2026_bl_quellensteuer_2026_gesamt-pdf.pdf',
    pdf: true,
  },
  'bl-2026-wegleitung': {
    title: 'Wegleitung zur Steuererklärung 2026 für natürliche Personen',
    url: 'https://bl-api.webcloud7.ch/politik-und-behorden/direktionen/finanz-und-kirchendirektion/steuerverwaltung/onlineformulare-merkblaetter-formulare-wegleitungen/unselbstaendigerwerbende-2026/wegleitung-zur-steuererklaerung-2026_int_2_w_2026_260320.pdf',
    pdf: true,
  },
  'bl-na-law-quellensteuer-verordnung-331-16': {
    title: 'Verordnung zur Quellensteuer, SGS 331.16',
    url: 'https://bl.clex.ch/api/de/versions/2802/pdf_file',
    pdf: true,
  },
  'bl-na-nov-antrag': {
    title: 'Antrag auf nachträgliche ordentliche Veranlagung (NOV) für Ansässige',
    url: 'https://bl-api.webcloud7.ch/politik-und-behorden/direktionen/finanz-und-kirchendirektion/steuerverwaltung/quellensteuer/quellensteuer-dokumente-faq-und-weitere/antragsformular_nov_ansaessige_2024.pdf',
    pdf: true,
  },
  'bl-na-steuergesetz-331': {
    title: 'Gesetz über die Staats- und Gemeindesteuern (Steuergesetz), SGS 331',
    url: 'https://bl.clex.ch/api/de/versions/3502/pdf_file',
    pdf: true,
  },
  'bs-2026-nov-antrag': {
    title: 'Antrag auf nachträgliche ordentliche Veranlagung (NOV) für das Steuerjahr 2026',
    url: 'https://media.bs.ch/original_file/425e4a19f529852ef8d12dd9faeaaf67a355172f/19016-fw-qst-a-27-antrag-auf-nov.pdf',
    pdf: true,
  },
  'bs-2026-source-tariff-ascii': {
    title: 'Quellensteuertarife 2026 des Kantons Basel-Stadt, Datei für Lohnprogramme (tar26bs)',
    url: 'https://www.estv2.admin.ch/qst/2026/loehne/tar26bs.zip',
    pdf: false,
  },
  'bs-2026-source-tax-wegleitung': {
    title: 'Wegleitung und Tarife zur Quellenbesteuerung, Ausgabe 2026 (19000.a.02.26)',
    url: 'https://media.bs.ch/original_file/445bc8b2afa6166c46741bdfda12f44792e12703/19000-mb-qst-a-26-wegleitung-und-tariftabellen.pdf',
    pdf: true,
  },
  'bs-na-law-stg': {
    title: 'Gesetz über die direkten Steuern (Steuergesetz, StG), SG 640.100',
    url: 'https://www.gesetzessammlung.bs.ch/api/de/versions/6745/pdf_file_with_annexes',
    pdf: true,
  },
  'fr-2024-pis-guide': {
    title:
      'Infos pour les personnes imposées à la source (PIS), spécialement pour les travailleurs',
    url: 'https://www.fr.ch/document/431746',
    pdf: true,
  },
  'fr-2025-law-licd-consolidee': {
    title:
      'Loi du 6 juin 2000 sur les impôts cantonaux directs (LICD, RSF 631.1), version entrée en vigueur le 01.01.2025',
    url: 'https://bdlf.fr.ch/api/fr/versions/8109/pdf_file',
    pdf: true,
  },
  'fr-2026-source-tariff-ascii': {
    title:
      "Barèmes de l'impôt à la source 2026 du canton de Fribourg, fichier pour programmes de salaires (tar26fr)",
    url: 'https://www.estv2.admin.ch/qst/2026/loehne/tar26fr.zip',
    pdf: false,
  },
  'fr-2026-source-tax-ordonnance': {
    title: "Ordonnance relative à la perception de l'impôt à la source (RSF 631.32), version 2026",
    url: 'https://bdlf.fr.ch/api/fr/versions/8651/pdf_file',
    pdf: true,
  },
  'fr-2026-tou-demande-resident': {
    title: 'Demande de taxation ordinaire ultérieure pour résident suisse, année fiscale 2026',
    url: 'https://www.fr.ch/document/610386',
    pdf: true,
  },
  'ju-2025-source-tax-tou-form': {
    title: 'Demande de taxation ordinaire ultérieure 2025 (TOU)',
    url: 'https://www.jura.ch/Htdocs/Files/v/f2704f0a9ef813d691e3e0e3ab185ab082bd77e84336c4202db3ab741ea4dff9.pdf',
    pdf: true,
  },
  'ju-2026-law-li': {
    title: "Loi d'impôt (LI), RSJU 641.11, version in force on 1 January 2026",
    url: 'https://www.lexfind.ch/tolv/258218/fr',
    pdf: true,
  },
  'ju-2026-source-tariff-ascii': {
    title:
      "Barèmes de l'impôt à la source 2026 du canton du Jura, fichier pour programmes de salaires (tar26ju)",
    url: 'https://www.estv2.admin.ch/qst/2026/loehne/tar26ju.zip',
    pdf: false,
  },
  'ju-na-ordonnance-impot-source': {
    title: "Ordonnance sur l'imposition à la source, RSJU 641.711",
    url: 'https://www.lexfind.ch/tolv/193822/fr',
    pdf: true,
  },
  'lu-2025-source-tax-merkblatt-nov': {
    title: 'Nachträgliche ordentliche Veranlagung (NOV)',
    url: 'https://steuern.lu.ch/-/media/Steuern/Dokumente/Publikationen/2025/930498_Merkblatt_2025_Nachtrgliche_ordentliche_Veranlagung_NOV.pdf',
    pdf: true,
  },
  'lu-2026-law-steuergesetz': {
    title: 'Steuergesetz (StG), SRL Nr. 620, Stand 1. Januar 2026',
    url: 'https://srl.lu.ch/api/de/versions/4667/pdf_file',
    pdf: true,
  },
  'lu-2026-other-steuerbuch-band2': {
    title: 'Luzerner Steuerbuch Band 2 (Stand 01.01.2026)',
    url: 'https://steuerbuch.lu.ch/-/media/Steuerbuch/Dokumente/Archiv/01_01_2026/LUStB_Band2_2026_01_01.pdf',
    pdf: true,
  },
  'lu-2026-source-tariff-ascii': {
    title: 'Quellensteuertarife 2026 des Kantons Luzern, Datei für Lohnprogramme (tar26lu)',
    url: 'https://www.estv2.admin.ch/qst/2026/loehne/tar26lu.zip',
    pdf: false,
  },
  'lu-na-law-quellensteuerverordnung': {
    title: 'Verordnung über die Quellensteuer (QStV), SRL Nr. 624, Stand 1. Januar 2021',
    url: 'https://srl.lu.ch/api/de/versions/3670/pdf_file',
    pdf: true,
  },
  'lu-na-source-tax-nov': {
    title: 'Steuererklärung (NOV)',
    url: 'https://steuern.lu.ch/natuerlichepersonen/Steuerarten/quellensteuer/Steuererklaerung_NOV',
    pdf: false,
  },
  'ne-2026-source-tariff-ascii': {
    title:
      "Barèmes de l'impôt à la source 2026 du canton de Neuchâtel, fichier pour programmes de salaires (tar26ne)",
    url: 'https://www.estv2.admin.ch/qst/2026/loehne/tar26ne.zip',
    pdf: false,
  },
  'ne-na-law-lcdir': {
    title: 'Loi sur les contributions directes (LCdir)',
    url: 'https://rsn.ne.ch/DATA/program/books/rsne/pdf/6310.pdf',
    pdf: true,
  },
  'ne-na-law-reglement-is': {
    title: "Règlement concernant l'imposition à la source (RSN 631.31)",
    url: 'https://www.lexfind.ch/tolv/262848/fr',
    pdf: true,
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
  'sg-2026-law-steuergesetz': {
    title: 'Steuergesetz vom 9. April 1998 (sGS 811.1), Stand 1. Januar 2026',
    url: 'https://www.gesetzessammlung.sg.ch/api/de/versions/3822/pdf_file',
    pdf: true,
  },
  'sg-2026-source-tariff-ascii': {
    title: 'Quellensteuertarife 2026 des Kantons St. Gallen, Datei für Lohnprogramme (tar26sg)',
    url: 'https://www.estv2.admin.ch/qst/2026/loehne/tar26sg.zip',
    pdf: false,
  },
  'sg-na-law-steuerverordnung': {
    title: 'Steuerverordnung vom 20. Oktober 1998 (sGS 811.11), Stand 1. Januar 2024',
    url: 'https://www.gesetzessammlung.sg.ch/api/de/versions/3565/pdf_file',
    pdf: true,
  },
  'sg-na-source-tax-faq': {
    title: 'Quellensteuer: Häufig gestellte Fragen',
    url: 'https://www.sg.ch/steuern-finanzen/steuern/steuerarten/quellensteuer/haeufig-gestellte-fragen.html',
    pdf: false,
  },
  'sg-na-source-tax-nov-antrag-ansaessige': {
    title:
      '51.1.13a Antrag auf nachträgliche ordentliche Veranlagung für quellensteuerpflichtige Personen mit steuerrechtlichem Wohnsitz oder Aufenthalt in der Schweiz',
    url: 'https://www.sg.ch/content/dam/sgch/steuern-finanzen/steuern/formulare-und-wegleitungen/quellensteuer/weitere-formulare/veranlagung/SG_51-1-13a_Antrag-Veranlagung_Ansaessige-Quest_def_.pdf',
    pdf: true,
  },
  'so-2026-law-steuergesetz': {
    title: 'Gesetz über die Staats- und Gemeindesteuern (StG), BGS 614.11, Stand 1. Januar 2025',
    url: 'https://bgs.so.ch/api/de/versions/5504/pdf_file',
    pdf: true,
  },
  'so-2026-source-tariff-ascii': {
    title: 'Quellensteuertarif 2026 des Kantons Solothurn, ASCII-Datei der ESTV',
    url: 'https://www.estv2.admin.ch/qst/2026/loehne/tar26so.zip',
    pdf: false,
  },
  'so-na-law-steuerverordnung-3-quellensteuer': {
    title:
      'Steuerverordnung Nr. 3: Erhebung der Quellensteuer, BGS 614.159.03, Stand 1. Januar 2025',
    url: 'https://bgs.so.ch/api/de/versions/5537/pdf_file_with_annexes',
    pdf: true,
  },
  'tg-2026-source-tariff-ascii': {
    title: 'Quellensteuertarife 2026, Kanton Thurgau (tar26tg.zip)',
    url: 'https://www.estv2.admin.ch/qst/2026/loehne/tar26tg.zip',
    pdf: false,
  },
  'tg-na-law-steuergesetz': {
    title: 'Steuergesetz (StG), Gesetz über die Staats- und Gemeindesteuern, RB 640.1',
    url: 'https://www.rechtsbuch.tg.ch/api/de/versions/2929/pdf_file',
    pdf: true,
  },
  'tg-na-law-steuerverordnung': {
    title: 'Steuerverordnung (StV), RB 640.11',
    url: 'https://www.rechtsbuch.tg.ch/api/de/versions/2927/pdf_file',
    pdf: true,
  },
  'tg-na-stp-109-1-quellensteuerpflicht': {
    title: 'Thurgauer Steuerpraxis, StP 109 Nr. 1 Subjektive Steuerpflicht bei der Quellensteuer',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-109-nr-1-subjektive-steuerpflicht-bei-der-quellensteuer',
    pdf: false,
  },
  'tg-na-stp-111-1-quellensteuertarife': {
    title:
      'Thurgauer Steuerpraxis, StP 111 Nr. 1 Grundsätze zur Tarifanwendung bei der Quellensteuer',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-111-nr-1-grundsatze-zur-tarifanwendung-bei-der-quellensteuer',
    pdf: false,
  },
  'tg-na-stp-113-2-nov-wechsel': {
    title:
      'Thurgauer Steuerpraxis, StP 113 Nr. 2 Wechsel zwischen Quellenbesteuerung und ordentlicher Veranlagung',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-113-nr-2-wechsel-zwischen-quellenbesteuerung-und-ordentlicher-veranlagung',
    pdf: false,
  },
  'tg-na-stp-113-3-nov-obligatorisch': {
    title:
      'Thurgauer Steuerpraxis, StP 113 Nr. 3 Obligatorische nachträgliche ordentliche Veranlagung',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-113-nr-3-obligatorische-nachtragliche-ordentliche-veranlagung',
    pdf: false,
  },
  'tg-na-stp-113a-1-nov-antrag': {
    title:
      'Thurgauer Steuerpraxis, StP 113a Nr. 1 Nachträgliche ordentliche Veranlagung auf Antrag bei Ansässigkeit in der Schweiz',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-113a-nr-1-nachtragliche-ordentliche-veranlagung-auf-antrag-bei-ansassigkeit-in-der-schweiz',
    pdf: false,
  },
  'tg-na-stp-113a-2-neuberechnung': {
    title: 'Thurgauer Steuerpraxis, StP 113a Nr. 2 Neuberechnung der Quellensteuer',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-113a-nr-2-neuberechnung-der-quellensteuer',
    pdf: false,
  },
  'ti-2026-law-lt-640-100': {
    title: 'Legge tributaria del 21 giugno 1994 (LT), 640.100, stato 1° gennaio 2026',
    url: 'https://www3.ti.ch/CAN/RLeggi/public/index.php/raccolta-leggi/pdfatto/atto/12885',
    pdf: true,
  },
  'ti-2026-source-tariff-ascii': {
    title:
      "Tabelle dell'imposta alla fonte 2026 del Cantone Ticino, file per programmi salariali (tar26ti)",
    url: 'https://www.estv2.admin.ch/qst/2026/loehne/tar26ti.zip',
    pdf: false,
  },
  'ti-2026-source-tax-directive': {
    title: 'Direttiva cantonale in ambito imposte alla fonte (vers. 1.0 del 01.01.2026)',
    url: 'https://www4.ti.ch/fileadmin/DFE/DC/DOC-IF/Direttive/Direttiva_UIF__vers._1.0_del_01.01.2026_.pdf',
    pdf: true,
  },
  'ti-na-source-tax-rectification': {
    title: "Richiesta di correzione dell'imposizione alla fonte",
    url: 'https://www4.ti.ch/index.php?id=127378',
    pdf: false,
  },
  'vd-2025-guide': {
    title:
      "Instructions générales sur la manière de remplir la déclaration d'impôt des personnes physiques",
    url: 'https://www.vd.ch/fileadmin/user_upload/organisation/dfin/aci/fichiers_pdf/21001_2025.pdf',
    pdf: true,
  },
  'vd-2026-deductions': {
    title: 'Tableau des principales déductions vaudoises 2026',
    url: 'https://www.vd.ch/fileadmin/user_upload/organisation/dfin/aci/fichiers_pdf/Tableau_des_d%C3%A9ductions_2026.pdf',
    pdf: true,
  },
  'vd-2026-law-li': {
    title:
      'Loi du 4 juillet 2000 sur les impôts directs cantonaux (LI, BLV 642.11), version en vigueur dès le 1er mai 2026',
    url: 'https://prestations.vd.ch/pub/blv-publication/api/actes/47ac13a4-78a9-4327-ae95-c6adce9124a7/pdf?type=PDF_RENDU',
    pdf: true,
  },
  'vd-2026-law-ris': {
    title:
      "Règlement du 9 décembre 2020 sur l'imposition à la source (RIS, BLV 641.11.1), version 2026",
    url: 'https://prestations.vd.ch/pub/blv-publication/api/actes/0fb0ca28-b0f4-40db-b178-de8719767ef5/pdf?type=PDF_RENDU',
    pdf: true,
  },
  'vd-2026-source-tariff-ascii': {
    title:
      "Barèmes 2026 de l'impôt à la source du canton de Vaud, fichier pour logiciels de salaires (tar26vd)",
    url: 'https://www.estv2.admin.ch/qst/2026/loehne/tar26vd.zip',
    pdf: false,
  },
  'vd-2026-source-tax': {
    title: "Barèmes et instructions concernant l'imposition à la source pour l'année 2026",
    url: 'https://www.vd.ch/fileadmin/user_upload/organisation/dfin/aci/fichiers_pdf/21034-10_Employeurs_2026.pdf',
    pdf: true,
  },
  'vd-na-tou-request': {
    title: 'Demande de taxation ordinaire ultérieure (TOU)',
    url: 'https://www.vd.ch/fileadmin/user_upload/organisation/dfin/aci/fichiers_pdf/21049_TOU_Formulaire_WEB.pdf',
    pdf: true,
  },
  'vs-2025-guide-declaration': {
    title: "Guide de la déclaration d'impôts 2025",
    url: 'https://www.vs.ch/documents/d/scc/guide-2025_f_final',
    pdf: true,
  },
  'vs-2026-law-loi-fiscale': {
    title: 'Loi fiscale du 10 mars 1976 (LF), RS 642.1, état au 1er janvier 2026, avec ses annexes',
    url: 'https://lex.vs.ch/api/fr/versions/3446/pdf_file_with_annexes',
    pdf: true,
  },
  'vs-2026-source-tariff-ascii': {
    title:
      "Barèmes de l'impôt à la source 2026 du canton du Valais, fichier pour programmes de salaires (tar26vs)",
    url: 'https://www.estv2.admin.ch/qst/2026/loehne/tar26vs.zip',
    pdf: false,
  },
  'vs-na-tou-request': {
    title: 'Demander une taxation ordinaire ultérieure (TOU)',
    url: 'https://www.vs.ch/web/scc/tou-2024',
    pdf: false,
  },
  'zg-2026-law-steuergesetz': {
    title: 'Steuergesetz (BGS 632.1), Stand 1. Januar 2026',
    url: 'https://bgs.zg.ch/api/de/versions/2956/pdf_file',
    pdf: true,
  },
  'zg-2026-source-tariff-ascii': {
    title: 'Quellensteuertarife 2026 des Kantons Zug, Datei für Lohnprogramme (tar26zg)',
    url: 'https://www.estv2.admin.ch/qst/2026/loehne/tar26zg.zip',
    pdf: false,
  },
  'zg-2026-source-tax-nov-uebersicht': {
    title: 'Anhang II, Übersicht über die nachträgliche ordentliche Veranlagung (NOV)',
    url: 'https://cdn.zg.ch/dam/jcr:ce209ab2-284a-4c1d-ad2a-bbaa70a0da8d/2026_info_250_NOV_Uebersicht_def.26.11.25.pdf',
    pdf: true,
  },
  'zg-2026-source-tax-tarif-an': {
    title:
      'Quellensteuer für ausländische Arbeitnehmer/Innen, Monatstarif für Alleinstehende (Tarif AN), gültig ab 01.01.2026',
    url: 'https://cdn.zg.ch/dam/jcr:e56d9f91-5adf-44b0-9a8a-3781c5bc5544/AN%20Tarif%202026.pdf',
    pdf: true,
  },
  'zg-na-source-tax-nov-antrag': {
    title: 'Antrag auf nachträgliche ordentliche Veranlagung (NOV)',
    url: 'https://cdn.zg.ch/dam/jcr:8c0b5334-bfc5-4d82-906f-27473b70777d/2026_form_250_NOV_Antrag_def.26.11.25.pdf',
    pdf: true,
  },
  'zh-2026-source-tariff-ascii': {
    title:
      'Quellensteuertarife 2026 des Kantons Zürich, Datei für Lohnbuchhaltungssysteme (tar26zh)',
    url: 'https://www.estv2.admin.ch/qst/2026/loehne/tar26zh.zip',
    pdf: false,
  },
  'zh-na-source-tax-merkblatt-arbeitnehmende': {
    title:
      'Merkblatt des kantonalen Steueramtes über die Quellenbesteuerung von Arbeitnehmerinnen und Arbeitnehmern',
    url: 'https://www.zh.ch/content/dam/zhweb/bilder-dokumente/themen/steuern-finanzen/steuern/vertreter/steuerbuch/zstb-nr-87-3/zstb-nr-87-3.pdf',
    pdf: true,
  },
  'zh-na-source-tax-nov-antrag': {
    title: 'Nachträgliche ordentliche Veranlagung beantragen',
    url: 'https://www.zh.ch/de/steuern-finanzen/steuern/quellensteuer/nachtraegliche-ordentliche-veranlagung-oder-quellensteuerkorrekt.html',
    pdf: false,
  },
};
