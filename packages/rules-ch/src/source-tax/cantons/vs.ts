// Valais's rules on tax at source (impôt à la source) and the ordinary assessment after it
// (taxation ordinaire ultérieure, TOU), tax year 2026: the canton's tax law (LF, RS 642.1) and the
// tax office's page on the TOU, which prints the amounts (its edition for the tax year 2024; the
// canton says no others). The page also makes the TOU compulsory for whoever lives with a partner
// and their child: neither the law nor the federal ordinance names that case, so it is said to
// whoever still has a choice (docs/sources/vs/NOTES.md).
import { FEDERAL_SOURCE_TAX, type SourceTaxLaw } from '../law.js';

const LF = 'vs-2026-law-loi-fiscale';
const PAGE = 'vs-na-tou-request';
const GUIDE = 'vs-2025-guide-declaration';

export const VS: SourceTaxLaw = {
  canton: 'VS',
  taxYear: 2026,
  model: { value: 'year', source: 'ch-na-is-circulaire-45-annexe-3-modeles p. 1' },
  tariffFile: 'vs-2026-source-tariff-ascii',
  // The tariffs are worked out from the federal, cantonal and communal taxes; the file has N only.
  church: { kind: 'none', source: `${LF} p. 66 (art. 108b al. 1); vs-2026-source-tariff-ascii` },
  names: {
    tax: 'impôt à la source',
    assessment: 'taxation ordinaire ultérieure',
    short: 'TOU',
  },
  gross: {
    value: 12_000_000,
    source: `${LF} p. 67 (art. 108c al. 1 let. a and al. 2); ${PAGE}; ch-na-ordonnance-impot-source p. 5 (art. 9 al. 1 and 3)`,
  },
  otherIncome: {
    kind: 'above',
    centimes: 100_000,
    abroad: 'counts',
    source: `${PAGE}; ${LF} p. 67 (art. 108c al. 1 let. b)`,
  },
  selfEmployment: { value: 'any', source: PAGE },
  wealth: {
    kind: 'above',
    centimes: 6_000_000,
    coupleCentimes: 12_000_000,
    source: `${PAGE}; ${LF} p. 67 (art. 108c al. 1 let. b)`,
  },
  request: {
    how: {
      en: 'Only online: open the canton’s page and follow the link “TOU sur demande”. A request on paper isn’t accepted.',
      fr: 'Uniquement en ligne : ouvrez la page du canton et suivez le lien « TOU sur demande ». Une demande sur papier n’est pas acceptée.',
      de: 'Nur online: Öffne die Seite des Kantons und folge dem Link «TOU sur demande». Ein Antrag auf Papier wird nicht angenommen.',
      it: 'Solo online: apri la pagina del Cantone e segui il link «TOU sur demande». Una richiesta su carta non viene accettata.',
    },
    url: 'https://www.vs.ch/web/scc/tou-2024',
    label: {
      en: 'Valais: request for the TOU (in French or German)',
      fr: 'Valais : demande de TOU',
      de: 'Wallis: Antrag auf TOU',
      it: 'Vallese: richiesta della TOU (in francese o tedesco)',
    },
    source: PAGE,
  },
  compulsory: {
    how: {
      en: 'You must tell the tax office yourself by 31 March of the next year, online: the link “TOU obligatoire” on the canton’s page. It then sends you a tax return.',
      fr: 'Vous devez vous annoncer vous-même au Service cantonal des contributions jusqu’au 31 mars de l’année suivante, en ligne : le lien « TOU obligatoire » sur la page du canton. Il vous envoie ensuite une déclaration d’impôt.',
      de: 'Du musst dich bis 31. März des Folgejahres selbst bei der Steuerverwaltung melden, online: über den Link «TOU obligatoire» auf der Seite des Kantons. Sie schickt dir dann eine Steuererklärung.',
      it: 'Devi annunciarti tu all’amministrazione fiscale entro il 31 marzo dell’anno dopo, online: con il link «TOU obligatoire» sulla pagina del Cantone. Ti manda poi una dichiarazione d’imposta.',
    },
    source: `${PAGE}; ${LF} p. 67 (art. 108c al. 4)`,
  },
  notes: [
    {
      text: {
        en: 'If you live with your partner without being married and have a child together, the tax office’s page says the TOU is compulsory for you too, whatever you earn. The law doesn’t name this case: ask the tax office.',
        fr: 'Si vous vivez en concubinage avec un enfant à charge, la page du Service cantonal des contributions dit que la TOU est obligatoire pour vous aussi, quel que soit votre salaire. La loi ne mentionne pas ce cas : demandez-lui.',
        de: 'Lebst du unverheiratet mit deinem Partner oder deiner Partnerin und einem gemeinsamen Kind zusammen, ist die TOU laut der Seite der Steuerverwaltung auch für dich obligatorisch, egal wie viel du verdienst. Das Gesetz nennt diesen Fall nicht: Frag bei ihr nach.',
        it: 'Se convivi senza essere sposato con il tuo partner e un figlio a carico, secondo la pagina dell’amministrazione fiscale la TOU è obbligatoria anche per te, qualunque sia il salario. La legge non cita questo caso: chiedi a lei.',
      },
      source: `${PAGE}; ${LF} p. 67 (art. 108c al. 1)`,
      unlessCompulsory: true,
    },
  ],
  facts: {
    ...FEDERAL_SOURCE_TAX,
    who: `${LF} p. 65 (art. 108 al. 1 and 2); ${GUIDE} p. 9; ${FEDERAL_SOURCE_TAX.who}`,
    benefits: `${LF} p. 66 (art. 108a al. 2 let. a and b)`,
    compulsoryCases: `${LF} p. 67 (art. 108c al. 1 and 3); ${PAGE}`,
    previousTou: `${LF} p. 67 (art. 108c al. 5), p. 68 (art. 108d al. 5); ${PAGE}`,
    onRequest: `${LF} p. 68 (art. 108d al. 1); ${PAGE}`,
    deadline: `${LF} p. 68 (art. 108d al. 3); ${PAGE}`,
    leaving: `${LF} p. 68 (art. 108d al. 3); ${PAGE}`,
    irrevocable: `${PAGE}; ${FEDERAL_SOURCE_TAX.irrevocable}`,
    everyYearAfter: `${LF} p. 68 (art. 108d al. 5); ${PAGE}`,
    spouseIncluded: `${LF} p. 68 (art. 108d al. 2); ${PAGE}`,
    withheldCredited: `${LF} p. 67 (art. 108c al. 6); ${PAGE}`,
    deductionsOnlyWithTou: `${LF} p. 68 (art. 108d al. 4)`,
    howToRequest: PAGE,
    mixedCouple: `${LF} p. 65 (art. 108 al. 2); ${FEDERAL_SOURCE_TAX.mixedCouple}`,
  },
};
