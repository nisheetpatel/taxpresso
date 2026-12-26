// Jura's rules on tax at source (impôt à la source) and the ordinary assessment after it (taxation
// ordinaire ultérieure, TOU), tax year 2026: the canton's tax law (LI), its ordinance on tax at
// source and its request form (still the 2025 edition). The ordinance words the gross pay limit
// "excède 120 000 francs"; the law says "atteignent ou dépassent" the federal amount, and it wins. No
// document of the canton gives an amount for other income or wealth, so none is given here
// (docs/sources/ju/NOTES.md).
import { FEDERAL_GROSS_LIMIT, FEDERAL_SOURCE_TAX, type SourceTaxLaw } from '../law.js';

const LI = 'ju-2026-law-li';
const ORD = 'ju-na-ordonnance-impot-source';
const FORM = 'ju-2025-source-tax-tou-form';

export const JU: SourceTaxLaw = {
  canton: 'JU',
  taxYear: 2026,
  model: {
    value: 'month',
    source: `${ORD} p. 1 (art. 3); ch-na-is-circulaire-45-annexe-3-modeles p. 1`,
  },
  tariffFile: 'ju-2026-source-tariff-ascii',
  // The tariffs hold the average church tax for everyone, member or not: the printed table has no
  // church letter, and the official file has Y alone.
  church: {
    kind: 'included',
    key: 'ju.church',
    payers: ['catholic', 'reformed'],
    source: `${LI} p. 67 (art. 120 al. 2 and 5); ${ORD} p. 3 (art. 11 let. c)`,
  },
  names: {
    tax: 'impôt à la source',
    assessment: 'taxation ordinaire ultérieure',
    short: 'TOU',
  },
  gross: {
    value: FEDERAL_GROSS_LIMIT.value,
    source: `${LI} p. 67 (art. 121a al. 1 let. a); ${FEDERAL_GROSS_LIMIT.source}; ${ORD} p. 5 (art. 17 al. 1)`,
  },
  otherIncome: {
    kind: 'not_published',
    source: `${LI} p. 67 (art. 121a al. 1 let. b); ${FORM} p. 1`,
  },
  wealth: {
    kind: 'not_published',
    source: `${LI} p. 67 (art. 121a al. 1 let. b); ${FORM} p. 1`,
  },
  request: {
    how: {
      en: 'Fill in the form, sign it (both of you if you are married) and send it to the tax office: Service des contributions, Gestion et coordination, Rue de la Justice 2, 2800 Delémont.',
      fr: 'Remplissez le formulaire, signez-le (tous les deux si vous êtes mariés) et envoyez-le au Service des contributions, Gestion et coordination, Rue de la Justice 2, 2800 Delémont.',
      de: 'Fülle das Formular aus, unterschreibe es (wenn du verheiratet bist, beide) und schick es an die Steuerverwaltung: Service des contributions, Gestion et coordination, Rue de la Justice 2, 2800 Delémont.',
      it: 'Compila il modulo, firmalo (entrambi, se sei sposato) e mandalo all’amministrazione fiscale: Service des contributions, Gestion et coordination, Rue de la Justice 2, 2800 Delémont.',
    },
    url: 'https://www.jura.ch/Htdocs/Files/v/f2704f0a9ef813d691e3e0e3ab185ab082bd77e84336c4202db3ab741ea4dff9.pdf',
    label: {
      en: 'TOU request form (Jura tax office, 2025 edition, in French)',
      fr: 'Demande de TOU (Service des contributions du Jura, édition 2025)',
      de: 'Antrag auf TOU (Steuerverwaltung Jura, Ausgabe 2025, auf Französisch)',
      it: 'Richiesta della TOU (amministrazione fiscale del Giura, edizione 2025, in francese)',
    },
    source: `${FORM} p. 1 and 2; ${ORD} p. 5 (art. 17a al. 1)`,
  },
  compulsory: {
    how: {
      en: 'If you haven’t received a tax return, ask the tax office for one by 31 March of the next year. With other income or wealth you must ask for it: the same form has a box for this.',
      fr: 'Si vous n’avez pas reçu de déclaration d’impôt, demandez-la au Service des contributions jusqu’au 31 mars de l’année suivante. Si vous avez d’autres revenus ou de la fortune, vous devez la demander : le même formulaire a une case pour cela.',
      de: 'Hast du keine Steuererklärung erhalten, verlange sie bis 31. März des Folgejahres bei der Steuerverwaltung. Hast du anderes Einkommen oder Vermögen, musst du sie verlangen: Im selben Formular gibt es dafür ein Feld.',
      it: 'Se non hai ricevuto una dichiarazione d’imposta, chiedila all’amministrazione fiscale entro il 31 marzo dell’anno dopo. Se hai altri redditi o sostanza, devi chiederla: lo stesso modulo ha una casella per questo.',
    },
    source: `${LI} p. 67 (art. 121a al. 3); ${FORM} p. 1`,
  },
  notes: [
    {
      text: {
        en: 'Jura takes church tax at source from everyone (it is in the tariff). If you belong to neither the Roman Catholic nor the Evangelical Reformed church, you can have it back without the TOU: ask the tax office within five years and show that you aren’t a member. If you ask for the TOU, it comes back that way.',
        fr: 'Le Jura retient l’impôt ecclésiastique à la source chez tout le monde (il est compris dans le barème). Si vous n’êtes membre ni de l’Église catholique romaine, ni de l’Église évangélique réformée, vous pouvez le récupérer sans TOU : demandez-le au Service des contributions dans les cinq ans, en établissant que vous n’êtes pas membre. Si vous demandez la TOU, le remboursement passe par elle.',
        de: 'Der Jura zieht die Kirchensteuer bei allen an der Quelle ab (sie ist im Tarif enthalten). Gehörst du weder zur römisch-katholischen noch zur evangelisch-reformierten Kirche, kannst du sie ohne TOU zurückverlangen: innert fünf Jahren bei der Steuerverwaltung, mit dem Nachweis, dass du nicht Mitglied bist. Beantragst du die TOU, kommt sie auf diesem Weg zurück.',
        it: 'Il Giura trattiene l’imposta di culto alla fonte a tutti (è compresa nella tariffa). Se non fai parte né della Chiesa cattolica romana né della Chiesa evangelica riformata, puoi riaverla senza TOU: chiedila all’amministrazione fiscale entro cinque anni, dimostrando che non sei membro. Se chiedi la TOU, il rimborso passa da lì.',
      },
      source: `${LI} p. 67 (art. 120 al. 5) and p. 98 (art. 188 al. 3)`,
      unlessCompulsory: true,
    },
  ],
  facts: {
    ...FEDERAL_SOURCE_TAX,
    who: `${LI} p. 66 (art. 118 al. 1 and 2); ${FEDERAL_SOURCE_TAX.who}`,
    compulsoryCases: `${LI} p. 67 (art. 121a al. 1 and 2); ${ORD} p. 5 (art. 17)`,
    previousTou: `${LI} p. 68 (art. 121a al. 4); ${ORD} p. 5 (art. 17 al. 1)`,
    backToSource: `${ORD} p. 6 (art. 21); ${FEDERAL_SOURCE_TAX.backToSource}`,
    onRequest: `${LI} p. 68 (art. 121b al. 1); ${ORD} p. 5 (art. 17a al. 1)`,
    deadline: `${LI} p. 68 (art. 121b al. 3); ${ORD} p. 5 (art. 17a al. 1)`,
    leaving: `${LI} p. 68 (art. 121b al. 3)`,
    irrevocable: `${ORD} p. 5 (art. 17a al. 1)`,
    everyYearAfter: `${LI} p. 68 (art. 121b al. 5); ${FORM} p. 2`,
    spouseIncluded: `${LI} p. 68 (art. 121b al. 2); ${FORM} p. 2`,
    withheldCredited: `${LI} p. 68 (art. 121a al. 4); ${ORD} p. 5 (art. 19)`,
    deductionsOnlyWithTou: `${LI} p. 68 (art. 121b al. 4)`,
    howToRequest: `${FORM} p. 1 and 2`,
    toOrdinary: `${ORD} p. 6 (art. 20)`,
  },
};
