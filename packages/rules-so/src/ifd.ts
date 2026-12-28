// The federal direct tax (direkte Bundessteuer) of a Solothurn household: the federal rules, the same
// in every canton (packages/rules-ch: each deduction keyed by concept, the scale, the tax), in the
// order of the federal instructions (Form. 2a, ch-2026-ifd-instructions-personnes-physiques): the
// medical costs and the donations are both measured on the net income before them (chiffre 20,
// p. 9), the married couple and child deductions are social deductions after them (chiffre 23).
// Solothurn's own form could not be had, so whether it has a federal column isn't known: this file
// puts each concept on the line of the same concept (./rubrics.ts) and the married couple deduction
// on a line of its own (FEDERAL_RUBRICS).
import {
  chf,
  childcareCosts,
  childDeduction,
  commuteBase,
  commuteCosts,
  debtInterest,
  donations,
  federalScale,
  francTotal,
  IFD_NOTE,
  ifdParamsOf,
  ifdSideJobFlat,
  ifdTaxOf,
  insurancePremiums,
  marriedCouple,
  mealsCosts,
  medicalCosts,
  pillar3a,
  politicalParty,
  professionalCosts,
  Trace,
  trainingCosts,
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
import { flatShare } from './rules.js';
import {
  DEDUCTIONS,
  FEDERAL_SOCIAL,
  INCOME,
  RUBRIC_ORDER,
  RUBRICS,
  rubric,
  type FederalRubricCode,
  type RubricCode,
} from './rubrics.js';
import type {
  SoEngineInput,
  SoIfdResult,
  Amount,
  EmploymentInput,
  Item,
  ItemPerson,
  Line,
  PersonInput,
  Text,
} from './types.js';

const NB = '\u00a0';
const CIRCULAR30 = 'ch-na-circulaire-30-epoux-famille';
/** The federal instructions' net income (chiffre 20), base of the medical costs and donations. */
const INSTRUCTIONS = 'ch-2026-ifd-instructions-personnes-physiques p. 9 (chiffre 20, 21.1, 21.2)';

type Code = RubricCode | FederalRubricCode;

/** The line of each federal concept: the law's article for the same deduction. */
const LINE_OF: Record<FederalConcept, Code> = {
  pillar3a: 'saeule3a',
  'professional.flat': 'berufskosten',
  'professional.other': 'berufskosten',
  commute: 'fahrkosten',
  meals: 'verpflegung',
  training: 'weiterbildung',
  two_earner: 'zweitverdienst',
  insurance: 'versicherung',
  debt_interest: 'schuldzinsen',
  childcare: 'kinderbetreuung',
  married: 'bund-ehepaar',
  medical: 'krankheit',
  donations: 'spenden',
  party: 'parteien',
  child: 'kinderabzug',
};

/** The federal tax's deductions measured on the net income (chiffre 21): after the others. */
const AFTER_NET = new Set<string>(['krankheit', 'spenden']);

/** The order of the lines: the law's, the married couple deduction before the children. */
const ORDER: readonly string[] = (() => {
  const at = RUBRIC_ORDER.indexOf('kinderabzug');
  return [...RUBRIC_ORDER.slice(0, at), 'bund-ehepaar', ...RUBRIC_ORDER.slice(at)];
})();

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
  input: SoEngineInput;
  couple: boolean;
  /** The income lines: the federal tax takes the same income, but for a home's rental value. */
  incomeItems: readonly Item[];
  /**
   * Deductions in full in both taxes: buy-ins paid directly, alimony and child support paid, the
   * costs of managing securities, a home's upkeep, and a business's losses of earlier years left for
   * the federal tax.
   */
  inFull: readonly Item[];
  /** The children the household counts for the federal tax. */
  children: readonly FederalChild[];
  /** Where the attribution of the children comes from, when separated parents' support decided it. */
  childSources: readonly string[];
  /** The gross income from accounts, securities and the home, for the debt interest limit. */
  wealthIncome: number;
}

const none = (): FederalNotes => ({ notCounted: [], unverified: [], unsupported: [], limits: [] });

function add(list: Text[], x: Text) {
  if (!list.some((y) => y.en === x.en)) list.push(x);
}

/** An item on its line, from a shared rule's deduction. */
function deductionItem(d: Deduction<FederalConcept>, person: ItemPerson, code?: Code): Item {
  const c = code ?? LINE_OF[d.concept];
  const r = rubric(c)!;
  return { code: c, person, ...d.trace.line(d.amount, r.label, d.how) };
}

/** Records what a shared rule noted and the limits it applied, on its line. */
function apply(n: FederalNotes, r: RuleResult<FederalConcept>, person: ItemPerson, code?: string) {
  for (const x of r.notCounted) add(n.notCounted, x);
  for (const x of r.unverified) add(n.unverified, x);
  for (const l of r.limits) {
    n.limits.push({
      code: code ?? LINE_OF[l.concept],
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
   * Net salaries and allowances less the federal professional costs, 3a and buy-ins, and the
   * business's result after the owner's own contributions (16).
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
 * One person's federal deductions: travel, meals, the flat 3 % or the actual other costs, a side
 * job, pillar 3a and training. `earnings`: the person's income lines that count as earned (the
 * salaries and the daily allowances).
 */
function federalPerson(
  F: IfdParams,
  taxYear: number,
  p: PersonInput,
  earnings: readonly Item[],
  business: BusinessFigures | undefined,
  items: Item[],
  notes: FederalNotes,
): FederalPerson {
  const start = items.length;
  const main = (p.employments ?? []).filter((e) => !e.side);
  const side = (p.employments ?? []).filter((e) => e.side);
  const m = salaryOf(main);
  const s = salaryOf(side);
  const bTrace = new Trace();
  const buyIn = francTotal(bTrace, [
    ...[...main, ...side].map((e) => e.pensionBuyIn),
    p.pensionBuyIn,
  ]);
  // Member of a pension fund: as the other cantons' federal columns read it, the answer, else box
  // 10.1 on a certificate (the cantonal tax also counts a buy-in taken from the salary, box 10.2).
  const hasFund = p.hasPensionFund ?? m.fund + s.fund > 0;

  // Pillar 3a and its catch-up: the federal limits (OPP 3 art. 7), as in the cantonal tax.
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

  // Professional costs of the main job (LIFD art. 26): travel and meals on their own lines, the flat
  // 3 % or the actual other costs on another.
  if (main.length && m.gross > 0) {
    const net = m.gross - m.social - m.fund;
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
    const meals = mealsCosts(F.meals, {
      days: home ? 0 : (p.mealDays ?? 0),
      canteen: main.some((e) => e.canteen === true),
      ...(p.mealFacts ? { facts: p.mealFacts } : {}),
    });
    apply(notes, meals, p.id);
    if (meals.deduction) items.push(deductionItem(meals.deduction, p.id));
    const prof = professionalCosts(F, net, other, [...m.traces], costTrace);
    apply(notes, prof, p.id);
    if (prof.deduction) items.push(deductionItem(prof.deduction, p.id));
  }

  // A side job: the federal flat, a share of its net salary between a minimum and a maximum, never
  // more than that salary.
  if (side.length && s.gross > 0) {
    const flat = ifdSideJobFlat(taxYear);
    if (!flat) throw new Error(`No federal flat deduction of a side job for ${taxYear}.`);
    const tr = new Trace().with(...s.traces);
    const sp = tr.p(flat);
    const net = Math.max(0, s.gross - s.social - s.fund);
    const ded = Math.min(flatShare(net, sp), net);
    if (ded > 0) {
      items.push({
        code: 'nebenerwerb-kosten',
        person: p.id,
        ...tr.line(
          -ded,
          RUBRICS['nebenerwerb-kosten'].label,
          t(
            `20 % of the side job's salary after social and pension fund contributions (${chf(net)}), at least ${chf(sp.min)}, at most ${chf(sp.max)}, never more than that salary: ${chf(ded)}.`,
            `20${NB}% du salaire de l’activité accessoire après cotisations AVS et 2e pilier (${chf(net)}), au moins ${chf(sp.min)}, au plus ${chf(sp.max)}, jamais plus que ce salaire${NB}: ${chf(ded)}.`,
            `20 % des Lohns aus dem Nebenerwerb nach Sozial- und Pensionskassenbeiträgen (${chf(net)}), mindestens ${chf(sp.min)}, höchstens ${chf(sp.max)}, nie mehr als dieser Lohn: ${chf(ded)}.`,
            `20 % del salario dell’attività accessoria dopo i contributi sociali e alla cassa pensione (${chf(net)}), almeno ${chf(sp.min)}, al massimo ${chf(sp.max)}, mai più di questo salario: ${chf(ded)}.`,
          ),
        ),
      });
    }
  }

  // Professional training (LIFD art. 33 al. 1 let. j), per person as in the cantonal tax.
  const trTrace = new Trace();
  const paidTraining = francTotal(trTrace, [p.trainingCosts]);
  if (paidTraining > 0) {
    const federal = trainingCosts(F, paidTraining, trTrace);
    apply(notes, federal, p.id);
    if (federal.deduction) items.push(deductionItem(federal.deduction, p.id));
  }

  const lines = items.slice(start);
  const own = (codes: readonly string[]) =>
    lines.filter((i) => codes.includes(i.code)).reduce((sum, i) => sum + i.amount, 0);
  const earnedIncome = earnings.reduce((sum, i) => sum + i.amount, 0) + (business?.earned ?? 0);
  // Earned income after its professional costs, 3a and buy-ins (LIFD art. 33 al. 2; the federal
  // instructions count the daily allowances as earned, Form. 2a p. 8, chiffre 16): the net salary is
  // already net of the buy-ins taken from it (box 10.2); those paid directly come off here.
  const direct = francTotal(new Trace(), [p.pensionBuyIn]);
  const earned =
    earnedIncome +
    own(['fahrkosten', 'verpflegung', 'berufskosten', 'nebenerwerb-kosten', 'saeule3a']) -
    direct;
  return {
    id: p.id,
    earned,
    earns: earnedIncome > 0,
    works: earnedIncome > 0 || business !== undefined,
    contributes: hasFund || m.fund + s.fund > 0 || buyIn > 0 || p3a.paid > 0,
    lines: [...earnings, ...(business ? [business.line] : []), ...lines],
  };
}

const sum = (items: readonly Item[]) => items.reduce((s, i) => s + i.amount, 0);
const francs = (centimes: number) => Math.floor(centimes / 100) * 100;

/**
 * The federal totals, in the order of the federal instructions (Form. 2a p. 9): the income, the
 * deductions, the net income (chiffre 20), the medical costs and donations (21), the social
 * deductions (23) and the taxable income.
 */
export function federalTotals(items: readonly Item[]) {
  const income = items.filter((i) => INCOME.has(i.code));
  const deductions = items.filter((i) => DEDUCTIONS.has(i.code) && !AFTER_NET.has(i.code));
  const extra = items.filter((i) => AFTER_NET.has(i.code));
  const social = items.filter((i) => FEDERAL_SOCIAL.has(i.code));
  const gross = sum(income);
  const ded = sum(deductions);
  const base = gross + ded;
  const net = base + sum(extra);
  const taxable = Math.max(0, francs(net + sum(social)));
  const grossIncome = new Trace()
    .src(INSTRUCTIONS)
    .from(...income)
    .line(
      gross,
      {
        ...t(
          'Total income, federal tax (Total der Einkünfte)',
          'Total des revenus, impôt fédéral (Total der Einkünfte)',
          'Total der Einkünfte, direkte Bundessteuer',
          'Totale dei redditi, imposta federale (Total der Einkünfte)',
        ),
        de: 'Total der Einkünfte, direkte Bundessteuer',
      },
      t(
        `The ${income.length} income lines added up, the same as for the cantonal tax: ${chf(gross)}.`,
        `Les ${income.length} lignes de revenu additionnées, comme pour l’impôt cantonal${NB}: ${chf(gross)}.`,
        `Die ${income.length} Einkommenszeilen zusammengezählt, dieselben wie für die Kantonssteuer: ${chf(gross)}.`,
        `Le ${income.length} righe di reddito sommate, le stesse dell’imposta cantonale: ${chf(gross)}.`,
      ),
    );
  const totalDeductions = new Trace()
    .src(INSTRUCTIONS)
    .from(...deductions)
    .line(
      ded,
      {
        ...t(
          'Total deductions, federal tax (Abzüge)',
          'Total des déductions, impôt fédéral (Abzüge)',
          'Total der Abzüge, direkte Bundessteuer',
          'Totale delle deduzioni, imposta federale (Abzüge)',
        ),
        de: 'Total der Abzüge, direkte Bundessteuer',
      },
      t(
        `The ${deductions.length} federal deductions before the medical costs and donations added up: ${chf(-ded)}.`,
        `Les ${deductions.length} déductions fédérales avant les frais médicaux et les dons additionnées${NB}: ${chf(-ded)}.`,
        `Die ${deductions.length} Abzüge des Bundes vor Krankheitskosten und Spenden zusammengezählt: ${chf(-ded)}.`,
        `Le ${deductions.length} deduzioni federali prima delle spese per malattia e delle donazioni sommate: ${chf(-ded)}.`,
      ),
    );
  const baseIncome = new Trace()
    .src(INSTRUCTIONS)
    .from(grossIncome, totalDeductions)
    .line(
      base,
      {
        ...t(
          'Net income, federal tax (Nettoeinkommen)',
          'Revenu net, impôt fédéral (Nettoeinkommen)',
          'Nettoeinkommen, direkte Bundessteuer',
          'Reddito netto, imposta federale (Nettoeinkommen)',
        ),
        de: 'Nettoeinkommen, direkte Bundessteuer',
      },
      t(
        `Total income less the deductions: ${chf(base)}. The medical costs and donations are measured on it.`,
        `Total des revenus moins les déductions${NB}: ${chf(base)}. Les frais médicaux et les dons se mesurent sur lui.`,
        `Total der Einkünfte minus die Abzüge: ${chf(base)}. Daran werden Krankheitskosten und Spenden gemessen.`,
        `Totale dei redditi meno le deduzioni: ${chf(base)}. Su questo si misurano le spese per malattia e le donazioni.`,
      ),
    );
  const netIncome = new Trace()
    .src(INSTRUCTIONS)
    .from(baseIncome, ...extra)
    .line(
      net,
      {
        ...t(
          'Income after medical costs and donations, federal tax (Reineinkommen)',
          'Revenu après frais médicaux et dons, impôt fédéral (Reineinkommen)',
          'Reineinkommen nach Krankheitskosten und Spenden, direkte Bundessteuer',
          'Reddito dopo spese per malattia e donazioni, imposta federale (Reineinkommen)',
        ),
        de: 'Reineinkommen, direkte Bundessteuer',
      },
      t(
        `The net income less the medical costs and donations${extra.length ? '' : ' (none)'}: ${chf(net)}.`,
        `Le revenu net moins les frais médicaux et les dons${extra.length ? '' : ' (aucun)'}${NB}: ${chf(net)}.`,
        `Das Nettoeinkommen minus Krankheitskosten und Spenden${extra.length ? '' : ' (keine)'}: ${chf(net)}.`,
        `Il reddito netto meno le spese per malattia e le donazioni${extra.length ? '' : ' (nessuna)'}: ${chf(net)}.`,
      ),
    );
  const taxableIncome = new Trace()
    .src('ch-2026-ifd-instructions-personnes-physiques p. 9 (chiffre 23, 24)')
    .from(netIncome, ...social)
    .line(
      taxable,
      {
        ...t(
          'Taxable income, federal tax (steuerbares Einkommen)',
          'Revenu imposable, impôt fédéral (steuerbares Einkommen)',
          'Steuerbares Einkommen, direkte Bundessteuer',
          'Reddito imponibile, imposta federale (steuerbares Einkommen)',
        ),
        de: 'Steuerbares Einkommen, direkte Bundessteuer',
      },
      t(
        `Less the child and married couple deductions${social.length ? '' : ' (none)'}, in whole francs, never below zero: ${chf(taxable)}.`,
        `Moins les déductions pour enfants et pour couple marié${social.length ? '' : ' (aucune)'}, en francs entiers, jamais négatif${NB}: ${chf(taxable)}.`,
        `Minus Kinderabzug und Verheiratetenabzug${social.length ? '' : ' (keine)'}, in ganzen Franken, nie unter null: ${chf(taxable)}.`,
        `Meno le deduzioni per i figli e per coniugi${social.length ? '' : ' (nessuna)'}, in franchi interi, mai sotto zero: ${chf(taxable)}.`,
      ),
    );
  return { grossIncome, totalDeductions, baseIncome, netIncome, taxableIncome };
}

/** The base of the medical costs and donations shares: the net income of chiffre 20. */
const NET_INCOME = t(
  'the net income before medical costs and donations',
  'du revenu net avant frais médicaux et dons',
  'des Nettoeinkommens vor Krankheitskosten und Spenden',
  'del reddito netto prima delle spese per malattia e delle donazioni',
);

/**
 * The federal tax of a Solothurn household, or null with why it is not computed. `persons` are the
 * people, sorted, each with their earned income lines .
 */
export function federalReturn(
  f: FederalInput,
  persons: readonly {
    input: PersonInput;
    earnings: readonly Item[];
    business?: BusinessFigures | undefined;
  }[],
): { ifd: SoIfdResult | null; notes: FederalNotes } {
  const notes = none();
  const { input, couple } = f;
  const y = input.taxYear;
  const F = ifdParamsOf(y, f.run);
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
    federalPerson(F, y, p.input, p.earnings, p.business, items, notes),
  );
  if (notes.unsupported.length) return { ifd: null, notes };
  const hh = input.household ?? {};

  // Insurance premiums and savings interest (LIFD art. 33 al. 1 let. g, al. 1bis): what was paid,
  // up to the federal maximum.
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

  // Buy-ins paid directly, alimony and child support paid and the costs of managing securities: in
  // full, as in the cantonal tax; a business's losses of earlier years, those left for the federal tax.
  items.push(...f.inFull);

  // Private debt interest (LIFD art. 33 al. 1 let. a).
  const diTrace = new Trace();
  const interest = francTotal(diTrace, [hh.debtInterest]);
  if (interest > 0) {
    const federal = debtInterest(F, interest, f.wealthIncome, diTrace);
    apply(notes, federal, 'household');
    if (federal.deduction) items.push(deductionItem(federal.deduction, 'household'));
  }

  // Childcare (LIFD art. 33 al. 3): children under 14 living with you; spouses must both work. The
  // costs of a child of 14 or more don’t count (ch-2026-ifd-instructions-personnes-physiques p. 8:
  // "chaque enfant (jusqu’à 14 ans)"), as in the cantonal tax.
  const ccTrace = new Trace();
  const counted = f.children.filter((c) => c.under14 !== false && (c.childcare?.value ?? 0) > 0);
  const care = francTotal(
    ccTrace,
    counted.map((c) => c.childcare),
  );
  if (f.children.some((c) => c.under14 === false && (c.childcare?.value ?? 0) > 0)) {
    add(notes.notCounted, IFD_NOTE.childcareAge);
  }
  if (care > 0) {
    const eligible = couple ? figures.length === 2 && figures.every((x) => x.works) : true;
    if (eligible) {
      const federal = childcareCosts(
        F,
        care,
        counted.length,
        ccTrace,
        counted.map((c) => ({ amount: c.childcare!.value })),
      );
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

  // Political parties (LIFD art. 33 al. 1 let. i).
  const pTrace = new Trace();
  const party = francTotal(pTrace, [hh.politicalParty]);
  if (party > 0) {
    const federal = politicalParty(F, party, pTrace);
    apply(notes, federal, 'household');
    if (federal.deduction) items.push(deductionItem(federal.deduction, 'household'));
  }

  // Both spouses earn (LIFD art. 33 al. 2): the spouse who earns less.
  const [a, b] = figures;
  if (couple && a && b && a.earns && b.earns) {
    const low = a.earned <= b.earned ? a : b;
    if (low.earned > 0) {
      const federal = twoEarner(F, low.earned, low.lines);
      if (federal.deduction) items.push(deductionItem(federal.deduction, 'household'));
    }
  }

  // Medical costs and donations, both on the net income before them (Form. 2a, chiffre 20 and 21).
  const base = federalTotals(items).baseIncome;
  const mTrace = new Trace();
  const medical = francTotal(mTrace, [hh.medicalCosts]);
  if (medical > 0) {
    const r = medicalCosts(
      F.medicalThresholdBp,
      medical,
      { line: base, name: NET_INCOME },
      mTrace,
      'federal tax',
    );
    apply(notes, r, 'household');
    if (r.deduction) {
      r.deduction.trace.src(INSTRUCTIONS);
      items.push(deductionItem(r.deduction, 'household'));
    }
  }
  const gTrace = new Trace();
  const gifts = francTotal(gTrace, [hh.donations]);
  if (gifts > 0) {
    const r = donations(F, gifts, { line: base, name: NET_INCOME }, gTrace);
    apply(notes, r, 'household');
    if (r.deduction) {
      r.deduction.trace.src(INSTRUCTIONS);
      items.push(deductionItem(r.deduction, 'household'));
    }
  }

  // Social deductions (chiffre 23): the married couple deduction and the children.
  if (couple) {
    const federal = marriedCouple(F);
    if (federal.deduction) items.push(deductionItem(federal.deduction, 'household'));
  }
  if (f.children.length) {
    const federal = childDeduction(F, full, shared, f.childSources);
    if (federal.deduction) items.push(deductionItem(federal.deduction, 'household'));
  }

  // In the return's order (the sort is stable: person 1 before person 2 on a shared code).
  items.sort((x, z) => ORDER.indexOf(x.code) - ORDER.indexOf(z.code));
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
