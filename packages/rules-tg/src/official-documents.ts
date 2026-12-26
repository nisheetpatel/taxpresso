// The official Thurgau documents Taxpresso cites (SPEC.md 7b), with the URL of each as listed in
// docs/sources/tg/manifest.json. Data only: the extension never opens these links itself (C2); the
// user’s browser does, when they click one. A test keeps every entry equal to the manifest
// (test/sources.test.ts).
import type { OfficialDocument } from '@taxpresso/rules-ch';

export type { OfficialDocument } from '@taxpresso/rules-ch';

export const TG_OFFICIAL_DOCUMENTS: Readonly<Record<string, OfficialDocument>> = {
  'tg-2026-law-kalte-progression': {
    title: 'Verordnung über den Ausgleich der kalten Progression (VAKP), RB 640.13',
    url: 'https://www.rechtsbuch.tg.ch/api/de/versions/2842/pdf_file',
    pdf: true,
  },
  'tg-2026-source-tariff-ascii': {
    title: 'Quellensteuertarife 2026, Kanton Thurgau (tar26tg.zip)',
    url: 'https://www.estv2.admin.ch/qst/2026/loehne/tar26tg.zip',
    pdf: false,
  },
  'tg-2026-tariff-einfache-steuer': {
    title: 'Steuergesetz, Anhang: Tabelle der einfachen Einkommenssteuer (Stand 2025)',
    url: 'https://www.rechtsbuch.tg.ch/api/de/versions/2929/annexes',
    pdf: true,
  },
  'tg-2026-tariff-estv-kantonsblatt': {
    title: 'Dossier Steuerinformationen, Kantonsblatt Thurgau (Stand Februar 2026)',
    url: 'https://www.estv2.admin.ch/stp/kb/tg-de.pdf',
    pdf: true,
  },
  'tg-na-home-estv-eigenmietwert': {
    title: 'Steuermäppchen: Eigenmietwert',
    url: 'https://www.estv2.admin.ch/stp/sm/eigenmietwert-de-fr.pdf',
    pdf: true,
  },
  'tg-na-law-berufskostenverordnung': {
    title: 'Berufskostenverordnung (BKV), RB 640.21',
    url: 'https://www.rechtsbuch.tg.ch/api/de/versions/2387/pdf_file',
    pdf: true,
  },
  'tg-na-law-evang-landeskirche': {
    title: 'Verfassung der Evangelischen Landeskirche des Kantons Thurgau, RB 187.11',
    url: 'https://www.rechtsbuch.tg.ch/api/de/versions/2033/pdf_file',
    pdf: true,
  },
  'tg-na-law-kath-kirchgemeinden': {
    title:
      'Gesetz der Katholischen Synode über die katholischen Kirchgemeinden des Kantons Thurgau (KGG), RB 188.23',
    url: 'https://www.rechtsbuch.tg.ch/api/de/versions/2988/pdf_file',
    pdf: true,
  },
  'tg-na-law-kath-landeskirche': {
    title:
      'Gesetz der Katholischen Synode über die Katholische Landeskirche des Kantons Thurgau (LKG), RB 188.22',
    url: 'https://www.rechtsbuch.tg.ch/api/de/versions/2433/pdf_file',
    pdf: true,
  },
  'tg-na-law-schaetzungsverordnung': {
    title: 'Grundstückschätzungsverordnung (SchäV), RB 640.12',
    url: 'https://www.rechtsbuch.tg.ch/api/de/versions/2724/pdf_file',
    pdf: true,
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
  'tg-na-law-verordnung-dbg': {
    title:
      'Verordnung des Regierungsrates zum Bundesgesetz über die direkte Bundessteuer (DBG), RB 642.11',
    url: 'https://www.rechtsbuch.tg.ch/api/de/versions/2356/pdf_file',
    pdf: true,
  },
  'tg-na-lumpsum-estv-kapitalleistungen': {
    title: 'Steuermäppchen: Kapitalleistungen aus Vorsorge (2. Säule und Säule 3a)',
    url: 'https://www.estv2.admin.ch/stp/sm/kapitalleistungen-saeulen-de-fr.pdf',
    pdf: true,
  },
  'tg-na-stp-109-1-quellensteuerpflicht': {
    title: 'Thurgauer Steuerpraxis, StP 109 Nr. 1 Subjektive Steuerpflicht bei der Quellensteuer',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-109-nr-1-subjektive-steuerpflicht-bei-der-quellensteuer',
    pdf: false,
  },
  'tg-na-stp-11-1-steuerpflicht': {
    title:
      'Thurgauer Steuerpraxis, StP 11 Nr. 1 Beginn / Änderung / Ende der Steuerpflicht natürlicher Personen',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-11-nr-1-beginn-anderung-ende-der-steuerpflicht-naturlicher-personen',
    pdf: false,
  },
  'tg-na-stp-11-2-wohnsitzwechsel-interkantonal': {
    title: 'Thurgauer Steuerpraxis, StP 11 Nr. 2 Wohnsitzwechsel interkantonal',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-11-nr-2-wohnsitzwechsel-interkantonal',
    pdf: false,
  },
  'tg-na-stp-11-4-wohnsitzwechsel-international': {
    title: 'Thurgauer Steuerpraxis, StP 11 Nr. 4 Wohnsitzwechsel international',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-11-nr-4-wohnsitzwechsel-international',
    pdf: false,
  },
  'tg-na-stp-111-1-quellensteuertarife': {
    title:
      'Thurgauer Steuerpraxis, StP 111 Nr. 1 Grundsätze zur Tarifanwendung bei der Quellensteuer',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-111-nr-1-grundsatze-zur-tarifanwendung-bei-der-quellensteuer',
    pdf: false,
  },
  'tg-na-stp-112-1-quellensteuertarif-inhalt': {
    title: 'Thurgauer Steuerpraxis, StP 112 Nr. 1 Steuertarife für Quellenbesteuerung',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-112-nr-1-steuertarife-fur-quellenbesteuerung',
    pdf: false,
  },
  'tg-na-stp-113-1-nov-grundsaetze': {
    title:
      'Thurgauer Steuerpraxis, StP 113 Nr. 1 Grundsätze der nachträglich ordentlichen Veranlagung',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-113-nr-1-grundsatze-der-nachtraglich-ordentlichen-veranlagung',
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
  'tg-na-stp-12-1-ehegatten': {
    title:
      'Thurgauer Steuerpraxis, StP 12 Nr. 1 Einkommen und Vermögen von Ehegatten sowie von Personen in eingetragener Partnerschaft',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-12-nr-1-einkommen-und-vermogen-von-ehegatten-sowie-von-personen-in-eingetragener-partnerschaft',
    pdf: false,
  },
  'tg-na-stp-12-2-kinder': {
    title: 'Thurgauer Steuerpraxis, StP 12 Nr. 2 Einkommen und Vermögen von unmündigen Kindern',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-12-nr-2-einkommen-und-vermogen-von-unmundigen-kindern',
    pdf: false,
  },
  'tg-na-stp-122-2-quellensteuer-rechte': {
    title:
      'Thurgauer Steuerpraxis, StP 122 Nr. 2 Rechte und Pflichten der quellensteuerpflichtigen Person',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-122-nr-2-rechte-und-pflichten-der-quellensteuerpflichtigen-person',
    pdf: false,
  },
  'tg-na-stp-123-1-liegenschaftensteuer': {
    title: 'Thurgauer Steuerpraxis, StP 123 Nr. 1 Liegenschaftensteuern',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-123-nr-1-liegenschaftensteuern',
    pdf: false,
  },
  'tg-na-stp-153a-2-elektronisches-verfahren': {
    title: 'Thurgauer Steuerpraxis, StP 153a Nr. 2 Elektronisches Verfahren',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-153a-nr-2-elektronisches-verfahren',
    pdf: false,
  },
  'tg-na-stp-155-1-steuererklaerung': {
    title:
      'Thurgauer Steuerpraxis, StP 155 Nr. 1 Mitwirkung des Steuerpflichtigen: die Steuererklärung',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-155-nr-1-mitwirkung-des-steuerpflichtigen-die-steuererklarung',
    pdf: false,
  },
  'tg-na-stp-155-2-fristerstreckung': {
    title:
      'Thurgauer Steuerpraxis, StP 155 Nr. 2 Fristerstreckung zur Einreichung der Steuererklärung',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-155-nr-2-fristerstreckung-zur-einreichung-der-steuererklarung',
    pdf: false,
  },
  'tg-na-stp-156-1-beilagen': {
    title: 'Thurgauer Steuerpraxis, StP 156 Nr. 1 Beilagepflicht',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-156-nr-1-beilagepflicht',
    pdf: false,
  },
  'tg-na-stp-163-1-veranlagung': {
    title: 'Thurgauer Steuerpraxis, StP 163 Nr. 1 Eröffnung der Veranlagung',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-163-nr-1-eroffnung-der-veranlagung',
    pdf: false,
  },
  'tg-na-stp-188-1-provisorischer-bezug': {
    title: 'Thurgauer Steuerpraxis, StP 188 Nr. 1 Provisorischer Steuerbezug',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-188-nr-1-provisorischer-steuerbezug',
    pdf: false,
  },
  'tg-na-stp-188a-1-schlussrechnung': {
    title: 'Thurgauer Steuerpraxis, StP 188a Nr. 1 Schlussrechnung',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-188a-nr-1-schlussrechnung',
    pdf: false,
  },
  'tg-na-stp-188a-2-steuergutschrift': {
    title: 'Thurgauer Steuerpraxis, StP 188a Nr. 2 Steuergutschriften für minderjährige Kinder',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-188a-nr-2-steuergutschriften-fur-minderjahrige-kinder',
    pdf: false,
  },
  'tg-na-stp-22-1-bewegliches-vermoegen': {
    title: 'Thurgauer Steuerpraxis, StP 22 Nr. 1 Einkünfte aus beweglichem Vermögen',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-22-nr-1-einkunfte-aus-beweglichem-vermogen',
    pdf: false,
  },
  'tg-na-stp-22-6-qualifizierende-beteiligungen': {
    title:
      'Thurgauer Steuerpraxis, StP 22 Nr. 6 Teilbesteuerung der Einkünfte aus qualifizierenden Beteiligungen im Privatvermögen',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-22-nr-6-teilbesteuerung-der-einkunfte-aus-qualifizierenden-beteiligungen-im-privatvermogen',
    pdf: false,
  },
  'tg-na-stp-222-1-gemeindesteuern': {
    title: 'Thurgauer Steuerpraxis, StP 222 Nr. 1 Gemeinde-, Schul- und Kirchensteuern',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-222-nr-1-gemeinde-schul-und-kirchensteuern',
    pdf: false,
  },
  'tg-na-stp-23-1-unbewegliches-vermoegen': {
    title: 'Thurgauer Steuerpraxis, StP 23 Nr. 1 Erträge aus unbeweglichem Vermögen',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-23-nr-1-ertrage-aus-unbeweglichem-vermogen',
    pdf: false,
  },
  'tg-na-stp-23-4-unternutzung': {
    title:
      'Thurgauer Steuerpraxis, StP 23 Nr. 4 Mietwert bei Unternutzung, zeitweiser Nutzung oder unterpreislicher Vermietung',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-23-nr-4-mietwert-bei-unternutzung-zeitweiser-nutzung-oder-unterpreislicher-vermietung',
    pdf: false,
  },
  'tg-na-stp-24-1-ahv-iv': {
    title:
      'Thurgauer Steuerpraxis, StP 24 Nr. 1 Einkünfte aus Alters- Hinterlassenen- und Invalidenversicherung',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-24-nr-1-einkunfte-aus-alters-hinterlassenen-und-invalidenversicherung',
    pdf: false,
  },
  'tg-na-stp-24-2-berufliche-vorsorge': {
    title:
      'Thurgauer Steuerpraxis, StP 24 Nr. 2 Einkünfte aus beruflicher Vorsorge und aus anerkannten Formen der gebundenen Selbstvorsorge',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-24-nr-2-einkunfte-aus-beruflicher-vorsorge-und-aus-anerkannten-formen-der-gebundenen-selbstvorsorge',
    pdf: false,
  },
  'tg-na-stp-24-4-kinderrenten': {
    title: 'Thurgauer Steuerpraxis, StP 24 Nr. 4 Besteuerung von Kinder- und Waisenrenten',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-24-nr-4-besteuerung-von-kinder-und-waisenrenten',
    pdf: false,
  },
  'tg-na-stp-24-6-leibrenten': {
    title: 'Thurgauer Steuerpraxis, StP 24 Nr. 6 Leibrenten und Zeitrenten',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-24-nr-6-leibrenten-und-zeitrenten',
    pdf: false,
  },
  'tg-na-stp-25-1-uebrige-einkuenfte': {
    title: 'Thurgauer Steuerpraxis, StP 25 Nr. 1 Übrige Einkünfte',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-25-nr-1-ubrige-einkunfte',
    pdf: false,
  },
  'tg-na-stp-25-2-unterhaltsbeitraege': {
    title: 'Thurgauer Steuerpraxis, StP 25 Nr. 2 Einkünfte aus Unterhaltsbeiträgen',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-25-nr-2-einkunfte-aus-unterhaltsbeitragen',
    pdf: false,
  },
  'tg-na-stp-25-6-geldspiele': {
    title: 'Thurgauer Steuerpraxis, StP 25 Nr. 6 Gewinne aus Geldspielen',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-25-nr-6-gewinne-aus-geldspielen',
    pdf: false,
  },
  'tg-na-stp-26-1-steuerfreie-einkuenfte': {
    title: 'Thurgauer Steuerpraxis, StP 26 Nr. 1 Steuerfreie Einkünfte',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-26-nr-1-steuerfreie-einkunfte',
    pdf: false,
  },
  'tg-na-stp-29-1-berufsauslagen': {
    title: 'Thurgauer Steuerpraxis, StP 29 Nr. 1 Berufsauslagen',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-29-nr-1-berufsauslagen',
    pdf: false,
  },
  'tg-na-stp-29-14-wochenaufenthalt': {
    title: 'Thurgauer Steuerpraxis, StP 29 Nr. 14 Wochenaufenthalt am Arbeitsort',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-29-nr-14-wochenaufenthalt-am-arbeitsort',
    pdf: false,
  },
  'tg-na-stp-29-18-nebenerwerb': {
    title: 'Thurgauer Steuerpraxis, StP 29 Nr. 18 Berufsauslagen für Nebenerwerb',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-29-nr-18-berufsauslagen-fur-nebenerwerb',
    pdf: false,
  },
  'tg-na-stp-29-2-fahrkosten': {
    title: 'Thurgauer Steuerpraxis, StP 29 Nr. 2 Fahrkosten zwischen Wohn- und Arbeitsstätte',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-29-nr-2-fahrkosten-zwischen-wohn-und-arbeitsstatte',
    pdf: false,
  },
  'tg-na-stp-29-3-auto': {
    title: 'Thurgauer Steuerpraxis, StP 29 Nr. 3 Autofahrt zur Arbeitsstätte',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-29-nr-3-autofahrt-zur-arbeitsstatte',
    pdf: false,
  },
  'tg-na-stp-29-4-verpflegung': {
    title: 'Thurgauer Steuerpraxis, StP 29 Nr. 4 Mehrkosten der Verpflegung',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-29-nr-4-mehrkosten-der-verpflegung',
    pdf: false,
  },
  'tg-na-stp-29-7-uebrige-berufskosten': {
    title:
      'Thurgauer Steuerpraxis, StP 29 Nr. 7 Übrige für die Ausübung des Berufes erforderliche Kosten',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-29-nr-7-ubrige-fur-die-ausubung-des-berufes-erforderliche-kosten',
    pdf: false,
  },
  'tg-na-stp-30-1-geschaeftsaufwand': {
    title: 'Thurgauer Steuerpraxis, StP 30 Nr. 1 Geschäftsmässig begründeter Aufwand',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-30-nr-1-geschaftsmassig-begrundeter-aufwand',
    pdf: false,
  },
  'tg-na-stp-32-1-verluste': {
    title: 'Thurgauer Steuerpraxis, StP 32 Nr. 1 Verlustverrechnung bei Selbständigerwerbenden',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-32-nr-1-verlustverrechnung-bei-selbstandigerwerbenden',
    pdf: false,
  },
  'tg-na-stp-34-1-liegenschaftsunterhalt': {
    title: 'Thurgauer Steuerpraxis, StP 34 Nr. 1 Liegenschaftsunterhalt',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-34-nr-1-liegenschaftsunterhalt',
    pdf: false,
  },
  'tg-na-stp-34-12-unterhaltsbeitraege': {
    title: 'Thurgauer Steuerpraxis, StP 34 Nr. 12 Abzug der Unterhaltsbeiträge',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-34-nr-12-abzug-der-unterhaltsbeitrage',
    pdf: false,
  },
  'tg-na-stp-34-13-saeulen-1-und-2': {
    title:
      'Thurgauer Steuerpraxis, StP 34 Nr. 13 Beiträge an die AHV/IV/EO/ALV (Säule 1) sowie an die berufliche Vorsorge (Säule 2)',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-34-nr-13-beitrage-an-die-ahv-iv-eo-alv-saule-1-sowie-an-die-berufliche-vorsorge-saule-2',
    pdf: false,
  },
  'tg-na-stp-34-14-einkauf-kapitalbezug': {
    title:
      'Thurgauer Steuerpraxis, StP 34 Nr. 14 Einkauf Beitragsjahre in die berufliche Vorsorge und Kapitalbezug',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-34-nr-14-einkauf-beitragsjahre-in-die-berufliche-vorsorge-und-kapitalbezug',
    pdf: false,
  },
  'tg-na-stp-34-15-saeule-3a': {
    title:
      'Thurgauer Steuerpraxis, StP 34 Nr. 15 Beiträge an die gebundene Selbstvorsorge (Säule 3a)',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-34-nr-15-beitrage-an-die-gebundene-selbstvorsorge-saule-3a',
    pdf: false,
  },
  'tg-na-stp-34-16-saeule-3a-hoehe': {
    title:
      'Thurgauer Steuerpraxis, StP 34 Nr. 16 Abzugsberechtigte Beiträge an die gebundene Selbstvorsorge',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-34-nr-16-abzugsberechtigte-beitrage-an-die-gebundene-selbstvorsorge',
    pdf: false,
  },
  'tg-na-stp-34-19-versicherungspraemien': {
    title:
      'Thurgauer Steuerpraxis, StP 34 Nr. 19 Prämien für Lebens-, Renten-, Kranken- und Unfallversicherungen sowie Zinsen von Sparkapitalien',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-34-nr-19-pramien-fur-lebens-renten-kranken-und-unfallversicherungen-sowie-zinsen-von-sparkapitalien',
    pdf: false,
  },
  'tg-na-stp-34-20-krankheitskosten': {
    title:
      'Thurgauer Steuerpraxis, StP 34 Nr. 20 Krankheits- und Unfallkosten sowie behinderungsbedingte Kosten',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-34-nr-20-krankheits-und-unfallkosten-sowie-behinderungsbedingte-kosten',
    pdf: false,
  },
  'tg-na-stp-34-21-behinderungskosten': {
    title: 'Thurgauer Steuerpraxis, StP 34 Nr. 21 Behinderungsbedingte Kosten',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-34-nr-21-behinderungsbedingte-kosten',
    pdf: false,
  },
  'tg-na-stp-34-23-zuwendungen': {
    title: 'Thurgauer Steuerpraxis, StP 34 Nr. 23 Freiwillige Zuwendungen',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-34-nr-23-freiwillige-zuwendungen',
    pdf: false,
  },
  'tg-na-stp-34-24-drittbetreuung': {
    title: 'Thurgauer Steuerpraxis, StP 34 Nr. 24 Drittbetreuungskosten',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-34-nr-24-drittbetreuungskosten',
    pdf: false,
  },
  'tg-na-stp-34-25-zweiverdiener': {
    title: 'Thurgauer Steuerpraxis, StP 34 Nr. 25 Zweiverdienerabzug',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-34-nr-25-zweiverdienerabzug',
    pdf: false,
  },
  'tg-na-stp-34-26-parteien': {
    title:
      'Thurgauer Steuerpraxis, StP 34 Nr. 26 Mitgliederbeiträge und Zuwendungen an politische Parteien',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-34-nr-26-mitgliederbeitrage-und-zuwendungen-an-politische-parteien',
    pdf: false,
  },
  'tg-na-stp-34-27-ansaetze': {
    title: 'Thurgauer Steuerpraxis, StP 34 Nr. 27 Allgemeine Abzüge - Ansätze',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-34-nr-27-allgemeine-abzuge-ansatze',
    pdf: false,
  },
  'tg-na-stp-34-28-weiterbildung': {
    title:
      'Thurgauer Steuerpraxis, StP 34 Nr. 28 Berufsorientierte Aus- und Weiterbildungskosten, einschliesslich Umschulungskosten',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-34-nr-28-berufsorientierte-aus-und-weiterbildungskosten-einschliesslich-umschulungskosten',
    pdf: false,
  },
  'tg-na-stp-34-6-vermoegensverwaltung': {
    title: 'Thurgauer Steuerpraxis, StP 34 Nr. 6 Vermögensverwaltungskosten',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-34-nr-6-vermogensverwaltungskosten',
    pdf: false,
  },
  'tg-na-stp-34-7-schuldzinsen': {
    title: 'Thurgauer Steuerpraxis, StP 34 Nr. 7 Private Schuldzinsen',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-34-nr-7-private-schuldzinsen',
    pdf: false,
  },
  'tg-na-stp-36-1-sozialabzuege': {
    title: 'Thurgauer Steuerpraxis, StP 36 Nr. 1 Sozialabzüge',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-36-nr-1-sozialabzuge',
    pdf: false,
  },
  'tg-na-stp-36-2-kinderabzuege': {
    title: 'Thurgauer Steuerpraxis, StP 36 Nr. 2 Kinder- und Ausbildungsabzüge',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-36-nr-2-kinder-und-ausbildungsabzuge',
    pdf: false,
  },
  'tg-na-stp-36-3-unterstuetzungsabzug': {
    title: 'Thurgauer Steuerpraxis, StP 36 Nr. 3 Unterstützungsabzug',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-36-nr-3-unterstutzungsabzug',
    pdf: false,
  },
  'tg-na-stp-36-4-ahv-alter': {
    title:
      'Thurgauer Steuerpraxis, StP 36 Nr. 4 Abzüge für im AHV-Alter stehende, erwerbsunfähige oder verwitwete Steuerpflichtige',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-36-nr-4-abzuge-fur-im-ahv-alter-stehende-erwerbsunfahige-oder-verwitwete-steuerpflichtige',
    pdf: false,
  },
  'tg-na-stp-36-6-getrennte-eltern': {
    title:
      'Thurgauer Steuerpraxis, StP 36 Nr. 6 Kinder- und Ausbildungsabzüge bei getrennt besteuerten Eltern',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-36-nr-6-kinder-und-ausbildungsabzuge-bei-getrennt-besteuerten-eltern',
    pdf: false,
  },
  'tg-na-stp-37-1-einkommenssteuer': {
    title: 'Thurgauer Steuerpraxis, StP 37 Nr. 1 Berechnung Einkommenssteuer',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-37-nr-1-berechnung-einkommenssteuer',
    pdf: false,
  },
  'tg-na-stp-39-1-kapitalleistungen': {
    title: 'Thurgauer Steuerpraxis, StP 39 Nr. 1 Kapitalleistungen aus Vorsorge',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-39-nr-1-kapitalleistungen-aus-vorsorge',
    pdf: false,
  },
  'tg-na-stp-39-2-kapitalleistungen-berechnung': {
    title:
      'Thurgauer Steuerpraxis, StP 39 Nr. 2 Berechnung der Steuer auf Kapitalleistungen aus Vorsorge',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-39-nr-2-berechnung-der-steuer-auf-kapitalleistungen-aus-vorsorge',
    pdf: false,
  },
  'tg-na-stp-39-3-kapitalleistungen-faelligkeit': {
    title:
      'Thurgauer Steuerpraxis, StP 39 Nr. 3 Fälligkeit der Rentenansprüche und Kapitalleistungen aus Vorsorge',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-39-nr-3-falligkeit-der-rentenanspruche-und-kapitalleistungen-aus-vorsorge',
    pdf: false,
  },
  'tg-na-stp-41-1-vermoegenssteuer': {
    title: 'Thurgauer Steuerpraxis, StP 41 Nr. 1 Vermögenssteuer',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-41-nr-1-vermogenssteuer',
    pdf: false,
  },
  'tg-na-stp-43-1-bewertung': {
    title: 'Thurgauer Steuerpraxis, StP 43 Nr. 1 Bewertung Vermögen',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-43-nr-1-bewertung-vermogen',
    pdf: false,
  },
  'tg-na-stp-43-2-geschaeftsvermoegen': {
    title: 'Thurgauer Steuerpraxis, StP 43 Nr. 2 Bewertung Geschäftsvermögen',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-43-nr-2-bewertung-geschaftsvermogen',
    pdf: false,
  },
  'tg-na-stp-43-3-liegenschaften': {
    title: 'Thurgauer Steuerpraxis, StP 43 Nr. 3 Verkehrswert Liegenschaften',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-43-nr-3-verkehrswert-liegenschaften',
    pdf: false,
  },
  'tg-na-stp-49-1-schulden': {
    title: 'Thurgauer Steuerpraxis, StP 49 Nr. 1 Abzug von Schulden',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-49-nr-1-abzug-von-schulden',
    pdf: false,
  },
  'tg-na-stp-53-1-vermoegenssteuer-berechnung': {
    title: 'Thurgauer Steuerpraxis, StP 53 Nr. 1 Berechnung Vermögenssteuer',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-53-nr-1-berechnung-vermogenssteuer',
    pdf: false,
  },
  'tg-na-stp-55-1-bemessung': {
    title: 'Thurgauer Steuerpraxis, StP 55 Nr. 1 Bemessung Einkommens- und Vermögenssteuern',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-55-nr-1-bemessung-einkommens-und-vermogenssteuern',
    pdf: false,
  },
  'tg-na-stp-55-2-unterjaehrig': {
    title:
      'Thurgauer Steuerpraxis, StP 55 Nr. 2 Bemessung bei ganz- oder unterjähriger Steuerpflicht',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-55-nr-2-bemessung-bei-ganz-oder-unterjahriger-steuerpflicht',
    pdf: false,
  },
  'tg-na-stp-55-3-satzbestimmung': {
    title: 'Thurgauer Steuerpraxis, StP 55 Nr. 3 Satzbestimmung bei unterjähriger Steuerpflicht',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-55-nr-3-satzbestimmung-bei-unterjahriger-steuerpflicht',
    pdf: false,
  },
  'tg-na-stp-55-4-zuzug-beispiel': {
    title: 'Thurgauer Steuerpraxis, StP 55 Nr. 4 Zuzug aus dem Ausland: Beispiel Satzbestimmung',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-55-nr-4-zuzug-aus-dem-ausland-beispiel-satzbestimmung',
    pdf: false,
  },
  'tg-na-stp-55-5-wegzug-beispiel': {
    title:
      'Thurgauer Steuerpraxis, StP 55 Nr. 5 Wegzug Selbständigerwerbender: Beispiel Satzbestimmung',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-55-nr-5-wegzug-selbstandigerwerbender-beispiel-satzbestimmung',
    pdf: false,
  },
  'tg-na-stp-58-1-heirat': {
    title:
      'Thurgauer Steuerpraxis, StP 58 Nr. 1 Bemessung bei Heirat oder bei Eintragung einer Partnerschaft',
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-58-nr-1-bemessung-bei-heirat-oder-bei-eintragung-einer-partnerschaft',
    pdf: false,
  },
};
