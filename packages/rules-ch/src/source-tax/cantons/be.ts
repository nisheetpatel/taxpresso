// Bern's rules on tax at source (Quellensteuer) and the ordinary assessment after it
// (nachträgliche ordentliche Veranlagung, NOV), tax year 2026: the canton's ordinance on tax at
// source (Quellensteuerverordnung, QSV), the tax administration's TaxInfo, its sheet on the NOV and
// its request form. The form words the wealth limit "mehr als CHF 150 000"; the ordinance and
// TaxInfo say "mindestens", and they win (docs/sources/be/NOTES.md).
import { FEDERAL_SOURCE_TAX, type SourceTaxLaw } from '../law.js';

const QSV = 'be-na-law-quellensteuerverordnung';
const SHEET = 'be-2025-nov-info-de';
const FORM = 'be-2025-nov-antrag-ansaessig-de';
const COMPULSORY = 'be-na-source-tax-taxinfo-nov-obligatorisch';
const REQUEST = 'be-na-source-tax-taxinfo-nov-auf-antrag';

export const BE: SourceTaxLaw = {
  canton: 'BE',
  taxYear: 2026,
  model: { value: 'month', source: `${QSV} p. 3 (Art. 4 Abs. 2)` },
  tariffFile: 'be-2026-source-tariff-ascii',
  church: {
    kind: 'answer',
    key: 'be.church',
    payers: ['reformed', 'catholic', 'christ_catholic'],
    couple: 'not_said',
    source: `${QSV} p. 11 (Art. 25 Abs. 2)`,
  },
  names: {
    tax: 'Quellensteuer',
    assessment: 'nachträgliche ordentliche Veranlagung',
    short: 'NOV',
  },
  gross: { value: 12_000_000, source: `${QSV} p. 4 (Art. 7 Abs. 1 Bst. a and Abs. 3)` },
  otherIncome: {
    kind: 'at_least',
    centimes: 300_000,
    also: {
      en: 'A property abroad counts too, from an official value of CHF 300,000 or an income of CHF 6,000.',
      fr: 'Un bien immobilier à l’étranger compte aussi, dès une valeur officielle de CHF 300 000 ou un rendement de CHF 6 000.',
      de: 'Auch eine Liegenschaft im Ausland zählt, ab einem amtlichen Wert von CHF 300’000 oder einem Ertrag von CHF 6’000.',
      it: 'Conta anche un immobile all’estero, da un valore ufficiale di CHF 300’000 o un reddito di CHF 6’000.',
    },
    source: `${QSV} p. 4 (Art. 7 Abs. 1 Bst. c); ${FORM} p. 1`,
  },
  wealth: {
    kind: 'at_least',
    centimes: 15_000_000,
    source: `${QSV} p. 4 (Art. 7 Abs. 1 Bst. b); ${COMPULSORY}`,
  },
  request: {
    how: {
      en: 'Fill in the NOV request form, sign it (both of you if you are married) and send it by post or e-mail to the address printed on it, with copies of your salary certificates.',
      fr: 'Remplissez le formulaire de demande de NOV, signez-le (tous les deux si vous êtes mariés) et envoyez-le par la poste ou par e-mail à l’adresse imprimée dessus, avec une copie de vos certificats de salaire.',
      de: 'Fülle das Antragsformular für die NOV aus, unterschreibe es (wenn du verheiratet bist, beide) und schick es per Post oder E-Mail an die aufgedruckte Adresse, mit Kopien deiner Lohnausweise.',
      it: 'Compila il modulo di richiesta della NOV, firmalo (entrambi, se sei sposato) e mandalo per posta o per e-mail all’indirizzo stampato sopra, con una copia dei certificati di salario.',
    },
    url: 'https://www.sv.fin.be.ch/content/dam/sv_fin/dokumente/de/formulare/quellensteuer/aktuelles_steuerjahr/form_qst_antrag-nov-ansaessig_de.pdf',
    label: {
      en: 'NOV request form (Bern tax administration)',
      fr: 'Formulaire de demande de NOV (Intendance des impôts du canton de Berne)',
      de: 'Antragsformular NOV (Steuerverwaltung des Kantons Bern)',
      it: 'Modulo di richiesta della NOV (amministrazione fiscale di Berna)',
    },
    source: `${FORM} p. 1 and 2; ${REQUEST}`,
  },
  compulsory: {
    how: {
      en: 'If you haven’t received a tax return, you must ask the tax administration for one by 31 March of the next year. The same NOV form does it.',
      fr: 'Si vous n’avez pas reçu de déclaration d’impôt, vous devez la demander à l’Intendance des impôts jusqu’au 31 mars de l’année suivante. Le même formulaire de NOV suffit.',
      de: 'Hast du keine Steuererklärung erhalten, musst du sie bis 31. März des Folgejahres bei der Steuerverwaltung verlangen. Das geht mit demselben NOV-Formular.',
      it: 'Se non hai ricevuto una dichiarazione d’imposta, devi chiederla all’amministrazione fiscale entro il 31 marzo dell’anno dopo. Basta lo stesso modulo NOV.',
    },
    source: `${COMPULSORY}; ${SHEET} p. 1; ${FORM} p. 1`,
  },
  notes: [],
  facts: {
    ...FEDERAL_SOURCE_TAX,
    compulsoryCases: `${QSV} p. 4 (Art. 7 Abs. 1); ${COMPULSORY}`,
    previousTou: `${QSV} p. 4 (Art. 7 Abs. 4)`,
    onRequest: `${QSV} p. 4 (Art. 8 Abs. 1); ${REQUEST}`,
    deadline: `${QSV} p. 4 (Art. 8 Abs. 1)`,
    leaving: `${REQUEST}; ${FORM} p. 2`,
    irrevocable: `${QSV} p. 4 (Art. 8 Abs. 1)`,
    everyYearAfter: `${REQUEST}; ${FORM} p. 2`,
    spouseIncluded: REQUEST,
    withheldCredited: `${REQUEST}; ${FORM} p. 2`,
    deductionsOnlyWithTou: REQUEST,
    howToRequest: `${FORM} p. 1 and 2`,
    backToSource: `${QSV} p. 5 (Art. 11); ${SHEET} p. 1`,
    toOrdinary: `${QSV} p. 5 (Art. 10)`,
    partYear: `${QSV} p. 4 (Art. 7 Abs. 5); ${COMPULSORY}`,
  },
};
