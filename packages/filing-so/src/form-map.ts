// The Solothurn return (Steuererklärung natürliche Personen) as far as the official documents
// describe it. The form, its guide (Wegleitung) and the canton's pages couldn't be had: so.ch did not
// answer (docs/sources/so/NOTES.md, Gaps). What there is: the tax law and its regulations, which name
// every income, deduction and asset. So each line here carries the law's own term with its article,
// in the order of the law: the income (StG §§ 21 to 32), the deductions (§§ 33 to 41), the social
// deductions and the taxable income (§ 43), the wealth (§§ 60 to 71), and the lump sums, taxed apart
// (§ 47).
//
// No line has a number: a line without a `code` shows none, so nobody looks for one on the form. The
// map is flagged provisional and its note says all this. The federal tax has no lines of its own:
// the shared engine works it out from the same ones.
import { lumpSumRubric, lumpSumSection, type LumpSumPlace } from '@taxpresso/filing-ge';
import type {
  FormColumn,
  FormMap,
  FormPage,
  FormPart,
  FormRubric,
  FormSection,
  Gloss,
  RubricNature,
} from '@taxpresso/filing-ge';
import { label, type Text } from '@taxpresso/rules-ch';
import { ASSETS, DEDUCTIONS, INCOME, RUBRICS, SOCIAL, type RubricCode } from '@taxpresso/rules-so';

export const SO_PAGE_IDS = ['EK', 'AB', 'SO', 'VM', 'KA'] as const;
export type SoPageId = (typeof SO_PAGE_IDS)[number];

const LAW = 'so-2026-law-steuergesetz';

const ONE: readonly FormColumn[] = ['amount'];
const WEALTH: readonly FormColumn[] = ['wealth'];
/** Lines with an amount for each person. */
export const PER_PERSON: ReadonlySet<string> = new Set<RubricCode>([
  'lohn',
  'nebenerwerb',
  'selbstaendig',
  'familienzulagen',
  'rente-ahv',
  'rente-bvg',
  'rente-andere',
  'ersatz-alv',
  'ersatz-taggeld',
  'fahrkosten',
  'verpflegung',
  'berufskosten',
  'nebenerwerb-kosten',
  'weiterbildung',
  'bvg-einkauf',
  'saeule3a',
]);
/** Worked out by a rule from the household, not from a document: to check, not to look up. */
const COMPUTED: ReadonlySet<string> = new Set<RubricCode>([
  'zweitverdienst',
  'kinderabzug',
  'rentnerabzug',
  'freibetrag',
  'freibetrag-kinder',
]);

/** Which part of a page a line is in. */
const SECTION: Record<RubricCode, string> = {
  lohn: 'erwerb',
  nebenerwerb: 'erwerb',
  selbstaendig: 'erwerb',
  familienzulagen: 'erwerb',
  'rente-ahv': 'vorsorge',
  'rente-bvg': 'vorsorge',
  'rente-andere': 'vorsorge',
  'ersatz-alv': 'vorsorge',
  'ersatz-taggeld': 'vorsorge',
  wertschriften: 'wertschriften',
  'alimente-erhalten': 'uebrige',
  'kinderalimente-erhalten': 'uebrige',
  uebrige: 'uebrige',
  mietwert: 'wohnen',
  fahrkosten: 'berufskosten',
  verpflegung: 'berufskosten',
  berufskosten: 'berufskosten',
  'nebenerwerb-kosten': 'berufskosten',
  verluste: 'erwerb',
  vermoegensverwaltung: 'vermoegen',
  'liegenschaft-unterhalt': 'vermoegen',
  schuldzinsen: 'allgemeine',
  zweitverdienst: 'allgemeine',
  kinderbetreuung: 'allgemeine',
  'alimente-bezahlt': 'allgemeine',
  'kinderalimente-bezahlt': 'allgemeine',
  'bvg-einkauf': 'allgemeine',
  saeule3a: 'allgemeine',
  parteien: 'allgemeine',
  weiterbildung: 'allgemeine',
  versicherung: 'allgemeine',
  krankheit: 'allgemeine',
  spenden: 'allgemeine',
  kinderabzug: 'sozialabzuege',
  rentnerabzug: 'sozialabzuege',
  'wertschriften-vermoegen': 'aktiven',
  bargeld: 'aktiven',
  lebensversicherung: 'aktiven',
  fahrzeuge: 'aktiven',
  'uebriges-vermoegen': 'aktiven',
  liegenschaft: 'aktiven',
  geschaeftsvermoegen: 'aktiven',
  schulden: 'schulden',
  freibetrag: 'steuerfrei',
  'freibetrag-kinder': 'steuerfrei',
};

function line(key: RubricCode): FormRubric<SoPageId> {
  const r = RUBRICS[key];
  const page: SoPageId = INCOME.has(key)
    ? 'EK'
    : DEDUCTIONS.has(key)
      ? 'AB'
      : SOCIAL.has(key)
        ? 'SO'
        : 'VM';
  const nature: RubricNature = INCOME.has(key)
    ? 'income'
    : ASSETS.has(key)
      ? 'wealth'
      : 'deduction';
  return {
    key,
    page,
    section: SECTION[key],
    person: 'household',
    label: r.term,
    gloss: frTypo(r.gloss),
    nature,
    role: COMPUTED.has(key) ? 'computed' : 'input',
    format: 'money',
    columns: page === 'VM' ? WEALTH : ONE,
    ...(PER_PERSON.has(key) ? { parts: ['A', 'B'] as const satisfies readonly FormPart[] } : {}),
    supported: true,
    source: r.source,
  };
}

/** French typography: a no-break space before a colon and a percent sign. */
const frTypo = (x: Gloss): Gloss => ({
  ...x,
  fr: x.fr.replace(/ ?: /g, '\u00a0: ').replace(/ %/g, '\u00a0%'),
});

const total = (
  key: string,
  page: SoPageId,
  label_: string,
  en: string,
  fr: string,
  source: string,
): FormRubric<SoPageId> => ({
  key,
  page,
  section: 'total',
  person: 'household',
  label: label_,
  gloss: frTypo(label(en, fr)),
  nature: page === 'VM' ? 'wealth' : 'income',
  role: 'total',
  format: 'money',
  columns: page === 'VM' ? WEALTH : ONE,
  supported: true,
  source: `${LAW} ${source}`,
});

function rubrics(): FormRubric<SoPageId>[] {
  const of = (codes: ReadonlySet<string>) =>
    (Object.keys(RUBRICS) as RubricCode[]).filter((c) => codes.has(c)).map(line);
  const rest = (Object.keys(RUBRICS) as RubricCode[]).filter(
    (c) => !INCOME.has(c) && !DEDUCTIONS.has(c) && !SOCIAL.has(c),
  );
  return [
    ...of(INCOME),
    total(
      'einkuenfte',
      'EK',
      'Total der Einkünfte',
      'Total income',
      'Total des revenus',
      '§ 21 (p. 9)',
    ),
    ...of(DEDUCTIONS),
    total(
      'abzuege',
      'AB',
      'Total der Abzüge',
      'Total deductions',
      'Total des déductions',
      '§§ 33 to 41 (p. 17 to 23)',
    ),
    total(
      'reineinkommen',
      'AB',
      'Reineinkommen',
      'Net income',
      'Revenu net',
      '§§ 33 to 41 (p. 17 to 23)',
    ),
    ...of(SOCIAL),
    total(
      'steuerbares-einkommen',
      'SO',
      'Steuerbares Einkommen',
      'Taxable income',
      'Revenu imposable',
      '§ 43 (p. 23)',
    ),
    ...rest.filter((c) => ASSETS.has(c)).map(line),
    {
      ...total(
        'aktiven',
        'VM',
        'Total der Aktiven',
        'Total assets',
        'Total des éléments de fortune',
        '§ 60 (p. 31)',
      ),
      section: 'aktiven',
    },
    ...rest.filter((c) => !ASSETS.has(c)).map(line),
    total(
      'steuerbares-vermoegen',
      'VM',
      'Steuerbares Vermögen',
      'Taxable wealth',
      'Fortune imposable',
      '§ 71 (p. 33 and 34)',
    ),
    lumpSumRubric({
      key: 'kapital',
      page: 'KA',
      section: 'kapital',
      label: 'Kapitalleistungen aus Vorsorge',
      what: 'each',
      parts: ['A', 'B'],
      source: `${LAW} § 47 (p. 25)`,
    }),
  ];
}

const section = (id: string, title: string, en: string, fr: string): FormSection => ({
  id,
  title,
  gloss: frTypo(label(en, fr)),
});

function pages(y: number): FormPage<SoPageId>[] {
  const page = (
    id: SoPageId,
    title: string,
    en: string,
    fr: string,
    at: number,
    source: string,
    sections: FormSection[],
  ): FormPage<SoPageId> => ({
    id,
    title,
    gloss: frTypo(label(en, fr)),
    pdfPage: at,
    supported: true,
    sections,
    source: `${LAW} ${source}`,
  });
  return [
    page('EK', `Einkünfte ${y}`, 'Income', 'Revenus', 9, '§§ 21 to 32 (p. 9 to 17)', [
      section('erwerb', 'Erwerbstätigkeit', 'Income from work', 'Revenu de l’activité'),
      section(
        'vorsorge',
        'Einkünfte aus Vorsorge und Ersatzeinkünfte',
        'Pensions and replacement income',
        'Rentes et revenus de remplacement',
      ),
      section(
        'wertschriften',
        'Bewegliches Vermögen',
        'Accounts and securities',
        'Titres et placements',
      ),
      section('uebrige', 'Übrige Einkünfte', 'Other income', 'Autres revenus'),
      section('wohnen', 'Unbewegliches Vermögen', 'Your own home', 'Votre logement'),
      section('total', 'Total der Einkünfte', 'Total', 'Total'),
    ]),
    page('AB', `Abzüge ${y}`, 'Deductions', 'Déductions', 17, '§§ 33 to 41 (p. 17 to 23)', [
      section('berufskosten', 'Berufskosten', 'Professional costs', 'Frais professionnels'),
      section(
        'erwerb',
        'Selbständige Erwerbstätigkeit',
        'Self-employment',
        'Activité indépendante',
      ),
      section(
        'vermoegen',
        'Privates Vermögen',
        'Costs of securities and of your home',
        'Frais des titres et du logement',
      ),
      section('allgemeine', 'Allgemeine Abzüge', 'General deductions', 'Déductions générales'),
      section('total', 'Reineinkommen', 'Net income', 'Revenu net'),
    ]),
    page(
      'SO',
      `Sozialabzüge ${y}`,
      'Social deductions and the taxable income',
      'Déductions sociales et revenu imposable',
      23,
      '§ 43 (p. 23)',
      [
        section('sozialabzuege', 'Sozialabzüge', 'Social deductions', 'Déductions sociales'),
        section('total', 'Steuerbares Einkommen', 'Taxable income', 'Revenu imposable'),
      ],
    ),
    page(
      'VM',
      `Vermögen, 31.12.${y}`,
      'Wealth on 31 December',
      'Fortune au 31 décembre',
      31,
      '§§ 60 to 71 (p. 31 to 34)',
      [
        section('aktiven', 'Aktiven', 'Assets', 'Actifs'),
        section('schulden', 'Schulden', 'Debts', 'Dettes'),
        section('steuerfrei', 'Sozialabzüge', 'Tax-free amounts', 'Montants exonérés'),
        section('total', 'Steuerbares Vermögen', 'Taxable wealth', 'Fortune imposable'),
      ],
    ),
    page(
      'KA',
      `Kapitalleistungen aus Vorsorge ${y}`,
      'Lump sums, taxed apart',
      'Prestations en capital, imposées à part',
      25,
      '§ 47 (p. 25)',
      [lumpSumSection('kapital', 'Kapitalleistungen aus Vorsorge')],
    ),
  ];
}

/** Shown with the return: the lines are the law's, not the form's or the software's. */
export const SO_FORM_NOTE: Text = {
  en: 'Taxpresso doesn’t have Solothurn’s form, its guide (Wegleitung) or eTax Solothurn: these are the terms of the tax law, in the order of the law, without line numbers. Find the line that says the same in eTax Solothurn or on your form, which may name or group it differently.',
  fr: 'Taxpresso n’a ni le formulaire de Soleure, ni son guide (Wegleitung), ni eTax Solothurn\u00a0: ce sont les termes de la loi fiscale, dans l’ordre de la loi, sans numéro de ligne. Cherchez la ligne qui dit la même chose dans eTax Solothurn ou sur votre formulaire, qui peut la nommer ou la regrouper autrement.',
  de: 'Taxpresso hat weder das Formular noch die Wegleitung des Kantons Solothurn noch eTax Solothurn: Das sind die Begriffe des Steuergesetzes, in der Reihenfolge des Gesetzes, ohne Ziffern. Such die Zeile, die dasselbe sagt, in eTax Solothurn oder auf deinem Formular, das sie anders nennen oder zusammenfassen kann.',
  it: 'Taxpresso non ha né il modulo di Soletta, né la sua guida (Wegleitung), né eTax Solothurn: questi sono i termini della legge tributaria, nell’ordine della legge, senza numeri di riga. Cerca la riga che dice la stessa cosa in eTax Solothurn o sul tuo modulo, che può chiamarla o raggrupparla in modo diverso.',
};

/** Tax year 2026: the law's lines, until the form can be read; flagged provisional. */
export const FORM_SO_2026: FormMap<SoPageId> = {
  taxYear: 2026,
  formYear: 2026,
  provisional: true,
  note: SO_FORM_NOTE,
  pages: pages(2026),
  rubrics: rubrics(),
};

export function solothurnFormMap(taxYear: number): FormMap<SoPageId> {
  if (taxYear === 2026) return FORM_SO_2026;
  throw new Error(`No Solothurn form map for ${taxYear}.`);
}

/** Where a lump sum from the 2nd pillar or pillar 3a goes: one line per payment, with its receiver. */
export const SO_LUMP_SUMS = (): readonly LumpSumPlace[] => [{ code: 'kapital', each: true }];
