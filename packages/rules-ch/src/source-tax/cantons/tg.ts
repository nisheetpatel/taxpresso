// Thurgau's rules on tax at source (Quellensteuer) and the ordinary assessment after it
// (nachträgliche ordentliche Veranlagung, NOV), tax year 2026: the canton's tax law (StG), its tax
// ordinance (StV) and the tax office's practice (Thurgauer Steuerpraxis, StP). They name the other
// income and the wealth that make the assessment compulsory, and no amount, so none is given here. At
// exactly CHF 120,000 the law says it is compulsory ("erreicht oder übersteigt"), the ordinance only
// above it ("übersteigen"): the law is followed (docs/sources/tg/NOTES.md).
import { FEDERAL_SOURCE_TAX, type SourceTaxLaw } from '../law.js';

const STG = 'tg-na-law-steuergesetz';
const STV = 'tg-na-law-steuerverordnung';
const WHO = 'tg-na-stp-109-1-quellensteuerpflicht';
const TARIFFS = 'tg-na-stp-111-1-quellensteuertarife';
const CHANGES = 'tg-na-stp-113-2-nov-wechsel';
const COMPULSORY = 'tg-na-stp-113-3-nov-obligatorisch';
const REQUEST = 'tg-na-stp-113a-1-nov-antrag';
const RECALCULATION = 'tg-na-stp-113a-2-neuberechnung';

export const TG: SourceTaxLaw = {
  canton: 'TG',
  taxYear: 2026,
  model: { value: 'month', source: `${TARIFFS} (1.)` },
  tariffFile: 'tg-2026-source-tariff-ascii',
  church: {
    kind: 'answer',
    key: 'tg.church',
    payers: ['reformed', 'catholic'],
    couple: 'not_said',
    source: `${TARIFFS} (5.)`,
  },
  names: {
    tax: 'Quellensteuer',
    assessment: 'nachträgliche ordentliche Veranlagung',
    short: 'NOV',
  },
  gross: {
    value: 12_000_000,
    source: `${STG} p. 43 (§ 113 Abs. 1 Ziff. 1); ${COMPULSORY} (2.); ch-na-ordonnance-impot-source p. 5 (art. 9 al. 1 and 3)`,
  },
  otherIncome: {
    kind: 'not_published',
    also: {
      en: 'It names self-employment, old-age and survivors’ pensions, maintenance received, pay from abroad, and income from savings, securities and property.',
      fr: 'Il cite l’activité indépendante, les rentes de vieillesse et de survivants, les contributions d’entretien reçues, les salaires de l’étranger et le rendement de l’épargne, des titres et des immeubles.',
      de: 'Er nennt selbständige Erwerbstätigkeit, Altersrenten, Witwen- und Waisenrenten, erhaltene Unterhaltsbeiträge, Lohn aus dem Ausland und Erträge aus Erspartem, Wertschriften und Liegenschaften.',
      it: 'Cita l’attività indipendente, le rendite di vecchiaia e per superstiti, gli alimenti ricevuti, i salari dall’estero e i redditi di risparmi, titoli e immobili.',
    },
    source: `${STG} p. 43 (§ 113 Abs. 1 Ziff. 2); ${COMPULSORY} (1.)`,
  },
  wealth: {
    kind: 'not_published',
    source: `${STG} p. 43 (§ 113 Abs. 1 Ziff. 2); ${COMPULSORY} (1.)`,
  },
  request: {
    how: {
      en: 'Ask the canton’s tax administration (Steuerverwaltung Thurgau) in writing: it has a request form on its site. Say for which tax year, and sign it (both of you if you are married). It then sends you a tax return.',
      fr: 'Demandez-le par écrit à l’administration fiscale du canton (Steuerverwaltung Thurgau) : elle a un formulaire sur son site. Indiquez l’année fiscale et signez (tous les deux si vous êtes mariés). Elle vous envoie ensuite une déclaration d’impôt.',
      de: 'Verlang sie schriftlich bei der Steuerverwaltung Thurgau: Auf ihrer Website gibt es ein Antragsformular. Gib das Steuerjahr an und unterschreib den Antrag (wenn du verheiratet bist, beide). Danach schickt sie dir eine Steuererklärung.',
      it: 'Chiedila per scritto all’amministrazione fiscale del Cantone (Steuerverwaltung Thurgau): sul suo sito c’è un modulo. Indica l’anno fiscale e firma (entrambi, se sei sposato). Poi ti manda una dichiarazione d’imposta.',
    },
    url: 'https://steuerpraxis.tg.ch/steuerpraxis/2026-09/stp-113a-nr-1-nachtragliche-ordentliche-veranlagung-auf-antrag-bei-ansassigkeit-in-der-schweiz',
    label: {
      en: 'NOV on request: who, how and until when (Thurgau tax practice)',
      fr: 'NOV sur demande : qui, comment et jusqu’à quand (pratique fiscale thurgovienne)',
      de: 'NOV auf Antrag: wer, wie und bis wann (Thurgauer Steuerpraxis)',
      it: 'NOV su richiesta: chi, come ed entro quando (prassi fiscale turgoviese)',
    },
    source: `${REQUEST} (2.)`,
  },
  compulsory: {
    how: {
      en: 'With other income or wealth, you must ask the tax office for a tax return by 31 March of the next year. From CHF 120,000 of gross pay, the return comes by itself.',
      fr: 'Si vous avez d’autres revenus ou de la fortune, vous devez demander une déclaration d’impôt à l’office des impôts jusqu’au 31 mars de l’année suivante. Dès CHF 120 000 de salaire brut, elle vous est envoyée d’office.',
      de: 'Hast du anderes Einkommen oder Vermögen, musst du bis am 31. März des Folgejahres beim Steueramt eine Steuererklärung verlangen. Ab CHF 120’000 Bruttolohn kommt sie von selbst.',
      it: 'Se hai altri redditi o sostanza, devi chiedere una dichiarazione d’imposta all’ufficio delle imposte entro il 31 marzo dell’anno dopo. Da CHF 120’000 di salario lordo ti arriva d’ufficio.',
    },
    source: `${STG} p. 44 (§ 113 Abs. 3); ${COMPULSORY} (1. and 2.)`,
  },
  notes: [
    {
      text: {
        en: 'The tax taken at source includes the fire service levy (Feuerwehrersatzabgabe). The ordinary tax worked out here doesn’t: the ordinary assessment can look that much better than it is.',
        fr: 'L’impôt à la source comprend la taxe d’exemption du service du feu (Feuerwehrersatzabgabe). L’impôt ordinaire calculé ici ne la comprend pas : la taxation ordinaire peut paraître plus avantageuse d’autant.',
        de: 'In der Quellensteuer ist die Feuerwehrersatzabgabe enthalten, in der hier berechneten ordentlichen Steuer nicht: Die ordentliche Veranlagung kann um diesen Betrag besser aussehen, als sie ist.',
        it: 'L’imposta alla fonte comprende la tassa d’esenzione dal servizio pompieri (Feuerwehrersatzabgabe). L’imposta ordinaria calcolata qui no: la tassazione ordinaria può quindi sembrare più conveniente di quell’importo.',
      },
      source: `${STV} p. 10 (§ 22 Abs. 1)`,
    },
    {
      text: {
        en: 'The tax credit for minor children (Steuergutschrift) is yours without an ordinary assessment too: ask for a new calculation of the tax at source (Neuberechnung) by 31 March of the next year.',
        fr: 'Le crédit d’impôt pour enfants mineurs (Steuergutschrift) vous revient aussi sans taxation ordinaire : demandez un nouveau calcul de l’impôt à la source (Neuberechnung) jusqu’au 31 mars de l’année suivante.',
        de: 'Die Steuergutschrift für minderjährige Kinder erhältst du auch ohne ordentliche Veranlagung: Verlang bis am 31. März des Folgejahres eine Neuberechnung der Quellensteuer.',
        it: 'Il credito d’imposta per i figli minorenni (Steuergutschrift) ti spetta anche senza tassazione ordinaria: chiedi un nuovo calcolo dell’imposta alla fonte (Neuberechnung) entro il 31 marzo dell’anno dopo.',
      },
      source: `${STV} p. 10 (§ 22 Abs. 2 Ziff. 4); ${RECALCULATION} (1. and 2.)`,
      unlessCompulsory: true,
    },
  ],
  facts: {
    ...FEDERAL_SOURCE_TAX,
    who: `${STG} p. 42 (§ 109 Abs. 1); ${WHO} (1.)`,
    compulsoryCases: `${STG} p. 43 (§ 113 Abs. 1 and 2); ${COMPULSORY} (1. and 2.)`,
    previousTou: `${STG} p. 44 (§ 113 Abs. 4); ${COMPULSORY} (2.)`,
    onRequest: `${STG} p. 44 (§ 113a Abs. 1); ${REQUEST} (1.)`,
    deadline: `${STG} p. 44 (§ 113a Abs. 3); ${REQUEST} (2.)`,
    leaving: `${STG} p. 44 (§ 113a Abs. 3); ${REQUEST} (2.)`,
    irrevocable: `${REQUEST} (1.)`,
    everyYearAfter: `${STG} p. 44 (§ 113a Abs. 5); ${REQUEST} (1.)`,
    spouseIncluded: `${STG} p. 44 (§ 113a Abs. 2); ${REQUEST} (1.)`,
    withheldCredited: `${STG} p. 44 (§ 113 Abs. 5); ${REQUEST} (3.)`,
    deductionsOnlyWithTou: `${STG} p. 44 (§ 113a Abs. 4); ${REQUEST} (1.)`,
    howToRequest: `${REQUEST} (2.)`,
    backToSource: `${CHANGES} (2.)`,
    toOrdinary: `${CHANGES} (1.)`,
    mixedCouple: `${STG} p. 42 (§ 109 Abs. 2); ${WHO} (2.)`,
  },
};
