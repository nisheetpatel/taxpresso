// The federal direct tax (impôt fédéral direct) of a Jura household, as the tax office derives it
// from the one return: the guide marks under each code what differs for it ("IFD",
// ju-2025-guide-general p. 29 to 38 and 54). So the federal column is the return's lines with the
// cantonal amounts, except those, which the federal rules of packages/rules-ch give, each for the
// tax year (the guide prints the 2025 amounts):
//   500 professional costs, always the actual ones: travel up to the federal maximum, meals, the
//   side job and, for everything else, 3 % of the net salary between a minimum and a maximum
//   (p. 54); 505 both spouses work, half of the lower earned income between a minimum and a maximum
//   (p. 29); 525 the premiums after the subsidy and the interest on savings, their federal maximum
//   (p. 30 and 31); 548, 549 and 555 their federal maximums (p. 33); 620 the children (p. 35) and
//   680 the married couple (p. 38); and the reduction of the tax per child.
// The medical costs (580) and donations (585) keep their rules but take the federal net income as
// their base. The deductions 600, 610 and 670 don't exist for the federal tax (p. 35 to 37).
import {
  chf,
  childDeduction,
  commuteBase,
  commuteCosts,
  donations,
  federalScale,
  francTotal,
  IFD_NOTE,
  ifdParamsOf,
  ifdTaxOf,
  insurancePremiums,
  marriedCouple,
  medicalCosts,
  politicalParty,
  professionalCosts,
  roundFranc,
  trainingCosts,
  Trace,
  twoEarner,
  type Deduction,
  type FederalConcept,
  type IfdParams,
  type LimitApplied,
  type RuleResult,
  type PartYearRun,
  text as t,
  type BusinessFigures,
} from '@taxpresso/rules-ch';
import { DEDUCTIONS, INCOME, RUBRICS, type RubricCode } from './rubrics.js';
import type {
  Amount,
  JuEngineInput,
  JuIfdResult,
  JuReturnLines,
  Item,
  ItemPerson,
  Line,
  PersonInput,
  Text,
} from './types.js';

const NB = ' ';
const GUIDE = 'ju-2025-guide-general';
/** One return for both taxes: the guide marks the federal differences under each code. */
export const FEDERAL_CHAPTER = `${GUIDE} p. 29 to 38 (IFD)`;
const CIRCULAR30 = 'ch-na-circulaire-30-epoux-famille';

/** The lines the guide marks as different for the federal tax: their cantonal amount is replaced. */
export const FEDERAL_DIFFERENT: ReadonlySet<string> = new Set([
  '500',
  '505',
  '525',
  '548',
  '549',
  '555',
]);

/** Where the guide marks each difference, by the code of the return. */
const CHAPTER: Record<string, string> = {
  '500': `${GUIDE} p. 54 (IFD)`,
  '505': `${GUIDE} p. 29 (code 505, IFD)`,
  '525': `${GUIDE} p. 30 and 31 (code 525, IFD)`,
  '548': `${GUIDE} p. 33 (code 548, IFD)`,
  '549': `${GUIDE} p. 33 (code 549, IFD)`,
  '555': `${GUIDE} p. 33 (code 555, IFD)`,
  '580': `${GUIDE} p. 33 and 34 (code 580)`,
  '585': `${GUIDE} p. 34 (code 585, IFD)`,
  '620': `${GUIDE} p. 35 (code 620, IFD)`,
  '680': `${GUIDE} p. 38 (code 680, IFD)`,
};

/** What the federal part noted: the result's notes and the limits it applied. */
export interface FederalNotes {
  notCounted: Text[];
  unverified: Text[];
  unsupported: Text[];
  assumptions: Text[];
  limits: LimitApplied[];
}

/** A child as the federal tax counts it here: at your charge (the return's 620). */
export interface FederalChild {
  /** Joint authority and no child support: half of each deduction (guide p. 11 and 12). */
  half: boolean;
  livesWithYou: boolean;
  under14?: boolean;
  childcare?: Amount;
}

/** What of the return's professional costs (500) the federal tax takes as it is. */
export interface FederalCosts {
  /** The net salaries, main and side: the costs are never above them. */
  salaries: number;
  /** The net salary of the main job, the base of the flat 3 %. */
  main?: { net: number; trace: Trace };
  /** Lunch away from home. */
  meals?: { amount: number; trace: Trace; how: Text; given: number; limit: number };
  /** The flat amount of a side job. */
  side?: { amount: number; trace: Trace; how: Text };
}

/** Premiums (525) before any maximum. */
export interface FederalInsurance {
  premiums: number;
  subsidy: number;
  /** Life insurance and interest on savings. */
  other: number;
  trace: Trace;
}

export interface FederalPerson {
  id: 'p1' | 'p2';
  input: PersonInput;
  /** Pays into a pension fund or pillar 3a. */
  contributing: boolean;
  costs?: FederalCosts;
  /** The person's business (./business.ts). */
  business?: BusinessFigures;
}

export interface FederalInput {
  /** The period of a part year (./part-year.ts). */
  run?: PartYearRun;
  input: JuEngineInput;
  couple: boolean;
  /** The return's lines, computed: the federal column starts from them. */
  form: JuReturnLines;
  /** The children at your charge on the return (620). */
  children: readonly FederalChild[];
  /** Two parents, no child support: this one has the federal parental scale (guide p. 11, 12). */
  parentalScale?: boolean;
  /** Where the attribution of the children comes from, when separated parents' support decided it. */
  childSources: readonly string[];
  /** The people, sorted. */
  people: readonly FederalPerson[];
  insurance?: FederalInsurance;
  /** Lines of the return whose federal amount rests on a business's federal losses. */
  federalItems?: readonly Item[];
}

export const FEDERAL_NOTE = {
  elsewhere: t(
    'Federal tax not computed: a child who does not live with you is not supported yet for the federal tax.',
    `Impôt fédéral non calculé${NB}: un enfant qui ne vit pas avec vous n’est pas encore pris en charge pour l’impôt fédéral.`,
    'Bundessteuer nicht berechnet: Ein Kind, das nicht bei dir lebt, wird für die Bundessteuer noch nicht unterstützt.',
    'Imposta federale non calcolata: un figlio che non vive con te non è ancora supportato per l’imposta federale.',
  ),
  childcareWork: t(
    'Childcare, federal tax: both spouses must work (or study) for it to be deducted.',
    `Frais de garde, impôt fédéral${NB}: les deux conjoints doivent travailler (ou être en formation) pour les déduire.`,
    'Kinderbetreuung, direkte Bundessteuer: Beide Ehegatten müssen arbeiten (oder in Ausbildung sein), damit sie abgezogen wird.',
    'Custodia dei figli, imposta federale: entrambi i coniugi devono lavorare (o studiare) perché sia dedotta.',
  ),
} as const satisfies Record<string, Text>;

const none = (): FederalNotes => ({
  notCounted: [],
  unverified: [],
  unsupported: [],
  assumptions: [],
  limits: [],
});

function add(list: Text[], x: Text) {
  if (!list.some((y) => y.en === x.en)) list.push(x);
}

/** The code of the return each federal concept goes on. */
function codeOf(concept: FederalConcept): RubricCode {
  switch (concept) {
    case 'commute':
    case 'professional.flat':
    case 'professional.other':
      return '500';
    case 'two_earner':
      return '505';
    case 'insurance':
      return '525';
    case 'childcare':
      return '555';
    case 'party':
      return '548';
    case 'training':
      return '549';
    case 'medical':
      return '580';
    case 'donations':
      return '585';
    case 'child':
      return '620';
    case 'married':
      return '680';
    default:
      throw new Error(`The federal column of the Jura return has no line for ${concept}.`);
  }
}

/** A federal line from a shared rule's deduction, on its code of the return. */
function deductionItem(d: Deduction<FederalConcept>, person: ItemPerson): Item {
  const code = codeOf(d.concept);
  const r = RUBRICS[code];
  d.trace.src(r.source, CHAPTER[code] ?? FEDERAL_CHAPTER);
  return { code, person, ...d.trace.line(d.amount, r.label, d.how) };
}

/** Records what a shared rule noted and the limits it applied, on its code of the return. */
function apply(n: FederalNotes, r: RuleResult<FederalConcept>, person: ItemPerson) {
  for (const x of r.notCounted) add(n.notCounted, x);
  for (const x of r.unverified) add(n.unverified, x);
  for (const l of r.limits) {
    n.limits.push({
      code: codeOf(l.concept),
      person,
      tax: 'ifd',
      kind: l.kind,
      given: l.given,
      limit: l.limit,
      counted: l.counted,
      source: l.param.source,
      ...(l.param.estimate ? { estimate: true } : {}),
      rule: l.concept,
    });
  }
}

const sum = (items: readonly Pick<Item, 'amount'>[]) => items.reduce((s, i) => s + i.amount, 0);
const francs = (centimes: number) => Math.floor(centimes / 100) * 100;

/** The salary lines of a person. */
const EARNED = new Set(['100', '110']);
/** Their costs and pension payments, which the two-earner deduction comes after (p. 29). */
const EARNING_COSTS = new Set(['500', '515', '520']);

/** The base of the medical costs and the donations: the federal 560. */
const BASE_NAME = t(
  'of the net income for the federal tax (code 560)',
  'du revenu net pour l’impôt fédéral (code 560)',
  'des Nettoeinkommens für die Bundessteuer (Code 560)',
  'del reddito netto per l’imposta federale (codice 560)',
);

/**
 * The federal tax of a Jura household, or null with why it is not computed. `form` are the
 * return's computed lines; the federal column keeps them but for the differences the guide marks.
 */
export function federalReturn(f: FederalInput): { ifd: JuIfdResult | null; notes: FederalNotes } {
  const notes = none();
  const { input, couple, form } = f;
  const F: IfdParams = ifdParamsOf(input.taxYear, f.run);
  if (f.children.some((c) => !c.livesWithYou)) add(notes.unsupported, FEDERAL_NOTE.elsewhere);
  const shared = f.children.filter((c) => c.half).length;
  const full = f.children.length - shared;
  const scale = federalScale({
    couple,
    full,
    shared,
    ...(f.parentalScale !== undefined ? { parentalScale: f.parentalScale } : {}),
  });
  for (const u of scale.unsupported) add(notes.unsupported, u);
  if (notes.unsupported.length) return { ifd: null, notes };
  const hh = input.household ?? {};
  const items: Item[] = [];

  // The return's lines the federal tax takes as they are: the income, and the costs and general
  // deductions the chapter doesn't list.
  const federal = new Map((f.federalItems ?? []).map((i) => [`${i.code}|${i.person}`, i]));
  for (const i of form.items) {
    if (!INCOME.has(i.code) && !(DEDUCTIONS.has(i.code) && !FEDERAL_DIFFERENT.has(i.code))) {
      continue;
    }
    const differs = federal.get(`${i.code}|${i.person}`);
    if (differs && differs.amount !== i.amount) {
      items.push({
        ...differs,
        sources: [...new Set([...differs.sources, FEDERAL_CHAPTER])],
      });
      continue;
    }
    items.push({
      code: i.code,
      person: i.person,
      ...new Trace()
        .from(i)
        .src(FEDERAL_CHAPTER)
        .line(
          i.amount,
          i.label,
          t(
            `As on the return: ${chf(i.amount)}.`,
            `Comme dans la déclaration${NB}: ${chf(i.amount)}.`,
            `Wie in der Steuererklärung: ${chf(i.amount)}.`,
            `Come nella dichiarazione: ${chf(i.amount)}.`,
          ),
        ),
    });
  }

  // 500 the professional costs (LIFD art. 26): always the actual ones. 549 training (art. 33 al. 1
  // let. j).
  for (const p of f.people) {
    const line = professional(F, p, input.taxYear, notes);
    if (line) items.push(line);
    if (p.input.trainingCosts) {
      const tr = new Trace();
      const paid = francTotal(tr, [p.input.trainingCosts]);
      if (paid > 0) {
        const r = trainingCosts(F, paid, tr);
        apply(notes, r, p.id);
        if (r.deduction && r.deduction.amount < 0) items.push(deductionItem(r.deduction, p.id));
      }
    }
  }

  // 505 both spouses work (LIFD art. 33 al. 2): half of the lower earned income after its costs, its
  // 3a and its buy-ins (guide p. 29). A business's result is taken before its losses of earlier
  // years, as the federal circular reads (circular 30 p. 17 and 18).
  const earned = f.people.map((p) => {
    const lines = items.filter(
      (i) => i.person === p.id && (EARNED.has(i.code) || EARNING_COSTS.has(i.code)),
    );
    const business = p.business;
    const income = sum(lines.filter((i) => EARNED.has(i.code))) + (business?.earned ?? 0);
    return {
      id: p.id,
      earns: income > 0,
      works: income > 0 || business !== undefined,
      earned: sum(lines) + (business?.earned ?? 0),
      lines: [...lines, ...(business ? [business.line] : [])] as Line[],
    };
  });
  const [a, b] = earned;
  if (couple && a && b && a.earns && b.earns) {
    const low = a.earned <= b.earned ? a : b;
    if (low.earned > 0) {
      const r = twoEarner(F, low.earned, low.lines);
      if (r.deduction) items.push(deductionItem(r.deduction, 'household'));
    }
  }

  // 525 (LIFD art. 33 al. 1 let. g, al. 1bis): the premiums after the subsidy, life insurance and
  // the interest on savings, together up to the federal maximum for spouses or others, more when
  // nobody pays into the 2nd pillar or 3a, plus so much per child (guide p. 30 and 31).
  if (f.insurance) {
    const r = insurancePremiums(F, {
      premiums: f.insurance.premiums,
      subsidy: f.insurance.subsidy,
      life: f.insurance.other,
      couple,
      contributing: f.people.some((p) => p.contributing),
      full,
      shared,
      inputs: [f.insurance.trace],
    });
    apply(notes, r, 'household');
    if (r.deduction) items.push(deductionItem(r.deduction, 'household'));
  }

  // 555 childcare (LIFD art. 33 al. 3): per child under 14 living with you, up to the federal
  // maximum each, half of it for each of two parents without child support (guide p. 11, 12 and 33);
  // spouses must both work.
  {
    const cared = f.children.filter(
      (c) => c.livesWithYou && c.under14 !== false && (c.childcare?.value ?? 0) > 0,
    );
    if (f.children.some((c) => c.under14 === false && (c.childcare?.value ?? 0) > 0)) {
      add(notes.notCounted, IFD_NOTE.childcareAge);
    }
    if (cared.length) {
      const eligible = couple
        ? earned.length === 2 && earned.every((x) => x.works)
        : earned.some((x) => x.works);
      if (!eligible) add(notes.notCounted, FEDERAL_NOTE.childcareWork);
      else {
        // One child at a time: the maximum is per child.
        const tr = new Trace();
        let paid = 0;
        let counted = 0;
        const parts: string[] = [];
        for (const c of cared) {
          const one = new Trace();
          const care = francTotal(one, [c.childcare]);
          const r = childcareCosts(F, care, c.half, one);
          apply(notes, r, 'household');
          tr.with(r.trace);
          paid += care;
          counted += r.counted;
          parts.push(chf(r.counted));
        }
        tr.p(F.childcareMax);
        if (counted > 0) {
          items.push({
            code: '555',
            person: 'household',
            ...tr
              .src(RUBRICS['555'].source, CHAPTER['555']!)
              .line(
                -counted,
                RUBRICS['555'].label,
                t(
                  `Paid ${chf(paid)}; per child under 14 living with you, at most ${chf(F.childcareMax.value)}: ${parts.join(' + ')} = ${chf(counted)}.`,
                  `Payé ${chf(paid)}${NB}; par enfant de moins de 14 ans vivant avec vous, au plus ${chf(F.childcareMax.value)}${NB}: ${parts.join(' + ')} = ${chf(counted)}.`,
                  `Bezahlt ${chf(paid)}; pro Kind unter 14 Jahren, das bei dir lebt, höchstens ${chf(F.childcareMax.value)}: ${parts.join(' + ')} = ${chf(counted)}.`,
                  `Pagato ${chf(paid)}; per ogni figlio sotto i 14 anni che vive con te, al massimo ${chf(F.childcareMax.value)}: ${parts.join(' + ')} = ${chf(counted)}.`,
                ),
              ),
          });
        }
      }
    }
  }

  // 548 political parties (LIFD art. 33 al. 1 let. i).
  {
    const tr = new Trace();
    const party = francTotal(tr, [hh.politicalParty]);
    if (party > 0) {
      const r = politicalParty(F, party, tr);
      apply(notes, r, 'household');
      if (r.deduction) items.push(deductionItem(r.deduction, 'household'));
    }
  }

  // In the order of the codes, person 1 before person 2 (the sort is stable).
  items.sort((x, y) => x.code.localeCompare(y.code));
  const incomeLines = items.filter((i) => INCOME.has(i.code));
  const gross = sum(incomeLines);
  const same = gross === form.grossIncome.amount;
  const grossIncome = new Trace()
    .from(...(same ? [form.grossIncome] : incomeLines))
    .src(FEDERAL_CHAPTER)
    .line(
      gross,
      t(
        'Total income, federal tax',
        'Total des revenus, impôt fédéral direct',
        'Total der Einkünfte, Bundessteuer',
        'Totale dei redditi, imposta federale',
      ),
      same
        ? t(
            `The same income as on the return: ${chf(gross)}.`,
            `Les mêmes revenus que dans la déclaration${NB}: ${chf(gross)}.`,
            `Dieselben Einkünfte wie in der Steuererklärung: ${chf(gross)}.`,
            `Gli stessi redditi della dichiarazione: ${chf(gross)}.`,
          )
        : t(
            `The income of the return, with the losses of earlier years left for the federal tax: ${chf(gross)}.`,
            `Les revenus de la déclaration, avec les pertes antérieures restantes pour l’impôt fédéral${NB}: ${chf(gross)}.`,
            `Die Einkünfte der Steuererklärung, mit den früheren Verlusten, die für die Bundessteuer noch übrig sind: ${chf(gross)}.`,
            `I redditi della dichiarazione, con le perdite precedenti ancora disponibili per l’imposta federale: ${chf(gross)}.`,
          ),
    );
  const before = sum(items);
  const incomeAfterDeductions = new Trace()
    .from(grossIncome, ...items.filter((i) => !INCOME.has(i.code)))
    .src(FEDERAL_CHAPTER)
    .line(
      before,
      t(
        'Net income for the federal tax (revenu net I, 560)',
        'Revenu net pour l’impôt fédéral direct (560)',
        'Nettoeinkommen für die Bundessteuer (560)',
        'Reddito netto per l’imposta federale (revenu net I, 560)',
      ),
      t(
        `Total income less the costs and general deductions of the federal tax: ${chf(before)}.`,
        `Total des revenus moins les frais et déductions générales de l’impôt fédéral${NB}: ${chf(before)}.`,
        `Total der Einkünfte minus Kosten und allgemeine Abzüge der Bundessteuer: ${chf(before)}.`,
        `Totale dei redditi meno le spese e le deduzioni generali dell’imposta federale: ${chf(before)}.`,
      ),
    );

  // 580 medical costs and 585 donations, both on the federal 560.
  const after: Item[] = [];
  {
    const tr = new Trace();
    const medical = francTotal(tr, [hh.medicalCosts]);
    if (medical > 0) {
      const r = medicalCosts(
        F.medicalThresholdBp,
        medical,
        { line: incomeAfterDeductions, name: BASE_NAME },
        tr,
        'IFD',
      );
      apply(notes, r, 'household');
      if (r.deduction) after.push(deductionItem(r.deduction, 'household'));
    }
  }
  {
    const tr = new Trace();
    const gifts = francTotal(tr, [hh.donations]);
    if (gifts > 0) {
      const r = donations(F, gifts, { line: incomeAfterDeductions, name: BASE_NAME }, tr);
      apply(notes, r, 'household');
      if (r.deduction) after.push(deductionItem(r.deduction, 'household'));
    }
  }
  const net = before + sum(after);
  const netIncome = new Trace()
    .from(incomeAfterDeductions, ...after)
    .src(FEDERAL_CHAPTER)
    .line(
      net,
      t(
        'Net income after medical costs and donations, federal tax',
        'Revenu net après frais médicaux et dons, impôt fédéral direct',
        'Nettoeinkommen nach Krankheitskosten und Spenden, Bundessteuer',
        'Reddito netto dopo spese di malattia e donazioni, imposta federale',
      ),
      t(
        `${chf(before)} less the medical costs and donations (${chf(-sum(after))}): ${chf(net)}.`,
        `${chf(before)} moins les frais médicaux et les dons (${chf(-sum(after))})${NB}: ${chf(net)}.`,
        `${chf(before)} minus Krankheitskosten und Spenden (${chf(-sum(after))}): ${chf(net)}.`,
        `${chf(before)} meno le spese di malattia e le donazioni (${chf(-sum(after))}): ${chf(net)}.`,
      ),
    );

  // 620 the children and 680 the married couple (LIFD art. 35 al. 1 let. a and c; guide p. 35, 38).
  const social: Item[] = [];
  if (full || shared) {
    const r = childDeduction(F, full, shared, f.childSources);
    if (r.deduction) social.push(deductionItem(r.deduction, 'household'));
  }
  if (couple) {
    const r = marriedCouple(F);
    if (r.deduction) social.push(deductionItem(r.deduction, 'household'));
  }
  const taxable = Math.max(0, francs(net + sum(social)));
  const taxableIncome = new Trace()
    .from(netIncome, ...social)
    .src(FEDERAL_CHAPTER)
    .line(
      taxable,
      t(
        'Taxable income, federal tax (revenu imposable IFD)',
        'Revenu imposable, impôt fédéral direct',
        'Steuerbares Einkommen, Bundessteuer',
        'Reddito imponibile, imposta federale (revenu imposable IFD)',
      ),
      t(
        `${chf(net)} less the child and married couple deductions (${chf(-sum(social))}), in whole francs, never below zero: ${chf(taxable)}.`,
        `${chf(net)} moins les déductions pour enfants et pour époux (${chf(-sum(social))}), en francs entiers, jamais négatif${NB}: ${chf(taxable)}.`,
        `${chf(net)} minus Kinderabzüge und Abzug für Ehepaare (${chf(-sum(social))}), in ganzen Franken, nie unter null: ${chf(taxable)}.`,
        `${chf(net)} meno le deduzioni per figli e per coniugi (${chf(-sum(social))}), in franchi interi, mai sotto zero: ${chf(taxable)}.`,
      ),
    );
  const scaleSources =
    full || shared
      ? [...f.childSources, `${CIRCULAR30} p. 23 (ch. 13.4.1)`, `${GUIDE} p. 10 to 13`]
      : [];
  const tax = ifdTaxOf(
    F,
    taxableIncome,
    scale.scale,
    scale.childReductions,
    scaleSources,
    input.taxYear,
    f.run,
  );
  return {
    ifd: {
      items: [...items, ...after, ...social],
      grossIncome,
      incomeAfterDeductions,
      netIncome,
      taxableIncome,
      ...tax,
    },
    notes,
  };
}

/**
 * The professional costs of one person for the federal tax (500): travel up to its maximum, meals,
 * the flat share of the net salary or the other actual costs when higher, and the side job, never
 * more than the salaries (guide p. 54 and 55).
 */
function professional(
  F: IfdParams,
  p: FederalPerson,
  taxYear: number,
  notes: FederalNotes,
): Item | undefined {
  const c = p.costs;
  if (!c || !(c.salaries > 0)) return undefined;
  const parts: { amount: number; trace: Trace; how: Text }[] = [];
  const costTrace = new Trace();
  const main = (p.input.employments ?? []).filter((e) => !e.side);
  if (c.main) {
    if (!main.every((e) => e.freeTransport === true)) {
      const way = commuteBase(F, p.input, costTrace);
      if (way && way.cost > 0) {
        const r = commuteCosts(F, p.input, way, costTrace, taxYear);
        apply(notes, r, p.id);
        if (r.deduction) parts.push({ ...r.deduction, amount: -r.deduction.amount });
      }
    }
    if (c.meals) {
      parts.push({ ...c.meals, how: sentence(c.meals.how) });
    }
    const other = francTotal(costTrace, [p.input.otherProfessionalCosts]);
    const r = professionalCosts(F, c.main.net, other, [c.main.trace], costTrace);
    apply(notes, r, p.id);
    if (r.deduction) parts.push({ ...r.deduction, amount: -r.deduction.amount });
  }
  if (c.side) parts.push({ ...c.side, how: sentence(c.side.how) });
  const all = parts.reduce((s, x) => s + x.amount, 0);
  const counted = Math.min(all, c.salaries);
  if (counted <= 0) return undefined;
  const tr = new Trace().with(...parts.map((x) => x.trace));
  const capped = counted < all;
  const words = (l: keyof Text) => parts.map((x) => x.how[l]).join(' ');
  const rubric = RUBRICS['500'];
  return {
    code: '500',
    person: p.id,
    ...tr
      .src(rubric.source, CHAPTER['500']!)
      .line(
        -counted,
        rubric.label,
        t(
          `${words('en')} Together${capped ? ', never more than the salaries' : ''}: ${chf(counted)}.`,
          `${words('fr')} Ensemble${capped ? ', jamais plus que les salaires' : ''}${NB}: ${chf(counted)}.`,
          `${words('de')} Zusammen${capped ? ', nie mehr als die Löhne' : ''}: ${chf(counted)}.`,
          `${words('it')} Insieme${capped ? ', mai più dei salari' : ''}: ${chf(counted)}.`,
        ),
      ),
  };
}

/** Part of a sentence as a sentence of its own. */
function sentence(x: Text): Text {
  const one = (s: string) => `${s.charAt(0).toUpperCase()}${s.slice(1)}.`;
  return t(one(x.en), one(x.fr), one(x.de), one(x.it));
}

/**
 * Childcare for one child (LIFD art. 33 al. 3): at most the federal maximum, half of it for each of
 * two parents who share the authority without child support (circular 30 ch. 8.4; guide p. 11, 12).
 * The shared rule (packages/rules-ch, childcareCosts) caps a total by the number of children; here
 * each child is capped on their own, as the law and the guide say ("par enfant", p. 33).
 */
function childcareCosts(
  F: Pick<IfdParams, 'childcareMax'>,
  care: number,
  half: boolean,
  input: Trace,
): RuleResult<'childcare'> & { counted: number; trace: Trace } {
  const tr = new Trace().with(input);
  const whole = tr.p(F.childcareMax);
  const max = half ? roundFranc(whole, 2) : whole;
  const counted = Math.min(care, max);
  return {
    limits: [
      {
        concept: 'childcare',
        param: F.childcareMax,
        kind: 'cap',
        given: care,
        limit: max,
        counted,
      },
    ],
    notCounted: [],
    unverified: [],
    counted,
    trace: tr,
  };
}

/** The lines of a federal result, for checks and the explanation tree. */
export function federalLines(f: JuIfdResult): Line[] {
  return [
    ...f.items,
    f.grossIncome,
    f.incomeAfterDeductions,
    f.netIncome,
    f.taxableIncome,
    f.scaleIncome,
    f.scaleTax,
    f.childReduction,
    f.tax,
  ];
}
