// The final check before filling in the official form (SPEC.md 10.0): one pure function over what
// Taxpresso knows (the engine's result on the current ledger, the values that are not final, the
// "Check this" items, the documents still missing, the check of the official PDF). Fixed rules,
// no model judgement, no tax advice: it only says what the rules applied and where they are written.
//
// The verdict is "ready" only when nothing blocks (SPEC.md 9: an estimate is never filed silently).
// Everything else is listed in two groups, "Fix before filing" and "Good to know", each by kind and,
// within a kind, in the form's order.
//
// Official passages are not attached yet: bundling text from the official documents waits for the
// legal check (SPEC.md 7b, [HUMAN]). Each rule is cited by manifest id, page or article, and the
// official link (../law/official-documents.ts).
//
// A sentence that names the assistant the user talks to says {assistant}: this library knows no
// build, and the server puts the name there (extension/src/config.ts, named).
import type { ConsistencyCheck, Text } from '../2026/checks.js';
import {
  officialLinks,
  type OfficialDocument,
  type OfficialLink,
} from '../law/official-documents.js';
import {
  chf,
  dayWords,
  type CapitalTax,
  type PartYearLaw,
  type PartYearRates,
  text as t,
  type TextLang,
  say,
  inEach,
} from '@taxpresso/rules-ch';
import { ESTIMATE_TEXT } from './explain.js';
import { rubric } from './rubrics.js';
import { dayText } from './part-year.js';
import type {
  AbroadResult,
  EstimateReason,
  LimitApplied,
  PropertyResult,
  TaxResult,
} from './types.js';

const NB = '\u00a0';

/**
 * How close to a limit counts as "near" (SPEC.md 10.0): within 5 % of the limit, and at least
 * CHF 100, on either side for a threshold, under it for a cap. Taxpresso's own choice to decide what
 * to show, not a tax rule: it changes no amount. A cap that cut an amount is always shown.
 */
export const NEAR_LIMIT = { shareBp: 500, min: 10_000 } as const;

/** The margin around a limit, in centimes: 5 % of it (rounded down), at least CHF 100. */
export function nearMargin(limit: number): number {
  return Math.max(Math.floor((Math.abs(limit) * NEAR_LIMIT.shareBp) / 10_000), NEAR_LIMIT.min);
}

/**
 * Where an amount stands against its limit. over: a cap cut it. at: exactly the limit. under: a
 * little under a cap. below / above: a little under or over a threshold, a minimum or the flat
 * deduction. Undefined when it is not near (nothing to show).
 */
export type LimitPosition = 'over' | 'at' | 'under' | 'below' | 'above';

export function limitPosition(l: Pick<LimitApplied, 'kind' | 'given' | 'limit'>) {
  const gap = l.given - l.limit;
  const near = Math.abs(gap) <= nearMargin(l.limit);
  if (l.kind === 'cap') {
    if (gap > 0) return 'over';
    if (gap === 0) return 'at';
    return near ? 'under' : undefined;
  }
  if (!near) return undefined;
  return gap === 0 ? 'at' : gap > 0 ? 'above' : 'below';
}

/** A value given to Taxpresso that is not final yet: still "Needs your OK", or an estimate. */
export interface PendingValue {
  /** The ledger fact (or line) id. */
  id: string;
  status: 'extracted' | 'estimate';
  label: Text;
  /** The rubric it goes to on the form, when it has one (for the form's order). */
  code?: string;
  person?: string;
  /** Centimes, or the value in words. */
  amount?: number;
  text?: Text;
  /** The document it was read from, and where. */
  document?: string;
  page?: number;
  /** What would make it final. */
  final: Text;
  /** The user confirmed this estimate as their best figure, with this note (SPEC.md 9, case 2). */
  bestFigure?: string;
}

export interface FinalRequirement {
  id: string;
  label: Text;
  reason?: Text;
  person: string;
  optional: boolean;
  status: 'missing' | 'satisfied' | 'estimated' | 'waived';
  have: number;
  need: number;
  source?: string;
}

/** Where the check of the official PDF stands (reconcile_official_pdf, SPEC.md 10.4). */
export type OfficialPdfState =
  | { status: 'none' }
  /** The check reads Geneva declarations only: another canton's has none yet. */
  | { status: 'not_available' }
  | { status: 'pending' }
  | { status: 'unreadable'; file: string }
  | { status: 'other_year'; file: string }
  | { status: 'checked'; file: string; clear: boolean; toFix: number; notFinal: number };

/**
 * The result the check reads: what every canton's engine gives (Geneva's TaxResult, Zurich's
 * ZhTaxResult), with the limits each rule applied.
 */
export type FinalCheckResult = Pick<
  TaxResult,
  'estimates' | 'incomplete' | 'assumptions' | 'notCounted' | 'unsupported' | 'unverifiedRules'
> & {
  limits: readonly LimitApplied[];
  /** The separate tax on pension capital, in a canton that computes it (Geneva). */
  capital?: CapitalTax;
  /** A property abroad, counted for the rate (Geneva). */
  abroad?: AbroadResult;
  /** A property in Geneva, the household's home or one let (Geneva). */
  property?: PropertyResult;
  /** A year of arrival from abroad or of departure abroad. */
  partYear?: PartYearRates;
};

/**
 * What the check says differently in another canton: its form's labels, its software, the names of
 * its two taxes. Without it, Geneva's (docs/design/cantons.md).
 */
export interface FinalCheckCanton {
  /** The label of a line code on the canton's form. */
  label(code: string): Text | undefined;
  /** The codes are the program's own names, not the form's: they order the list, and never show. */
  unnumbered?: true;
  /** What was given, for a line with a limit ("Paid into pillar 3a"). */
  given(limit: LimitApplied): Text | undefined;
  /** Lines with a limit in each tax: their title says which tax. */
  inBothTaxes(code: string): boolean;
  /** The names of the two taxes, in the titles of limits. */
  taxes: Record<LimitApplied['tax'], Text>;
  /** For what Taxpresso can't prepare: the canton's own software, or a fiduciary. */
  notSupported: Text;
  /** For a limit that is an estimate: who publishes the final amount. */
  limitEstimate: Text;
  /** The canton's official documents, for the link of each rule cited. */
  documents?: Readonly<Record<string, OfficialDocument>>;
  /** What the canton's documents say about a year of arrival or departure. */
  partYear?: PartYearWords;
  /** The lump sums from the 2nd pillar and pillar 3a on the canton's return. */
  lumpSums?: FinalCheckLumpSums;
}

/** The lump sums on the return of a canton other than Geneva (extension/src/lump-sums.ts). */
export interface FinalCheckLumpSums {
  /** What the form or its guide calls them ("Kapitalleistungen aus Vorsorge"). */
  term: string;
  /** The code printed for an item's line; '' when the form prints none. */
  code(line: string): string;
  /** The form asks only for a tick and the attestation, not the amount. */
  tick(line: string): boolean;
  /** Who is taxed on one sum: a couple together, or each person on their own. */
  together: 'couple' | 'person';
  /** The form's page and the canton's law, before the federal ones. */
  sources: string;
}

type PartYearWords = Pick<PartYearLaw, 'rateTerm' | 'sources'>;

export interface FinalCheckInput {
  taxYear: number;
  /** Today, YYYY-MM-DD: a day that has passed is said as such. */
  today?: string;
  /** Another canton's words; Geneva's when absent. */
  canton?: FinalCheckCanton;
  /** A couple: say whose each value is. */
  couple: boolean;
  /** The engine's result on the values that count now; null when it can't compute yet. */
  result: FinalCheckResult | null;
  /** What must be answered before the engine can compute anything. */
  missing: readonly Text[];
  /** How the ledger was read: what is left out or assumed. */
  ledgerNotes: readonly Text[];
  /** Parts of the situation Taxpresso doesn't prepare yet. */
  notSupported: readonly Text[];
  /** Questions not answered yet, skipped ones included. */
  questionsOpen: number;
  /** Documents not read yet, without a kind, or waiting for the user to say whose they are. */
  documents: { toRead: number; toIdentify: number; whose: number };
  requirements: readonly FinalRequirement[];
  checks: readonly ConsistencyCheck[];
  values: readonly PendingValue[];
  /** The securities list's own findings (état des titres). */
  holdingIssues?: readonly { severity: 'missing' | 'check'; text: Text; source?: string }[];
  officialPdf: OfficialPdfState;
  /** The place of a rubric code in the official form (lower first); undefined when not on it. */
  formOrder?: (code: string) => number | undefined;
  /** Shown when the form's codes and labels come from an earlier year. */
  formNote?: Text;
}

export type FinalCheckKind =
  | 'cannot_compute'
  | 'not_supported'
  | 'not_computed'
  | 'questions_open'
  | 'missing_document'
  | 'documents_unread'
  | 'needs_ok'
  | 'estimate'
  | 'estimate_rule'
  | 'check'
  | 'incomplete'
  | 'official_pdf'
  | 'limit'
  | 'capital'
  | 'abroad'
  | 'property'
  | 'part_year'
  | 'best_figure'
  | 'holding_check'
  | 'not_counted'
  | 'assumption'
  | 'unverified_rule'
  | 'optional_document'
  | 'form_provisional';

/** The status chip of an item (SPEC.md 11b wording: Needs your OK, Estimate, Missing, Fix). */
export type FinalCheckStatus = 'needs_ok' | 'estimate' | 'missing' | 'fix';

export interface FinalCheckItem {
  /** Stable while the situation doesn't change. */
  id: string;
  kind: FinalCheckKind;
  status?: FinalCheckStatus;
  code?: string;
  person?: string;
  title: Text;
  detail: Text;
  /** What makes it final, or what to do. */
  todo?: Text;
  /** Sub-points, e.g. each amount known only in part. */
  list?: Text[];
  /** For a value at or near a limit: the rule as applied and where the amount stands. */
  limit?: LimitApplied & { position: LimitPosition };
  /** The official documents behind it: manifest id, page or article, link. */
  sources: OfficialLink[];
}

export interface FinalCheck {
  taxYear: number;
  /** ready: nothing to fix before filling in the official form. */
  verdict: 'ready' | 'not_ready';
  fix: FinalCheckItem[];
  know: FinalCheckItem[];
  margin: typeof NEAR_LIMIT;
}

const FIX_ORDER: FinalCheckKind[] = [
  'cannot_compute',
  'not_supported',
  'not_computed',
  'questions_open',
  'missing_document',
  'documents_unread',
  'needs_ok',
  'estimate',
  'estimate_rule',
  'check',
  'incomplete',
  'official_pdf',
];
const KNOW_ORDER: FinalCheckKind[] = [
  'part_year',
  'capital',
  'abroad',
  'property',
  'limit',
  'best_figure',
  'holding_check',
  'not_counted',
  'assumption',
  'unverified_rule',
  'optional_document',
  'official_pdf',
  'form_provisional',
];

const WHO: Record<string, Text> = {
  p1: t('you', 'vous', 'du', 'tu'),
  p2: t(
    'your spouse or partner',
    'votre conjoint ou partenaire',
    'dein Partner oder deine Partnerin',
    'il tuo coniuge o partner',
  ),
};

/** What was given, for each rubric with a limit (taxpayer A's code). */
const GIVEN: Record<string, Text> = {
  '31.40': t(
    'Paid into pillar 3a',
    'Versé au 3e pilier A',
    'In die Säule 3a einbezahlt',
    'Versato nel pilastro 3a',
  ),
  '32.40': t(
    'Paid into pillar 3a',
    'Versé au 3e pilier A',
    'In die Säule 3a einbezahlt',
    'Versato nel pilastro 3a',
  ),
  '31.60': t(
    'Meals away from home',
    'Repas hors du domicile',
    'Auswärtige Verpflegung',
    'Pasti fuori casa',
  ),
  '31.70': t('Travel costs', 'Frais de déplacement', 'Fahrkosten', 'Spese di trasferta'),
  '31.71': t('Travel costs', 'Frais de déplacement', 'Fahrkosten', 'Spese di trasferta'),
  '31.50': t(
    'Your actual professional costs',
    'Vos frais professionnels effectifs',
    'Deine tatsächlichen Berufskosten',
    'Le tue spese professionali effettive',
  ),
  '31.20': t(
    'Your other actual professional costs',
    'Vos autres frais professionnels effectifs',
    'Deine anderen tatsächlichen Berufskosten',
    'Le altre tue spese professionali effettive',
  ),
  '59.50': t(
    'Training paid',
    'Frais de formation payés',
    'Bezahlte Ausbildungskosten',
    'Spese di formazione pagate',
  ),
  '52.21': t(
    'Health and accident premiums',
    'Primes d’assurance-maladie et accidents',
    'Kranken- und Unfallprämien',
    'Premi malattia e infortuni',
  ),
  '52.15': t(
    'Life insurance premiums and savings interest',
    'Primes d’assurance-vie et intérêts d’épargne',
    'Lebensversicherungsprämien und Sparzinsen',
    'Premi di assicurazione sulla vita e interessi sui risparmi',
  ),
  '52.00': t(
    'Insurance premiums and savings interest',
    'Primes d’assurances et intérêts d’épargne',
    'Versicherungsprämien und Sparzinsen',
    'Premi assicurativi e interessi sui risparmi',
  ),
  '55.10': t(
    'Interest on private debts',
    'Intérêts de dettes privées',
    'Zinsen auf Privatschulden',
    'Interessi su debiti privati',
  ),
  '59.10': t(
    'Childcare paid',
    'Frais de garde payés',
    'Bezahlte Kinderbetreuung',
    'Spese di custodia dei figli pagate',
  ),
  '59.12': t(
    'Childcare paid',
    'Frais de garde payés',
    'Bezahlte Kinderbetreuung',
    'Spese di custodia dei figli pagate',
  ),
  '71.00': t('Medical costs', 'Frais médicaux', 'Krankheitskosten', 'Spese mediche'),
  '73.00': t('Donations', 'Dons', 'Spenden', 'Donazioni'),
  '74.00': t(
    'Paid to political parties',
    'Versé aux partis politiques',
    'Beiträge an politische Parteien',
    'Versato a partiti politici',
  ),
  '51.60': t(
    'Half of your business’s equity',
    'La moitié des fonds propres de votre activité',
    'Die Hälfte des Eigenkapitals deines Betriebs',
    'La metà del capitale proprio della tua attività',
  ),
  '58.00': t(
    'Your actual upkeep costs',
    'Vos frais d’entretien effectifs',
    'Deine tatsächlichen Unterhaltskosten',
    'Le tue spese di manutenzione effettive',
  ),
};

/** Lines whose label in the catalogue is a property abroad's, said for any property here. */
const ANY_PROPERTY: Record<string, Text> = {
  '58.00': t(
    'Upkeep costs of your property (charges et frais d’entretien d’immeuble)',
    'Charges et frais d’entretien d’immeuble',
    'Unterhaltskosten deiner Liegenschaft (charges et frais d’entretien d’immeuble)',
    'Spese di manutenzione del tuo immobile (charges et frais d’entretien d’immeuble)',
  ),
};

/** Taxpayer B's code read as A's (41.40 -> 31.40), for the words above. */
const aCode = (code: string) =>
  code[0] === '2' || code[0] === '4' ? `${Number(code[0]) - 1}${code.slice(1)}` : code;

const TAX: Record<LimitApplied['tax'], Text> = {
  icc: t('ICC', 'ICC', 'ICC', 'ICC'),
  ifd: t('IFD', 'IFD', 'IFD', 'IFD'),
  both: t('ICC and IFD', 'ICC et IFD', 'ICC und IFD', 'ICC e IFD'),
};
/** Rubrics with a limit in each tax: their title says which tax (the others' labels already do). */
const IN_BOTH_TAXES = new Set(['31.60', '55.10', '59.50', '71.00', '73.00', '74.00']);

/** Geneva's words, the check's default. */
const GENEVA: FinalCheckCanton = {
  label: (code) => ANY_PROPERTY[code] ?? rubric(code)?.label,
  given: (l) => GIVEN[aCode(l.code)],
  inBothTaxes: (code) => IN_BOTH_TAXES.has(aCode(code)),
  taxes: TAX,
  notSupported: t(
    'Taxpresso can’t prepare this part. GeTax, the canton’s free software, or a fiduciary can.',
    'Taxpresso ne peut pas préparer cette partie. GeTax, le logiciel gratuit du canton, ou une fiduciaire le peuvent.',
    'Diesen Teil kann Taxpresso nicht vorbereiten. GeTax, die kostenlose Software des Kantons, oder ein Treuhänder kann es.',
    'Taxpresso non può preparare questa parte. Possono farlo GeTax, il software gratuito del cantone, o un fiduciario.',
  ),
  limitEstimate: t(
    ' This limit is an estimate until Geneva publishes its amounts for the year.',
    ` Cette limite est une estimation jusqu’à ce que Genève publie ses montants de l’année.`,
    ' Diese Grenze ist eine Schätzung, bis Genf seine Beträge für das Jahr veröffentlicht.',
    ' Questo limite è una stima finché Ginevra non pubblica i suoi importi per l’anno.',
  ),
};

function rubricTitle(
  canton: FinalCheckCanton,
  code: string,
  who: Text | undefined,
  extra?: Text,
): Text {
  const label = canton.label(code) ?? inEach(() => code);
  const tail = [who, extra].filter((x): x is Text => x !== undefined);
  const at = canton.unnumbered ? '' : `${code} `;
  return inEach((l) => [`${at}${say(label, l)}`, ...tail.map((x) => say(x, l))].join(', '));
}

/** The two taxes, as an adjective after an amount. */
const TAX_WORD: Record<'icc' | 'ifd', Text> = {
  icc: t('cantonal', 'cantonal', '(Kanton)', '(Cantone)'),
  ifd: t('federal', 'fédéral', '(Bund)', '(Confederazione)'),
};

/** The plain words for a value at or near its limit, with the numbers. */
function limitDetail(canton: FinalCheckCanton, l: LimitApplied, at: LimitPosition): Text {
  const g = canton.given(l) ?? t('Amount', 'Montant', 'Betrag', 'Importo');
  const [given, limit, counted] = [chf(l.given), chf(l.limit), chf(l.counted)];
  const gap = chf(Math.abs(l.given - l.limit));
  const said = t(
    `${g.en}: ${given}`,
    `${g.fr}${NB}: ${given}`,
    `${g.de}: ${given}`,
    `${g.it}: ${given}`,
  );
  let rest: Text;
  if (l.kind === 'cap') {
    rest =
      at === 'over'
        ? t(
            `; the limit is ${limit}, so ${counted} is deducted and ${gap} is not.`,
            `${NB}; la limite est de ${limit}, donc ${counted} est déduit et ${gap} ne l’est pas.`,
            `; die Grenze ist ${limit}, deshalb wird ${counted} abgezogen und ${gap} nicht.`,
            `; il limite è ${limit}, quindi si deducono ${counted} e ${gap} no.`,
          )
        : at === 'at'
          ? t(
              `, exactly the limit: all of it is deducted.`,
              `, exactement la limite${NB}: tout est déduit.`,
              ', genau die Grenze: alles wird abgezogen.',
              ', esattamente il limite: viene dedotto tutto.',
            )
          : t(
              `, ${gap} under the limit of ${limit}: all of it is deducted.`,
              `, ${gap} sous la limite de ${limit}${NB}: tout est déduit.`,
              `, ${gap} unter der Grenze von ${limit}: alles wird abgezogen.`,
              `, ${gap} sotto il limite di ${limit}: viene dedotto tutto.`,
            );
  } else if (l.kind === 'threshold') {
    rest =
      at === 'above'
        ? t(
            `, ${gap} above the threshold of ${limit}: only the part above it, ${counted}, is deducted.`,
            `, ${gap} au-dessus du seuil de ${limit}${NB}: seule la part au-dessus, ${counted}, est déduite.`,
            `, ${gap} über der Schwelle von ${limit}: nur der Teil darüber, ${counted}, wird abgezogen.`,
            `, ${gap} sopra la soglia di ${limit}: viene dedotta solo la parte eccedente, ${counted}.`,
          )
        : t(
            `, ${at === 'at' ? 'exactly' : `${gap} under`} the threshold of ${limit}: nothing is deducted, only the part above it counts.`,
            `, ${at === 'at' ? 'exactement' : `${gap} sous`} le seuil de ${limit}${NB}: rien n’est déduit, seule la part au-dessus compte.`,
            `, ${at === 'at' ? 'genau an' : `${gap} unter`} der Schwelle von ${limit}: nichts wird abgezogen, nur der Teil darüber zählt.`,
            `, ${at === 'at' ? 'esattamente alla' : `${gap} sotto la`} soglia di ${limit}: nulla è dedotto, conta solo la parte che la supera.`,
          );
  } else if (l.kind === 'minimum') {
    rest =
      at === 'below'
        ? t(
            `, ${gap} under the minimum of ${limit} in the year: nothing is deducted for the federal tax.`,
            `, ${gap} sous le minimum de ${limit} dans l’année${NB}: rien n’est déduit pour l’impôt fédéral.`,
            `, ${gap} unter dem Minimum von ${limit} im Jahr: für die direkte Bundessteuer wird nichts abgezogen.`,
            `, ${gap} sotto il minimo di ${limit} nell’anno: per l’imposta federale non viene dedotto nulla.`,
          )
        : t(
            `, just at or above the minimum of ${limit} in the year: they are deducted.`,
            `, juste au minimum de ${limit} dans l’année ou au-dessus${NB}: ils sont déduits.`,
            `, gerade beim Minimum von ${limit} im Jahr oder darüber: sie werden abgezogen.`,
            `, appena pari o superiore al minimo di ${limit} nell’anno: vengono dedotte.`,
          );
  } else {
    rest =
      at === 'above'
        ? t(
            `, just above the flat deduction of ${limit}: the actual costs are used.`,
            `, juste au-dessus de la déduction forfaitaire de ${limit}${NB}: les frais effectifs sont retenus.`,
            `, knapp über dem Pauschalabzug von ${limit}: die tatsächlichen Kosten werden verwendet.`,
            `, appena sopra la deduzione forfettaria di ${limit}: vengono usate le spese effettive.`,
          )
        : t(
            `, ${at === 'at' ? 'the same as' : 'just under'} the flat deduction of ${limit}: the flat deduction (déduction forfaitaire) is used.`,
            `, ${at === 'at' ? 'autant que' : 'juste sous'} la déduction forfaitaire de ${limit}${NB}: la déduction forfaitaire est retenue.`,
            `, ${at === 'at' ? 'gleich viel wie die' : 'knapp unter der'} Pauschale von ${limit}: die Pauschale (déduction forfaitaire) gilt.`,
            `, ${at === 'at' ? 'uguale alla' : 'appena sotto la'} deduzione forfettaria di ${limit}: vale la deduzione forfettaria (déduction forfaitaire).`,
          );
  }
  const estimate = l.estimate ? canton.limitEstimate : t('', '', '', '');
  return inEach((l) => say(said, l) + say(rest, l) + say(estimate, l));
}

function limitItems(input: FinalCheckInput): FinalCheckItem[] {
  const out: FinalCheckItem[] = [];
  const canton = input.canton ?? GENEVA;
  for (const l of input.result?.limits ?? []) {
    const position = limitPosition(l);
    if (!position) continue;
    const who = input.couple ? WHO[l.person] : undefined;
    out.push({
      id: `limit:${l.code}:${l.person}:${l.tax}:${l.kind}`,
      kind: 'limit',
      code: l.code,
      person: l.person,
      title: rubricTitle(
        canton,
        l.code,
        who,
        l.tax === 'both' || canton.inBothTaxes(l.code) ? canton.taxes[l.tax] : undefined,
      ),
      detail: limitDetail(canton, l, position),
      limit: { ...l, position },
      sources: officialLinks(l.source, canton.documents),
    });
  }
  return out;
}

const shown = (v: PendingValue): Text =>
  v.amount !== undefined ? inEach(() => chf(v.amount!)) : (v.text ?? t('', '', '', ''));

function valueItem(v: PendingValue, couple: boolean, canton: FinalCheckCanton): FinalCheckItem {
  const who = couple && v.person ? WHO[v.person] : undefined;
  const at = v.code && !canton.unnumbered ? `${v.code} ` : '';
  const title = t(
    `${at}${v.label.en}${who ? `, ${who.en}` : ''}`,
    `${at}${v.label.fr}${who ? `, ${who.fr}` : ''}`,
    `${at}⁠${v.label.de}${who ? `, ${who.de}` : ''}`,
    `${at}⁠${v.label.it}${who ? `, ${who.it}` : ''}`,
  );
  const value = shown(v);
  const from = v.document
    ? t(
        `, read from “${v.document}”${v.page ? `, page ${v.page}` : ''}`,
        `, lu dans «${NB}${v.document}${NB}»${v.page ? `, page ${v.page}` : ''}`,
        `, gelesen aus «${v.document}»${v.page ? `, Seite ${v.page}` : ''}`,
        `, letto da «${v.document}»${v.page ? `, pagina ${v.page}` : ''}`,
      )
    : t('', '', '', '');
  if (v.status === 'extracted') {
    return {
      id: `needs_ok:${v.id}`,
      kind: 'needs_ok',
      status: 'needs_ok',
      ...(v.code ? { code: v.code } : {}),
      ...(v.person ? { person: v.person } : {}),
      title,
      detail: t(
        `${value.en}${from.en}: still Needs your OK.`,
        `${value.fr}${from.fr}${NB}: encore À confirmer.`,
        `${value.de}${from.de}: noch zu bestätigen.`,
        `${value.it}${from.it}: ancora da confermare.`,
      ),
      todo: v.final,
      sources: [],
    };
  }
  if (v.bestFigure) {
    return {
      id: `best_figure:${v.id}`,
      kind: 'best_figure',
      status: 'estimate',
      ...(v.code ? { code: v.code } : {}),
      ...(v.person ? { person: v.person } : {}),
      title,
      detail: t(
        `${value.en}${from.en}: an estimate you confirmed as your best figure: “${v.bestFigure}”.`,
        `${value.fr}${from.fr}${NB}: une estimation que vous avez confirmée comme votre meilleur chiffre${NB}: «${NB}${v.bestFigure}${NB}».`,
        `${value.de}${from.de}: eine Schätzung, die du als deine beste Zahl bestätigt hast: «${v.bestFigure}».`,
        `${value.it}${from.it}: una stima che hai confermato come il tuo dato migliore: «${v.bestFigure}».`,
      ),
      todo: v.final,
      sources: [],
    };
  }
  return {
    id: `estimate:${v.id}`,
    kind: 'estimate',
    status: 'estimate',
    ...(v.code ? { code: v.code } : {}),
    ...(v.person ? { person: v.person } : {}),
    title,
    detail: t(
      `${value.en}${from.en}: an estimate, not final yet.`,
      `${value.fr}${from.fr}${NB}: une estimation, pas encore définitive.`,
      `${value.de}${from.de}: eine Schätzung, noch nicht definitiv.`,
      `${value.it}${from.it}: una stima, non ancora definitiva.`,
    ),
    todo: v.final,
    sources: [],
  };
}

/** What would make Geneva's estimated constants final. */
const ESTIMATE_RULE_TODO: Record<EstimateReason, (year: number) => Text> = {
  'ge-2026-unpublished': (year) =>
    t(
      `Nothing to do yourself: once Geneva publishes its ${year} guide (January ${year + 1}), install the Taxpresso version that has it. Its figures are then final.`,
      `Rien à faire de votre côté${NB}: quand Genève publie son guide ${year} (janvier ${year + 1}), installez la version de Taxpresso qui le contient. Ses montants sont alors définitifs.`,
      `Du musst nichts selbst tun: sobald Genf seine Wegleitung ${year} veröffentlicht (Januar ${year + 1}), installiere die Version von Taxpresso, die sie enthält. Dann sind die Zahlen definitiv.`,
      `Non devi fare nulla: quando Ginevra pubblicherà la sua guida ${year} (gennaio ${year + 1}), installa la versione di Taxpresso che la contiene. A quel punto i suoi dati sono definitivi.`,
    ),
};

/**
 * The lump sums from the 2nd pillar and pillar 3a: unusual items, each with the rule that governs
 * it (SPEC.md 10.0). The tax apart, and the three-year rule on buy-ins for a 2nd pillar lump sum.
 */
function capitalItems(input: FinalCheckInput): FinalCheckItem[] {
  const c = input.result?.capital;
  if (!c) return [];
  const links = (source: string) => officialLinks(source, input.canton?.documents);
  const out: FinalCheckItem[] = [];
  const taxes =
    c.icc && c.ifd && c.total
      ? t(
          ` Its tax: cantonal and communal ${chf(c.icc.tax.amount)}, federal ${chf(c.ifd.tax.amount)}, ${chf(c.total.amount)} together.`,
          ` Son impôt${NB}: cantonal et communal ${chf(c.icc.tax.amount)}, fédéral ${chf(c.ifd.tax.amount)}, ${chf(c.total.amount)} au total.`,
          ` Die Steuer darauf: Kanton und Gemeinde ${chf(c.icc.tax.amount)}, Bund ${chf(c.ifd.tax.amount)}, zusammen ${chf(c.total.amount)}.`,
          ` La relativa imposta: cantonale e comunale ${chf(c.icc.tax.amount)}, federale ${chf(c.ifd.tax.amount)}, ${chf(c.total.amount)} in totale.`,
        )
      : c.ifd
        ? t(
            ` The federal tax on it: ${chf(c.ifd.tax.amount)}. The cantonal and communal one is not computed: see above.`,
            ` L’impôt fédéral${NB}: ${chf(c.ifd.tax.amount)}. L’impôt cantonal et communal n’est pas calculé${NB}: voir plus haut.`,
            ` Die Bundessteuer darauf: ${chf(c.ifd.tax.amount)}. Die Kantons- und Gemeindesteuer ist nicht berechnet: siehe oben.`,
            ` L’imposta federale: ${chf(c.ifd.tax.amount)}. Quella cantonale e comunale non è calcolata: vedi sopra.`,
          )
        : t(
            ' Its tax is not computed: see above.',
            ` Son impôt n’est pas calculé${NB}: voir plus haut.`,
            ' Die Steuer darauf ist nicht berechnet: siehe oben.',
            ' La relativa imposta non è calcolata: vedi sopra.',
          );
  const own = input.canton?.lumpSums;
  if (own) {
    out.push(lumpSumItem(c, own, taxes, links, input.taxYear));
    if (c.secondPillar) out.push(buyInsItem(links, '', own));
    return out;
  }
  out.push({
    id: 'capital:taxed_apart',
    kind: 'capital',
    code: '98.12',
    title: t(
      '98.12 Pension capital, taxed apart (prestations en capital du 2e et 3e pilier A)',
      '98.12 Prestations en capital du 2e et 3e pilier A, imposées à part',
      '98.12 Kapitalleistungen der Vorsorge, separat besteuert (prestations en capital du 2e et 3e pilier A)',
      '98.12 Prestazioni in capitale, tassate a parte (prestations en capital du 2e et 3e pilier A)',
    ),
    detail: t(
      `${chf(c.amount.amount)} received this year, taxed apart from the rest of your income at a fifth of the scale, every lump sum of the year together.${taxes.en}`,
      `${chf(c.amount.amount)} reçus cette année, imposés à part du reste de vos revenus au cinquième du barème, tous les capitaux de l’année ensemble.${taxes.fr}`,
      `${chf(c.amount.amount)} dieses Jahr erhalten, separat vom übrigen Einkommen zu einem Fünftel des Tarifs besteuert, alle Kapitalleistungen des Jahres zusammen.${taxes.de}`,
      `${chf(c.amount.amount)} ricevuti quest’anno, tassati a parte dal resto del tuo reddito a un quinto della scala, tutti i capitali dell’anno insieme.${taxes.it}`,
    ),
    todo: t(
      'Declare the amount at 98.12 and attach each attestation.',
      'Déclarez le montant au 98.12 et joignez chaque attestation.',
      'Deklariere den Betrag bei 98.12 und lege jede Bescheinigung bei.',
      'Dichiara l’importo al 98.12 e allega ogni attestazione.',
    ),
    // The federal instructions exist for 2026 only (docs/design/tax-years.md).
    sources: links(
      `ge-2025-guide-declaration-pp p. 13; ge-na-law-lipp art. 45; ch-na-law-lifd art. 38 (p. 32)${input.taxYear >= 2026 ? '; ch-2026-ifd-instructions-personnes-physiques p. 9' : ''}`,
    ),
  });
  if (c.secondPillar) out.push(buyInsItem(links, '98.12'));
  return out;
}

type Links = (source: string) => FinalCheckItem['sources'];

/** The buy-ins of the three years before a 2nd pillar lump sum (LPP art. 79b al. 3). */
function buyInsItem(links: Links, code: string, own?: FinalCheckLumpSums): FinalCheckItem {
  return {
    id: 'capital:buy_ins',
    kind: 'capital',
    ...(code ? { code } : {}),
    title: t(
      'Buy-ins of the three years before a 2nd pillar lump sum',
      'Rachats des trois années avant un capital du 2e pilier',
      'Einkäufe der drei Jahre vor einer Kapitalleistung aus der 2. Säule',
      'Riscatti dei tre anni precedenti un capitale del 2° pilastro',
    ),
    detail: t(
      `Benefits that come from a buy-in can’t be paid as a lump sum for three years. If you bought into your pension fund in the three years before, the tax office can take back those buy-ins’ deductions${own ? '' : ' (rappel d’impôt)'}.`,
      `Les prestations qui résultent d’un rachat ne peuvent pas être versées en capital pendant trois ans. Si vous avez fait un rachat dans votre caisse de pension pendant les trois années précédentes, l’administration peut reprendre la déduction de ces rachats${own ? '' : ' (rappel d’impôt)'}.`,
      `Leistungen aus einem Einkauf dürfen während drei Jahren nicht als Kapital ausbezahlt werden. Wenn du dich in den drei Jahren davor in deine Pensionskasse eingekauft hast, kann das Steueramt die Abzüge für diese Einkäufe wieder aufrechnen${own ? '' : ' (rappel d’impôt)'}.`,
      `Le prestazioni risultanti da un riscatto non possono essere versate sotto forma di capitale per tre anni. Se hai fatto un riscatto nella tua cassa pensione nei tre anni precedenti, l’ufficio di tassazione può riprendere le deduzioni di quei riscatti${own ? '' : ' (rappel d’impôt)'}.`,
    ),
    todo: own
      ? t(
          'If you made such a buy-in, ask your tax office what it means for you.',
          'Si vous avez fait un tel rachat, demandez à votre office d’impôt ce que cela implique pour vous.',
          'Wenn du einen solchen Einkauf gemacht hast, frag dein Steueramt, was das für dich bedeutet.',
          'Se hai fatto un riscatto di questo tipo, chiedi al tuo ufficio di tassazione cosa comporta per te.',
        )
      : t(
          'If you made such a buy-in, ask the AFC what it means for you.',
          'Si vous avez fait un tel rachat, demandez à l’AFC ce que cela implique pour vous.',
          'Wenn du einen solchen Einkauf gemacht hast, frag die AFC, was das für dich bedeutet.',
          'Se hai fatto un riscatto di questo tipo, chiedi all’AFC cosa comporta per te.',
        ),
    sources: links(
      `${own ? '' : 'ge-2025-guide-declaration-pp p. 18; '}ch-na-law-lpp art. 79b al. 3 (p. 66)`,
    ),
  };
}

/** The lump sums on another canton's return: its own line, its own law, and both taxes. */
function lumpSumItem(
  c: CapitalTax,
  own: FinalCheckLumpSums,
  taxes: Text,
  links: Links,
  taxYear: number,
): FinalCheckItem {
  const lines = [...new Set(c.items.map((i) => i.code))];
  const codes = lines
    .map((l) => own.code(l))
    .filter(Boolean)
    .sort();
  const tick = lines.some((l) => own.tick(l));
  const at = codes.join(', ');
  const { term } = own;
  const all =
    own.together === 'couple'
      ? t(
          'every lump sum of the year together',
          'tous les capitaux de l’année ensemble',
          'alle Kapitalleistungen des Jahres zusammen',
          'tutti i capitali dell’anno insieme',
        )
      : t(
          'all the lump sums one person received in the year together',
          'tous les capitaux qu’une personne a reçus dans l’année ensemble',
          'alle Kapitalleistungen des Jahres einer Person zusammen',
          'tutti i capitali che una persona ha ricevuto nell’anno insieme',
        );
  return {
    id: 'capital:taxed_apart',
    kind: 'capital',
    ...(codes.length === 1 ? { code: at } : {}),
    title: t(
      `Pension capital, taxed apart (${term})`,
      `Capital de prévoyance, imposé à part (${term})`,
      `Vorsorgekapital, separat besteuert (${term})`,
      `Capitale di previdenza, tassato a parte (${term})`,
    ),
    detail: t(
      `${chf(c.amount.amount)} received this year, taxed apart from the rest of your income, ${all.en}.${taxes.en}`,
      `${chf(c.amount.amount)} reçus cette année, imposés à part du reste de vos revenus, ${all.fr}.${taxes.fr}`,
      `${chf(c.amount.amount)} dieses Jahr erhalten, separat vom übrigen Einkommen besteuert, ${all.de}.${taxes.de}`,
      `${chf(c.amount.amount)} ricevuti quest’anno, tassati a parte dal resto del tuo reddito, ${all.it}.${taxes.it}`,
    ),
    todo: tick
      ? t(
          `Tick “${term}”${at ? ` (${at})` : ''} on the form and attach each attestation.`,
          `Cochez «${NB}${term}${NB}»${at ? ` (${at})` : ''} dans la déclaration et joignez chaque attestation.`,
          `Kreuze im Formular «${term}»${at ? ` (${at})` : ''} an und lege jede Bescheinigung bei.`,
          `Spunta «${term}»${at ? ` (${at})` : ''} nel modulo e allega ogni attestazione.`,
        )
      : t(
          `Declare the amount ${at ? `on line ${at}` : `under “${term}”`} and attach each attestation.`,
          `Déclarez le montant ${at ? `à la ligne ${at}` : `sous «${NB}${term}${NB}»`} et joignez chaque attestation.`,
          `Deklariere den Betrag ${at ? `auf der Zeile ${at}` : `unter «${term}»`} und lege jede Bescheinigung bei.`,
          `Dichiara l’importo ${at ? `alla riga ${at}` : `sotto «${term}»`} e allega ogni attestazione.`,
        ),
    sources: links(
      `${own.sources}; ch-na-law-lifd art. 38 (p. 32)${taxYear >= 2026 ? '; ch-2026-ifd-instructions-personnes-physiques p. 9' : ''}`,
    ),
  };
}

/**
 * A property in Geneva: what is declared on annexe D and how its figures were reached, what to keep
 * or attach, and the impôt immobilier complémentaire apart (SPEC.md 10.0).
 */
function propertyItems(input: FinalCheckInput): FinalCheckItem[] {
  const p = input.result?.property;
  if (!p) return [];
  const links = (source: string) => officialLinks(source, input.canton?.documents);
  const own = p.use === 'own_home';
  const code = own ? '15.10' : '15.20';
  const value = p.wealth.find((i) => i.code === code)?.amount;
  const icc = p.icc.find((i) => i.code === code)?.amount;
  const ifd = p.ifd.find((i) => i.code === code)?.amount;
  const upkeepIcc = p.icc.find((i) => i.code === '58.00')?.amount;
  const upkeepIfd = p.ifd.find((i) => i.code === '58.00')?.amount;
  const pct = p.abattementBp !== undefined ? `${p.abattementBp / 100}` : undefined;
  const out: FinalCheckItem[] = [];
  const parts = [
    p.value
      ? t(
          `tax value ${chf(p.value.amount)}`,
          `valeur fiscale ${chf(p.value.amount)}`,
          `Steuerwert ${chf(p.value.amount)}`,
          `valore fiscale ${chf(p.value.amount)}`,
        )
      : undefined,
    own && pct !== undefined && value !== undefined
      ? t(
          `less the abattement of ${pct} % (occupé dès ${p.since}): ${chf(value)}`,
          `moins l’abattement de ${pct}${NB}% (occupé dès ${p.since})${NB}: ${chf(value)}`,
          `minus Abschlag (abattement) von ${pct}${NB}% (occupé dès ${p.since}): ${chf(value)}`,
          `meno la riduzione (abattement) del ${pct}${NB}% (occupé dès ${p.since}): ${chf(value)}`,
        )
      : undefined,
    own && ifd !== undefined
      ? t(
          `rental value ${chf(ifd)} (federal), ${chf(icc ?? 0)} after the abattement (cantonal)`,
          `valeur locative ${chf(ifd)} (fédéral), ${chf(icc ?? 0)} après abattement (cantonal)`,
          `Eigenmietwert ${chf(ifd)} (Bund), ${chf(icc ?? 0)} nach dem Abschlag (Kanton)`,
          `valore locativo ${chf(ifd)} (Confederazione), ${chf(icc ?? 0)} dopo la riduzione (Cantone)`,
        )
      : undefined,
    !own && icc !== undefined
      ? t(`rents ${chf(icc)}`, `loyers ${chf(icc)}`, `Mieten ${chf(icc)}`, `affitti ${chf(icc)}`)
      : undefined,
  ].filter((x): x is Text => x !== undefined);
  const figures = (lang: TextLang) => parts.map((x) => say(x, lang)).join(', ');
  out.push({
    id: own ? 'property:home' : 'property:let',
    kind: 'property',
    code,
    title: own
      ? t(
          `${code} Your home in Geneva (immeubles occupés par le propriétaire)`,
          `${code} Votre logement à Genève (immeubles occupés par le propriétaire)`,
          `${code} Deine Wohnung in Genf (immeubles occupés par le propriétaire)`,
          `${code} La tua abitazione a Ginevra (immeubles occupés par le propriétaire)`,
        )
      : t(
          `${code} Your property let in Geneva (immeubles locatifs ou loués)`,
          `${code} Votre immeuble loué à Genève (immeubles locatifs ou loués)`,
          `${code} Deine vermietete Liegenschaft in Genf (immeubles locatifs ou loués)`,
          `${code} Il tuo immobile locato a Ginevra (immeubles locatifs ou loués)`,
        ),
    detail: t(
      `On annexe ${own ? 'D1' : 'D2'}${figures('en') ? `: ${figures('en')}` : ''}. The tax value and the rental value are the AFC’s for the year (its letter before 31 March); Taxpresso doesn’t compute them.`,
      `À l’annexe ${own ? 'D1' : 'D2'}${figures('fr') ? `${NB}: ${figures('fr')}` : ''}. La valeur fiscale et la valeur locative sont celles de l’AFC pour l’année (son courrier avant le 31 mars)${NB}; Taxpresso ne les calcule pas.`,
      `Auf dem annexe ${own ? 'D1' : 'D2'}${figures('de') ? `: ${figures('de')}` : ''}. Der Steuerwert und der Eigenmietwert sind die der AFC für das Jahr (ihr Schreiben vor dem 31. März); Taxpresso berechnet sie nicht.`,
      `Sull’annexe ${own ? 'D1' : 'D2'}${figures('it') ? `: ${figures('it')}` : ''}. Il valore fiscale e il valore locativo sono quelli dell’AFC per l’anno (la sua lettera prima del 31 marzo); Taxpresso non li calcola.`,
    ),
    todo: own
      ? t(
          'Copy the cadastral commune and parcel number from your avis de taxation immobilier. The questionnaire valeur locative is needed only after a purchase or works that change the home.',
          'Reprenez la commune cadastrale et le numéro de parcelle de votre avis de taxation immobilier. Le questionnaire valeur locative n’est demandé qu’après un achat ou des travaux qui modifient le logement.',
          'Übernimm die Katastergemeinde und die Parzellennummer aus deinem avis de taxation immobilier. Das questionnaire valeur locative wird nur nach einem Kauf oder nach Arbeiten verlangt, die die Wohnung verändern.',
          'Riprendi il comune catastale e il numero della particella dal tuo avis de taxation immobilier. Il questionnaire valeur locative serve solo dopo un acquisto o lavori che modificano l’abitazione.',
        )
      : t(
          'Attach the management account (compte de gestion) to your declaration.',
          'Joignez le compte de gestion à votre déclaration.',
          'Lege deiner Steuererklärung die Verwaltungsabrechnung (compte de gestion) bei.',
          'Allega alla tua dichiarazione il conto di gestione (compte de gestion).',
        ),
    sources: links(
      `ge-2025-guide-declaration-pp p. 32 to 35; ge-2025-declaration-specimen p. 15 and 16; ge-na-revenu-immobilier-page (Votre bien est situé dans le canton de Genève); ge-na-valeur-fiscale-page (Votre bien est situé dans le canton de Genève); ge-na-law-lipp art. 24 and 50 let. e`,
    ),
  });
  if (upkeepIcc !== undefined || upkeepIfd !== undefined) {
    const HOW: Record<'flat' | 'actual' | 'none', Text> = {
      flat: t('the flat deduction', 'le forfait', 'die Pauschale', 'il forfait'),
      actual: t(
        'your actual costs',
        'vos frais effectifs',
        'deine tatsächlichen Kosten',
        'le tue spese effettive',
      ),
      none: t('nothing', 'rien', 'nichts', 'niente'),
    };
    const how = (u: 'flat' | 'actual' | 'none', lang: TextLang) => say(HOW[u], lang);
    out.push({
      id: 'property:upkeep',
      kind: 'property',
      code: '58.00',
      title: t(
        '58.00 Upkeep of your property (charges et frais d’entretien d’immeuble)',
        '58.00 Entretien de votre immeuble (charges et frais d’entretien d’immeuble)',
        '58.00 Unterhalt deiner Liegenschaft (charges et frais d’entretien d’immeuble)',
        '58.00 Manutenzione del tuo immobile (charges et frais d’entretien d’immeuble)',
      ),
      detail: t(
        `Cantonal: ${how(p.upkeep.icc, 'en')}${upkeepIcc !== undefined ? `, ${chf(-upkeepIcc)}` : ''}; federal: ${how(p.upkeep.ifd, 'en')}${upkeepIfd !== undefined ? `, ${chf(-upkeepIfd)}` : ''}. For each tax the higher one counts, and the choice can differ between the two.`,
        `Cantonal${NB}: ${how(p.upkeep.icc, 'fr')}${upkeepIcc !== undefined ? `, ${chf(-upkeepIcc)}` : ''}${NB}; fédéral${NB}: ${how(p.upkeep.ifd, 'fr')}${upkeepIfd !== undefined ? `, ${chf(-upkeepIfd)}` : ''}. Pour chaque impôt, le plus élevé compte, et le choix peut différer entre les deux.`,
        `Kanton: ${how(p.upkeep.icc, 'de')}${upkeepIcc !== undefined ? `, ${chf(-upkeepIcc)}` : ''}; Bund: ${how(p.upkeep.ifd, 'de')}${upkeepIfd !== undefined ? `, ${chf(-upkeepIfd)}` : ''}. Für jede Steuer zählt der höhere Betrag, und die Wahl kann sich zwischen den beiden unterscheiden.`,
        `Cantonale: ${how(p.upkeep.icc, 'it')}${upkeepIcc !== undefined ? `, ${chf(-upkeepIcc)}` : ''}; federale: ${how(p.upkeep.ifd, 'it')}${upkeepIfd !== undefined ? `, ${chf(-upkeepIfd)}` : ''}. Per ogni imposta conta il più alto, e la scelta può differire tra le due.`,
      ),
      todo:
        p.upkeep.icc === 'actual' || p.upkeep.ifd === 'actual'
          ? t(
              'List the invoices in the online form’s upkeep sheet (annexe D4, déductions sur immeubles) and keep them: they are shown only on request.',
              `Listez les factures dans la feuille des frais d’entretien du formulaire en ligne (annexe D4, déductions sur immeubles) et gardez-les${NB}: elles ne sont montrées que sur demande.`,
              'Liste die Rechnungen im Blatt für den Unterhalt des Online-Formulars auf (annexe D4, déductions sur immeubles) und behalte sie: Du zeigst sie nur, wenn das Steueramt sie verlangt.',
              'Elenca le fatture nel foglio della manutenzione del modulo online (annexe D4, déductions sur immeubles) e conservale: le mostri solo su richiesta.',
            )
          : t(
              'Nothing to attach for the flat deduction.',
              'Rien à joindre pour le forfait.',
              'Für die Pauschale ist nichts beizulegen.',
              'Nulla da allegare per il forfait.',
            ),
      sources: links(
        'ge-2025-guide-declaration-pp p. 33 to 35; ge-na-information-1-2021-frais-entretien p. 2 and 4; ge-2025-declaration-specimen p. 18; ch-na-law-lifd art. 32 al. 2 and 4 (p. 24)',
      ),
    });
  }
  if (p.iic) {
    out.push({
      id: 'property:iic',
      kind: 'property',
      title: t(
        'Impôt immobilier complémentaire (IIC), apart from the total',
        'Impôt immobilier complémentaire (IIC), hors du total',
        'Impôt immobilier complémentaire (IIC), nicht im Total enthalten',
        'Impôt immobilier complémentaire (IIC), fuori dal totale',
      ),
      detail: t(
        `${chf(p.iic.amount)}: ${own ? '0.2' : '1'} per mille of the tax value, without the abattement or debts. A building with a high energy performance standard (HPE, THPE) attested by the OCEN is exempt for 20 years.`,
        `${chf(p.iic.amount)}${NB}: ${own ? '0,2' : '1'} pour mille de la valeur fiscale, sans abattement ni dettes. Un bâtiment de haute ou très haute performance énergétique (HPE, THPE) attesté par l’OCEN en est exonéré 20 ans.`,
        `${chf(p.iic.amount)}: ${own ? '0.2' : '1'} Promille des Steuerwerts, ohne abattement oder Schulden. Ein Gebäude mit hohem Energiestandard (HPE, THPE), vom OCEN bescheinigt, ist 20 Jahre befreit.`,
        `${chf(p.iic.amount)}: ${own ? '0.2' : '1'} per mille del valore fiscale, senza abattement né debiti. Un edificio con uno standard di alta prestazione energetica (HPE, THPE) attestato dall’OCEN è esente per 20 anni.`,
      ),
      sources: links('ge-na-law-lcp art. 76 and 78; ge-na-iic-page (Vous êtes un particulier)'),
    });
  }
  return out;
}

/**
 * A year of arrival from abroad or of departure abroad: an unusual item (SPEC.md 10.0). The income
 * of the period (99.00) is taxed at the rate of a full year's income (95.00, revenu net pour le
 * taux; 97.00 the rest), with the documents that govern it.
 */
function partYearItems(input: FinalCheckInput): FinalCheckItem[] {
  const p = input.result?.partYear;
  if (!p) return [];
  const arrival = p.kind === 'arrival';
  if (input.canton?.partYear) return [cantonPartYear(p, input.canton.partYear, input.canton)];
  const day = dayText(arrival ? p.from : p.to);
  const left = !arrival && input.today !== undefined && input.today > p.to;
  const and = t(' and ', ' et ', ' und ', ' e ');
  const rates = [
    p.icc ? { amount: p.icc.rateTotal.amount, tax: TAX_WORD.icc } : undefined,
    p.ifd ? { amount: p.ifd.rateTotal.amount, tax: TAX_WORD.ifd } : undefined,
  ].filter((x) => x !== undefined);
  const r = inEach((l) => rates.map((x) => `${chf(x.amount)} ${say(x.tax, l)}`).join(say(and, l)));
  return [
    {
      id: 'part_year:period',
      kind: 'part_year',
      title: arrival
        ? t(
            `You arrived on ${day.en}: your income from then, at the rate of a full year (date d’arrivée)`,
            `Arrivée le ${day.fr}${NB}: votre revenu dès cette date, au taux d’une année entière (date d’arrivée)`,
            `Du bist am ${day.de} zugezogen: dein Einkommen ab dann, zum Satz eines ganzen Jahres (date d’arrivée)`,
            `Sei arrivato il ${day.it}: il tuo reddito da allora, all’aliquota di un anno intero (date d’arrivée)`,
          )
        : t(
            `You ${left ? 'left' : 'leave'} on ${day.en}: your income until then, at the rate of a full year`,
            `Départ le ${day.fr}${NB}: votre revenu jusqu’à cette date, au taux d’une année entière`,
            `Abreise am ${day.de}: dein Einkommen bis dahin, zum Satz eines ganzen Jahres`,
            `Partenza il ${day.it}: il tuo reddito fino ad allora, all’aliquota di un anno intero`,
          ),
      detail: t(
        `Geneva and the federal tax tax the income of your ${p.days} of 360 days (99.00) at the rate of a full year’s income${r.en ? `: the net income for the rate (95.00, revenu net pour le taux) is ${r.en}, and 97.00 is the part not taxed here` : ''}.`,
        `Genève et l’impôt fédéral imposent le revenu de vos ${p.days} jours sur 360 (99.00) au taux d’un revenu annuel${r.fr ? `${NB}: le revenu net pour le taux (95.00) est de ${r.fr}, et le 97.00 est la part non imposable ici` : ''}.`,
        `Genf und die direkte Bundessteuer besteuern das Einkommen deiner ${p.days} von 360 Tagen (99.00) zum Satz des Einkommens eines ganzen Jahres${r.de ? `: das Nettoeinkommen für den Satz (95.00, revenu net pour le taux) ist ${r.de}, und 97.00 ist der hier nicht besteuerte Teil` : ''}.`,
        `Ginevra e l’imposta federale tassano il reddito dei tuoi ${p.days} giorni su 360 (99.00) all’aliquota del reddito di un anno intero${r.it ? `: il reddito netto per l’aliquota (95.00, revenu net pour le taux) è ${r.it}, e 97.00 è la parte non tassata qui` : ''}.`,
      ),
      todo: arrival
        ? t(
            'Write the day you arrived on the first page of the declaration (date d’arrivée), and declare only your income from that day.',
            'Inscrivez le jour de votre arrivée en première page de la déclaration (date d’arrivée), et ne déclarez que vos revenus dès ce jour.',
            'Schreib den Tag deines Zuzugs auf die erste Seite der Steuererklärung (date d’arrivée) und deklariere nur dein Einkommen ab diesem Tag.',
            'Scrivi il giorno del tuo arrivo sulla prima pagina della dichiarazione (date d’arrivée) e dichiara solo il tuo reddito a partire da quel giorno.',
          )
        : left
          ? t(
              'The tax office asks for the departure form (questionnaire de départ), last year’s declaration if it wasn’t sent, and this year’s, filled in up to the day you left (GeTax: Fichier > Déclaration Départ/Décès), at least 15 days before leaving. If it doesn’t have them yet, contact it now.',
              `L’administration fiscale demande le questionnaire de départ, la déclaration de l’an dernier si elle n’a pas été envoyée, et celle de cette année, remplie jusqu’au jour du départ (GeTax${NB}: Fichier > Déclaration Départ/Décès), au moins 15 jours avant le départ. Si elle ne les a pas encore, contactez-la maintenant.`,
              'Das Steueramt verlangt das Abreiseformular (questionnaire de départ), die Steuererklärung des letzten Jahres, falls sie noch nicht eingereicht wurde, und die dieses Jahres, ausgefüllt bis zum Tag der Abreise (GeTax: Fichier > Déclaration Départ/Décès), mindestens 15 Tage vor der Abreise. Hat es sie noch nicht, melde dich jetzt dort.',
              'L’ufficio di tassazione chiede il modulo di partenza (questionnaire de départ), la dichiarazione dell’anno scorso se non è stata inviata, e quella di quest’anno, compilata fino al giorno della partenza (GeTax: Fichier > Déclaration Départ/Décès), almeno 15 giorni prima della partenza. Se non li ha ancora, contattalo subito.',
            )
          : t(
              'Go to the tax office at least 15 days before you leave, with the departure form (questionnaire de départ), last year’s declaration if it isn’t sent, and this year’s, filled in up to the day you leave (GeTax: Fichier > Déclaration Départ/Décès).',
              `Présentez-vous à l’administration fiscale au moins 15 jours avant votre départ, avec le questionnaire de départ, la déclaration de l’an dernier si elle n’est pas envoyée, et celle de cette année, remplie jusqu’au jour du départ (GeTax${NB}: Fichier > Déclaration Départ/Décès).`,
              'Geh mindestens 15 Tage vor der Abreise zum Steueramt, mit dem Abreiseformular (questionnaire de départ), der Steuererklärung des letzten Jahres, falls sie noch nicht eingereicht ist, und der dieses Jahres, ausgefüllt bis zum Tag der Abreise (GeTax: Fichier > Déclaration Départ/Décès).',
              'Presentati all’ufficio di tassazione almeno 15 giorni prima della partenza, con il modulo di partenza (questionnaire de départ), la dichiarazione dell’anno scorso se non è ancora inviata, e quella di quest’anno, compilata fino al giorno della partenza (GeTax: Fichier > Déclaration Départ/Décès).',
            ),
      sources: officialLinks(
        `${arrival ? 'ge-2025-guide-declaration-pp p. 53' : 'ge-2025-guide-declaration-pp p. 54'}; ge-2025-declaration-specimen p. 1 and 3; ge-na-law-lipp art. 62 al. 3 and 4, art. 64 and 65; ch-na-law-lifd art. 40 al. 3 (p. 33); ch-2026-afc-guide-futur-contribuable p. 30`,
        input.canton?.documents,
      ),
    },
  ];
}

/** The same in another canton: its own name of the income for the rate, and its documents. */
function cantonPartYear(
  p: PartYearRates,
  law: PartYearWords,
  canton: FinalCheckCanton,
): FinalCheckItem {
  const arrival = p.kind === 'arrival';
  const day = dayWords(arrival ? p.from : p.to);
  const icc = p.icc ? chf(p.icc.rateTotal.amount) : '';
  const rate = (words: string) =>
    icc ? ` (${law.rateTerm}, ${words}: ${icc})` : ` (${law.rateTerm})`;
  return {
    id: 'part_year:period',
    kind: 'part_year',
    title: arrival
      ? {
          en: `You arrived on ${day.en}: your income from then, at the rate of a full year`,
          fr: `Arrivée le ${day.fr}${NB}: votre revenu dès cette date, au taux d’une année entière`,
          de: `Zuzug am ${day.de}: dein Einkommen ab diesem Tag, zum Satz eines ganzen Jahres`,
          it: `Arrivo il ${day.it}: il tuo reddito da quel giorno, all’aliquota di un anno intero`,
        }
      : {
          en: `You leave on ${day.en}: your income until then, at the rate of a full year`,
          fr: `Départ le ${day.fr}${NB}: votre revenu jusqu’à cette date, au taux d’une année entière`,
          de: `Wegzug am ${day.de}: dein Einkommen bis zu diesem Tag, zum Satz eines ganzen Jahres`,
          it: `Partenza il ${day.it}: il tuo reddito fino a quel giorno, all’aliquota di un anno intero`,
        },
    detail: {
      en: `The income of your ${p.days} of 360 days is taxed at the rate of a full year’s income${rate('cantonal')}, and your wealth for those days.`,
      fr: `Le revenu de vos ${p.days} jours sur 360 est imposé au taux d’un revenu annuel${rate('cantonal')}, et votre fortune pour ces jours.`,
      de: `Das Einkommen deiner ${p.days} von 360 Tagen wird zum Satz eines ganzen Jahreseinkommens besteuert${rate('Kanton')}, dein Vermögen für diese Tage.`,
      it: `Il reddito dei tuoi ${p.days} giorni su 360 è tassato all’aliquota di un reddito annuo${rate('cantonale')}, la tua sostanza per quei giorni.`,
    },
    todo: arrival
      ? {
          en: 'Give the day you arrived where the return asks how long you were taxable here, and declare only your income from that day.',
          fr: 'Indiquez le jour de votre arrivée là où la déclaration demande la durée de votre assujettissement, et ne déclarez que vos revenus dès ce jour.',
          de: 'Gib den Tag deines Zuzugs an, wo die Steuererklärung nach der Dauer der Steuerpflicht fragt, und deklariere nur dein Einkommen ab diesem Tag.',
          it: 'Indica il giorno del tuo arrivo dove la dichiarazione chiede la durata dell’assoggettamento, e dichiara solo i tuoi redditi da quel giorno.',
        }
      : {
          en: 'Give the day you leave where the return asks how long you were taxable here, and declare only your income until that day, with your accounts and debts on that day.',
          fr: 'Indiquez le jour de votre départ là où la déclaration demande la durée de votre assujettissement, et ne déclarez que vos revenus jusqu’à ce jour, avec vos comptes et vos dettes à cette date.',
          de: 'Gib den Tag deines Wegzugs an, wo die Steuererklärung nach der Dauer der Steuerpflicht fragt, und deklariere nur dein Einkommen bis zu diesem Tag, mit deinen Konten und Schulden an diesem Tag.',
          it: 'Indica il giorno della tua partenza dove la dichiarazione chiede la durata dell’assoggettamento, e dichiara solo i tuoi redditi fino a quel giorno, con i tuoi conti e debiti a quel giorno.',
        },
    sources: officialLinks(
      `${arrival ? law.sources.arrival : law.sources.departure}; ${law.sources.income}; ${law.sources.wealth}; ch-na-law-lifd art. 40 al. 3 (p. 33)`,
      canton.documents,
    ),
  };
}

/**
 * A property abroad: an unusual item, with the rules that govern it (SPEC.md 10.0). It is on annexe
 * D and counted only for the rate; the debts and their interest are shared with it.
 */
function abroadItems(input: FinalCheckInput): FinalCheckItem[] {
  const a = input.result?.abroad;
  if (!a) return [];
  const links = (source: string) => officialLinks(source, input.canton?.documents);
  const code = a.use === 'own_use' ? '15.10' : '15.20';
  const value = a.wealth.find((i) => i.code === code)?.amount;
  const icc = a.icc.find((i) => i.code === code)?.amount;
  const ifd = a.ifd.find((i) => i.code === code)?.amount;
  const where = a.country
    ? t(` in ${a.country.en}`, ` en ${a.country.fr}`, ` in ${a.country.de}`, ` in ${a.country.it}`)
    : t('', '', '', '');
  const given = [
    value !== undefined
      ? t(
          `its value ${chf(value)}`,
          `sa valeur ${chf(value)}`,
          `ihr Wert ${chf(value)}`,
          `il suo valore ${chf(value)}`,
        )
      : undefined,
    icc !== undefined
      ? a.use === 'own_use'
        ? t(
            `its rental value ${chf(icc)}`,
            `sa valeur locative ${chf(icc)}`,
            `ihr Eigenmietwert ${chf(icc)}`,
            `il suo valore locativo ${chf(icc)}`,
          )
        : t(
            `its rents ${chf(icc)}`,
            `ses loyers ${chf(icc)}`,
            `ihre Mieten ${chf(icc)}`,
            `i suoi affitti ${chf(icc)}`,
          )
      : undefined,
  ].filter((x): x is Text => x !== undefined);
  const figures = inEach((l) => given.map((x) => say(x, l)).join(', '));
  const out: FinalCheckItem[] = [
    {
      id: 'abroad:rate',
      kind: 'abroad',
      code,
      title: t(
        `${code} Your property abroad${where.en}, counted for the rate only (exemption avec réserve de progression)`,
        `${code} Votre immeuble à l’étranger${where.fr}, compté seulement pour le taux (exemption avec réserve de progression)`,
        `${code} Deine Liegenschaft im Ausland${where.de}, nur für den Satz gezählt (exemption avec réserve de progression)`,
        `${code} Il tuo immobile all’estero${where.it}, conteggiato solo per l’aliquota (exemption avec réserve de progression)`,
      ),
      detail: t(
        `It is taxed where it lies. Declare it on annexe D with its country${figures.en ? `: ${figures.en}` : ''}${ifd !== undefined && ifd !== icc ? ` (federal ${chf(ifd)})` : ''}. Geneva and the federal tax set your rate on your whole income and wealth (95.00), and tax only the rest (99.00): its share is 97.00.`,
        `Il est imposé là où il se trouve. Déclarez-le à l’annexe D avec son pays${figures.fr ? `${NB}: ${figures.fr}` : ''}${ifd !== undefined && ifd !== icc ? ` (fédéral ${chf(ifd)})` : ''}. Genève et l’impôt fédéral fixent votre taux sur l’ensemble de votre revenu et de votre fortune (95.00), et n’imposent que le reste (99.00)${NB}: sa part est le 97.00.`,
        `Sie wird dort besteuert, wo sie liegt. Deklariere sie auf dem annexe D mit ihrem Land${figures.de ? `: ${figures.de}` : ''}${ifd !== undefined && ifd !== icc ? ` (Bund ${chf(ifd)})` : ''}. Genf und die direkte Bundessteuer bestimmen deinen Satz nach deinem gesamten Einkommen und Vermögen (95.00) und besteuern nur den Rest (99.00): ihr Anteil ist 97.00.`,
        `È tassato dove si trova. Dichiaralo sull’annexe D con il suo paese${figures.it ? `: ${figures.it}` : ''}${ifd !== undefined && ifd !== icc ? ` (federale ${chf(ifd)})` : ''}. Ginevra e l’imposta federale fissano la tua aliquota sull’intero tuo reddito e sulla tua sostanza (95.00) e tassano solo il resto (99.00): la sua quota è il 97.00.`,
      ),
      todo:
        a.use === 'let'
          ? t(
              'Attach the country’s tax value attestation or the deed, and the management account (compte de gestion).',
              'Joignez l’attestation de valeur fiscale du pays ou l’acte d’acquisition, et le compte de gestion.',
              'Leg die Bescheinigung des Landes über den Steuerwert oder den Kaufvertrag bei, dazu die Verwaltungsabrechnung (compte de gestion).',
              'Allega l’attestazione del valore fiscale del Paese o l’atto d’acquisto, e il conto di gestione (compte de gestion).',
            )
          : t(
              'Attach the country’s tax value attestation or the deed, and the document of its rental value (in France the taxe d’habitation or taxes foncières), if any.',
              'Joignez l’attestation de valeur fiscale du pays ou l’acte d’acquisition, et le justificatif de sa valeur locative (en France la taxe d’habitation ou les taxes foncières), s’il y en a un.',
              'Leg die Bescheinigung des Landes über den Steuerwert oder den Kaufvertrag bei, dazu den Beleg für den Eigenmietwert (in Frankreich die taxe d’habitation oder die taxes foncières), falls es einen gibt.',
              'Allega l’attestazione del valore fiscale del Paese o l’atto d’acquisto, e il documento del suo valore locativo (in Francia la taxe d’habitation o le taxes foncières), se c’è.',
            ),
      sources: links(
        `ge-2025-guide-declaration-pp p. 32 and 33; ge-2025-declaration-specimen p. 3, 4, 15 and 16; ge-na-revenu-immobilier-page (Votre bien est situé à l’étranger); ge-na-valeur-fiscale-page (Votre bien est situé à l’étranger); ge-na-law-lipp art. 5 and 6; ch-na-law-lifd art. 6 al. 1 and art. 7 al. 1 (p. 4 and 5)`,
      ),
    },
  ];
  if (a.debts || a.interestIcc) {
    const pct = `${(a.shareBp / 100).toFixed(2)}`;
    const [debts, interest] = [a.debts?.amount, a.interestIcc?.amount];
    const shares = [
      debts
        ? t(
            `${chf(debts)} of your debts`,
            `${chf(debts)} de vos dettes`,
            `${chf(debts)} deiner Schulden`,
            `${chf(debts)} dei tuoi debiti`,
          )
        : undefined,
      interest
        ? t(
            `${chf(interest)} of your interest`,
            `${chf(interest)} de vos intérêts`,
            `${chf(interest)} deiner Schuldzinsen`,
            `${chf(interest)} dei tuoi interessi`,
          )
        : undefined,
    ].filter((x): x is Text => x !== undefined);
    const and = t(' and ', ' et ', ' und ', ' e ');
    const parts = (lang: TextLang) => shares.map((x) => say(x, lang)).join(say(and, lang));
    out.push({
      id: 'abroad:debts',
      kind: 'abroad',
      code: '55.00',
      title: t(
        '55.00 Your debts and interest, shared with your property abroad',
        '55.00 Vos dettes et intérêts, répartis avec votre immeuble à l’étranger',
        '55.00 Deine Schulden und Zinsen, mit deiner Liegenschaft im Ausland aufgeteilt',
        '55.00 I tuoi debiti e interessi, ripartiti con il tuo immobile all’estero',
      ),
      detail: t(
        `${parts('en')} go abroad, in proportion to where your gross assets lie (${pct} % abroad), wherever the loan was taken out. They come out of what is taxed here through 97.00.`,
        `${parts('fr')} sont attribués à l’étranger, au prorata de la situation de vos actifs bruts (${pct.replace('.', ',')}${NB}% à l’étranger), où que l’emprunt ait été contracté. Ils sortent de ce qui est imposé ici par le 97.00.`,
        `${parts('de')} gehen ins Ausland, im Verhältnis zur Lage deiner Bruttoaktiven (${pct} % im Ausland), egal wo das Darlehen aufgenommen wurde. Sie werden über 97.00 von dem abgezogen, was hier besteuert wird.`,
        `${parts('it')} vanno all’estero, in proporzione al luogo in cui si trovano i tuoi attivi lordi (${pct} % all’estero), ovunque sia stato contratto il prestito. Escono da ciò che è tassato qui tramite il 97.00.`,
      ),
      todo: t(
        'Declare every debt on annexe E as usual, the mortgage abroad included (55.20): the form does the split.',
        `Déclarez toutes vos dettes à l’annexe E comme d’habitude, l’hypothèque à l’étranger comprise (55.20)${NB}: le formulaire fait la répartition.`,
        'Gib alle deine Schulden wie gewohnt in der annexe E an, auch die Hypothek im Ausland (55.20): Das Formular teilt sie auf.',
        'Dichiara tutti i tuoi debiti nell’annexe E come al solito, compresa l’ipoteca all’estero (55.20): il modulo fa la ripartizione.',
      ),
      sources: links(
        'ge-na-law-lipp art. 57 and 58 al. 3; ch-na-law-lifd art. 6 al. 3 (p. 4); zh-na-zstb-5-3 p. 1',
      ),
    });
  }
  return out;
}

export function finalCheck(input: FinalCheckInput): FinalCheck {
  const links = (source: string) => officialLinks(source, input.canton?.documents);
  const fix: FinalCheckItem[] = [];
  const know: FinalCheckItem[] = [];
  const r = input.result;
  const Y = input.taxYear;

  // The engine can't compute, or not everything.
  if (!r) {
    const needs = input.missing.length
      ? t(
          `It needs ${input.missing.map((m) => m.en).join(' and ')}.`,
          `Il lui faut ${input.missing.map((m) => m.fr).join(' et ')}.`,
          `Es braucht ${input.missing.map((m) => m.de).join(' and ')}.`,
          `Servono ${input.missing.map((m) => m.it).join(' and ')}.`,
        )
      : t('', '', '', '');
    fix.push({
      id: 'cannot_compute',
      kind: 'cannot_compute',
      status: 'missing',
      title: t(
        'Taxpresso can’t compute your tax yet',
        'Taxpresso ne peut pas encore calculer',
        'Taxpresso kann deine Steuer noch nicht berechnen',
        'Taxpresso non può ancora calcolare la tua imposta',
      ),
      detail: needs,
      todo: t(
        'Answer the questions first.',
        'Répondez d’abord aux questions.',
        'Beantworte zuerst die Fragen.',
        'Rispondi prima alle domande.',
      ),
      sources: [],
    });
  }
  input.notSupported.forEach((n, i) =>
    fix.push({
      id: `not_supported:${i}`,
      kind: 'not_supported',
      status: 'fix',
      title: t(
        'Not supported yet',
        'Pas encore pris en charge',
        'Wird noch nicht unterstützt',
        'Non è ancora supportato',
      ),
      detail: n,
      todo: (input.canton ?? GENEVA).notSupported,
      sources: [],
    }),
  );
  (r?.unsupported ?? []).forEach((n, i) =>
    fix.push({
      id: `not_computed:${i}`,
      kind: 'not_computed',
      status: 'fix',
      title: t(
        'A tax not computed',
        'Un impôt non calculé',
        'Eine nicht berechnete Steuer',
        'Un’imposta non calcolata',
      ),
      detail: n,
      sources: [],
    }),
  );

  // What is still to give.
  if (input.questionsOpen > 0) {
    const n = input.questionsOpen;
    fix.push({
      id: 'questions_open',
      kind: 'questions_open',
      status: 'missing',
      title: t(
        `${n} question${n === 1 ? '' : 's'} still to answer`,
        `${n} question${n === 1 ? '' : 's'} encore sans réponse`,
        `Noch ${n} Frage${n === 1 ? '' : 'n'} zu beantworten`,
        `${n} domand${n === 1 ? 'a' : 'e'} ancora senza risposta`,
      ),
      detail: t(
        'Each answer can change what Taxpresso asks for or computes.',
        'Chaque réponse peut changer ce que Taxpresso demande ou calcule.',
        'Jede Antwort kann ändern, was Taxpresso verlangt oder berechnet.',
        'Ogni risposta può cambiare ciò che Taxpresso chiede o calcola.',
      ),
      todo: t(
        'Answer them in the chat or in the dashboard.',
        'Répondez-y dans la conversation ou le tableau de bord.',
        'Beantworte sie im Chat oder im Dashboard.',
        'Rispondi nella chat o nella dashboard.',
      ),
      sources: [],
    });
  }
  for (const q of input.requirements) {
    if (q.status !== 'missing') continue;
    const who = input.couple ? WHO[q.person] : undefined;
    const count = q.need > 1 ? ` (${q.have} / ${q.need})` : '';
    const item: FinalCheckItem = {
      id: `${q.optional ? 'optional_document' : 'missing_document'}:${q.id}`,
      kind: q.optional ? 'optional_document' : 'missing_document',
      ...(q.optional ? {} : { status: 'missing' as const }),
      person: q.person,
      title: t(
        `${q.label.en}${count}${who ? `, ${who.en}` : ''}`,
        `${q.label.fr}${count}${who ? `, ${who.fr}` : ''}`,
        `${q.label.de}⁠${count}${who ? `, ${who.de}` : ''}`,
        `${q.label.it}⁠${count}${who ? `, ${who.it}` : ''}`,
      ),
      detail: q.reason ?? t('', '', '', ''),
      todo: q.optional
        ? t(
            'Optional: add it if you have it, or say you don’t need it.',
            `Facultatif${NB}: ajoutez-le si vous l’avez, ou dites que vous n’en avez pas besoin.`,
            'Freiwillig: füge es hinzu, wenn du es hast, oder sag, dass du es nicht brauchst.',
            'Facoltativo: aggiungilo se ce l’hai, oppure di’ che non ti serve.',
          )
        : t(
            'Add it in the dashboard or your Taxpresso folder.',
            'Ajoutez-le dans le tableau de bord ou votre dossier Taxpresso.',
            'Füge es im Dashboard oder in deinem Taxpresso-Ordner hinzu.',
            'Aggiungilo nella dashboard o nella tua cartella Taxpresso.',
          ),
      sources: q.source ? links(q.source) : [],
    };
    (q.optional ? know : fix).push(item);
  }
  const d = input.documents;
  if (d.toRead + d.toIdentify + d.whose > 0) {
    const parts: Text[] = [];
    if (d.toRead)
      parts.push(
        t(
          `${d.toRead} not read yet`,
          `${d.toRead} pas encore lu(s)`,
          `${d.toRead} noch nicht gelesen`,
          `${d.toRead} non ancora letti`,
        ),
      );
    if (d.toIdentify)
      parts.push(
        t(
          `${d.toIdentify} without a kind`,
          `${d.toIdentify} sans type indiqué`,
          `${d.toIdentify} ohne Art`,
          `${d.toIdentify} senza tipo`,
        ),
      );
    if (d.whose)
      parts.push(
        t(
          `${d.whose} waiting for you to say whose it is`,
          `${d.whose} en attente de savoir à qui il est`,
          `${d.whose}, bei denen du noch sagen musst, wem sie gehören`,
          `${d.whose} in attesa che tu dica a chi appartengono`,
        ),
      );
    fix.push({
      id: 'documents_unread',
      kind: 'documents_unread',
      status: 'missing',
      title: t(
        'Documents not read yet',
        'Des documents pas encore lus',
        'Noch nicht gelesene Dokumente',
        'Documenti non ancora letti',
      ),
      detail: t(
        `Documents: ${parts.map((p) => p.en).join(', ')}. Their values are not counted yet.`,
        `Documents${NB}: ${parts.map((p) => p.fr).join(', ')}. Leurs montants ne sont pas encore comptés.`,
        `Dokumente: ${parts.map((p) => p.de).join(', ')}. Die Werte daraus werden noch nicht gezählt.`,
        `Documenti: ${parts.map((p) => p.it).join(', ')}. I loro valori non sono ancora conteggiati.`,
      ),
      todo: t(
        'Say what each one is and whose it is in the dashboard, or ask {assistant} to read it.',
        'Indiquez ce qu’est chacun et à qui il est dans le tableau de bord, ou demandez à {assistant} de le lire.',
        'Sag im Dashboard, was jedes ist und wem es gehört, oder bitte {assistant}, es zu lesen.',
        'Indica nella dashboard che cos’è ciascuno e a chi appartiene, oppure chiedi a {assistant} di leggerlo.',
      ),
      sources: [],
    });
  }

  // Values that are not final.
  const pendingEstimates = input.values.filter((v) => v.status === 'estimate' && !v.bestFigure);
  for (const v of input.values) {
    const item = valueItem(v, input.couple, input.canton ?? GENEVA);
    (item.kind === 'best_figure' ? know : fix).push(item);
  }
  for (const e of r?.estimates ?? []) {
    if (e.id === 'input-estimate') {
      // The engine rests on an estimate the values above don't name: say it as the engine does.
      if (!pendingEstimates.length && !input.values.some((v) => v.bestFigure)) {
        fix.push({
          id: 'estimate:engine',
          kind: 'estimate',
          status: 'estimate',
          title: t(
            'Figures given as estimates',
            'Montants donnés comme estimations',
            'Als Schätzung angegebene Zahlen',
            'Importi indicati come stime',
          ),
          detail: e.what,
          todo: t(
            'Replace each one with the document that shows it.',
            'Remplacez chacun par le document qui le montre.',
            'Ersetze jede durch das Dokument, das sie zeigt.',
            'Sostituisci ciascuno con il documento che lo mostra.',
          ),
          sources: [],
        });
      }
      continue;
    }
    const todo = ESTIMATE_RULE_TODO[e.id as EstimateReason];
    fix.push({
      id: `estimate_rule:${e.id}`,
      kind: 'estimate_rule',
      status: 'estimate',
      title: t(
        `Some of Geneva’s ${Y} amounts are not published yet`,
        `Certains montants genevois ${Y} ne sont pas encore publiés`,
        `Einige Beträge von Genf für ${Y} sind noch nicht veröffentlicht`,
        `Alcuni importi ${Y} di Ginevra non sono ancora pubblicati`,
      ),
      detail: ESTIMATE_TEXT[e.id as EstimateReason] ?? e.what,
      ...(todo ? { todo: todo(Y) } : {}),
      sources: [],
    });
  }

  // "Check this" items still open.
  for (const c of input.checks) {
    if (c.resolved) continue;
    fix.push({
      id: `check:${c.id}`,
      kind: 'check',
      status: 'fix',
      ...(c.person ? { person: c.person } : {}),
      title: c.title,
      detail: c.detail,
      todo: c.todo,
      sources: c.source ? links(c.source) : [],
    });
  }

  // Amounts known only in part.
  const partial = [
    ...(r?.incomplete ?? []),
    ...(input.holdingIssues ?? []).filter((i) => i.severity === 'missing').map((i) => i.text),
  ];
  if (partial.length) {
    fix.push({
      id: 'incomplete',
      kind: 'incomplete',
      status: 'missing',
      title: t(
        'Amounts known only in part',
        'Des montants connus en partie seulement',
        'Nur teilweise bekannte Beträge',
        'Importi noti solo in parte',
      ),
      detail: t(
        'Some amounts are not known yet, so the figures that rest on them are a minimum.',
        `Certains montants ne sont pas encore connus${NB}: les montants qui en dépendent sont des minimums.`,
        'Einige Beträge sind noch nicht bekannt, deshalb sind die Zahlen, die darauf beruhen, ein Minimum.',
        'Alcuni importi non sono ancora noti, quindi i dati che ne dipendono sono un minimo.',
      ),
      list: partial,
      sources: [],
    });
  }
  const holdingChecks = (input.holdingIssues ?? []).filter((i) => i.severity === 'check');
  holdingChecks.forEach((i, n) =>
    know.push({
      id: `holding_check:${n}`,
      kind: 'holding_check',
      title: t(
        'Your securities list (état des titres)',
        'Votre état des titres',
        'Dein Wertschriftenverzeichnis (état des titres)',
        'Il tuo elenco dei titoli (état des titres)',
      ),
      detail: i.text,
      sources: i.source ? links(i.source) : [],
    }),
  );

  // The check of the official PDF.
  const pdf = input.officialPdf;
  const transmit = t(
    'You transmit the declaration yourself; Taxpresso and {assistant} never do.',
    `Vous transmettez la déclaration vous-même${NB}; ni Taxpresso ni {assistant} ne le font.`,
    'Du übermittelst die Steuererklärung selbst; Taxpresso und {assistant} tun das nie.',
    'La dichiarazione la trasmetti tu; Taxpresso e {assistant} non lo fanno mai.',
  );
  if (pdf.status === 'not_available') {
    know.push({
      id: 'official_pdf',
      kind: 'official_pdf',
      title: t(
        'Check of your declaration PDF',
        'Vérification du PDF de votre déclaration',
        'Prüfung des PDF deiner Steuererklärung',
        'Verifica del PDF della tua dichiarazione',
      ),
      detail: t(
        'Not available for this canton yet: Taxpresso checks Geneva declarations only. Compare what you typed with the values to type yourself.',
        `Pas encore disponible pour ce canton${NB}: Taxpresso ne vérifie que les déclarations genevoises. Comparez vous-même ce que vous avez saisi avec les valeurs à saisir.`,
        'Für diesen Kanton noch nicht verfügbar: Taxpresso prüft nur Genfer Steuererklärungen. Vergleiche selbst, was du eingetippt hast, mit den einzutippenden Werten.',
        'Non ancora disponibile per questo cantone: Taxpresso verifica solo le dichiarazioni di Ginevra. Confronta tu stesso ciò che hai digitato con i valori da digitare.',
      ),
      todo: transmit,
      sources: [],
    });
  } else if (pdf.status === 'none' || pdf.status === 'pending') {
    know.push({
      id: 'official_pdf',
      kind: 'official_pdf',
      title: t(
        'Check of your declaration PDF',
        'Vérification du PDF de votre déclaration',
        'Prüfung des PDF deiner Steuererklärung',
        'Verifica del PDF della tua dichiarazione',
      ),
      detail:
        pdf.status === 'none'
          ? t(
              'Not run yet. Once you have filled in the official form, download the PDF of your declaration and add it: Taxpresso compares it with the values to type.',
              `Pas encore faite. Une fois le formulaire officiel rempli, téléchargez le PDF de votre déclaration et ajoutez-le${NB}: Taxpresso le compare avec les valeurs à saisir.`,
              'Noch nicht durchgeführt. Sobald du das offizielle Formular ausgefüllt hast, lade das PDF deiner Steuererklärung herunter und füge es hinzu: Taxpresso vergleicht es mit den einzutippenden Werten.',
              'Non ancora eseguita. Una volta compilato il modulo ufficiale, scarica il PDF della tua dichiarazione e aggiungilo: Taxpresso lo confronta con i valori da digitare.',
            )
          : t(
              'Taxpresso is reading the PDF you added.',
              'Taxpresso lit le PDF que vous avez ajouté.',
              'Taxpresso liest das PDF, das du hinzugefügt hast.',
              'Taxpresso sta leggendo il PDF che hai aggiunto.',
            ),
      todo: transmit,
      sources: [],
    });
  } else if (pdf.status === 'unreadable' || pdf.status === 'other_year') {
    fix.push({
      id: 'official_pdf',
      kind: 'official_pdf',
      status: 'fix',
      title: t(
        'Check of your declaration PDF',
        'Vérification du PDF de votre déclaration',
        'Prüfung des PDF deiner Steuererklärung',
        'Verifica del PDF della tua dichiarazione',
      ),
      detail:
        pdf.status === 'unreadable'
          ? t(
              `Taxpresso can’t read “${pdf.file}” as a Geneva declaration.`,
              `Taxpresso ne peut pas lire «${NB}${pdf.file}${NB}» comme une déclaration genevoise.`,
              `Taxpresso kann «${pdf.file}» nicht als Genfer Steuererklärung lesen.`,
              `Taxpresso non riesce a leggere «${pdf.file}» come dichiarazione di Ginevra.`,
            )
          : t(
              `“${pdf.file}” is the declaration of another year.`,
              `«${NB}${pdf.file}${NB}» est la déclaration d’une autre année.`,
              `«${pdf.file}» ist die Steuererklärung eines anderen Jahres.`,
              `«${pdf.file}» è la dichiarazione di un altro anno.`,
            ),
      todo: t(
        `Download the PDF of your ${Y} declaration from GeTax or the online declaration and add it.`,
        `Téléchargez le PDF de votre déclaration ${Y} depuis GeTax ou la déclaration en ligne et ajoutez-le.`,
        `Lade das PDF deiner Steuererklärung ${Y} aus GeTax oder der Online-Steuererklärung herunter und füge es hinzu.`,
        `Scarica il PDF della tua dichiarazione ${Y} da GeTax o dalla dichiarazione online e aggiungilo.`,
      ),
      sources: [],
    });
  } else if (pdf.toFix > 0) {
    fix.push({
      id: 'official_pdf',
      kind: 'official_pdf',
      status: 'fix',
      title: t(
        'Check of your declaration PDF',
        'Vérification du PDF de votre déclaration',
        'Prüfung des PDF deiner Steuererklärung',
        'Verifica del PDF della tua dichiarazione',
      ),
      detail: t(
        `“${pdf.file}” differs from the values to type on ${pdf.toFix} line${pdf.toFix === 1 ? '' : 's'}.`,
        `«${NB}${pdf.file}${NB}» diffère des valeurs à saisir sur ${pdf.toFix} ligne${pdf.toFix === 1 ? '' : 's'}.`,
        `«${pdf.file}» weicht auf ${pdf.toFix} Zeile${pdf.toFix === 1 ? '' : 'n'} von den einzutippenden Werten ab.`,
        `«${pdf.file}» differisce dai valori da digitare su ${pdf.toFix} rig${pdf.toFix === 1 ? 'a' : 'he'}.`,
      ),
      todo: t(
        'Fix each one in GeTax or the online declaration, then download the PDF again and add it.',
        'Corrigez chacune dans GeTax ou la déclaration en ligne, puis téléchargez à nouveau le PDF et ajoutez-le.',
        'Korrigiere jede in GeTax oder in der Online-Steuererklärung, lade dann das PDF erneut herunter und füge es hinzu.',
        'Correggi ciascuna in GeTax o nella dichiarazione online, poi scarica di nuovo il PDF e aggiungilo.',
      ),
      sources: [],
    });
  } else {
    know.push({
      id: 'official_pdf',
      kind: 'official_pdf',
      title: t(
        'Check of your declaration PDF',
        'Vérification du PDF de votre déclaration',
        'Prüfung des PDF deiner Steuererklärung',
        'Verifica del PDF della tua dichiarazione',
      ),
      detail: pdf.clear
        ? t(
            `“${pdf.file}” matches every value Taxpresso compared.`,
            `«${NB}${pdf.file}${NB}» correspond à chaque valeur comparée par Taxpresso.`,
            `«${pdf.file}» stimmt mit jedem Wert überein, den Taxpresso verglichen hat.`,
            `«${pdf.file}» corrisponde a ogni valore confrontato da Taxpresso.`,
          )
        : t(
            `“${pdf.file}” matches, but ${pdf.notFinal} compared value${pdf.notFinal === 1 ? ' is' : 's are'} not final yet (listed above).`,
            `«${NB}${pdf.file}${NB}» correspond, mais ${pdf.notFinal} valeur${pdf.notFinal === 1 ? ' comparée n’est' : 's comparées ne sont'} pas encore définitive${pdf.notFinal === 1 ? '' : 's'} (voir plus haut).`,
            `«${pdf.file}» stimmt überein, aber ${pdf.notFinal === 1 ? 'ein verglichener Wert ist' : `${pdf.notFinal} verglichene Werte sind`} noch nicht definitiv (oben aufgeführt).`,
            `«${pdf.file}» corrisponde, ma ${pdf.notFinal === 1 ? 'un valore confrontato non è ancora definitivo (elencato sopra)' : `${pdf.notFinal} valori confrontati non sono ancora definitivi (elencati sopra)`}.`,
          ),
      todo: transmit,
      sources: [],
    });
  }

  // Good to know: the lump sums taxed apart, limits, what the engine doesn't count, assumes or
  // can't verify.
  know.push(...capitalItems(input));
  know.push(...abroadItems(input));
  know.push(...propertyItems(input));
  know.push(...partYearItems(input));
  know.push(...limitItems(input));
  (r?.notCounted ?? []).forEach((n, i) =>
    know.push({
      id: `not_counted:${i}`,
      kind: 'not_counted',
      title: t('Not counted', 'Pas compté', 'Nicht gezählt', 'Non conteggiato'),
      detail: n,
      sources: [],
    }),
  );
  [...(r?.assumptions ?? []), ...input.ledgerNotes].forEach((n, i) =>
    know.push({
      id: `assumption:${i}`,
      kind: 'assumption',
      title: t('Assumed', 'Supposé', 'Angenommen', 'Presunto'),
      detail: n,
      sources: [],
    }),
  );
  (r?.unverifiedRules ?? []).forEach((n, i) =>
    know.push({
      id: `unverified_rule:${i}`,
      kind: 'unverified_rule',
      title: t(
        'A rule the documents don’t spell out',
        'Une règle que les documents ne précisent pas',
        'Eine Regel, die die Dokumente nicht erläutern',
        'Una regola che i documenti non precisano',
      ),
      detail: n,
      sources: [],
    }),
  );
  if (input.formNote) {
    know.push({
      id: 'form_provisional',
      kind: 'form_provisional',
      title: t(
        'Codes and labels of the form',
        'Codes et libellés du formulaire',
        'Codes und Bezeichnungen des Formulars',
        'Codici e diciture del modulo',
      ),
      detail: input.formNote,
      sources: [],
    });
  }

  const sort = (list: FinalCheckItem[], order: FinalCheckKind[]) => {
    // Without the form's order, codes in their own order; items without a code after them.
    const place = (i: FinalCheckItem) =>
      i.code === undefined
        ? Number.MAX_SAFE_INTEGER
        : input.formOrder
          ? (input.formOrder(i.code) ?? Number.MAX_SAFE_INTEGER - 1)
          : Number(i.code.replace(/\D/g, '')) || Number.MAX_SAFE_INTEGER - 1;
    return list
      .map((item, n) => ({ item, n }))
      .sort(
        (a, b) =>
          order.indexOf(a.item.kind) - order.indexOf(b.item.kind) ||
          place(a.item) - place(b.item) ||
          a.n - b.n,
      )
      .map(({ item }) => item);
  };
  const fixed = sort(fix, FIX_ORDER);
  return {
    taxYear: Y,
    verdict: fixed.length ? 'not_ready' : 'ready',
    fix: fixed,
    know: sort(know, KNOW_ORDER),
    margin: NEAR_LIMIT,
  };
}
