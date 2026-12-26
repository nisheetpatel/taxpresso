// Zug's rules on tax at source (Quellensteuer) and the ordinary assessment after it (nachträgliche
// ordentliche Veranlagung, NOV), tax year 2026: the canton's tax law (StG), its overview of the NOV
// (Anhang II) and its request form 250.
import { FEDERAL_SOURCE_TAX, type SourceTaxLaw } from '../law.js';

const STG = 'zg-2026-law-steuergesetz';
const OVERVIEW = 'zg-2026-source-tax-nov-uebersicht';
const FORM = 'zg-na-source-tax-nov-antrag';

export const ZG: SourceTaxLaw = {
  canton: 'ZG',
  taxYear: 2026,
  model: { value: 'month', source: 'zg-2026-source-tax-tarif-an p. 1 (Monatstarif)' },
  tariffFile: 'zg-2026-source-tariff-ascii',
  church: {
    kind: 'answer',
    key: 'zg.church',
    payers: ['catholic', 'reformed'],
    // The church tax of a mixed marriage is shared (§ 169 Abs. 2); the tariff for it isn't said.
    couple: 'not_said',
    source: `${STG} p. 84 (§ 169 Abs. 1 and 2)`,
  },
  names: {
    tax: 'Quellensteuer',
    assessment: 'nachträgliche ordentliche Veranlagung',
    short: 'NOV',
  },
  gross: { value: 12_000_000, source: `${OVERVIEW} p. 1; ${STG} p. 52 (§ 86 Abs. 1 Bst. a)` },
  otherIncome: {
    kind: 'at_least',
    centimes: 200_000,
    source: `${OVERVIEW} p. 1 (note 1); ${STG} p. 52 (§ 86 Abs. 1 Bst. b)`,
  },
  wealth: {
    kind: 'at_least',
    centimes: 10_000_000,
    also: {
      en: 'That is what is left after your debts and the tax-free amount (CHF 200,000, or CHF 400,000 for a couple, and CHF 100,000 per minor child).',
      fr: 'C’est ce qui reste après vos dettes et le montant exonéré (CHF 200 000, ou CHF 400 000 pour un couple, plus CHF 100 000 par enfant mineur).',
      de: 'Das ist, was nach deinen Schulden und dem steuerfreien Betrag bleibt (CHF 200’000, für ein Paar CHF 400’000, dazu CHF 100’000 pro minderjähriges Kind).',
      it: 'È ciò che resta dopo i debiti e l’importo esente (CHF 200’000, o CHF 400’000 per una coppia, più CHF 100’000 per ogni figlio minorenne).',
    },
    source: `${OVERVIEW} p. 1 (note 1); ${STG} p. 30 (§ 43 and 44 Abs. 1)`,
  },
  request: {
    how: {
      en: 'Fill in form 250, sign it (both of you if you are married) and send it to the tax administration: Steuerverwaltung, Gruppe Quellensteuer, Bahnhofstrasse 26, 6300 Zug.',
      fr: 'Remplissez le formulaire 250, signez-le (tous les deux si vous êtes mariés) et envoyez-le à l’administration fiscale : Steuerverwaltung, Gruppe Quellensteuer, Bahnhofstrasse 26, 6300 Zoug.',
      de: 'Fülle das Formular 250 aus, unterschreibe es (wenn du verheiratet bist, beide) und schick es an die Steuerverwaltung, Gruppe Quellensteuer, Bahnhofstrasse 26, 6300 Zug.',
      it: 'Compila il modulo 250, firmalo (entrambi, se sei sposato) e mandalo all’amministrazione fiscale: Steuerverwaltung, Gruppe Quellensteuer, Bahnhofstrasse 26, 6300 Zugo.',
    },
    url: 'https://cdn.zg.ch/dam/jcr:8c0b5334-bfc5-4d82-906f-27473b70777d/2026_form_250_NOV_Antrag_def.26.11.25.pdf',
    label: {
      en: 'NOV request form 250 (Zug tax administration)',
      fr: 'Formulaire de demande de NOV 250 (administration fiscale de Zoug)',
      de: 'Antrag auf NOV, Formular 250 (Steuerverwaltung Zug)',
      it: 'Modulo di richiesta della NOV 250 (amministrazione fiscale di Zugo)',
    },
    source: `${FORM} p. 1; zg-2026-source-tax-tarif-an p. 1`,
  },
  compulsory: {
    how: {
      en: 'From CHF 120,000 gross, there is nothing to ask for. With other income or wealth, you must ask the tax administration for a tax return by 31 March of the next year. Form 250 does it.',
      fr: 'Dès CHF 120 000 bruts, vous n’avez rien à demander. Si vous avez d’autres revenus ou de la fortune, vous devez demander une déclaration d’impôt à l’administration fiscale jusqu’au 31 mars de l’année suivante. Le formulaire 250 suffit.',
      de: 'Ab CHF 120’000 brutto musst du nichts beantragen. Hast du anderes Einkommen oder Vermögen, musst du bis 31. März des Folgejahres bei der Steuerverwaltung eine Steuererklärung verlangen. Das geht mit Formular 250.',
      it: 'Da CHF 120’000 lordi non devi chiedere niente. Se hai altri redditi o sostanza, devi chiedere una dichiarazione d’imposta all’amministrazione fiscale entro il 31 marzo dell’anno dopo. Basta il modulo 250.',
    },
    source: `${OVERVIEW} p. 1; ${STG} p. 53 (§ 86 Abs. 3); ${FORM} p. 1`,
  },
  notes: [],
  facts: {
    ...FEDERAL_SOURCE_TAX,
    compulsoryCases: `${OVERVIEW} p. 1; ${STG} p. 52 (§ 86 Abs. 1 and 2)`,
    previousTou: `${STG} p. 53 (§ 86 Abs. 4); ${OVERVIEW} p. 1`,
    onRequest: `${STG} p. 53 (§ 87 Abs. 1); ${OVERVIEW} p. 1`,
    deadline: `${STG} p. 53 (§ 87 Abs. 3); ${FORM} p. 1`,
    leaving: `${STG} p. 53 (§ 87 Abs. 3); ${OVERVIEW} p. 1`,
    everyYearAfter: `${STG} p. 53 (§ 87 Abs. 5); ${FORM} p. 1`,
    spouseIncluded: `${STG} p. 53 (§ 87 Abs. 2); ${OVERVIEW} p. 1`,
    withheldCredited: `${STG} p. 53 (§ 86 Abs. 5); ${OVERVIEW} p. 1`,
    deductionsOnlyWithTou: `${STG} p. 53 (§ 87 Abs. 4)`,
    howToRequest: `${FORM} p. 1`,
  },
};
