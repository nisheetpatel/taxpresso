// Basel-Stadt's rules on tax at source (Quellensteuer) and the ordinary assessment after it
// (nachträgliche ordentliche Veranlagung, NOV), tax year 2026: the canton's tax law (StG), its
// request form, which has the amounts that don't count, and its guide on tax at source. The guide
// words the salary limit "mehr als CHF 120'000"; the law refers to the federal ordinance, where
// 120,000 is enough, and they win (docs/sources/bs/NOTES.md).
import { FEDERAL_SOURCE_TAX, type SourceTaxLaw } from '../law.js';

const STG = 'bs-na-law-stg';
const FORM = 'bs-2026-nov-antrag';
const GUIDE = 'bs-2026-source-tax-wegleitung';

export const BS: SourceTaxLaw = {
  canton: 'BS',
  taxYear: 2026,
  model: { value: 'month', source: 'ch-na-is-circulaire-45-annexe-3-modeles p. 1' },
  tariffFile: 'bs-2026-source-tariff-ascii',
  church: {
    kind: 'answer',
    key: 'bs.church',
    payers: ['true'],
    couple: 'own',
    source: `${GUIDE} p. 12 (Kirchensteuern)`,
  },
  names: {
    tax: 'Quellensteuer',
    assessment: 'nachträgliche ordentliche Veranlagung',
    short: 'NOV',
  },
  gross: {
    value: 12_000_000,
    source: `${STG} p. 35 (§ 94 Abs. 1 lit. a and Abs. 2); ch-na-ordonnance-impot-source p. 5 (art. 9 al. 1 and 3)`,
  },
  otherIncome: {
    kind: 'any',
    also: {
      en: 'Interest and dividends under CHF 500 a year don’t count.',
      fr: 'Les intérêts et dividendes de moins de CHF 500 par an ne comptent pas.',
      de: 'Zinsen und Dividenden unter CHF 500 im Jahr zählen nicht.',
      it: 'Gli interessi e i dividendi sotto CHF 500 all’anno non contano.',
    },
    source: `${STG} p. 35 (§ 94 Abs. 1 lit. b); ${FORM} p. 1`,
  },
  wealth: {
    kind: 'above',
    centimes: 7_500_000,
    coupleCentimes: 15_000_000,
    singleParentAsCouple: true,
    perChildCentimes: 1_500_000,
    basis: 'net',
    also: {
      en: 'Each minor child adds CHF 15,000.',
      fr: 'Chaque enfant mineur ajoute CHF 15 000.',
      de: 'Jedes minderjährige Kind erhöht den Betrag um CHF 15’000.',
      it: 'Ogni figlio minorenne aggiunge CHF 15’000.',
    },
    source: `${STG} p. 20 (§ 47 and § 49 Abs. 1) and p. 35 (§ 94 Abs. 1 lit. b); ${FORM} p. 1`,
  },
  request: {
    how: {
      en: 'Fill in the NOV request form, sign it (both of you if you are married) and send it to the tax administration, Fischmarkt 10, 4001 Basel.',
      fr: 'Remplissez le formulaire de demande de NOV, signez-le (tous les deux si vous êtes mariés) et envoyez-le à l’administration fiscale, Fischmarkt 10, 4001 Bâle.',
      de: 'Fülle das Antragsformular für die NOV aus, unterschreibe es (wenn du verheiratet bist, beide) und schick es an die Steuerverwaltung, Fischmarkt 10, 4001 Basel.',
      it: 'Compila il modulo di richiesta della NOV, firmalo (entrambi, se sei sposato) e mandalo all’amministrazione fiscale, Fischmarkt 10, 4001 Basilea.',
    },
    url: 'https://media.bs.ch/original_file/425e4a19f529852ef8d12dd9faeaaf67a355172f/19016-fw-qst-a-27-antrag-auf-nov.pdf',
    label: {
      en: 'NOV request form 2026 (Basel-Stadt tax administration)',
      fr: 'Formulaire de demande de NOV 2026 (administration fiscale de Bâle-Ville)',
      de: 'Antrag auf NOV 2026 (Steuerverwaltung Basel-Stadt)',
      it: 'Modulo di richiesta della NOV 2026 (amministrazione fiscale di Basilea Città)',
    },
    source: `${FORM} p. 1`,
  },
  compulsory: {
    how: {
      en: 'With other income or wealth, you must ask the tax administration for a tax return by 31 March of the next year. The same NOV form does it.',
      fr: 'Si vous avez d’autres revenus ou de la fortune, vous devez demander une déclaration d’impôt à l’administration fiscale jusqu’au 31 mars de l’année suivante. Le même formulaire de NOV suffit.',
      de: 'Hast du anderes Einkommen oder Vermögen, musst du bis 31. März des Folgejahres bei der Steuerverwaltung eine Steuererklärung verlangen. Das geht mit demselben NOV-Formular.',
      it: 'Se hai altri redditi o sostanza, devi chiedere una dichiarazione d’imposta all’amministrazione fiscale entro il 31 marzo dell’anno dopo. Basta lo stesso modulo NOV.',
    },
    source: `${STG} p. 35 (§ 94 Abs. 4); ${FORM} p. 1`,
  },
  notes: [],
  facts: {
    ...FEDERAL_SOURCE_TAX,
    compulsoryCases: `${STG} p. 35 (§ 94 Abs. 1 to 3)`,
    previousTou: `${STG} p. 35 (§ 94 Abs. 5); ${GUIDE} p. 11`,
    onRequest: `${STG} p. 35 (§ 94a Abs. 1); ${GUIDE} p. 11`,
    deadline: `${STG} p. 36 (§ 94a Abs. 3); ${FORM} p. 1`,
    leaving: `${STG} p. 36 (§ 94a Abs. 3)`,
    irrevocable: `${GUIDE} p. 5 and 11`,
    everyYearAfter: `${STG} p. 35 and 36 (§ 94 Abs. 5, § 94a Abs. 5); ${FORM} p. 1`,
    spouseIncluded: `${STG} p. 35 (§ 94a Abs. 2)`,
    withheldCredited: `${STG} p. 35 (§ 94 Abs. 6)`,
    deductionsOnlyWithTou: `${STG} p. 36 (§ 94a Abs. 4); ${GUIDE} p. 12`,
    howToRequest: `${FORM} p. 1`,
    toOrdinary: `${GUIDE} p. 11`,
  },
};
