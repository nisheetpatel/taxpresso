// Aargau's rules on tax at source (Quellensteuer) and the ordinary assessment after it
// (nachträgliche ordentliche Veranlagung, NOV), tax year 2026: the canton's ordinance on tax at
// source (QStV-AG), its tax law (StG) and its two web pages. The request is an online form only
// (eService NOV); the ordinance says "schriftlich" (docs/sources/ag/NOTES.md).
import { FEDERAL_SOURCE_TAX, type SourceTaxLaw } from '../law.js';

const QSTV = 'ag-2026-law-quellensteuerverordnung';
const STG = 'ag-na-law-steuergesetz';
const SERVICE = 'ag-na-source-tax-nov-beantragen';
const PAGE = 'ag-na-source-tax-quellensteuerpflichtige-personen';

export const AG: SourceTaxLaw = {
  canton: 'AG',
  taxYear: 2026,
  model: { value: 'month', source: 'ch-na-is-circulaire-45-annexe-3-modeles p. 1' },
  tariffFile: 'ag-2026-source-tariff-ascii',
  church: {
    kind: 'answer',
    key: 'ag.church',
    payers: ['reformed', 'catholic', 'christ_catholic'],
    couple: 'own',
    source: `${QSTV} p. 2 (§ 1 Abs. 3)`,
  },
  names: {
    tax: 'Quellensteuer',
    assessment: 'nachträgliche ordentliche Veranlagung',
    short: 'NOV',
  },
  gross: { value: 12_000_000, source: `${QSTV} p. 4 (§ 9 Abs. 1); ${SERVICE}` },
  otherIncome: {
    kind: 'any',
    also: {
      en: 'Interest and dividends don’t count while your savings and securities stay within the tax-free wealth (CHF 130,000, or CHF 260,000 for a couple): the canton takes a flat 15 % on them instead.',
      fr: 'Les intérêts et dividendes ne comptent pas tant que votre épargne et vos titres restent dans la fortune exonérée (CHF 130 000, ou CHF 260 000 pour un couple) : le canton prélève alors 15 % forfaitaires.',
      de: 'Zinsen und Dividenden zählen nicht, solange dein Erspartes und deine Wertschriften im steuerfreien Vermögen bleiben (CHF 130’000, für ein Paar CHF 260’000): Der Kanton erhebt darauf stattdessen pauschal 15 %.',
      it: 'Gli interessi e i dividendi non contano finché i risparmi e i titoli restano nella sostanza esente (CHF 130’000, o CHF 260’000 per una coppia): il Cantone preleva invece il 15 % forfettario.',
    },
    source: `${QSTV} p. 4 (§ 9 Abs. 2); ${STG} p. 57 (§ 118 Abs. 1 lit. b) and p. 32 (§ 54)`,
  },
  wealth: {
    kind: 'above',
    centimes: 13_000_000,
    coupleCentimes: 26_000_000,
    perChildCentimes: 1_600_000,
    basis: 'net',
    also: {
      en: 'Each child adds CHF 16,000.',
      fr: 'Chaque enfant ajoute CHF 16 000.',
      de: 'Jedes Kind erhöht den Betrag um CHF 16’000.',
      it: 'Ogni figlio aggiunge CHF 16’000.',
    },
    source: `${STG} p. 32 (§ 52 and § 54 Abs. 1) and p. 57 (§ 118 Abs. 1 lit. b); ${SERVICE}`,
  },
  request: {
    how: {
      en: 'Fill in the canton’s online form (eService NOV) and send it with its documents. For the whole of 2026 it opens on 1 January 2027. If you move abroad in 2026, the form for part of the year (NOV 2026 unterjährig) is open until 31 December 2026.',
      fr: 'Remplissez le formulaire en ligne du canton (eService NOV) et envoyez-le avec ses annexes. Pour toute l’année 2026, il ouvre le 1er janvier 2027. Si vous partez à l’étranger en 2026, celui pour une partie de l’année (NOV 2026 unterjährig) est ouvert jusqu’au 31 décembre 2026.',
      de: 'Fülle das Online-Formular des Kantons aus (eService NOV) und schick es mit den Beilagen ab. Für das ganze Jahr 2026 ist es ab 1. Januar 2027 offen. Ziehst du 2026 ins Ausland, ist das Formular für einen Teil des Jahres (NOV 2026 unterjährig) bis 31. Dezember 2026 offen.',
      it: 'Compila il modulo online del Cantone (eService NOV) e invialo con i suoi allegati. Per tutto il 2026 si apre il 1° gennaio 2027. Se ti trasferisci all’estero nel 2026, quello per una parte dell’anno (NOV 2026 unterjährig) è aperto fino al 31 dicembre 2026.',
    },
    url: 'https://www.ag.ch/de/smartserviceportal/dienstleistungen?dl=nachtraegliche-ordentliche-veranlagung-beantragen-08fb882a-157a-4b9d-8a40-6c690d107e06_de',
    label: {
      en: 'Ask for the NOV online (Canton of Aargau)',
      fr: 'Demander la NOV en ligne (canton d’Argovie)',
      de: 'NOV online beantragen (Kanton Aargau)',
      it: 'Chiedere la NOV online (Canton Argovia)',
    },
    source: `${SERVICE}; ${PAGE}`,
  },
  compulsory: {
    how: {
      en: 'From CHF 120,000 gross, there is nothing to ask for. With other income or wealth, you must ask for it by 31 March of the next year, with the same online form.',
      fr: 'Dès CHF 120 000 bruts, vous n’avez rien à demander. Si vous avez d’autres revenus ou de la fortune, vous devez la demander jusqu’au 31 mars de l’année suivante, avec le même formulaire en ligne.',
      de: 'Ab CHF 120’000 brutto musst du nichts beantragen. Hast du anderes Einkommen oder Vermögen, musst du sie bis 31. März des Folgejahres verlangen, mit demselben Online-Formular.',
      it: 'Da CHF 120’000 lordi non devi chiedere niente. Se hai altri redditi o sostanza, devi chiederla entro il 31 marzo dell’anno dopo, con lo stesso modulo online.',
    },
    source: `${SERVICE}; ${STG} p. 57 (§ 118 Abs. 3)`,
  },
  notes: [
    {
      text: {
        en: 'If the tax at source included the fire service levy (Feuerwehrpflichtersatz) and you don’t owe it, the canton gives it back on request, with your salary certificate.',
        fr: 'Si l’impôt à la source contenait la taxe d’exemption du service du feu (Feuerwehrpflichtersatz) et que vous ne la devez pas, le canton la rembourse sur demande, avec votre certificat de salaire.',
        de: 'Hat die Quellensteuer den Feuerwehrpflichtersatz enthalten und schuldest du ihn nicht, erstattet ihn der Kanton auf Gesuch zurück, mit deinem Lohnausweis.',
        it: 'Se l’imposta alla fonte conteneva la tassa d’esenzione dal servizio pompieri (Feuerwehrpflichtersatz) e non la devi, il Cantone la rimborsa su richiesta, con il tuo certificato di salario.',
      },
      source: `${QSTV} p. 4 (§ 5)`,
    },
  ],
  facts: {
    ...FEDERAL_SOURCE_TAX,
    compulsoryCases: `${STG} p. 57 (§ 118 Abs. 1 and 2); ${QSTV} p. 4 (§ 9)`,
    previousTou: `${STG} p. 57 (§ 118b Abs. 1); ${SERVICE}`,
    backToSource: `${QSTV} p. 5 (§ 13)`,
    onRequest: `${STG} p. 57 (§ 118a Abs. 1); ${SERVICE}`,
    deadline: `${STG} p. 57 (§ 118a Abs. 3); ${QSTV} p. 5 (§ 10 Abs. 1)`,
    leaving: `${STG} p. 57 (§ 118a Abs. 3); ${PAGE}`,
    irrevocable: `${QSTV} p. 5 (§ 10 Abs. 1)`,
    everyYearAfter: `${STG} p. 57 (§ 118b Abs. 1); ${SERVICE}`,
    spouseIncluded: `${STG} p. 57 (§ 118a Abs. 2)`,
    withheldCredited: `${STG} p. 57 (§ 118b Abs. 2)`,
    deductionsOnlyWithTou: `${STG} p. 57 (§ 118b Abs. 3)`,
    howToRequest: `${SERVICE}; ${PAGE}`,
  },
};
