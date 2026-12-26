// The federal direct tax (impôt fédéral direct) of a Neuchâtel household, as the tax office derives
// it from the return. The return has no annex for it: the taxation of the cantonal and communal tax
// is its base, and the office adapts the amounts of the general and social deductions itself
// (ne-2025-guide-instructions-generales-pp p. 12). The canton's 2026 table of deductions
// (ne-2026-guide-depart-deces-pp p. 4) prints both columns side by side. So the federal column is
// the return's lines with the cantonal amounts, except those the table gives a federal amount for,
// which the federal rules of packages/rules-ch compute for the tax year:
//   6.4 travel, its federal maximum and a car's rate per km; 6.8 the insurance premiums and interest
//   on savings, the federal maximums; 6.9 both spouses work, 50 % of the lower income after 6.4,
//   6.5 and 6.1, between a minimum and a maximum; 6.12 political parties, 6.13 childcare and 6.14
//   training, their federal maximums; 7.1 the deduction for married couples; 7.2 the children; and
//   the reduction of the tax per child.
// 4.1's flat upkeep has no maximum there (./home.ts). The medical costs (6.17) and donations (6.18)
// take the federal net income as their base, as on the return they take its 6.16. The deduction for
// a modest income (7.1) is the canton's only.
import {
  chf,
  childcareCosts,
  childDeduction,
  commuteBase,
  commuteCosts,
  debtInterest,
  donations,
  federalChildcare,
  federalScale,
  francTotal,
  IFD_NOTE,
  ifdParamsOf,
  ifdTaxOf,
  insurancePremiums,
  marriedCouple,
  medicalCosts,
  politicalParty,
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
import {
  byForm,
  DEDUCTIONS,
  FEDERAL_RUBRICS,
  INCOME,
  RUBRICS,
  type RubricCode,
} from './rubrics.js';
import type {
  Amount,
  Item,
  ItemPerson,
  Line,
  NeEngineInput,
  NeIfdResult,
  NeReturnLines,
  PersonInput,
  Text,
} from './types.js';

const NB = ' ';
const TABLE = 'ne-2026-guide-depart-deces-pp p. 4';
/** No annex for the federal tax: the office derives it from the return. */
export const FEDERAL_CHAPTER =
  'ne-2025-guide-instructions-generales-pp p. 12 (Impôt fédéral direct)';
const CIRCULAR30 = 'ch-na-circulaire-30-epoux-famille';

/** The lines whose cantonal amount the federal column replaces with its own. */
export const FEDERAL_DIFFERENT: ReadonlySet<string> = new Set([
  '6.4-trajet',
  '6.8',
  '6.9',
  '6.12',
  '6.13',
  '6.14',
]);

/** Where the canton's 2026 table gives each federal amount, by the line of the return. */
const CHAPTER: Record<string, string> = {
  '6.4-trajet': `${TABLE} (6.4)`,
  '6.8': `${TABLE} (6.8)`,
  '6.9': `${TABLE} (6.9)`,
  '6.12': `${TABLE} (6.12)`,
  '6.13': `${TABLE} (6.13)`,
  '6.14': `${TABLE} (6.14)`,
  '6.17': `${TABLE} (6.17)`,
  '6.18': `${TABLE} (6.18)`,
  '7.1': `${TABLE} (7.1)`,
  '7.2': `${TABLE} (7.2)`,
};

/** What the federal part noted: the result's notes and the limits it applied. */
export interface FederalNotes {
  notCounted: Text[];
  unverified: Text[];
  unsupported: Text[];
  assumptions: Text[];
  limits: LimitApplied[];
}

/** A child as the federal tax counts it here: at your charge on the return (7.2). */
export interface FederalChild {
  /** 0.5 in alternating custody without child support: half of the deduction. */
  weight: 1 | 0.5;
  livesWithYou: boolean;
  under14?: boolean;
  childcare?: Amount;
}

export interface FederalInput {
  /** The period of a part year (./part-year.ts). */
  run?: PartYearRun;
  input: NeEngineInput;
  couple: boolean;
  /** The return's lines, computed: the federal column starts from them. */
  form: NeReturnLines;
  /** The children at your charge on the return (7.2). */
  children: readonly FederalChild[];
  /** Where the attribution of the children comes from, when separated parents' support decided it. */
  childSources: readonly string[];
  /** The people, sorted. */
  people: readonly PersonInput[];
  /** Their businesses (./business.ts). */
  businesses?: readonly BusinessFigures[];
  /** Lines of the return the federal tax has its own for (`federalItems`). */
  replaced: ReadonlySet<Item>;
  /** Those lines for the federal tax: a business's losses, the home's, the 3a that rests on them. */
  federalItems: readonly Item[];
  /** The federal gross income from wealth: the accounts and securities, and the home. */
  wealthIncome: number;
  /** Someone in the household pays into the 2nd pillar or pillar 3a. */
  contributing: boolean;
}

export const FEDERAL_NOTE = {
  elsewhere: t(
    'Federal tax not computed: a child who does not live with you is not supported yet for the federal tax.',
    `Impôt fédéral non calculé${NB}: un enfant qui ne vit pas avec vous n’est pas encore pris en charge pour l’impôt fédéral.`,
    'Bundessteuer nicht berechnet: Ein Kind, das nicht bei dir lebt, wird für die Bundessteuer noch nicht unterstützt.',
    'Imposta federale non calcolata: un figlio che non vive con te non è ancora supportato per l’imposta federale.',
  ),
  childcareWork: t(
    'Childcare, federal tax: you must work, or study, for it to be deducted; for a married couple, both.',
    `Frais de garde, impôt fédéral${NB}: vous devez travailler, ou suivre une formation, pour les déduire${NB}; pour un couple marié, les deux.`,
    'Kinderbetreuung, direkte Bundessteuer: Du musst arbeiten oder in Ausbildung sein, damit sie abgezogen wird; bei einem Ehepaar beide.',
    'Custodia dei figli, imposta federale: devi lavorare, o studiare, perché sia dedotta; per una coppia sposata, entrambi.',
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
function codeOf(concept: FederalConcept): string {
  switch (concept) {
    case 'commute':
      return '6.4-trajet';
    case 'two_earner':
      return '6.9';
    case 'debt_interest':
      return '6.2';
    case 'insurance':
      return '6.8';
    case 'childcare':
      return '6.13';
    case 'party':
      return '6.12';
    case 'training':
      return '6.14';
    case 'medical':
      return '6.17';
    case 'donations':
      return '6.18';
    case 'child':
      return '7.2';
    case 'married':
      return '7.1';
    default:
      throw new Error(`The federal column of the Neuchâtel return has no line for ${concept}.`);
  }
}

/** A federal line from a shared rule's deduction, on its code of the return. */
function deductionItem(d: Deduction<FederalConcept>, person: ItemPerson): Item {
  const code = codeOf(d.concept);
  const r = code === '7.1' ? FEDERAL_RUBRICS[code] : RUBRICS[code as RubricCode];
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

/** The salary lines of a person (1.11, 1.12). */
const EARNED = new Set(['1.11', '1.12']);
/** Their costs and pension payments, which the two-earner deduction comes after (guide p. 42). */
const EARNING_COSTS = new Set([
  '6.4-trajet',
  '6.4-repas',
  '6.4-autres',
  '6.5',
  '6.1-3a',
  '6.1-lpp',
]);

/** The base of the medical costs and the donations: the federal 6.16. */
const BASE_NAME = t(
  'of the net income for the federal tax (6.16)',
  'du revenu net pour l’impôt fédéral (6.16)',
  'des Nettoeinkommens für die Bundessteuer (6.16)',
  'del reddito netto per l’imposta federale (6.16)',
);

/**
 * The federal tax of a Neuchâtel household, or null with why it is not computed. `form` are the
 * return's computed lines; the federal column keeps them but for the amounts of the table.
 */
export function federalReturn(f: FederalInput): { ifd: NeIfdResult | null; notes: FederalNotes } {
  const notes = none();
  const { input, couple, form } = f;
  const F: IfdParams = ifdParamsOf(input.taxYear, f.run);
  if (f.children.some((c) => !c.livesWithYou)) add(notes.unsupported, FEDERAL_NOTE.elsewhere);
  const full = f.children.filter((c) => c.weight === 1).length;
  const shared = f.children.length - full;
  const scale = federalScale({
    couple,
    full,
    shared,
    ...(input.ifdParentalScale !== undefined ? { parentalScale: input.ifdParentalScale } : {}),
  });
  for (const u of scale.unsupported) add(notes.unsupported, u);
  if (notes.unsupported.length) return { ifd: null, notes };
  const hh = input.household ?? {};
  const items: Item[] = [];

  // The return's lines the federal tax takes as they are: the income, and the costs and general
  // deductions the chapter doesn't list.
  for (const i of form.items) {
    if (f.replaced.has(i)) continue;
    if (i.code === '6.2') continue; // Below: the federal limit, on the federal income from wealth.
    if (!INCOME.has(i.code) && !(DEDUCTIONS.has(i.code) && !FEDERAL_DIFFERENT.has(i.code))) {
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
  items.push(
    ...f.federalItems.map((i) => ({
      ...i,
      sources: [...new Set([...i.sources, FEDERAL_CHAPTER])],
    })),
  );

  // 6.2 private debt interest (LIFD art. 33 al. 1 let. a).
  {
    const tr = new Trace();
    const interest = francTotal(tr, [hh.debtInterest]);
    if (interest > 0) {
      const r = debtInterest(F, interest, f.wealthIncome, tr);
      apply(notes, r, 'household');
      if (r.deduction) items.push(deductionItem(r.deduction, 'household'));
    }
  }

  // 6.4 travel (LIFD art. 26 al. 1 let. a), as the cantonal line is found: only with a main job,
  // nothing with transport provided. 6.14 training (art. 33 al. 1 let. j).
  for (const p of f.people) {
    const main = (p.employments ?? []).filter((e) => !e.side);
    const gross = francTotal(
      new Trace(),
      main.map((e) => e.gross),
    );
    if (main.length && gross > 0 && !main.every((e) => e.freeTransport === true)) {
      // The trace of the professional costs given, as every canton's federal part reads them.
      const costTrace = new Trace();
      const way = commuteBase(F, p, costTrace);
      francTotal(costTrace, [p.otherProfessionalCosts]);
      if (way && way.cost > 0) {
        const r = commuteCosts(F, p, way, costTrace);
        apply(notes, r, p.id);
        if (r.deduction) items.push(deductionItem(r.deduction, p.id));
      }
    }
    if (p.trainingCosts) {
      const tr = new Trace();
      const paid = francTotal(tr, [p.trainingCosts]);
      if (paid > 0) {
        const r = trainingCosts(F, paid, tr);
        apply(notes, r, p.id);
        if (r.deduction && r.deduction.amount < 0) items.push(deductionItem(r.deduction, p.id));
      }
    }
  }

  // 6.9 both spouses work (LIFD art. 33 al. 2): 50 % of the lower earned income after its costs
  // (6.4 with the federal travel, 6.5) and its 3a and buy-ins (6.1), guide p. 42. A business's
  // result is taken before its losses of earlier years, as the federal circular reads (circular 30
  // p. 17 and 18).
  const earned = f.people.map((p) => {
    const lines = items.filter(
      (i) => i.person === p.id && (EARNED.has(i.code) || EARNING_COSTS.has(i.code)),
    );
    const business = f.businesses?.find((x) => x.person === p.id);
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

  // 6.8 (LIFD art. 33 al. 1 let. g, al. 1bis): the premiums paid less the subsidy, life insurance and
  // the interest on savings, together up to the federal maximum for spouses or others, more when
  // nobody pays into the 2nd pillar or 3a, plus so much per child.
  {
    const premiumTrace = new Trace();
    const premiums = francTotal(premiumTrace, [hh.healthPremiums, hh.accidentPremiums]);
    const subsidyTrace = new Trace();
    const subsidy = francTotal(subsidyTrace, [hh.healthSubsidy]);
    const lifeTrace = new Trace();
    const interest = francTotal(lifeTrace, [hh.savingsInterest]);
    const income = sum(form.items.filter((i) => i.code === '3.1'));
    const life = francTotal(lifeTrace, [hh.lifeInsurancePremiums]) + Math.min(interest, income);
    const r = insurancePremiums(F, {
      premiums,
      subsidy,
      life,
      couple,
      contributing: f.contributing,
      full,
      shared,
      inputs: [premiumTrace, lifeTrace, subsidyTrace],
    });
    apply(notes, r, 'household');
    if (r.deduction) items.push(deductionItem(r.deduction, 'household'));
  }

  // 6.13 childcare (LIFD art. 33 al. 3): per child under 14 living with you, up to the federal
  // maximum each; spouses must both work.
  {
    const tr = new Trace();
    const cared = f.children.filter((c) => c.livesWithYou);
    const { care, older, perChild } = federalChildcare(cared, undefined, tr);
    if (older) add(notes.notCounted, IFD_NOTE.childcareAge);
    if (care > 0) {
      const eligible = couple
        ? earned.length === 2 && earned.every((x) => x.works)
        : earned.some((x) => x.works);
      if (!eligible) add(notes.notCounted, FEDERAL_NOTE.childcareWork);
      else {
        const r = childcareCosts(F, care, perChild.length, tr, perChild);
        apply(notes, r, 'household');
        if (r.deduction) items.push(deductionItem(r.deduction, 'household'));
      }
    }
  }

  // 6.12 political parties (LIFD art. 33 al. 1 let. i).
  {
    const tr = new Trace();
    const party = francTotal(tr, [hh.politicalParty]);
    if (party > 0) {
      const r = politicalParty(F, party, tr);
      apply(notes, r, 'household');
      if (r.deduction) items.push(deductionItem(r.deduction, 'household'));
    }
  }

  // In the order of the form, person 1 before person 2 (the sort is stable).
  items.sort(byForm);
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
        'Net income for the federal tax (revenu net, 6.16)',
        'Revenu net pour l’impôt fédéral direct (6.16)',
        'Nettoeinkommen für die Bundessteuer (6.16)',
        'Reddito netto per l’imposta federale (revenu net, 6.16)',
      ),
      t(
        `Total income less the costs and general deductions of the federal tax: ${chf(before)}.`,
        `Total des revenus moins les frais et déductions générales de l’impôt fédéral${NB}: ${chf(before)}.`,
        `Total der Einkünfte minus Kosten und allgemeine Abzüge der Bundessteuer: ${chf(before)}.`,
        `Totale dei redditi meno le spese e le deduzioni generali dell’imposta federale: ${chf(before)}.`,
      ),
    );

  // 6.17 medical costs and 6.18 donations, both on the federal 6.16.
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

  // 7.2 the children and 7.1 the married couple (LIFD art. 35 al. 1 let. a and c).
  const social: Item[] = [];
  if (f.children.length) {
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
  const scaleSources = f.childSources.length
    ? [...f.childSources, `${CIRCULAR30} p. 23 (ch. 13.4.1)`]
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

/** The lines of a federal result, for checks and the explanation tree. */
export function federalLines(f: NeIfdResult): Line[] {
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
