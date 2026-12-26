// Solothurn's rules on tax at source (Quellensteuer) and the ordinary assessment after it
// (nachträgliche ordentliche Veranlagung, NOV), tax year 2026: the canton's tax law (StG) and its
// regulation on tax at source (Steuerverordnung Nr. 3). The canton's own page and its form for the
// request couldn't be had (docs/sources/so/NOTES.md, Gaps): the request is in writing, as the
// regulation says. The law names other income and wealth without an amount.
import { FEDERAL_SOURCE_TAX, type SourceTaxLaw } from '../law.js';

const STG = 'so-2026-law-steuergesetz';
const STVO3 = 'so-na-law-steuerverordnung-3-quellensteuer';

export const SO: SourceTaxLaw = {
  canton: 'SO',
  taxYear: 2026,
  model: { value: 'month', source: 'ch-na-is-circulaire-45-annexe-3-modeles p. 1' },
  tariffFile: 'so-2026-source-tariff-ascii',
  church: {
    kind: 'answer',
    key: 'so.church',
    payers: ['reformed', 'catholic', 'christ_catholic'],
    couple: 'own',
    source: `${STVO3} p. 2 (§ 1 Abs. 5)`,
  },
  names: {
    tax: 'Quellensteuer',
    assessment: 'nachträgliche ordentliche Veranlagung',
    short: 'NOV',
  },
  // "den vom Eidgenössischen Finanzdepartement festgelegten Betrag": each spouse's own pay.
  gross: {
    value: 12_000_000,
    source: `${STG} p. 51 (§ 114quinquies Abs. 1 Bst. a); ${STVO3} p. 3 (§ 5 Abs. 2); ch-na-ordonnance-impot-source p. 5 (art. 9 al. 1 and 3)`,
  },
  otherIncome: {
    kind: 'not_published',
    source: `${STG} p. 51 (§ 114quinquies Abs. 1 Bst. b)`,
  },
  wealth: { kind: 'not_published', source: `${STG} p. 51 (§ 114quinquies Abs. 1 Bst. b)` },
  request: {
    how: {
      en: 'Write to the cantonal tax office (Kantonales Steueramt) and ask for the NOV. The canton’s regulation asks for a written request; once made, you can’t withdraw it.',
      fr: 'Écrivez à l’office cantonal des impôts (Kantonales Steueramt) et demandez la NOV. Le règlement du canton veut une demande écrite ; une fois faite, vous ne pouvez plus la retirer.',
      de: 'Schreib dem Kantonalen Steueramt und verlange die NOV. Die Steuerverordnung des Kantons verlangt einen schriftlichen Antrag; einmal gestellt, kannst du ihn nicht mehr zurückziehen.',
      it: 'Scrivi all’ufficio cantonale delle imposte (Kantonales Steueramt) e chiedi la NOV. Il regolamento del Cantone vuole una richiesta scritta; una volta fatta, non puoi più ritirarla.',
    },
    url: 'https://bgs.so.ch/api/de/versions/5537/pdf_file_with_annexes',
    label: {
      en: 'Solothurn’s regulation on tax at source (StVO 3), § 6, p. 3 (in German)',
      fr: 'Règlement soleurois sur l’impôt à la source (StVO 3), § 6, p. 3 (en allemand)',
      de: 'Steuerverordnung Nr. 3 des Kantons Solothurn, § 6, S. 3',
      it: 'Regolamento solettese sull’imposta alla fonte (StVO 3), § 6, p. 3 (in tedesco)',
    },
    source: `${STVO3} p. 3 (§ 6 Abs. 1)`,
  },
  compulsory: {
    how: {
      en: 'Because of your pay, the law gives you nothing to ask for. Because of other income or wealth, you must ask the tax office for the tax return form by 31 March of the next year.',
      fr: 'À cause de votre salaire, la loi ne vous demande aucune démarche. À cause d’autres revenus ou de votre fortune, vous devez demander le formulaire de déclaration à l’office des impôts jusqu’au 31 mars de l’année suivante.',
      de: 'Wegen deines Lohns musst du laut Gesetz nichts beantragen. Wegen anderer Einkünfte oder deines Vermögens musst du das Formular für die Steuererklärung bis 31. März des Folgejahres beim Steueramt verlangen.',
      it: 'Per il tuo salario, la legge non ti chiede nessun passo. Per altri redditi o per la tua sostanza, devi chiedere il modulo della dichiarazione all’ufficio delle imposte entro il 31 marzo dell’anno dopo.',
    },
    source: `${STG} p. 51 (§ 114quinquies Abs. 1 and 3)`,
  },
  notes: [
    {
      text: {
        en: 'The tax taken at source includes the fire service levy (Feuerwehrersatzabgabe), half of it for each spouse when both work: the comparison doesn’t count it. If you don’t owe it, ask the cantonal tax office to give it back by the end of March of the next year, with a confirmation from your commune.',
        fr: 'L’impôt à la source comprend la taxe d’exemption du service du feu (Feuerwehrersatzabgabe), la moitié pour chaque conjoint quand les deux travaillent : la comparaison n’en tient pas compte. Si vous ne la devez pas, demandez à l’office cantonal des impôts de la rembourser jusqu’à fin mars de l’année suivante, avec une attestation de votre commune.',
        de: 'In der Quellensteuer ist die Feuerwehrersatzabgabe enthalten, für jeden Ehegatten die Hälfte, wenn beide arbeiten: Der Vergleich zählt sie nicht mit. Schuldest du sie nicht, verlange sie bis Ende März des Folgejahres beim Kantonalen Steueramt zurück, mit einer Bescheinigung deiner Gemeinde.',
        it: 'L’imposta alla fonte comprende la tassa d’esenzione dal servizio pompieri (Feuerwehrersatzabgabe), metà per ogni coniuge se lavorate entrambi: il confronto non ne tiene conto. Se non la devi, chiedi il rimborso all’ufficio cantonale delle imposte entro la fine di marzo dell’anno dopo, con un attestato del tuo Comune.',
      },
      source: `${STVO3} p. 2 (§ 1 Abs. 6), p. 8 (§ 18 Abs. 2 and 3)`,
    },
  ],
  facts: {
    ...FEDERAL_SOURCE_TAX,
    who: `${STG} p. 50 (§ 114); ${FEDERAL_SOURCE_TAX.who}`,
    benefits: `${STG} p. 50 (§ 114bis Abs. 2); ${STVO3} p. 2 (§ 2)`,
    compulsoryCases: `${STG} p. 51 (§ 114quinquies Abs. 1 and 2); ${STVO3} p. 3 (§ 5)`,
    previousTou: `${STG} p. 51 (§ 114quinquies Abs. 4, § 114sexies Abs. 5); ${STVO3} p. 3 (§ 5 Abs. 3)`,
    backToSource: `${STVO3} p. 4 (§ 7 Abs. 1ter and 2)`,
    onRequest: `${STG} p. 51 (§ 114sexies Abs. 1); ${STVO3} p. 3 (§ 6 Abs. 1)`,
    deadline: `${STG} p. 51 (§ 114sexies Abs. 3); ${STVO3} p. 3 (§ 6 Abs. 1)`,
    leaving: `${STG} p. 51 (§ 114sexies Abs. 3)`,
    irrevocable: `${STVO3} p. 3 (§ 6 Abs. 1)`,
    everyYearAfter: `${STG} p. 51 (§ 114quinquies Abs. 4, § 114sexies Abs. 5)`,
    spouseIncluded: `${STG} p. 51 (§ 114sexies Abs. 2)`,
    withheldCredited: `${STG} p. 51 (§ 114quinquies Abs. 5, § 114sexies Abs. 5)`,
    deductionsOnlyWithTou: `${STG} p. 51 (§ 114sexies Abs. 4)`,
    howToRequest: `${STVO3} p. 3 (§ 6 Abs. 1)`,
    toOrdinary: `${STVO3} p. 4 (§ 7 Abs. 1 and 1bis)`,
    partYear: `${STVO3} p. 3 (§ 5 Abs. 4); ${STG} p. 34 (§ 74 Abs. 3)`,
  },
};
