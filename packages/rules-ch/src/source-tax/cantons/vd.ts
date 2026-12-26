// Vaud's rules on tax at source (impôt à la source) and the ordinary assessment after it (taxation
// ordinaire ultérieure, TOU), tax year 2026: the tax law (LI), the regulation on tax at source
// (RIS), the tax office's instructions to employers and its form 21049. The instructions and the
// form word the gross pay limit "supérieur à 120'000 fr."; the regulation says "120'000 francs au
// moins", and it wins (docs/sources/vd/NOTES.md). No amount is printed for other income: any income
// not taxed at source makes it compulsory.
import { FEDERAL_SOURCE_TAX, type SourceTaxLaw } from '../law.js';

const INSTRUCTIONS = 'vd-2026-source-tax';
const LI = 'vd-2026-law-li';
const RIS = 'vd-2026-law-ris';
const FORM = 'vd-na-tou-request';

export const VD: SourceTaxLaw = {
  canton: 'VD',
  taxYear: 2026,
  model: { value: 'year', source: `${INSTRUCTIONS} p. 12 (ch. 5.3.1)` },
  tariffFile: 'vd-2026-source-tariff-ascii',
  church: { kind: 'none', source: 'vd-2026-source-tariff-ascii' },
  singleSharedCustody: { value: 'A0', source: `${INSTRUCTIONS} p. 11 (ch. 5.2.4.1)` },
  names: {
    tax: 'impôt à la source',
    assessment: 'taxation ordinaire ultérieure',
    short: 'TOU',
  },
  gross: { value: 12_000_000, source: `${RIS} p. 2 (art. 7 al. 1 and 3)` },
  otherIncome: {
    kind: 'any',
    abroad: 'counts',
    source: `${LI} p. 62 (art. 137 al. 1 let. b); ${INSTRUCTIONS} p. 6 (ch. 2.3.1.2)`,
  },
  wealth: {
    kind: 'at_least',
    centimes: 6_000_000,
    coupleCentimes: 12_000_000,
    basis: 'after_debts',
    also: {
      en: 'Debts are taken off first.',
      fr: 'Les dettes sont déduites avant.',
      de: 'Schulden werden vorher abgezogen.',
      it: 'I debiti si tolgono prima.',
    },
    source: `${INSTRUCTIONS} p. 6 (ch. 2.3.1.2); vd-2026-deductions p. 2; ${FORM} p. 1`,
  },
  request: {
    how: {
      en: 'Fill in form 21049, sign it (both of you if you are married) and send it to the address printed on it, with a copy of your salary certificate.',
      fr: 'Remplissez le formulaire 21049, signez-le (tous les deux si vous êtes mariés) et envoyez-le à l’adresse imprimée dessus, avec une copie de votre certificat de salaire.',
      de: 'Fülle das Formular 21049 aus, unterschreibe es (wenn du verheiratet bist, beide) und schick es an die aufgedruckte Adresse, mit einer Kopie deines Lohnausweises.',
      it: 'Compila il modulo 21049, firmalo (entrambi, se sei sposato) e mandalo all’indirizzo stampato sopra, con una copia del certificato di salario.',
    },
    url: 'https://www.vd.ch/fileadmin/user_upload/organisation/dfin/aci/fichiers_pdf/21049_TOU_Formulaire_WEB.pdf',
    label: {
      en: 'Form 21049 to ask for the TOU (vd.ch)',
      fr: 'Formulaire 21049 de demande de TOU (vd.ch)',
      de: 'Formular 21049 für den TOU-Antrag (vd.ch)',
      it: 'Modulo 21049 per chiedere la TOU (vd.ch)',
    },
    source: `${FORM} p. 1 and 2`,
  },
  compulsory: {
    how: {
      en: 'If you haven’t received a tax return, ask the tax office for one by 31 March of the next year, with the same form 21049.',
      fr: 'Si vous n’avez pas reçu de déclaration d’impôt, demandez-la à l’office d’impôt jusqu’au 31 mars de l’année suivante, avec le même formulaire 21049.',
      de: 'Hast du keine Steuererklärung erhalten, verlange sie bis 31. März des Folgejahres beim Steueramt, mit demselben Formular 21049.',
      it: 'Se non hai ricevuto una dichiarazione d’imposta, chiedila all’ufficio d’imposta entro il 31 marzo dell’anno dopo, con lo stesso modulo 21049.',
    },
    source: `${INSTRUCTIONS} p. 6 (ch. 2.3.1.2); vd-2025-guide p. 8 and 9`,
  },
  notes: [],
  facts: {
    ...FEDERAL_SOURCE_TAX,
    compulsoryCases: `${LI} p. 62 (art. 137 al. 1); ${RIS} p. 2 (art. 7)`,
    previousTou: `${LI} p. 62 (art. 137 al. 4, art. 137a al. 4)`,
    onRequest: `${LI} p. 62 (art. 137a al. 1); ${RIS} p. 3 (art. 8)`,
    deadline: `${LI} p. 62 (art. 137a al. 3); ${RIS} p. 3 (art. 8 al. 1)`,
    leaving: `${LI} p. 62 (art. 137a al. 3); ${FORM} p. 2`,
    irrevocable: `${RIS} p. 3 (art. 8 al. 1)`,
    everyYearAfter: `${LI} p. 62 (art. 137a al. 4)`,
    spouseIncluded: `${LI} p. 62 (art. 137a al. 2)`,
    withheldCredited: `${LI} p. 62 (art. 137 al. 5, art. 137a al. 5)`,
    deductionsOnlyWithTou: `${LI} p. 61 (art. 134)`,
    howToRequest: `${FORM} p. 1 and 2`,
    backToSource: `${RIS} p. 2 (art. 6); ${INSTRUCTIONS} p. 7 (ch. 2.4)`,
    toOrdinary: `${RIS} p. 2 (art. 5)`,
    partYear: `${RIS} p. 2 (art. 7 al. 5)`,
  },
};
