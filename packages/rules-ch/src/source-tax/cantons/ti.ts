// Ticino's rules on tax at source (imposta alla fonte) and the ordinary assessment after it
// (tassazione ordinaria ulteriore, TOU), tax year 2026: the canton's tax law (LT), its directive of
// December 2025 and its web page on corrections of the tax at source.
//
// The directive (p. 20) and the page say a salary that "supera" CHF 120,000; the law (art. 108 cpv.
// 1 lett. a: "raggiunge o supera") and the federal ordinance (at least) win.
import { FEDERAL_SOURCE_TAX, type SourceTaxLaw } from '../law.js';

const LT = 'ti-2026-law-lt-640-100';
const DIR = 'ti-2026-source-tax-directive';
const PAGE = 'ti-na-source-tax-rectification';

export const TI: SourceTaxLaw = {
  canton: 'TI',
  taxYear: 2026,
  model: { value: 'year', source: `${DIR} p. 18 (ch. 2.4)` },
  tariffFile: 'ti-2026-source-tariff-ascii',
  church: { kind: 'none', source: `${LT} p. 37 (art. 106 cpv. 1); ti-2026-source-tariff-ascii` },
  names: {
    tax: 'imposta alla fonte',
    assessment: 'tassazione ordinaria ulteriore',
    short: 'TOU',
  },
  gross: {
    value: 12_000_000,
    source: `${LT} p. 38 (art. 108 cpv. 1 lett. a); ch-na-ordonnance-impot-source p. 5 (art. 9 al. 1 and 3); ${DIR} p. 20 (ch. 2.5)`,
  },
  otherIncome: { kind: 'above', centimes: 300_000, source: `${DIR} p. 20 (ch. 2.5)` },
  wealth: {
    kind: 'above',
    centimes: 20_000_000,
    basis: 'not_said',
    also: {
      en: 'Ticino doesn’t say whether that is before or after debts: if it matters for you, ask the tax office.',
      fr: 'Le Tessin ne dit pas si c’est avant ou après déduction des dettes : si cela change la réponse pour vous, demandez à l’office des impôts.',
      de: 'Der Kanton Tessin sagt nicht, ob vor oder nach Abzug der Schulden: Wenn es für dich einen Unterschied macht, frag das Steueramt.',
      it: 'Il Ticino non dice se prima o dopo la deduzione dei debiti: se per te fa differenza, chiedi all’ufficio delle imposte.',
    },
    source: `${DIR} p. 20 (ch. 2.5)`,
  },
  request: {
    how: {
      en: 'Only online: open the canton’s page and fill in “Richiesta online 2”. A request on paper is sent back.',
      fr: 'Uniquement en ligne : ouvrez la page du canton et remplissez « Richiesta online 2 ». Une demande sur papier vous est renvoyée.',
      de: 'Nur online: Öffne die Seite des Kantons und fülle «Richiesta online 2» aus. Ein Antrag auf Papier wird zurückgeschickt.',
      it: 'Solo online: apri la pagina del Cantone e compila la «Richiesta online 2». Una richiesta su carta viene rimandata indietro.',
    },
    url: 'https://www4.ti.ch/index.php?id=127378',
    label: {
      en: 'Ticino: request for the TOU (in Italian)',
      fr: 'Tessin : demande de TOU (en italien)',
      de: 'Tessin: Antrag auf TOU (auf Italienisch)',
      it: 'Ticino: richiesta di tassazione ordinaria ulteriore',
    },
    source: `${PAGE}; ${DIR} p. 21 (ch. 2.5)`,
  },
  compulsory: {
    how: {
      en: 'If you have other income or wealth not taxed at source, you must ask for a tax return by 31 March of the next year, with “Richiesta online 2” on the canton’s page.',
      fr: 'Si vous avez d’autres revenus ou de la fortune non imposés à la source, vous devez demander une déclaration d’impôt jusqu’au 31 mars de l’année suivante, avec « Richiesta online 2 » sur la page du canton.',
      de: 'Hast du anderes Einkommen oder Vermögen, das nicht an der Quelle besteuert wird, musst du bis 31. März des Folgejahres eine Steuererklärung verlangen, mit «Richiesta online 2» auf der Seite des Kantons.',
      it: 'Se hai altri redditi o sostanza non tassati alla fonte, devi chiedere una dichiarazione d’imposta entro il 31 marzo dell’anno dopo, con la «Richiesta online 2» sulla pagina del Cantone.',
    },
    source: `${LT} p. 39 (art. 108 cpv. 4); ${PAGE}`,
  },
  notes: [
    {
      text: {
        en: 'With a B permit, there may be a simpler way: Ticino’s page says you can ask for a new calculation of the tax at source (ricalcolo) that counts what you paid into pillar 3a, a pension fund buy-in or alimony, without the TOU, by the same date and also with “Richiesta online 2”. But the canton’s law says nothing more is deducted without the TOU. Ask the tax office before you send it: a request can’t be withdrawn.',
        fr: 'Avec un permis B, il y a peut-être plus simple : la page du Tessin dit que vous pouvez demander un nouveau calcul de l’impôt à la source (ricalcolo) qui tient compte de vos versements au pilier 3a, d’un rachat LPP ou de pensions alimentaires, sans TOU, dans le même délai et aussi avec « Richiesta online 2 ». Mais la loi du canton dit que rien de plus n’est déduit sans TOU. Demandez à l’office des impôts avant de l’envoyer : une demande ne peut pas être retirée.',
        de: 'Mit einer B-Bewilligung geht es vielleicht einfacher: Laut der Seite des Kantons Tessin kannst du eine Neuberechnung der Quellensteuer (ricalcolo) verlangen, die Einzahlungen in die Säule 3a, einen Einkauf in die Pensionskasse oder Unterhaltsbeiträge berücksichtigt, ohne TOU, bis zum selben Datum und auch mit «Richiesta online 2». Das Gesetz des Kantons sagt aber, dass ohne TOU nichts weiter abgezogen wird. Frag das Steueramt, bevor du sie abschickst: Ein Antrag kann nicht zurückgezogen werden.',
        it: 'Con un permesso B forse c’è una via più semplice: secondo la pagina del Cantone puoi chiedere il ricalcolo dell’imposta alla fonte, che tiene conto dei versamenti nel pilastro 3a, di un riscatto nel 2° pilastro o degli alimenti, senza TOU, entro la stessa data e sempre con la «Richiesta online 2». La legge del Cantone però dice che senza TOU non sono concesse altre deduzioni. Chiedi all’ufficio delle imposte prima di inviarla: una richiesta non può essere ritirata.',
      },
      source: `${PAGE}; ${LT} p. 39 (art. 109 cpv. 4)`,
      unlessCompulsory: true,
    },
  ],
  facts: {
    ...FEDERAL_SOURCE_TAX,
    who: `${LT} p. 37 (art. 104 cpv. 1 and 2); ${FEDERAL_SOURCE_TAX.who}`,
    compulsoryCases: `${LT} p. 38 (art. 108 cpv. 1 and 3); ${DIR} p. 20 (ch. 2.5)`,
    previousTou: `${LT} p. 39 (art. 108 cpv. 5)`,
    onRequest: `${LT} p. 39 (art. 109 cpv. 1); ${DIR} p. 20 (ch. 2.5)`,
    deadline: `${LT} p. 39 (art. 109 cpv. 3); ${PAGE}`,
    leaving: `${LT} p. 39 (art. 109 cpv. 3)`,
    irrevocable: `${DIR} p. 20 (ch. 2.5); ${PAGE}`,
    everyYearAfter: `${LT} p. 39 (art. 109 cpv. 5); ${DIR} p. 20 (ch. 2.5)`,
    spouseIncluded: `${LT} p. 39 (art. 109 cpv. 2)`,
    withheldCredited: `${LT} p. 39 (art. 108 cpv. 6); ${PAGE}`,
    deductionsOnlyWithTou: `${LT} p. 39 (art. 109 cpv. 4)`,
    howToRequest: `${PAGE}; ${DIR} p. 21 (ch. 2.5)`,
  },
};
