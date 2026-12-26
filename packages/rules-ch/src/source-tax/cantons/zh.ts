// Zurich's rules on tax at source (Quellensteuer) and the ordinary assessment after it, tax year
// 2026, from the cantonal tax office's leaflet for employees (Zürcher Steuerbuch Nr. 87.3) and the
// tax law. The canton's web page words the limits "über" (more than); the leaflet and the note sent
// with the return say "mindestens" (at least), and they win (docs/sources/zh/NOTES.md).
import { FEDERAL_SOURCE_TAX, type SourceTaxLaw } from '../law.js';

const LEAFLET = 'zh-na-source-tax-merkblatt-arbeitnehmende';
const PAGE = 'zh-na-source-tax-nov-antrag';

export const ZH: SourceTaxLaw = {
  canton: 'ZH',
  taxYear: 2026,
  model: { value: 'month', source: `${LEAFLET} p. 2 (Rz. 5)` },
  tariffFile: 'zh-2026-source-tariff-ascii',
  church: {
    kind: 'answer',
    key: 'zh.church',
    payers: ['reformed', 'catholic', 'christ_catholic'],
    couple: 'own',
    source: `${LEAFLET} p. 3 (Rz. 8)`,
  },
  names: {
    tax: 'Quellensteuer',
    assessment: 'nachträgliche ordentliche Veranlagung',
    short: 'NOV',
  },
  gross: { value: 12_000_000, source: `${LEAFLET} p. 3 and 4 (Rz. 13)` },
  otherIncome: {
    kind: 'at_least',
    centimes: 300_000,
    also: {
      en: 'Claiming withholding tax (Verrechnungssteuer) back counts too, whatever the amount.',
      fr: 'Demander le remboursement de l’impôt anticipé (Verrechnungssteuer) compte aussi, quel que soit le montant.',
      de: 'Auch wer Verrechnungssteuer zurückfordert, gehört dazu, egal wie viel.',
      it: 'Conta anche chi chiede il rimborso dell’imposta preventiva (Verrechnungssteuer), per qualsiasi importo.',
    },
    source: `${LEAFLET} p. 4 (Rz. 14)`,
  },
  wealth: {
    kind: 'at_least',
    centimes: 8_000_000,
    coupleCentimes: 16_000_000,
    also: {
      en: 'Debts and allowances are not taken off here.',
      fr: 'Ici, ni les dettes ni les déductions ne sont retranchées.',
      de: 'Schulden und Abzüge zählen hier nicht.',
      it: 'Qui debiti e deduzioni non si tolgono.',
    },
    source: `${LEAFLET} p. 4 (Rz. 14)`,
  },
  request: {
    how: {
      en: 'Ask online on ZHServices, the canton’s portal: you need an account and a Swiss address. If you are married, both of you must send it.',
      fr: 'Demandez-la en ligne sur ZHServices, le portail du canton : il faut un compte et une adresse en Suisse. Si vous êtes marié, les deux conjoints doivent l’envoyer.',
      de: 'Beantrage sie online auf ZHServices, dem Portal des Kantons: Du brauchst ein Konto und eine Adresse in der Schweiz. Wenn du verheiratet bist, müsst ihr beide den Antrag einreichen.',
      it: 'Chiedila online su ZHServices, il portale del Cantone: servono un conto e un indirizzo in Svizzera. Se sei sposato, dovete inviarla entrambi.',
    },
    url: 'https://www.zh.ch/de/steuern-finanzen/steuern/quellensteuer/nachtraegliche-ordentliche-veranlagung-oder-quellensteuerkorrekt.html',
    label: {
      en: 'Asking for the NOV (zh.ch)',
      fr: 'Demander la NOV (zh.ch)',
      de: 'NOV beantragen (zh.ch)',
      it: 'Chiedere la NOV (zh.ch)',
    },
    source: `${LEAFLET} p. 4 (Rz. 15); ${PAGE}`,
  },
  compulsory: {
    how: {
      en: 'If your pay reaches the limit, your commune sends you a tax return. If other income, wealth or withholding tax to claim back makes it compulsory, you must ask for it yourself on ZHServices.',
      fr: 'Si votre salaire atteint la limite, votre commune vous envoie une déclaration d’impôt. Si ce sont d’autres revenus, la fortune ou un impôt anticipé à récupérer, vous devez la demander vous-même sur ZHServices.',
      de: 'Erreicht dein Lohn die Grenze, schickt dir deine Gemeinde eine Steuererklärung. Bei anderem Einkommen, Vermögen oder Verrechnungssteuer musst du sie selbst auf ZHServices beantragen.',
      it: 'Se il tuo salario raggiunge il limite, il Comune ti manda una dichiarazione d’imposta. Se dipende da altri redditi, dalla sostanza o dall’imposta preventiva da recuperare, devi chiederla tu su ZHServices.',
    },
    source: `${LEAFLET} p. 4 and 6 (Rz. 14 and 20)`,
  },
  notes: [],
  facts: {
    ...FEDERAL_SOURCE_TAX,
    compulsoryCases: `${LEAFLET} p. 3 and 4 (Rz. 13 and 14)`,
    onRequest: `${LEAFLET} p. 4 (Rz. 15)`,
    deadline: `${LEAFLET} p. 4 (Rz. 15)`,
    irrevocable: `${LEAFLET} p. 4 (Rz. 15)`,
    everyYearAfter: `${LEAFLET} p. 4 and 5 (Rz. 13, 14 and 15)`,
    withheldCredited: `${LEAFLET} p. 6 (Rz. 22)`,
    howToRequest: `${LEAFLET} p. 4 (Rz. 15); ${PAGE}`,
    partYear: `${LEAFLET} p. 4 (Rz. 13)`,
  },
};
