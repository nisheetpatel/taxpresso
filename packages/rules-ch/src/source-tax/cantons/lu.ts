// Lucerne's rules on tax at source (Quellensteuer) and the ordinary assessment after it
// (nachträgliche ordentliche Veranlagung, NOV), tax year 2026: the canton's tax law (StG), its
// ordinance on tax at source (SRL Nr. 624), its directives (Steuerbuch, volume 2), its web page and
// its NOV sheet. The sheet is the 2025 edition, the latest there is; its wealth amounts are the 2026
// law's (§ 52).
import { FEDERAL_SOURCE_TAX, type SourceTaxLaw } from '../law.js';

const STG = 'lu-2026-law-steuergesetz';
const QSTV = 'lu-na-law-quellensteuerverordnung';
const STB = 'lu-2026-other-steuerbuch-band2';
const SHEET = 'lu-2025-source-tax-merkblatt-nov';
const PAGE = 'lu-na-source-tax-nov';

export const LU: SourceTaxLaw = {
  canton: 'LU',
  taxYear: 2026,
  model: { value: 'month', source: `${STB} p. 125 (2.1)` },
  tariffFile: 'lu-2026-source-tariff-ascii',
  church: {
    kind: 'answer',
    key: 'lu.church',
    payers: ['reformed', 'catholic', 'christ_catholic'],
    // "je nach den Verhältnissen"; a family of several confessions gets a part back afterwards.
    couple: 'not_said',
    source: `${STB} p. 125 (2.2); ${QSTV} p. 2 (§ 1 Abs. 2) and p. 5 (§ 11 Abs. 2)`,
  },
  names: {
    tax: 'Quellensteuer',
    assessment: 'nachträgliche ordentliche Veranlagung',
    short: 'NOV',
  },
  gross: { value: 12_000_000, source: `${QSTV} p. 6 (§ 13 Abs. 1 and 3)` },
  otherIncome: {
    kind: 'at_least',
    centimes: 200_000,
    also: {
      en: 'A property abroad counts too, from an official value of CHF 300,000 or an income of CHF 6,000.',
      fr: 'Un bien immobilier à l’étranger compte aussi, dès une valeur officielle de CHF 300 000 ou un rendement de CHF 6 000.',
      de: 'Auch eine Liegenschaft im Ausland zählt, ab einem amtlichen Wert von CHF 300’000 oder einem Ertrag von CHF 6’000.',
      it: 'Conta anche un immobile all’estero, da un valore ufficiale di CHF 300’000 o un reddito di CHF 6’000.',
    },
    source: `${SHEET} p. 1; ${STG} p. 51 (§ 105 Abs. 1b)`,
  },
  wealth: {
    kind: 'at_least',
    centimes: 6_250_000,
    coupleCentimes: 12_500_000,
    source: `${SHEET} p. 1; ${STG} p. 28 (§ 52 Abs. 1) and p. 51 (§ 105 Abs. 1b)`,
  },
  request: {
    how: {
      en: 'Fill in the canton’s online form, open from December until 31 March. The tax office of your commune then sends you the tax return.',
      fr: 'Remplissez le formulaire en ligne du canton, ouvert de décembre au 31 mars. Le service des impôts de votre commune vous envoie ensuite la déclaration.',
      de: 'Fülle das Online-Formular des Kantons aus, offen von Dezember bis 31. März. Danach schickt dir das Steueramt deiner Gemeinde die Steuererklärung.',
      it: 'Compila il modulo online del Cantone, aperto da dicembre al 31 marzo. Poi l’ufficio delle imposte del tuo Comune ti manda la dichiarazione.',
    },
    url: 'https://steuern.lu.ch/natuerlichepersonen/Steuerarten/quellensteuer/Steuererklaerung_NOV',
    label: {
      en: 'Tax return after tax at source (Canton of Lucerne)',
      fr: 'Déclaration après l’impôt à la source (canton de Lucerne)',
      de: 'Steuererklärung (NOV), Kanton Luzern',
      it: 'Dichiarazione dopo l’imposta alla fonte (Canton Lucerna)',
    },
    source: `${PAGE}; ${SHEET} p. 1 and 2`,
  },
  compulsory: {
    how: {
      en: 'If you haven’t received a tax return, you must ask the canton for one by 31 March of the next year. The same online form does it.',
      fr: 'Si vous n’avez pas reçu de déclaration d’impôt, vous devez la demander au canton jusqu’au 31 mars de l’année suivante. Le même formulaire en ligne suffit.',
      de: 'Hast du keine Steuererklärung erhalten, musst du sie bis 31. März des Folgejahres beim Kanton verlangen. Das geht mit demselben Online-Formular.',
      it: 'Se non hai ricevuto una dichiarazione d’imposta, devi chiederla al Cantone entro il 31 marzo dell’anno dopo. Basta lo stesso modulo online.',
    },
    source: `${SHEET} p. 1; ${STG} p. 51 (§ 105 Abs. 4)`,
  },
  notes: [
    {
      text: {
        en: 'The tax taken at source includes CHF 100 a year for the fire service levy (Feuerwehrersatzabgabe): the comparison doesn’t count it. If you don’t owe it, ask your commune to assess that levy by 31 March of the next year.',
        fr: 'L’impôt à la source comprend CHF 100 par an pour la taxe d’exemption du service du feu (Feuerwehrersatzabgabe) : la comparaison n’en tient pas compte. Si vous ne la devez pas, demandez à votre commune de la taxer jusqu’au 31 mars de l’année suivante.',
        de: 'In der Quellensteuer sind CHF 100 im Jahr für die Feuerwehrersatzabgabe enthalten: Der Vergleich zählt sie nicht mit. Schuldest du sie nicht, verlange bei deiner Gemeinde bis 31. März des Folgejahres eine ordentliche Veranlagung dieser Abgabe.',
        it: 'L’imposta alla fonte comprende CHF 100 all’anno per la tassa d’esenzione dal servizio pompieri (Feuerwehrersatzabgabe): il confronto non ne tiene conto. Se non la devi, chiedi al tuo Comune di tassarla entro il 31 marzo dell’anno dopo.',
      },
      source: `${STB} p. 125 (2.2)`,
    },
  ],
  facts: {
    ...FEDERAL_SOURCE_TAX,
    compulsoryCases: `${STG} p. 51 (§ 105 Abs. 1 to 3); ${SHEET} p. 1`,
    previousTou: `${STG} p. 52 (§ 105 Abs. 5); ${QSTV} p. 6 (§ 13 Abs. 4)`,
    onRequest: `${STG} p. 52 (§ 105a Abs. 1); ${SHEET} p. 1`,
    deadline: `${STG} p. 52 (§ 105a Abs. 3); ${QSTV} p. 6 (§ 14 Abs. 1)`,
    leaving: `${STG} p. 52 (§ 105a Abs. 3); ${SHEET} p. 2`,
    irrevocable: `${QSTV} p. 6 (§ 14 Abs. 1); ${SHEET} p. 2`,
    everyYearAfter: `${STG} p. 52 (§ 105a Abs. 5); ${PAGE}`,
    spouseIncluded: `${STG} p. 52 (§ 105a Abs. 2)`,
    withheldCredited: `${STG} p. 52 (§ 105 Abs. 6); ${SHEET} p. 2`,
    deductionsOnlyWithTou: `${STG} p. 52 (§ 105a Abs. 4)`,
    howToRequest: `${PAGE}; ${SHEET} p. 1`,
    backToSource: `${QSTV} p. 7 (§ 17); ${SHEET} p. 1`,
    toOrdinary: `${QSTV} p. 7 (§ 16)`,
    partYear: `${QSTV} p. 6 (§ 13 Abs. 5)`,
  },
};
