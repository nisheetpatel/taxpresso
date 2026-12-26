// Fribourg's rules on tax at source (impôt à la source) and the ordinary assessment after it
// (taxation ordinaire ultérieure, TOU), tax year 2026: the canton's tax law (LICD), its ordinance on
// tax at source, its guide for the people taxed (still the 2024 edition) and its request form. No
// document of the canton gives an amount for other income or wealth, so none is given here
// (docs/sources/fr/NOTES.md).
import { FEDERAL_SOURCE_TAX, type SourceTaxLaw } from '../law.js';

const LICD = 'fr-2025-law-licd-consolidee';
const ORD = 'fr-2026-source-tax-ordonnance';
const GUIDE = 'fr-2024-pis-guide';
const FORM = 'fr-2026-tou-demande-resident';

export const FR: SourceTaxLaw = {
  canton: 'FR',
  taxYear: 2026,
  model: {
    value: 'year',
    source: `${ORD} p. 5 (art. 8 al. 4); ch-na-is-circulaire-45-annexe-3-modeles p. 1`,
  },
  tariffFile: 'fr-2026-source-tariff-ascii',
  // The tariffs hold the average church tax for everyone, member or not; the printed tables have no
  // church letter, and the official file has the same rates for Y and N.
  church: {
    kind: 'included',
    key: 'fr.church',
    payers: ['catholic', 'reformed'],
    source: `${LICD} p. 41 (art. 73 al. 1 and 2); ${ORD} p. 3 (art. 4 al. 1)`,
  },
  names: {
    tax: 'impôt à la source',
    assessment: 'taxation ordinaire ultérieure',
    short: 'TOU',
  },
  gross: { value: 12_000_000, source: `${ORD} p. 6 (art. 11 al. 1 and 3); ${GUIDE} p. 5 (ch. 12)` },
  otherIncome: {
    kind: 'not_published',
    source: `${LICD} p. 42 (art. 73a al. 1 let. b); ${GUIDE} p. 5 (ch. 13)`,
  },
  wealth: {
    kind: 'not_published',
    source: `${LICD} p. 42 (art. 73a al. 1 let. b); ${GUIDE} p. 5 (ch. 13)`,
  },
  request: {
    how: {
      en: 'Fill in the form, sign it (both of you if you are married) and send it to the tax office: Service cantonal des contributions, Impôt à la source, Rue Joseph-Piller 13, Case postale, 1701 Fribourg.',
      fr: 'Remplissez le formulaire, signez-le (tous les deux si vous êtes mariés) et envoyez-le au Service cantonal des contributions, Impôt à la source, Rue Joseph-Piller 13, Case postale, 1701 Fribourg.',
      de: 'Fülle das Formular aus, unterschreibe es (wenn du verheiratet bist, beide) und schick es an die Steuerverwaltung: Service cantonal des contributions, Impôt à la source, Rue Joseph-Piller 13, Case postale, 1701 Freiburg.',
      it: 'Compila il modulo, firmalo (entrambi, se sei sposato) e mandalo all’amministrazione fiscale: Service cantonal des contributions, Impôt à la source, Rue Joseph-Piller 13, Case postale, 1701 Friburgo.',
    },
    url: 'https://www.fr.ch/document/610386',
    label: {
      en: 'TOU request form 2026 (Fribourg tax office, in French)',
      fr: 'Demande de TOU 2026 (Service cantonal des contributions)',
      de: 'Antrag auf TOU 2026 (Steuerverwaltung Freiburg, auf Französisch)',
      it: 'Richiesta della TOU 2026 (amministrazione fiscale di Friburgo, in francese)',
    },
    source: `${FORM} p. 1; ${ORD} p. 7 (art. 12 al. 1)`,
  },
  compulsory: {
    how: {
      en: 'From CHF 120,000 gross, the tax office sends you a tax return at the start of the next year. With other income or wealth, you must ask for it by 31 March: the same form has a box for it.',
      fr: 'Dès CHF 120 000 bruts, le Service cantonal des contributions vous envoie une déclaration d’impôt au début de l’année suivante. Si vous avez d’autres revenus ou de la fortune, vous devez la demander jusqu’au 31 mars : le même formulaire a une case pour cela.',
      de: 'Ab CHF 120’000 brutto schickt dir die Steuerverwaltung Anfang des nächsten Jahres eine Steuererklärung. Hast du anderes Einkommen oder Vermögen, musst du sie bis 31. März verlangen: Im selben Formular gibt es dafür ein Feld.',
      it: 'Da CHF 120’000 lordi l’amministrazione fiscale ti manda una dichiarazione d’imposta all’inizio dell’anno dopo. Se hai altri redditi o sostanza, devi chiederla entro il 31 marzo: lo stesso modulo ha una casella per questo.',
    },
    source: `${GUIDE} p. 5 (ch. 12 and 13); ${LICD} p. 42 (art. 73a al. 4); ${FORM} p. 1`,
  },
  notes: [
    {
      text: {
        en: 'Fribourg takes church tax at source from everyone (it is in the tariff). If you belong neither to the Roman Catholic church, nor to the Evangelical Reformed church, nor to the canton’s Jewish community, you can have it back without the TOU: ask with the canton’s own form by 31 March of the next year. If you ask for the TOU, it comes back that way.',
        fr: 'Fribourg retient l’impôt ecclésiastique à la source chez tout le monde (il est compris dans le barème). Si vous ne faites partie ni de l’Église catholique romaine, ni de l’Église évangélique réformée, ni de la Communauté israélite du canton, vous pouvez le récupérer sans TOU : demandez-le avec le formulaire prévu par le canton jusqu’au 31 mars de l’année suivante. Si vous demandez la TOU, le remboursement passe par elle.',
        de: 'Freiburg zieht die Kirchensteuer bei allen an der Quelle ab (sie ist im Tarif enthalten). Gehörst du weder zur römisch-katholischen noch zur evangelisch-reformierten Kirche noch zur jüdischen Gemeinde des Kantons, kannst du sie ohne TOU zurückverlangen: mit dem Formular des Kantons bis 31. März des Folgejahres. Beantragst du die TOU, kommt sie auf diesem Weg zurück.',
        it: 'Friburgo trattiene l’imposta di culto alla fonte a tutti (è compresa nella tariffa). Se non fai parte né della Chiesa cattolica romana, né della Chiesa evangelica riformata, né della Comunità israelita del Cantone, puoi riaverla senza TOU: chiedila con il modulo del Cantone entro il 31 marzo dell’anno dopo. Se chiedi la TOU, il rimborso passa da lì.',
      },
      source: `${ORD} p. 3 (art. 4); ${GUIDE} p. 5 (ch. 11)`,
      unlessCompulsory: true,
    },
  ],
  facts: {
    ...FEDERAL_SOURCE_TAX,
    who: `${LICD} p. 41 (art. 71 al. 1 and 2); ${FEDERAL_SOURCE_TAX.who}`,
    compulsoryCases: `${LICD} p. 42 (art. 73a al. 1 and 3); ${ORD} p. 6 (art. 11)`,
    previousTou: `${LICD} p. 42 (art. 73a al. 5); ${ORD} p. 6 (art. 11 al. 4)`,
    onRequest: `${LICD} p. 42 (art. 73b al. 1); ${ORD} p. 7 (art. 12 al. 1)`,
    deadline: `${ORD} p. 7 (art. 12 al. 1); ${LICD} p. 43 (art. 73b al. 3)`,
    leaving: `${LICD} p. 43 (art. 73b al. 3)`,
    irrevocable: `${ORD} p. 7 (art. 12 al. 1); ${FORM} p. 1`,
    everyYearAfter: `${LICD} p. 43 (art. 73b al. 5); ${FORM} p. 1`,
    spouseIncluded: `${LICD} p. 42 (art. 73b al. 2); ${FORM} p. 1`,
    withheldCredited: `${LICD} p. 42 (art. 73a al. 6); ${GUIDE} p. 5 (ch. 12 and 14)`,
    deductionsOnlyWithTou: `${LICD} p. 43 (art. 73b al. 4); ${GUIDE} p. 4 (ch. 10)`,
    howToRequest: `${FORM} p. 1; ${ORD} p. 7 (art. 12 al. 1)`,
    backToSource: `${ORD} p. 7 (art. 14)`,
    toOrdinary: `${ORD} p. 8 (art. 15)`,
  },
};
