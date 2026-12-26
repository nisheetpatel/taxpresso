// The Thurgau return (Steuererklärung für natürliche Personen), line by line, in the order of the tax
// law: the income (Einkünfte), the deductions down to the taxable income (Abzüge), the wealth
// (Vermögen) and the lump sums taxed apart (Kapitalleistungen aus Vorsorge).
//
// Source: the 2026 guide and forms are on the tax administration's own site, which didn't answer
// (docs/sources/tg/NOTES.md, Gaps). So no line has a number here, a number that isn't read in a
// document being never shown, and the map is flagged provisional: its lines are those of
// packages/rules-tg/src/rubrics.ts, with the terms of the tax law (StG) and of the tax
// administration's instructions (Thurgauer Steuerpraxis, StP), each cited. Once the forms can be
// read, their numbers, their order and their pages go here.
//
// One line per person where the law taxes or deducts by person ("Person 1", "Person 2"). Not mapped:
// the federal tax, which the tax office derives from the same return.
import {
  lumpSumRubric,
  lumpSumSection,
  type FormColumn,
  type FormMap,
  type FormPage,
  type FormPerson,
  type FormRubric,
  type FormSection,
  type Gloss,
  type LumpSumPlace,
  type RubricNature,
} from '@taxpresso/filing-ge';
import { label, type Text } from '@taxpresso/rules-ch';
import {
  ALLOWANCES,
  ASSETS,
  DEBTS,
  DEDUCTIONS,
  INCOME,
  NET_DEDUCTIONS,
  RUBRICS,
  SOCIAL,
  WEALTH_RUBRICS,
  type Rubric,
} from '@taxpresso/rules-tg';

/** Income, deductions, wealth, lump sums: letters, not the page numbers of the printed return. */
export const TG_PAGE_IDS = ['E', 'A', 'V', 'K'] as const;
export type TgPageId = (typeof TG_PAGE_IDS)[number];

const STG = 'tg-na-law-steuergesetz';

/** The person a line is for, from its code ("lohn-p1"). */
const personOf = (code: string): FormPerson =>
  code.endsWith('-p1') ? 'A' : code.endsWith('-p2') ? 'B' : 'household';

/** The official German term, without the gloss a label carries in the other languages. */
const official = (r: Rubric): string => r.label.de ?? r.label.en;

/** The gloss alone: "Main employment, net salary, person 1 (Einkünfte ...)" without the term. */
function glossOf(r: Rubric): Gloss {
  const term = ` (${official(r)})`;
  const bare = (s: string) => (s.endsWith(term) ? s.slice(0, -term.length) : s);
  return label(bare(r.label.en), bare(r.label.fr));
}

function line(
  page: TgPageId,
  section: string,
  nature: RubricNature,
  column: FormColumn,
  [key, r]: [string, Rubric],
): FormRubric<TgPageId> {
  return {
    key,
    page,
    section,
    person: personOf(key),
    label: official(r),
    gloss: glossOf(r),
    nature,
    role: 'input',
    format: 'money',
    columns: [column],
    supported: true,
    source: r.source,
  };
}

/** A sum of the lines above it: the software adds it up, the values only have to agree. */
const total = (
  key: string,
  page: TgPageId,
  section: string,
  term: string,
  en: string,
  fr: string,
  source: string,
  column: FormColumn = 'icc',
): FormRubric<TgPageId> => ({
  key,
  page,
  section,
  person: 'household',
  label: term,
  gloss: label(en, fr),
  nature: column === 'wealth' ? 'wealth' : page === 'E' ? 'income' : 'deduction',
  role: 'total',
  format: 'money',
  columns: [column],
  supported: true,
  source,
});

const incomeRows = (codes: ReadonlySet<string>) =>
  Object.entries(RUBRICS).filter(([code]) => codes.has(code));
const wealthRows = (codes: ReadonlySet<string>) =>
  Object.entries(WEALTH_RUBRICS).filter(([code]) => codes.has(code));

/** The section of an income line: work, pensions and benefits, assets, the rest. */
function incomeSection(code: string): string {
  const base = code.replace(/-p[12]$/, '');
  if (['lohn', 'nebenerwerb', 'selbstaendig'].includes(base)) return 'erwerb';
  if (['ahv', 'rente', 'ersatz', 'arbeitslos', 'familienzulagen'].includes(base)) return 'vorsorge';
  if (['wertschriften', 'eigenmietwert'].includes(base)) return 'ertrag';
  return 'uebrige';
}
/** Professional costs, or the general deductions (Allgemeine Abzüge). */
const COSTS_OF_WORK = /^(fahrkosten|verpflegung|berufskosten|nebenkosten)/;

const rubrics: FormRubric<TgPageId>[] = [
  ...incomeRows(INCOME).map((r) => line('E', incomeSection(r[0]), 'income', 'icc', r)),
  total(
    'total-einkuenfte',
    'E',
    'uebrige',
    'Total der Einkünfte',
    'Total income',
    'Total des revenus',
    `${STG} § 18 (p. 8)`,
  ),
  ...incomeRows(DEDUCTIONS).map((r) =>
    line('A', COSTS_OF_WORK.test(r[0]) ? 'beruf' : 'allgemein', 'deduction', 'icc', r),
  ),
  total(
    'total-abzuege',
    'A',
    'allgemein',
    'Total der Abzüge',
    'Total deductions',
    'Total des déductions',
    `${STG} § 28 (p. 16)`,
  ),
  total(
    'nettoeinkommen',
    'A',
    'netto',
    'Nettoeinkommen',
    'Net income',
    'Revenu net',
    'tg-na-stp-34-20-krankheitskosten; tg-na-stp-34-23-zuwendungen',
  ),
  ...incomeRows(NET_DEDUCTIONS).map((r) => line('A', 'netto', 'deduction', 'icc', r)),
  total(
    'reineinkommen',
    'A',
    'netto',
    'Reineinkommen',
    'Income after all costs',
    'Revenu après tous les frais',
    `${STG} § 28 (p. 16) and § 36 Abs. 2 (p. 20)`,
  ),
  ...incomeRows(SOCIAL).map((r) => line('A', 'sozial', 'deduction', 'icc', r)),
  total(
    'steuerbares-einkommen',
    'A',
    'sozial',
    'Steuerbares Einkommen',
    'Taxable income',
    'Revenu imposable',
    `${STG} § 37 (p. 21)`,
  ),
  ...wealthRows(ASSETS).map((r) => line('V', 'aktiven', 'wealth', 'wealth', r)),
  total(
    'total-vermoegen',
    'V',
    'aktiven',
    'Total der Vermögenswerte',
    'Total assets',
    'Total des actifs',
    `${STG} § 41 (p. 23)`,
    'wealth',
  ),
  ...wealthRows(DEBTS).map((r) => line('V', 'schulden', 'wealth', 'wealth', r)),
  total(
    'reinvermoegen',
    'V',
    'schulden',
    'Reinvermögen',
    'Net wealth',
    'Fortune nette',
    `${STG} § 41 (p. 23)`,
    'wealth',
  ),
  ...wealthRows(ALLOWANCES).map((r) => line('V', 'freibetrag', 'wealth', 'wealth', r)),
  total(
    'steuerbares-vermoegen',
    'V',
    'freibetrag',
    'Steuerbares Vermögen',
    'Taxable wealth',
    'Fortune imposable',
    `${STG} § 53 (p. 25)`,
    'wealth',
  ),
  lumpSumRubric<TgPageId>({
    key: 'kapitalleistungen',
    page: 'K',
    section: 'kapital',
    label: 'Kapitalleistungen aus Vorsorge',
    what: 'each',
    parts: ['A', 'B'],
    date: 'Datum der Auszahlung',
    repeats: 3,
    source: `${STG} § 39 (p. 23); tg-na-stp-39-1-kapitalleistungen`,
  }),
];

const section = (id: string, title: string, en: string, fr: string): FormSection => ({
  id,
  title,
  gloss: label(en, fr),
});

const pages: readonly FormPage<TgPageId>[] = [
  {
    id: 'E',
    title: 'Einkünfte',
    gloss: label('Income', 'Revenus'),
    pdfPage: 1,
    supported: true,
    sections: [
      section('erwerb', 'Erwerbseinkünfte', 'Income from work', 'Revenu de l’activité'),
      section('vorsorge', 'Renten und Taggelder', 'Pensions and benefits', 'Rentes et indemnités'),
      section(
        'ertrag',
        'Erträge aus Vermögen',
        'Income from your assets',
        'Rendement de la fortune',
      ),
      section('uebrige', 'Übrige Einkünfte', 'Other income', 'Autres revenus'),
    ],
    source: `${STG} § 18 to § 25 (p. 8 to 14)`,
  },
  {
    id: 'A',
    title: 'Abzüge und steuerbares Einkommen',
    gloss: label('Deductions and taxable income', 'Déductions et revenu imposable'),
    pdfPage: 1,
    supported: true,
    sections: [
      section('beruf', 'Berufskosten', 'Professional costs', 'Frais professionnels'),
      section('allgemein', 'Allgemeine Abzüge', 'Other deductions', 'Autres déductions'),
      section(
        'netto',
        'Vom Nettoeinkommen zum Reineinkommen',
        'From the net income to the income after all costs',
        'Du revenu net au revenu après tous les frais',
      ),
      section('sozial', 'Sozialabzüge', 'Social deductions', 'Déductions sociales'),
    ],
    source: `${STG} § 28 to § 37 (p. 16 to 21)`,
  },
  {
    id: 'V',
    title: 'Vermögen',
    gloss: label('Wealth', 'Fortune'),
    pdfPage: 1,
    supported: true,
    sections: [
      section('aktiven', 'Vermögenswerte', 'Assets', 'Actifs'),
      section('schulden', 'Schulden', 'Debts', 'Dettes'),
      section('freibetrag', 'Steuerfreie Beträge', 'Tax-free amounts', 'Montants exonérés'),
    ],
    source: `${STG} § 41 to § 53 (p. 23 to 25)`,
  },
  {
    id: 'K',
    title: 'Kapitalleistungen aus Vorsorge',
    gloss: label('Lump sums, taxed apart', 'Prestations en capital, imposées à part'),
    pdfPage: 1,
    supported: true,
    sections: [lumpSumSection('kapital', 'Kapitalleistungen aus Vorsorge')],
    source: `${STG} § 39 (p. 23)`,
  },
];

/** Shown always: the return itself couldn't be read, so the lines are the law's. */
export const TG_FORM_NOTE: Text = {
  en: 'Taxpresso couldn’t get Thurgau’s 2026 return, so these lines have no numbers: they carry the terms of the tax law and of the tax administration, in the law’s order. In eFisc or on the paper return, look for the same term: its wording and its place may differ.',
  fr: 'Taxpresso n’a pas pu obtenir la déclaration thurgovienne 2026\u00a0: ces lignes n’ont donc pas de numéro. Elles portent les termes de la loi et de l’administration fiscale, dans l’ordre de la loi. Dans eFisc ou sur le papier, cherchez le même terme\u00a0: sa formulation et sa place peuvent différer.',
  de: 'Taxpresso konnte die Thurgauer Steuererklärung 2026 nicht beschaffen, deshalb haben diese Zeilen keine Ziffern: Sie tragen die Begriffe des Steuergesetzes und der Steuerverwaltung, in der Reihenfolge des Gesetzes. Such in eFisc oder auf dem Papier denselben Begriff: Wortlaut und Platz können abweichen.',
  it: 'Taxpresso non ha potuto ottenere la dichiarazione turgoviese 2026, quindi queste righe non hanno numeri: riportano i termini della legge e dell’amministrazione fiscale, nell’ordine della legge. In eFisc o sulla carta cerca lo stesso termine: la dicitura e il posto possono essere diversi.',
};

/** Tax year 2026: the law's lines, until the return itself can be read; flagged provisional. */
export const FORM_TG_2026: FormMap<TgPageId> = {
  taxYear: 2026,
  formYear: 2026,
  provisional: true,
  note: TG_FORM_NOTE,
  pages,
  rubrics,
};

export function thurgauFormMap(taxYear: number): FormMap<TgPageId> {
  if (taxYear === 2026) return FORM_TG_2026;
  throw new Error(`No Thurgau form map for ${taxYear}.`);
}

/** A lump sum from the 2nd pillar or pillar 3a: a line per payment, for the person who received it. */
export const TG_LUMP_SUMS = (): readonly LumpSumPlace[] => [
  { code: 'kapitalleistungen', each: true },
];
