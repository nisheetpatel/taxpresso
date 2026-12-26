// St. Gallen's rules on tax at source (Quellensteuer) and the ordinary assessment after it
// (nachträgliche ordentliche Veranlagung, NOV), tax year 2026: the canton's tax law (StG), its tax
// ordinance (StV), its questions page and its request form. No document of the canton gives an
// amount for other income or wealth, so none is given here (docs/sources/sg/NOTES.md).
import { FEDERAL_SOURCE_TAX, type SourceTaxLaw } from '../law.js';

const STG = 'sg-2026-law-steuergesetz';
const STV = 'sg-na-law-steuerverordnung';
const FORM = 'sg-na-source-tax-nov-antrag-ansaessige';
const FAQ = 'sg-na-source-tax-faq';

export const SG: SourceTaxLaw = {
  canton: 'SG',
  taxYear: 2026,
  model: { value: 'month', source: `${STV} p. 17 (Art. 56bis Abs. 2)` },
  tariffFile: 'sg-2026-source-tariff-ascii',
  church: {
    kind: 'answer',
    key: 'sg.church',
    payers: ['catholic', 'reformed', 'christ_catholic', 'jewish'],
    couple: 'not_said',
    source: `${STG} p. 48 (Art. 107 Abs. 2); ${FAQ}`,
  },
  names: {
    tax: 'Quellensteuer',
    assessment: 'nachträgliche ordentliche Veranlagung',
    short: 'NOV',
  },
  gross: {
    value: 12_000_000,
    source: `${STG} p. 49 (Art. 112bis Abs. 1 lit. a and Abs. 2); ch-na-ordonnance-impot-source p. 5 (art. 9 al. 1 and 3)`,
  },
  otherIncome: { kind: 'not_published', source: `${STG} p. 49 (Art. 112bis Abs. 1 lit. b)` },
  wealth: { kind: 'not_published', source: `${STG} p. 49 (Art. 112bis Abs. 1 lit. b)` },
  request: {
    how: {
      en: 'Fill in form 51.1.13a, sign it (both of you if you are married) and send it to the canton: Kantonales Steueramt, Quellensteuer, Davidstrasse 41, Postfach 1245, 9001 St. Gallen. No documents with it: the tax office of your commune then sends you the tax return.',
      fr: 'Remplissez le formulaire 51.1.13a, signez-le (tous les deux si vous êtes mariés) et envoyez-le au canton : Kantonales Steueramt, Quellensteuer, Davidstrasse 41, Postfach 1245, 9001 Saint-Gall. N’y joignez rien : le service des impôts de votre commune vous envoie ensuite la déclaration.',
      de: 'Fülle das Formular 51.1.13a aus, unterschreibe es (wenn du verheiratet bist, beide) und schick es an das Kantonale Steueramt, Quellensteuer, Davidstrasse 41, Postfach 1245, 9001 St. Gallen. Leg keine Unterlagen bei: Danach schickt dir das Steueramt deiner Gemeinde die Steuererklärung.',
      it: 'Compila il modulo 51.1.13a, firmalo (entrambi, se sei sposato) e mandalo al Cantone: Kantonales Steueramt, Quellensteuer, Davidstrasse 41, Postfach 1245, 9001 San Gallo. Non allegare documenti: poi l’ufficio delle imposte del tuo Comune ti manda la dichiarazione.',
    },
    url: 'https://www.sg.ch/content/dam/sgch/steuern-finanzen/steuern/formulare-und-wegleitungen/quellensteuer/weitere-formulare/veranlagung/SG_51-1-13a_Antrag-Veranlagung_Ansaessige-Quest_def_.pdf',
    label: {
      en: 'NOV request form 51.1.13a (St. Gallen tax office)',
      fr: 'Formulaire de demande de NOV 51.1.13a (office des impôts de Saint-Gall)',
      de: 'Antragsformular NOV 51.1.13a (Steueramt St. Gallen)',
      it: 'Modulo di richiesta della NOV 51.1.13a (ufficio delle imposte di San Gallo)',
    },
    source: `${FORM} p. 1 and 2`,
  },
  compulsory: {
    how: {
      en: 'With other income or wealth, you must ask the tax office for a tax return by 31 March of the next year. The same form 51.1.13a has a place for it.',
      fr: 'Si vous avez d’autres revenus ou de la fortune, vous devez demander une déclaration d’impôt à l’office des impôts jusqu’au 31 mars de l’année suivante. Le même formulaire 51.1.13a le prévoit.',
      de: 'Hast du anderes Einkommen oder Vermögen, musst du bis 31. März des Folgejahres beim Steueramt eine Steuererklärung verlangen. Im selben Formular 51.1.13a gibt es dafür ein Feld.',
      it: 'Se hai altri redditi o sostanza, devi chiedere una dichiarazione d’imposta all’ufficio delle imposte entro il 31 marzo dell’anno dopo. Lo stesso modulo 51.1.13a ha un campo per questo.',
    },
    source: `${STG} p. 50 (Art. 112bis Abs. 4); ${FORM} p. 1 and 2`,
  },
  notes: [
    {
      text: {
        en: 'The tax taken at source includes the fire service levy (Feuerwehrabgabe). With an ordinary assessment your commune bills it apart if you owe it: the comparison doesn’t count it.',
        fr: 'L’impôt à la source comprend la taxe d’exemption du service du feu (Feuerwehrabgabe). Avec une taxation ordinaire, votre commune la facture à part si vous la devez : la comparaison n’en tient pas compte.',
        de: 'In der Quellensteuer ist die Feuerwehrabgabe enthalten. Bei einer ordentlichen Veranlagung stellt dir deine Gemeinde sie separat in Rechnung, wenn du sie schuldest: Der Vergleich zählt sie nicht mit.',
        it: 'L’imposta alla fonte comprende la tassa d’esenzione dal servizio pompieri (Feuerwehrabgabe). Con una tassazione ordinaria il tuo Comune la fattura a parte, se la devi: il confronto non ne tiene conto.',
      },
      source: `${STV} p. 16 (Art. 56 Abs. 3)`,
    },
  ],
  facts: {
    ...FEDERAL_SOURCE_TAX,
    compulsoryCases: `${STG} p. 49 and 50 (Art. 112bis Abs. 1 to 3)`,
    previousTou: `${STG} p. 50 (Art. 112bis Abs. 5); ${FAQ}`,
    onRequest: `${STG} p. 50 (Art. 112ter Abs. 1); ${FAQ}`,
    deadline: `${STG} p. 50 (Art. 112ter Abs. 3); ${FORM} p. 2`,
    leaving: `${STG} p. 50 (Art. 112ter Abs. 3)`,
    irrevocable: FAQ,
    everyYearAfter: `${STG} p. 50 (Art. 112ter Abs. 5); ${FAQ}`,
    spouseIncluded: `${STG} p. 50 (Art. 112ter Abs. 2)`,
    withheldCredited: `${STG} p. 50 (Art. 112bis Abs. 6); ${FAQ}`,
    deductionsOnlyWithTou: `${STG} p. 50 (Art. 112ter Abs. 4); ${FAQ}`,
    howToRequest: `${FORM} p. 1 and 2`,
    backToSource: `${STV} p. 17 (Art. 59ter)`,
    toOrdinary: `${STV} p. 17 (Art. 59bis); ${FAQ}`,
  },
};
