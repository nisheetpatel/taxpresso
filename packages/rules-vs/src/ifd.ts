// The federal direct tax (impôt fédéral direct) of a Valais household. The return has no federal
// column: the tax office works the federal income out from the same return, with the federal amounts
// of the deductions (vs-2025-guide-declaration p. 42; vs-2025-form-personnes-physiques p. 3, "6.
// Impôt fédéral direct"). So this file computes the federal tax on the return's own lines: the
// income lines as they are, annex 5's lines for each person's professional costs, the federal
// amounts of the deductions on the lines of the same name, and the order of the federal law: the
// illness costs above 5 % of the income less the deductions of LIFD art. 26 to 33 (art. 33 al. 1 let.
// h), the donations up to 20 % of what is then left (art. 33a), then the social deductions of art.
// 35, for a married couple and for the children.
//
// The rules are the federal ones, the same in every canton (packages/rules-ch: each deduction keyed
// by concept, the scale, the tax); this file puts each concept on its Valais line.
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
  mealsCosts,
  medicalCosts,
  pillar3a,
  politicalParty,
  professionalCosts,
  text as t,
  Trace,
  trainingCosts,
  twoEarner,
  type BusinessFigures,
  type Deduction,
  type FederalConcept,
  type IfdParams,
  type LimitApplied,
  type PartYearRun,
  type RuleResult,
} from '@taxpresso/rules-ch';
import { ANNEX5_CODES, INCOME, PERSON_CODES, rubric } from './rubrics.js';
import type {
  Amount,
  EmploymentInput,
  Item,
  ItemPerson,
  Line,
  PersonInput,
  Text,
  VsEngineInput,
  VsIfdResult,
} from './types.js';

const NB = '\u00a0';
const CIRCULAR30 = 'ch-na-circulaire-30-epoux-famille';
const LIFD = 'ch-na-law-lifd';
const GUIDE = 'vs-2025-guide-declaration p. 42';

/** The illness costs, the donations and the social deductions, in the order they come off. */
const MEDICAL = '2565a';
const DONATIONS = '2570a';
const SOCIAL = ['marie', '2510'] as const;

/** The order of the federal deductions: the return's, those of the order above last. */
const ORDER_IFD: readonly string[] = [
  '1720',
  '1800',
  ...(['p1', 'p2'] as const).flatMap((p) =>
    (['travel', 'meals', 'other'] as const).map((k) => ANNEX5_CODES[k][p]),
  ),
  '2100',
  '2210',
  '2220',
  '2512',
  '2520',
  '2531',
  '2560',
  '2570b',
  '2581',
  MEDICAL,
  DONATIONS,
  ...SOCIAL,
];
const late = new Set<string>([MEDICAL, DONATIONS, ...SOCIAL]);

/** The line of each federal concept, for one person where it has two. */
function lineOf(concept: FederalConcept, person: ItemPerson): string {
  const p = person === 'p2' ? 'p2' : 'p1';
  switch (concept) {
    case 'pillar3a':
      return PERSON_CODES.pillar3a[p];
    case 'commute':
      return ANNEX5_CODES.travel[p];
    case 'meals':
      return ANNEX5_CODES.meals[p];
    case 'professional.flat':
    case 'professional.other':
      return ANNEX5_CODES.other[p];
    case 'training':
      return '2581';
    case 'two_earner':
      return '2520';
    case 'insurance':
      return '2560';
    case 'debt_interest':
      return '1720';
    case 'childcare':
      return '2512';
    case 'married':
      return 'marie';
    case 'medical':
      return MEDICAL;
    case 'donations':
      return DONATIONS;
    case 'party':
      return '2570b';
    case 'child':
      return '2510';
  }
}

/** What the federal part noted: the result's notes and the limits it applied. */
export interface FederalNotes {
  notCounted: Text[];
  unverified: Text[];
  unsupported: Text[];
  limits: LimitApplied[];
}

/** A child as the federal tax counts it: in full, or half (shared custody, no child support). */
export interface FederalChild {
  weight: 1 | 0.5;
  livesWithYou: boolean;
  under14?: boolean;
  childcare?: Amount;
}

export interface FederalInput {
  /** The period of a part year (./part-year.ts). */
  run?: PartYearRun;
  input: VsEngineInput;
  couple: boolean;
  /** The income lines of the return (page 2): the same for both taxes but for earlier losses. */
  incomeItems: readonly Item[];
  /**
   * Deductions in full for both taxes: the costs of keeping securities (1800), the buy-ins into the
   * pension fund (2100), alimony and child support paid (2531).
   */
  inFull: readonly Item[];
  /** The children the household counts for the federal tax. */
  children: readonly FederalChild[];
  /** Where the attribution of the children comes from, when separated parents' support decided it. */
  childSources: readonly string[];
  /** The gross income from wealth, the rental value included, for the debt interest limit. */
  wealthIncome: number;
}

const none = (): FederalNotes => ({ notCounted: [], unverified: [], unsupported: [], limits: [] });

function add(list: Text[], x: Text) {
  if (!list.some((y) => y.en === x.en)) list.push(x);
}

/** An item on its line, from a shared rule's deduction (the line's page as a source). */
function deductionItem(d: Deduction<FederalConcept>, person: ItemPerson): Item {
  const c = lineOf(d.concept, person);
  const r = rubric(c)!;
  d.trace.src(r.source);
  return { code: c, person, ...d.trace.line(d.amount, r.label, d.how) };
}

/** Records what a shared rule noted and the limits it applied, on its line. */
function apply(n: FederalNotes, r: RuleResult<FederalConcept>, person: ItemPerson) {
  for (const x of r.notCounted) add(n.notCounted, x);
  for (const x of r.unverified) add(n.unverified, x);
  for (const l of r.limits) {
    n.limits.push({
      code: lineOf(l.concept, person),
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

export const FEDERAL_NOTE = {
  elsewhere: t(
    'Federal tax not computed: a child who does not live with you is not supported yet for the federal tax.',
    `Impôt fédéral non calculé${NB}: un enfant qui ne vit pas avec vous n’est pas encore pris en charge pour l’impôt fédéral.`,
    'Bundessteuer nicht berechnet: Ein Kind, das nicht bei dir lebt, wird für die Bundessteuer noch nicht unterstützt.',
    'Imposta federale non calcolata: un figlio che non vive con te non è ancora supportato per l’imposta federale.',
  ),
} as const satisfies Record<string, Text>;

interface FederalPerson {
  id: 'p1' | 'p2';
  /**
   * Earned income less its federal professional costs, 3a and buy-ins, and the business's result
   * after the owner's own contributions (2520).
   */
  earned: number;
  earns: boolean;
  /** Earns, or runs a business, also in a year of loss (childcare). */
  works: boolean;
  contributes: boolean;
  lines: Line[];
}

/** The salaries of a person's jobs, as their totals with traces. */
function salaryOf(jobs: readonly EmploymentInput[]) {
  const gTrace = new Trace();
  const gross = francTotal(
    gTrace,
    jobs.map((e) => e.gross),
  );
  const sTrace = new Trace();
  const social = francTotal(
    sTrace,
    jobs.map((e) => e.socialContributions),
  );
  const lTrace = new Trace();
  const fund = francTotal(
    lTrace,
    jobs.map((e) => e.pensionFund),
  );
  return { gross, social, fund, traces: [gTrace, sTrace, lTrace] as const };
}

/**
 * One person's federal deductions: annex 5 (travel, meals, other costs), pillar 3a (2210 or 2220)
 * and training (2581). A side job's flat costs are the same for both taxes, inside 420.
 * `earnings`: the person's earned income lines (310, 320, 420, 720); `buyIns`: their 2100.
 */
function federalPerson(
  F: IfdParams,
  p: PersonInput,
  earnings: readonly Item[],
  buyIns: readonly Item[],
  business: BusinessFigures | undefined,
  items: Item[],
  notes: FederalNotes,
): FederalPerson {
  const start = items.length;
  const all = p.employments ?? [];
  // A side job needs a main job: without one, the jobs are the main job, as in every canton.
  const hasMain = all.some((e) => !e.side);
  const main = hasMain ? all.filter((e) => !e.side) : all;
  const side = hasMain ? all.filter((e) => e.side) : [];
  const m = salaryOf(main);
  const s = salaryOf(side);
  const bTrace = new Trace();
  const buyIn = francTotal(bTrace, [...all.map((e) => e.pensionBuyIn), p.pensionBuyIn]);
  // Member of a pension fund: the answer, else box 10.1 on a certificate, as in every canton.
  const hasFund = p.hasPensionFund ?? m.fund + s.fund > 0;

  // Pillar 3a (OPP 3 art. 7): the federal limits, as for the cantonal tax.
  const p3a = pillar3a(F, {
    ...(p.pillar3a ? { paid: p.pillar3a } : {}),
    ...(p.pillar3aCatchUp ? { catchUp: p.pillar3aCatchUp } : {}),
    hasFund,
    gross: m.gross + s.gross,
    social: m.social + s.social,
    self: 0,
    earnedFrom: [m.traces[0], m.traces[1], s.traces[0], s.traces[1]],
    ...(business ? { business: business.for3a('ifd') } : {}),
  });
  apply(notes, p3a, p.id);
  if (p3a.deduction) items.push(deductionItem(p3a.deduction, p.id));

  // Professional costs (LIFD art. 26), each on its line of annex 5.
  if (main.length && m.gross > 0) {
    const costTrace = new Trace();
    const way = commuteBase(F, p, costTrace);
    const other = francTotal(costTrace, [p.otherProfessionalCosts]);
    const freeTransport = main.every((e) => e.freeTransport === true);
    if (!freeTransport && way && way.cost > 0) {
      const travel = commuteCosts(F, p, way, costTrace);
      apply(notes, travel, p.id);
      if (travel.deduction) items.push(deductionItem(travel.deduction, p.id));
    }
    const home = p.commuteMode?.by === 'home';
    const canteen = main.some((e) => e.canteen === true);
    const meals = mealsCosts(F.meals, {
      days: home ? 0 : (p.mealDays ?? 0),
      canteen,
      ...(p.mealFacts ? { facts: p.mealFacts } : {}),
    });
    apply(notes, meals, p.id);
    if (meals.deduction) items.push(deductionItem(meals.deduction, p.id));
    const net = m.gross - m.social - m.fund;
    const prof = professionalCosts(F, net, other, [...m.traces], costTrace);
    apply(notes, prof, p.id);
    if (prof.deduction) items.push(deductionItem(prof.deduction, p.id));
  }

  // Professional training (LIFD art. 33 al. 1 let. j), per person (2581).
  const trTrace = new Trace();
  const paidTraining = francTotal(trTrace, [p.trainingCosts]);
  if (paidTraining > 0) {
    const federal = trainingCosts(F, paidTraining, trTrace);
    apply(notes, federal, p.id);
    if (federal.deduction) items.push(deductionItem(federal.deduction, p.id));
  }

  const lines = items.slice(start);
  const costs = new Set<string>([
    ...Object.values(ANNEX5_CODES).map((c) => c[p.id]),
    PERSON_CODES.pillar3a[p.id],
  ]);
  const own = lines.filter((i) => costs.has(i.code)).reduce((sum, i) => sum + i.amount, 0);
  const earnedIncome = earnings.reduce((sum, i) => sum + i.amount, 0) + (business?.earned ?? 0);
  // Earned income after its professional costs, 3a and buy-ins (LIFD art. 33 al. 2): 310 is already
  // net of the pension fund contributions and of the buy-ins of box 10.2.
  const buyInLines = buyIns.reduce((sum, i) => sum + i.amount, 0);
  return {
    id: p.id,
    earned: earnedIncome + own + buyInLines,
    earns: earnedIncome > 0,
    works: earnedIncome > 0 || business !== undefined,
    contributes:
      hasFund ||
      m.fund + s.fund > 0 ||
      buyIn > 0 ||
      p3a.paid > 0 ||
      (p.pillar3aCatchUp?.value ?? 0) > 0,
    lines: [...earnings, ...(business ? [business.line] : []), ...buyIns, ...lines],
  };
}

const sum = (items: readonly Item[]) => items.reduce((s, i) => s + i.amount, 0);
const francs = (centimes: number) => Math.floor(Math.max(0, centimes) / 100) * 100;

/** The totals of the federal tax: each base the federal law sets, in its order. */
export function federalTotals(items: readonly Item[]) {
  const income = items.filter((i) => INCOME.has(i.code));
  const deductions = items.filter((i) => !INCOME.has(i.code) && !late.has(i.code));
  const medical = items.filter((i) => i.code === MEDICAL);
  const last = items.filter((i) => late.has(i.code) && i.code !== MEDICAL);
  const gross = sum(income);
  const ded = sum(deductions);
  const net = gross + ded;
  const net2 = net + sum(medical);
  const left = net2 + sum(last);
  const taxable = francs(left);
  const line = (
    from: readonly (Line | undefined)[],
    amount: number,
    source: string,
    label: Text,
    how: Text,
  ) =>
    new Trace()
      .src(source)
      .from(...from)
      .line(amount, label, how);
  const losses = income.some((i) => i.code.startsWith('110'));
  const grossIncome = line(
    income,
    gross,
    `vs-2025-form-personnes-physiques p. 2 (code 1600); ${GUIDE}`,
    t(
      'Total income, federal tax (total des revenus, 1600)',
      'Total des revenus (1600), impôt fédéral direct',
      'Total der Einkünfte, Bundessteuer (total des revenus, 1600)',
      'Totale dei redditi, imposta federale (total des revenus, 1600)',
    ),
    losses
      ? t(
          `The ${income.length} income lines added up, with the business losses of earlier years left for the federal tax: ${chf(gross)}.`,
          `Les ${income.length} lignes de revenu additionnées, avec les pertes commerciales antérieures restantes pour l’impôt fédéral${NB}: ${chf(gross)}.`,
          `Die ${income.length} Einkommenszeilen zusammengezählt, mit den früheren Geschäftsverlusten, die für die Bundessteuer noch übrig sind: ${chf(gross)}.`,
          `Le ${income.length} righe di reddito sommate, con le perdite commerciali precedenti ancora disponibili per l’imposta federale: ${chf(gross)}.`,
        )
      : t(
          `The ${income.length} income lines added up, the same as for the cantonal tax: ${chf(gross)}.`,
          `Les ${income.length} lignes de revenu additionnées, comme pour l’impôt cantonal${NB}: ${chf(gross)}.`,
          `Die ${income.length} Einkommenszeilen zusammengezählt, dieselben wie für die Kantonssteuer: ${chf(gross)}.`,
          `Le ${income.length} righe di reddito sommate, le stesse dell’imposta cantonale: ${chf(gross)}.`,
        ),
  );
  const totalDeductions = line(
    deductions,
    -ded,
    `${LIFD} art. 26 to 33; ${GUIDE}`,
    t(
      'Deductions, federal tax',
      'Déductions, impôt fédéral direct',
      'Abzüge, Bundessteuer',
      'Deduzioni, imposta federale',
    ),
    t(
      `The ${deductions.length} deductions with their federal amounts, but for illness costs, donations, the married couple and the children: ${chf(-ded)}.`,
      `Les ${deductions.length} déductions aux montants fédéraux, sans les frais de maladie, les dons, le couple marié et les enfants${NB}: ${chf(-ded)}.`,
      `Die ${deductions.length} Abzüge mit den Bundesbeträgen, ohne Krankheitskosten, Spenden, Ehepaar und Kinder: ${chf(-ded)}.`,
      `Le ${deductions.length} deduzioni con gli importi federali, senza spese di malattia, donazioni, coniugi e figli: ${chf(-ded)}.`,
    ),
  );
  const netIncome = line(
    [grossIncome, totalDeductions],
    net,
    `${LIFD} art. 25 to 33`,
    t(
      'Net income, federal tax',
      'Revenu net, impôt fédéral direct',
      'Nettoeinkommen, Bundessteuer',
      'Reddito netto, imposta federale',
    ),
    t(
      `${chf(gross)} less ${chf(-ded)}: ${chf(net)}.`,
      `${chf(gross)} moins ${chf(-ded)}${NB}: ${chf(net)}.`,
      `${chf(gross)} abzüglich ${chf(-ded)}: ${chf(net)}.`,
      `${chf(gross)} meno ${chf(-ded)}: ${chf(net)}.`,
    ),
  );
  const netIncome2 = line(
    [netIncome, ...medical],
    net2,
    `${LIFD} art. 33 al. 1 let. h and art. 33a`,
    t(
      'Net income after illness costs, federal tax',
      'Revenu net après les frais de maladie, impôt fédéral direct',
      'Nettoeinkommen nach den Krankheitskosten, Bundessteuer',
      'Reddito netto dopo le spese di malattia, imposta federale',
    ),
    t(
      `${chf(net)} less illness costs (2565) ${chf(-sum(medical))}: ${chf(net2)}.`,
      `${chf(net)} moins les frais de maladie (2565) ${chf(-sum(medical))}${NB}: ${chf(net2)}.`,
      `${chf(net)} abzüglich Krankheitskosten (2565) ${chf(-sum(medical))}: ${chf(net2)}.`,
      `${chf(net)} meno le spese di malattia (2565) ${chf(-sum(medical))}: ${chf(net2)}.`,
    ),
  );
  const taxableIncome = line(
    [netIncome2, ...last],
    taxable,
    `${LIFD} art. 33a and 35; ${GUIDE}`,
    t(
      'Taxable income, federal tax',
      'Revenu imposable, impôt fédéral direct',
      'Steuerbares Einkommen, Bundessteuer',
      'Reddito imponibile, imposta federale',
    ),
    t(
      `${chf(net2)} less donations and the deductions for a married couple and for the children ${chf(-sum(last))}, in whole francs, never below zero: ${chf(taxable)}.`,
      `${chf(net2)} moins les dons et les déductions pour couple marié et pour enfants ${chf(-sum(last))}, en francs entiers, jamais négatif${NB}: ${chf(taxable)}.`,
      `${chf(net2)} abzüglich Spenden und der Abzüge für Ehepaar und Kinder ${chf(-sum(last))}, in ganzen Franken, nie unter null: ${chf(taxable)}.`,
      `${chf(net2)} meno le donazioni e le deduzioni per coniugi e figli ${chf(-sum(last))}, in franchi interi, mai sotto zero: ${chf(taxable)}.`,
    ),
  );
  return { grossIncome, totalDeductions, netIncome, netIncome2, taxableIncome };
}

/**
 * The federal tax of a Valais household, or null with why it is not computed. `persons` are the
 * people, sorted, each with their earned income lines (310, 320, 420, 720) and their 2100.
 */
export function federalReturn(
  f: FederalInput,
  persons: readonly {
    input: PersonInput;
    earnings: readonly Item[];
    buyIns: readonly Item[];
    business?: BusinessFigures | undefined;
  }[],
): { ifd: VsIfdResult | null; notes: FederalNotes } {
  const notes = none();
  const { input, couple } = f;
  const F = ifdParamsOf(input.taxYear, f.run);
  if (f.children.some((c) => !c.livesWithYou)) add(notes.unsupported, FEDERAL_NOTE.elsewhere);
  const full = f.children.filter((c) => c.weight === 1).length;
  const shared = f.children.filter((c) => c.weight === 0.5).length;
  const scale = federalScale({
    couple,
    full,
    shared,
    ...(input.ifdParentalScale !== undefined ? { parentalScale: input.ifdParentalScale } : {}),
  });
  for (const u of scale.unsupported) add(notes.unsupported, u);

  const items: Item[] = [...f.incomeItems];
  const figures = persons.map((p) =>
    federalPerson(F, p.input, p.earnings, p.buyIns, p.business, items, notes),
  );
  if (notes.unsupported.length) return { ifd: null, notes };
  const hh = input.household ?? {};

  // Private debt interest (LIFD art. 33 al. 1 let. a): up to the income from wealth plus 50,000.
  const diTrace = new Trace();
  const interest = francTotal(diTrace, [hh.debtInterest]);
  if (interest > 0) {
    const federal = debtInterest(F, interest, f.wealthIncome, diTrace);
    apply(notes, federal, 'household');
    if (federal.deduction) items.push(deductionItem(federal.deduction, 'household'));
  }

  // The costs of keeping securities (1800), buy-ins (2100), alimony and child support paid (2531):
  // in full, as for the cantonal tax.
  items.push(...f.inFull);

  // Insurance premiums and savings interest (LIFD art. 33 al. 1 let. g, al. 1bis): what was paid,
  // at most the amount for spouses or for everyone else, plus so much per child (2560).
  const hTrace = new Trace();
  const premiums = francTotal(hTrace, [hh.healthPremiums, hh.accidentPremiums]);
  const subTrace = new Trace();
  const subsidy = francTotal(subTrace, [hh.healthSubsidy]);
  const lifeTrace = new Trace();
  const life = francTotal(lifeTrace, [hh.lifeInsurancePremiums, hh.savingsInterest]);
  const insurance = insurancePremiums(F, {
    premiums,
    subsidy,
    life,
    couple,
    contributing: figures.some((x) => x.contributes),
    full,
    shared,
    inputs: [hTrace, lifeTrace, subTrace],
  });
  apply(notes, insurance, 'household');
  if (insurance.deduction) items.push(deductionItem(insurance.deduction, 'household'));

  // Political parties (LIFD art. 33 al. 1 let. i), 2570.
  const pTrace = new Trace();
  const party = francTotal(pTrace, [hh.politicalParty]);
  if (party > 0) {
    const federal = politicalParty(F, party, pTrace);
    apply(notes, federal, 'household');
    if (federal.deduction) items.push(deductionItem(federal.deduction, 'household'));
  }

  // Both spouses earn (LIFD art. 33 al. 2): a share of the lower earned income (2520).
  const [a, b] = figures;
  if (couple && a && b && a.earns && b.earns) {
    const low = a.earned <= b.earned ? a : b;
    if (low.earned > 0) {
      const federal = twoEarner(F, low.earned, low.lines);
      if (federal.deduction) items.push(deductionItem(federal.deduction, 'household'));
    }
  }

  // Childcare (LIFD art. 33 al. 3), 2512: children under 14 living with you; spouses must both work.
  // The costs given for a child of 14 or more are left out (federalChildcare).
  const ccTrace = new Trace();
  const { care, older, perChild } = federalChildcare(f.children, undefined, ccTrace);
  if (older) add(notes.notCounted, IFD_NOTE.childcareAge);
  if (care > 0) {
    const eligible = couple ? figures.length === 2 && figures.every((x) => x.works) : true;
    const counted = f.children.filter((c) => c.under14 !== false && (c.childcare?.value ?? 0) > 0);
    if (eligible && counted.length) {
      const federal = childcareCosts(F, care, counted.length, ccTrace, perChild);
      apply(notes, federal, 'household');
      if (federal.deduction) items.push(deductionItem(federal.deduction, 'household'));
    } else if (!eligible) {
      add(
        notes.notCounted,
        t(
          'Childcare, federal tax: both spouses must work (or study) for it to be deducted.',
          `Frais de garde, impôt fédéral${NB}: les deux conjoints doivent travailler (ou être en formation) pour les déduire.`,
          'Kinderbetreuung, direkte Bundessteuer: Beide Ehegatten müssen arbeiten (oder in Ausbildung sein), damit sie abgezogen wird.',
          'Custodia dei figli, imposta federale: entrambi i coniugi devono lavorare (o studiare) perché sia dedotta.',
        ),
      );
    }
  }

  // Illness costs (2565): above 5 % of the income less the deductions of LIFD art. 26 to 33.
  const NET = t(
    'of the net income, federal tax',
    'du revenu net, impôt fédéral direct',
    'des Nettoeinkommens, Bundessteuer',
    'del reddito netto, imposta federale',
  );
  const mTrace = new Trace();
  const medical = francTotal(mTrace, [hh.medicalCosts]);
  if (medical > 0) {
    const base = federalTotals(items).netIncome;
    const r = medicalCosts(F.medicalThresholdBp, medical, { line: base, name: NET }, mTrace, 'IFD');
    apply(notes, r, 'household');
    if (r.deduction) items.push(deductionItem(r.deduction, 'household'));
  }

  // Donations (2570): at most 20 % of that income after the illness costs (LIFD art. 33a).
  const NET2 = t(
    'of the net income after illness costs, federal tax',
    'du revenu net après les frais de maladie, impôt fédéral direct',
    'des Nettoeinkommens nach den Krankheitskosten, Bundessteuer',
    'del reddito netto dopo le spese di malattia, imposta federale',
  );
  const gTrace = new Trace();
  const gifts = francTotal(gTrace, [hh.donations]);
  if (gifts > 0) {
    const base = federalTotals(items).netIncome2;
    const r = donations(F, gifts, { line: base, name: NET2 }, gTrace);
    apply(notes, r, 'household');
    if (r.deduction) items.push(deductionItem(r.deduction, 'household'));
  }

  // The social deductions (LIFD art. 35): for a married couple, and one amount per child.
  if (couple) {
    const federal = marriedCouple(F);
    if (federal.deduction) items.push(deductionItem(federal.deduction, 'household'));
  }
  if (f.children.length) {
    const federal = childDeduction(F, full, shared, f.childSources);
    if (federal.deduction) items.push(deductionItem(federal.deduction, 'household'));
  }

  // The income lines as they came, then the deductions in the order they come off (the sort is
  // stable: the taxpayer before the spouse on a shared code).
  const at = (i: Item) => ORDER_IFD.indexOf(i.code);
  items.sort((x, z) => at(x) - at(z));
  const totals = federalTotals(items);
  const scaleSources = f.childSources.length
    ? [...f.childSources, `${CIRCULAR30} p. 23 (ch. 13.4.1)`]
    : [];
  const tax = ifdTaxOf(
    F,
    totals.taxableIncome,
    scale.scale,
    scale.childReductions,
    scaleSources,
    input.taxYear,
    f.run,
  );
  return { ifd: { items, ...totals, ...tax }, notes };
}

export type { Line };
