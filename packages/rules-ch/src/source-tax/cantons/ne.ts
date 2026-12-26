// Neuchâtel's rules on tax at source (impôt à la source) and the ordinary assessment after it
// (taxation ordinaire ultérieure, TOU), tax year 2026: the tax law (LCdir), the regulation on tax at
// source (RSN 631.31), the tax office's page on the TOU and its request form. The page gives the
// wealth from which it is compulsory, on movable wealth, and prints the couple's amount as
// "CHF 100'0000.-", one zero too many: read as 100,000, twice the single person's, and said to the
// user (docs/sources/ne/NOTES.md). The churches' contribution is voluntary, never in the tariffs:
// the official file has one variant, N.
import { FEDERAL_SOURCE_TAX, type SourceTaxLaw } from '../law.js';

const LCDIR = 'ne-na-law-lcdir';
const RIS = 'ne-na-law-reglement-is';
const PAGE = 'ne-na-source-tou-page';
const FORM = 'ne-na-source-tou-form';

export const NE: SourceTaxLaw = {
  canton: 'NE',
  taxYear: 2026,
  model: { value: 'month', source: `${RIS} p. 2 (art. 3 al. 2)` },
  tariffFile: 'ne-2026-source-tariff-ascii',
  church: { kind: 'none', source: 'ne-2026-source-tariff-ascii' },
  names: {
    tax: 'impôt à la source',
    assessment: 'taxation ordinaire ultérieure',
    short: 'TOU',
  },
  gross: { value: 12_000_000, source: `${RIS} p. 2 and 3 (art. 6 al. 1 and 3); ${PAGE}` },
  otherIncome: {
    kind: 'any',
    also: {
      en: 'The canton names interest, dividends and maintenance received; owning a property makes it compulsory too.',
      fr: 'Le canton cite les intérêts, les dividendes et les contributions d’entretien ; être propriétaire d’un bien immobilier la rend aussi obligatoire.',
      de: 'Der Kanton nennt Zinsen, Dividenden und erhaltene Unterhaltsbeiträge; auch der Besitz einer Liegenschaft macht sie obligatorisch.',
      it: 'Il Cantone cita gli interessi, i dividendi e i contributi di mantenimento ricevuti; anche possedere un immobile la rende obbligatoria.',
    },
    source: `${PAGE}; ${LCDIR} p. 61 (art. 138 al. 1 let. b)`,
  },
  wealth: {
    kind: 'above',
    centimes: 5_000_000,
    coupleCentimes: 10_000_000,
    basis: 'not_said',
    also: {
      en: 'The canton counts movable wealth (accounts, securities), and its page prints the couple’s amount with one zero too many (CHF 100’0000).',
      fr: 'Le canton compte la fortune mobilière (comptes, titres), et sa page imprime le montant des personnes mariées avec un zéro de trop (CHF 100’0000).',
      de: 'Der Kanton zählt das bewegliche Vermögen (Konten, Wertschriften), und seine Seite druckt den Betrag für Verheiratete mit einer Null zu viel (CHF 100’0000).',
      it: 'Il Cantone conta la sostanza mobiliare (conti, titoli), e la sua pagina stampa l’importo per le persone sposate con uno zero di troppo (CHF 100’0000).',
    },
    source: `${PAGE}; ${LCDIR} p. 61 (art. 138 al. 1 let. b)`,
  },
  request: {
    how: {
      en: 'Fill in the form, print it, sign it (both of you if you are married) and send it to the tax office: Service des contributions, Office de l’impôt à la source, Rue du Docteur Coullery 5, 2300 La Chaux-de-Fonds.',
      fr: 'Remplissez le formulaire, imprimez-le, signez-le (tous les deux si vous êtes mariés) et envoyez-le au Service des contributions, Office de l’impôt à la source, Rue du Docteur Coullery 5, 2300 La Chaux-de-Fonds.',
      de: 'Fülle das Formular aus, druck es, unterschreibe es (wenn du verheiratet bist, beide) und schick es ans Steueramt: Service des contributions, Office de l’impôt à la source, Rue du Docteur Coullery 5, 2300 La Chaux-de-Fonds.',
      it: 'Compila il modulo, stampalo, firmalo (entrambi, se sei sposato) e mandalo all’amministrazione fiscale: Service des contributions, Office de l’impôt à la source, Rue du Docteur Coullery 5, 2300 La Chaux-de-Fonds.',
    },
    url: 'https://www.ne.ch/sites/default/files/2025-09/SCCO_DemandeTOU_IS.pdf',
    label: {
      en: 'TOU request form (Neuchâtel tax office, in French)',
      fr: 'Demande de TOU (Service des contributions)',
      de: 'Antrag auf TOU (Steuerverwaltung Neuenburg, auf Französisch)',
      it: 'Richiesta della TOU (amministrazione fiscale di Neuchâtel, in francese)',
    },
    source: `${FORM} p. 1; ${RIS} p. 3 (art. 7 al. 1)`,
  },
  compulsory: {
    how: {
      en: 'Tell the tax office by 31 March of the next year, with the same form: it has a box for other income or wealth. A tax return then comes to you.',
      fr: 'Annoncez-le au Service des contributions jusqu’au 31 mars de l’année suivante, avec le même formulaire : il a une case pour les autres revenus ou la fortune. Une déclaration d’impôt vous est alors envoyée.',
      de: 'Melde es dem Steueramt bis 31. März des Folgejahres, mit demselben Formular: Es hat ein Feld für anderes Einkommen oder Vermögen. Danach bekommst du eine Steuererklärung.',
      it: 'Annuncialo all’amministrazione fiscale entro il 31 marzo dell’anno dopo, con lo stesso modulo: ha una casella per gli altri redditi o la sostanza. Poi ricevi una dichiarazione d’imposta.',
    },
    source: `${PAGE}; ${LCDIR} p. 62 (art. 138 al. 4); ${FORM} p. 1`,
  },
  notes: [
    {
      text: {
        en: 'After you ask for the TOU, the canton also sends you instalments (tranches) that don’t count the tax taken from your pay: lower them so that you don’t pay twice.',
        fr: 'Après une demande de TOU, le canton vous envoie aussi des tranches d’impôt qui ne tiennent pas compte de l’impôt retenu sur votre salaire : adaptez leur montant pour ne pas payer deux fois.',
        de: 'Nach einem TOU-Antrag schickt dir der Kanton auch Raten (tranches), die die von deinem Lohn abgezogene Steuer nicht berücksichtigen: Pass ihren Betrag an, damit du nicht doppelt zahlst.',
        it: 'Dopo una richiesta di TOU il Cantone ti manda anche delle rate (tranches) che non tengono conto dell’imposta trattenuta sul tuo salario: adegua il loro importo per non pagare due volte.',
      },
      source: PAGE,
    },
  ],
  facts: {
    ...FEDERAL_SOURCE_TAX,
    who: `${LCDIR} p. 60 (art. 127); ${FEDERAL_SOURCE_TAX.who}`,
    compulsoryCases: `${LCDIR} p. 61 (art. 138 al. 1 and 3); ${RIS} p. 2 and 3 (art. 6); ${PAGE}`,
    previousTou: `${LCDIR} p. 62 (art. 138 al. 5, art. 138a al. 5); ${RIS} p. 3 (art. 6 al. 4)`,
    onRequest: `${LCDIR} p. 62 (art. 138a al. 1); ${RIS} p. 3 (art. 7 al. 1)`,
    deadline: `${LCDIR} p. 62 (art. 138a al. 3); ${RIS} p. 3 (art. 7 al. 1)`,
    leaving: `${LCDIR} p. 62 (art. 138a al. 3); ${PAGE}`,
    irrevocable: `${RIS} p. 3 (art. 7 al. 1); ${PAGE}`,
    everyYearAfter: `${LCDIR} p. 62 (art. 138a al. 5); ${FORM} p. 1`,
    spouseIncluded: `${LCDIR} p. 62 (art. 138a al. 2); ${FORM} p. 1`,
    withheldCredited: `${LCDIR} p. 62 (art. 138 al. 6, art. 138a al. 5)`,
    deductionsOnlyWithTou: `${LCDIR} p. 62 (art. 138a al. 4)`,
    howToRequest: `${FORM} p. 1; ${RIS} p. 3 (art. 7 al. 1)`,
    backToSource: `${RIS} p. 4 (art. 10)`,
    toOrdinary: `${RIS} p. 3 (art. 9)`,
    partYear: `${RIS} p. 3 (art. 6 al. 5); ${FEDERAL_SOURCE_TAX.partYear}`,
  },
};
