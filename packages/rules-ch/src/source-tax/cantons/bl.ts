// Basel-Landschaft's rules on tax at source (Quellensteuer) and the ordinary assessment after it
// (nachträgliche ordentliche Veranlagung, NOV), tax year 2026: the canton's ordinance on tax at
// source (331.16), its tax law, its 2026 guide, and its request form. Page numbers are the PDF's:
// the guide prints one less.
import { FEDERAL_SOURCE_TAX, type SourceTaxLaw } from '../law.js';

const QSTV = 'bl-na-law-quellensteuer-verordnung-331-16';
const STG = 'bl-na-steuergesetz-331';
const GUIDE = 'bl-2026-source-tax-wegleitung-tarife';
const FORM = 'bl-na-nov-antrag';

export const BL: SourceTaxLaw = {
  canton: 'BL',
  taxYear: 2026,
  model: { value: 'month', source: `${QSTV} p. 2 (§ 1 Abs. 4); ${GUIDE} p. 12` },
  tariffFile: 'bl-2026-source-tariff-ascii',
  church: {
    kind: 'answer',
    key: 'bl.church',
    payers: ['reformed', 'catholic', 'christ_catholic'],
    couple: 'own',
    source: `${QSTV} p. 2 (§ 1 Abs. 3)`,
  },
  names: {
    tax: 'Quellensteuer',
    assessment: 'nachträgliche ordentliche Veranlagung',
    short: 'NOV',
  },
  gross: {
    value: 12_000_000,
    source: `${QSTV} p. 3 (§ 3 Abs. 1); ${STG} p. 44 (§ 68h Abs. 1 Bst. a)`,
  },
  otherIncome: {
    kind: 'any',
    also: {
      en: 'Interest and dividends count above CHF 1,700 in the year.',
      fr: 'Les intérêts et dividendes comptent au-dessus de CHF 1 700 dans l’année.',
      de: 'Zinsen und Dividenden zählen über CHF 1’700 im Jahr.',
      it: 'Gli interessi e i dividendi contano sopra CHF 1’700 nell’anno.',
    },
    source: `${GUIDE} p. 10 (2.5); ${STG} p. 44 (§ 68h Abs. 1 Bst. b)`,
  },
  wealth: {
    kind: 'above',
    centimes: 9_000_000,
    coupleCentimes: 18_000_000,
    singleParentAsCouple: true,
    basis: 'net',
    source: `${GUIDE} p. 10 (2.5); bl-2026-wegleitung p. 45 (Ziffern 900 and 905)`,
  },
  request: {
    how: {
      en: 'Fill in the NOV request form, sign it (both of you if you are married) and send it to the tax administration: Steuerverwaltung, Quellensteuer, Rheinstrasse 33, 4410 Liestal.',
      fr: 'Remplissez le formulaire de demande de NOV, signez-le (tous les deux si vous êtes mariés) et envoyez-le à l’administration fiscale : Steuerverwaltung, Quellensteuer, Rheinstrasse 33, 4410 Liestal.',
      de: 'Fülle das Antragsformular für die NOV aus, unterschreibe es (wenn du verheiratet bist, beide) und schick es an die Steuerverwaltung, Quellensteuer, Rheinstrasse 33, 4410 Liestal.',
      it: 'Compila il modulo di richiesta della NOV, firmalo (entrambi, se sei sposato) e mandalo all’amministrazione fiscale: Steuerverwaltung, Quellensteuer, Rheinstrasse 33, 4410 Liestal.',
    },
    url: 'https://bl-api.webcloud7.ch/politik-und-behorden/direktionen/finanz-und-kirchendirektion/steuerverwaltung/quellensteuer/quellensteuer-dokumente-faq-und-weitere/antragsformular_nov_ansaessige_2024.pdf',
    label: {
      en: 'NOV request form (Basel-Landschaft tax administration)',
      fr: 'Formulaire de demande de NOV (administration fiscale de Bâle-Campagne)',
      de: 'Antragsformular NOV (Steuerverwaltung Basel-Landschaft)',
      it: 'Modulo di richiesta della NOV (amministrazione fiscale di Basilea Campagna)',
    },
    source: `${FORM} p. 1 and 2; ${GUIDE} p. 1 and 11 (2.6)`,
  },
  compulsory: {
    how: {
      en: 'With other income or wealth, you must ask the tax administration for a tax return by 31 March of the next year. The same NOV form does it.',
      fr: 'Si vous avez d’autres revenus ou de la fortune, vous devez demander une déclaration d’impôt à l’administration fiscale jusqu’au 31 mars de l’année suivante. Le même formulaire de NOV suffit.',
      de: 'Hast du anderes Einkommen oder Vermögen, musst du bis 31. März des Folgejahres bei der Steuerverwaltung eine Steuererklärung verlangen. Das geht mit demselben NOV-Formular.',
      it: 'Se hai altri redditi o sostanza, devi chiedere una dichiarazione d’imposta all’amministrazione fiscale entro il 31 marzo dell’anno dopo. Basta lo stesso modulo NOV.',
    },
    source: `${STG} p. 44 (§ 68h Abs. 4); ${FORM} p. 1`,
  },
  notes: [
    {
      text: {
        en: 'The tax taken at source includes the fire service levy (Feuerwehrersatzabgabe). With an ordinary assessment your commune bills it apart if you owe it: the comparison doesn’t count it.',
        fr: 'L’impôt à la source comprend la taxe d’exemption du service du feu (Feuerwehrersatzabgabe). Avec une taxation ordinaire, votre commune la facture à part si vous la devez : la comparaison n’en tient pas compte.',
        de: 'In der Quellensteuer ist die Feuerwehrersatzabgabe enthalten. Bei einer ordentlichen Veranlagung stellt dir deine Gemeinde sie separat in Rechnung, wenn du sie schuldest: Der Vergleich zählt sie nicht mit.',
        it: 'L’imposta alla fonte comprende la tassa d’esenzione dal servizio pompieri (Feuerwehrersatzabgabe). Con una tassazione ordinaria il tuo Comune la fattura a parte, se la devi: il confronto non ne tiene conto.',
      },
      source: `${GUIDE} p. 21 (5.3)`,
    },
  ],
  facts: {
    ...FEDERAL_SOURCE_TAX,
    compulsoryCases: `${STG} p. 44 (§ 68h Abs. 1 to 3); ${QSTV} p. 3 (§ 3)`,
    previousTou: `${QSTV} p. 3 (§ 3 Abs. 4)`,
    onRequest: `${STG} p. 44 (§ 68h bis Abs. 1); ${GUIDE} p. 11 (2.6)`,
    deadline: `${STG} p. 44 (§ 68h bis Abs. 3); ${FORM} p. 2`,
    leaving: `${STG} p. 44 (§ 68h bis Abs. 3)`,
    irrevocable: `${FORM} p. 2; ${GUIDE} p. 11 (2.6)`,
    everyYearAfter: `${FORM} p. 2; ${GUIDE} p. 11 (2.6)`,
    spouseIncluded: `${STG} p. 44 (§ 68h bis Abs. 2)`,
    withheldCredited: `${STG} p. 44 (§ 68h Abs. 6)`,
    deductionsOnlyWithTou: `${GUIDE} p. 11 and 12 (2.6, 2.9)`,
    howToRequest: `${FORM} p. 1 and 2`,
    backToSource: `${QSTV} p. 3 and 4 (§ 4 Abs. 3 and 4)`,
    toOrdinary: `${QSTV} p. 3 (§ 4 Abs. 1 and 2)`,
    partYear: `${QSTV} p. 3 (§ 3 Abs. 3)`,
  },
};
