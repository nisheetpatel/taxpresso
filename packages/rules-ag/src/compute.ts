// The one entry point: computeReturn(input) gives the lines of the Aargau return by code and
// person, the totals and the cantonal, communal and (when asked for) church tax, and the federal tax
// (./ifd.ts), each line explained with its sources. First stage here (household figures to the
// lines of the return, every cap, floor, threshold and step of the Aargau documents, with the limits
// each applied for the final check), second stage in ./assess.ts (lines to taxes). The same two
// stages, with the same names, as packages/rules-be/src/compute.ts.
import {
  answered,
  chf,
  pillar3a as federalPillar3a,
  roundFranc,
  Trace,
  homeLimits,
  ownHome,
  type Amount,
  type HomeFigures,
  type LimitApplied,
  type PartYearRun,
  yearShare,
  wealthDay,
  text as t,
  addParts,
  type BusinessFigures,
  businessLines,
  businessOf,
  federalLines,
  joinItems,
} from '@taxpresso/rules-ch';
import {
  AgInputError,
  AgUnsupported,
  assess,
  communeOf,
  communeRef,
  incomeTotals,
} from './assess.js';
import type { Confession } from './communes.js';
import { ESTIMATE_TEXT, NOTE } from './explain.js';
import { federalReturn, type FederalChild } from './ifd.js';
import { AG_BUSINESS, AG_BUSINESS_WEALTH } from './business.js';
import { AG_HOME, AG_INTEREST_ABOVE } from './home.js';
import { lowIncomeSteps, sharedChildren, tariffRule } from './law.js';
import { agParamsFor, type AgYearParams } from './params.js';
import { INCOME, RUBRIC_ORDER, RUBRICS, UPKEEP_CODE, type RubricCode } from './rubrics.js';
import {
  donationDeduction,
  drivingCost,
  flatShare,
  lowIncomeDeduction,
  mealsDeduction,
  medicalDeduction,
  twoEarnerDeduction,
} from './rules.js';
import type {
  AgEngineInput,
  AgTaxResult,
  ChildBand,
  ChildInput,
  EmploymentInput,
  Item,
  ItemPerson,
  Line,
  PersonInput,
  Text,
} from './types.js';
import { agPeriodParams, AG_PART_YEAR } from './part-year.js';

const NB = ' ';

class Notes {
  readonly assumptions: Text[] = [];
  readonly notCounted: Text[] = [];
  readonly unsupported: Text[] = [];
  /** A tax left out (the church's): the total is at least what is shown. */
  readonly floor: Text[] = [];
  readonly unverified: Text[] = [];
  readonly limits: LimitApplied[] = [];
  add(list: Text[], text: Text) {
    if (!list.some((x) => x.en === text.en)) list.push(text);
  }
  /**
   * A limit a cantonal rule applied (SPEC.md 10.0), on `code` for `person`, cited by the constant
   * that sets it: `given` before the rule, `counted` after it. `rule` names it as the federal
   * concepts are (packages/rules-ch, ifd/items.ts).
   */
  limit(
    rule: string,
    p: { source: string },
    code: string,
    person: LimitApplied['person'],
    kind: LimitApplied['kind'],
    given: number,
    limit: number,
    counted: number,
  ) {
    this.limits.push({
      code,
      person,
      tax: 'icc',
      kind,
      given,
      limit,
      counted,
      source: p.source,
      rule,
    });
  }
}

/** An item for this line and person; its label and the guide's page come from the catalogue. */
function item(code: RubricCode, person: ItemPerson, tr: Trace, amount: number, how: Text): Item {
  const r = RUBRICS[code];
  tr.src(r.source);
  return { code, person, ...tr.line(amount, r.label, how) };
}

/** Sum of amounts read into a trace, to the franc (the form takes whole francs, guide p. 9). */
function total(tr: Trace, amounts: readonly (Amount | undefined)[]): number {
  return roundFranc(amounts.reduce((s, a) => s + tr.a(a), 0));
}

const given = (value: number) =>
  t(
    `As given: ${chf(value)}.`,
    `Tel que donné${NB}: ${chf(value)}.`,
    `Wie angegeben: ${chf(value)}.`,
    `Come indicato: ${chf(value)}.`,
  );
const dot = (x: Text) => t(`${x.en}.`, `${x.fr}.`, `${x.de}.`, `${x.it}.`);

interface Salary {
  /** Box 11, the net salary: box 8 less boxes 9 and 10, to the franc (guide 1.1: der Nettolohn). */
  net: number;
  gross: number;
  social: number;
  /** Box 10.2: buy-ins taken from the salary. */
  buyIn: number;
  tr: Trace;
}

function salary(employments: readonly EmploymentInput[]): Salary {
  const tr = new Trace();
  let gross = 0;
  let social = 0;
  let fund = 0;
  let buyIn = 0;
  for (const e of employments) {
    gross += tr.a(e.gross);
    social += tr.a(e.socialContributions);
    fund += tr.a(e.pensionFund);
    buyIn += tr.a(e.pensionBuyIn);
  }
  return {
    net: roundFranc(Math.max(0, gross - social - fund - buyIn)),
    gross,
    social,
    buyIn: roundFranc(buyIn),
    tr,
  };
}

/** Travel to work before the cap, and how it was found (no final full stop). */
function travel(
  A: AgYearParams['amounts'],
  p: PersonInput,
  main: readonly EmploymentInput[],
  tr: Trace,
  notes: Notes,
): { cost: number; how: Text } {
  const mode = p.commuteMode;
  if (mode) tr.with(answered(mode.facts, mode.status));
  if (main.length && main.every((e) => e.freeTransport)) {
    notes.add(notes.assumptions, NOTE.freeTransport);
    return {
      cost: 0,
      how: t(
        'travel: transport provided',
        `déplacement${NB}: transport fourni`,
        'Arbeitsweg: Transport wird gestellt',
        'tragitto: trasporto fornito',
      ),
    };
  }
  if (mode?.by === 'home' || mode?.by === 'walk') {
    return {
      cost: 0,
      how: t('travel: none', `déplacement${NB}: aucun`, 'Arbeitsweg: keiner', 'tragitto: nessuno'),
    };
  }
  if (p.commuteCost) {
    const cost = total(tr, [p.commuteCost]);
    return {
      cost,
      how: t(
        `travel ${chf(cost)} (public transport)`,
        `déplacement ${chf(cost)} (transports publics)`,
        `Arbeitsweg ${chf(cost)} (öffentlicher Verkehr)`,
        `tragitto ${chf(cost)} (mezzi pubblici)`,
      ),
    };
  }
  if (mode?.by === 'bike') {
    const cost = tr.p(A.commuteBike);
    return {
      cost,
      how: t(
        `travel ${chf(cost)} (bike, flat)`,
        `déplacement ${chf(cost)} (vélo, forfait)`,
        `Arbeitsweg ${chf(cost)} (Velo, Pauschale)`,
        `tragitto ${chf(cost)} (bicicletta, forfait)`,
      ),
    };
  }
  if ((mode?.by === 'car' || mode?.by === 'motorbike') && mode.transitUsable === false) {
    if (mode.kmOneWay && mode.days) {
      notes.add(notes.assumptions, NOTE.driving);
      const k = tr.p(A.commuteKm);
      const rate = mode.by === 'car' ? k.car : k.motorbike;
      const { km, cost } = drivingCost(
        mode.kmOneWay,
        mode.days,
        rate,
        mode.by === 'car' ? { carKm: k.carKm, carLess: k.carLess } : undefined,
      );
      const beyond = mode.by === 'car' && km > k.carKm;
      const cents = (c: number) => `CHF 0.${String(c).padStart(2, '0')}`;
      return {
        cost,
        how: t(
          `travel ${chf(cost)} (${mode.kmOneWay} km x 2 x ${mode.days} days = ${km} km${beyond ? `, the first ${k.carKm} at ${cents(rate)}, the rest at ${cents(rate - k.carLess)}` : ` x ${cents(rate)}`})`,
          `déplacement ${chf(cost)} (${mode.kmOneWay} km x 2 x ${mode.days} jours = ${km} km${beyond ? `, les ${k.carKm} premiers à ${cents(rate)}, le reste à ${cents(rate - k.carLess)}` : ` x ${cents(rate)}`})`,
          `Arbeitsweg ${chf(cost)} (${mode.kmOneWay} km x 2 x ${mode.days} Tage = ${km} km${beyond ? `, die ersten ${k.carKm} zu ${cents(rate)}, der Rest zu ${cents(rate - k.carLess)}` : ` x ${cents(rate)}`})`,
          `tragitto ${chf(cost)} (${mode.kmOneWay} km x 2 x ${mode.days} giorni = ${km} km${beyond ? `, i primi ${k.carKm} a ${cents(rate)}, il resto a ${cents(rate - k.carLess)}` : ` x ${cents(rate)}`})`,
        ),
      };
    }
    notes.add(notes.notCounted, NOTE.drivingDetails);
    return {
      cost: 0,
      how: t(
        'travel: not counted',
        `déplacement${NB}: non compté`,
        'Arbeitsweg: nicht gezählt',
        'tragitto: non conteggiato',
      ),
    };
  }
  if (mode) {
    notes.add(notes.notCounted, NOTE.transitPrice);
    return {
      cost: 0,
      how: t(
        'travel: not counted',
        `déplacement${NB}: non compté`,
        'Arbeitsweg: nicht gezählt',
        'tragitto: non conteggiato',
      ),
    };
  }
  return {
    cost: 0,
    how: t(
      'travel: nothing given',
      `déplacement${NB}: rien d’indiqué`,
      'Arbeitsweg: nichts angegeben',
      'tragitto: nessuna indicazione',
    ),
  };
}

interface PersonFigures {
  id: 'p1' | 'p2';
  /**
   * Net salaries, main and side, and the business's result before the losses of earlier years: the
   * Erwerbseinkommen.
   */
  earned: number;
  /** The business's losses of earlier years, for the canton. */
  earlierLosses: number;
  /** Earns, or runs a business, also in a year of loss (childcare). */
  works: boolean;
  business?: BusinessFigures;
  /** Professional costs, main job and side job. */
  professional: number;
  pillar3a: number;
  /** Box 10.2 buy-ins (already out of the net salary) and buy-ins paid directly. */
  buyInSalary: number;
  buyInDirect: number;
}

function personItems(P: AgYearParams, p: PersonInput, items: Item[], notes: Notes): PersonFigures {
  const A = P.amounts;
  const main = (p.employments ?? []).filter((e) => !e.side);
  const side = (p.employments ?? []).filter((e) => e.side);
  if (side.length && !main.length) {
    throw new AgInputError(`${p.id}: a side job without a main job is a main job.`);
  }
  const mainSalary = salary(main);
  const sideSalary = salary(side);
  // Self-employment (2.1; ./business.ts).
  const business = businessOf(AG_BUSINESS, p, P.taxYear);
  const salaryHow = (net: number) =>
    t(
      `Gross salary less social and pension fund contributions and buy-ins (salary certificate boxes 8 - 9 - 10 = box 11): ${chf(net)}.`,
      `Salaire brut moins cotisations sociales, cotisations et rachats de prévoyance (certificat de salaire, cases 8 - 9 - 10 = case 11)${NB}: ${chf(net)}.`,
      `Bruttolohn minus Sozialbeiträge, Pensionskassenbeiträge und Einkäufe (Lohnausweis Ziffern 8 - 9 - 10 = Ziffer 11): ${chf(net)}.`,
      `Salario lordo meno contributi sociali, contributi alla cassa pensione e riscatti (certificato di salario, cifre 8 - 9 - 10 = cifra 11): ${chf(net)}.`,
    );
  if (main.length) {
    items.push(item('1.1', p.id, mainSalary.tr, mainSalary.net, salaryHow(mainSalary.net)));
    notes.add(notes.notCounted, NOTE.unionDues);
  }
  if (side.length) {
    items.push(item('1.2', p.id, sideSalary.tr, sideSalary.net, salaryHow(sideSalary.net)));
  }

  // Professional costs of the main job (10.1, 10.2, 10.3).
  let professional = 0;
  if (main.length) {
    const trTravel = new Trace().with(mainSalary.tr);
    const tv = travel(A, p, main, trTravel, notes);
    const cap = trTravel.p(A.commuteMax);
    const travelCost = Math.min(tv.cost, cap);
    if (tv.cost > 0) {
      notes.limit('commute', A.commuteMax, '10.1', p.id, 'cap', tv.cost, cap, travelCost);
    }
    const travelHow =
      tv.cost > cap
        ? t(
            `${tv.how.en}, at most ${chf(cap)}`,
            `${tv.how.fr}, au plus ${chf(cap)}`,
            `${tv.how.de}, höchstens ${chf(cap)}`,
            `${tv.how.it}, al massimo ${chf(cap)}`,
          )
        : tv.how;

    const trMeals = new Trace();
    let meals = 0;
    let mealsHow: Text | undefined;
    if (p.commuteMode?.by === 'home') {
      notes.add(notes.assumptions, NOTE.workFromHome);
    } else if ((p.mealDays ?? 0) > 0) {
      trMeals.with(answered(p.mealFacts));
      const canteen = main.some((e) => e.canteen);
      const m = trMeals.p(A.meals);
      meals = mealsDeduction(p.mealDays ?? 0, canteen, m);
      const [perDay, perYear] = canteen ? [m.halfPerDay, m.halfPerYear] : [m.perDay, m.perYear];
      const days = p.mealDays ?? 0;
      notes.limit('meals', A.meals, '10.2', p.id, 'cap', days * perDay, perYear, meals);
      mealsHow = t(
        `${p.mealDays} days x ${chf(perDay)}${canteen ? ' (half: canteen or meal vouchers, box G)' : ''}, at most ${chf(perYear)} a year: ${chf(meals)}`,
        `${p.mealDays} jours x ${chf(perDay)}${canteen ? ` (moitié${NB}: cantine ou bons de repas, case G)` : ''}, au plus ${chf(perYear)} par an${NB}: ${chf(meals)}`,
        `${p.mealDays} Tage x ${chf(perDay)}${canteen ? ' (die Hälfte: Kantine oder Lunch-Checks, Feld G)' : ''}, höchstens ${chf(perYear)} pro Jahr: ${chf(meals)}`,
        `${p.mealDays} giorni x ${chf(perDay)}${canteen ? ' (la metà: mensa o buoni pasto, casella G)' : ''}, al massimo ${chf(perYear)} all’anno: ${chf(meals)}`,
      );
    }

    const trOther = new Trace().with(mainSalary.tr);
    const flatP = trOther.p(A.professionalFlat);
    const flat = flatShare(mainSalary.net, flatP);
    let other = flat;
    let otherHow = t(
      `3 % of the net salary ${chf(mainSalary.net)}, at least ${chf(flatP.min)}, at most ${chf(flatP.max)}: ${chf(flat)}`,
      `3${NB}% du salaire net ${chf(mainSalary.net)}, au moins ${chf(flatP.min)}, au plus ${chf(flatP.max)}${NB}: ${chf(flat)}`,
      `3 % des Nettolohns ${chf(mainSalary.net)}, mindestens ${chf(flatP.min)}, höchstens ${chf(flatP.max)}: ${chf(flat)}`,
      `3 % del salario netto ${chf(mainSalary.net)}, almeno ${chf(flatP.min)}, al massimo ${chf(flatP.max)}: ${chf(flat)}`,
    );
    if (p.otherProfessionalCosts) {
      const actual = total(trOther, [p.otherProfessionalCosts]);
      // As the federal rule names it (packages/rules-ch, professionalCosts).
      const used = Math.max(actual, flat);
      notes.limit(
        'professional.flat',
        A.professionalFlat,
        '10.3',
        p.id,
        'choice',
        actual,
        flat,
        used,
      );
      if (actual > flat) {
        other = actual;
        otherHow = t(
          `Actual costs: ${chf(actual)}`,
          `Frais effectifs${NB}: ${chf(actual)}`,
          `Effektive Kosten: ${chf(actual)}`,
          `Spese effettive: ${chf(actual)}`,
        );
        notes.add(notes.assumptions, NOTE.actualCosts);
      }
    }
    if (travelCost + meals + other > mainSalary.net) {
      notes.add(notes.unsupported, NOTE.costsAboveSalary);
    }
    if (travelCost > 0) items.push(item('10.1', p.id, trTravel, -travelCost, dot(travelHow)));
    if (meals > 0 && mealsHow) items.push(item('10.2', p.id, trMeals, -meals, dot(mealsHow)));
    if (other > 0) items.push(item('10.3', p.id, trOther, -other, dot(otherHow)));
    professional += travelCost + meals + other;
  }

  // A side job (10.6): 20 % of its income, between the minimum and the maximum, at most its income.
  if (side.length) {
    const tr = new Trace().with(sideSalary.tr);
    const sp = tr.p(A.sideJobFlat);
    const flat = Math.min(flatShare(sideSalary.net, sp), sideSalary.net);
    if (flat > 0) {
      items.push(
        item(
          '10.6',
          p.id,
          tr,
          -flat,
          t(
            `20 % of the side job's income ${chf(sideSalary.net)}, at least ${chf(sp.min)}, at most ${chf(sp.max)}, never more than that income: ${chf(flat)}.`,
            `20${NB}% du revenu de l’activité accessoire ${chf(sideSalary.net)}, au moins ${chf(sp.min)}, au plus ${chf(sp.max)}, jamais plus que ce revenu${NB}: ${chf(flat)}.`,
            `20 % des Einkommens aus dem Nebenerwerb ${chf(sideSalary.net)}, mindestens ${chf(sp.min)}, höchstens ${chf(sp.max)}, nie mehr als dieses Einkommen: ${chf(flat)}.`,
            `20 % del reddito dell’attività accessoria ${chf(sideSalary.net)}, almeno ${chf(sp.min)}, al massimo ${chf(sp.max)}, mai più di questo reddito: ${chf(flat)}.`,
          ),
        ),
      );
      professional += flat;
    }
  }

  // Pensions and other income of the person (3, 5.1).
  const own = (code: RubricCode, amount: Amount | undefined, note?: Text) => {
    if (!amount) return 0;
    const tr = new Trace();
    const value = total(tr, [amount]);
    if (value <= 0) return 0;
    if (note) notes.add(notes.assumptions, note);
    items.push(item(code, p.id, tr, value, given(value)));
    return value;
  };
  own('3-ahv', p.pensionAvs);
  own('3-bv', p.pensionOccupational, NOTE.pensions);
  own('3-andere', p.pensionOther, NOTE.pensions);
  own('3-alv', p.unemploymentBenefits);
  own('3-taggelder', p.replacementIncome);
  own('5.1', p.alimonyReceived);

  const earned = mainSalary.net + sideSalary.net + (business?.earned ?? 0);

  // Pillar 3a (13.2): the federal limits, which StG § 40 Abs. 1 lit. e takes over, and at most the
  // earned income after professional costs (guide p. 26).
  const hasPensionFund =
    p.hasPensionFund ??
    main.some((e) => (e.pensionFund?.value ?? 0) > 0 || (e.pensionBuyIn?.value ?? 0) > 0);
  let pillar3a = 0;
  if (p.pillar3aCatchUp && P.taxYear === 2025) notes.add(notes.unsupported, NOTE.catchUp2025);
  const r3a = federalPillar3a(
    { pillar3a: A.pillar3a },
    {
      ...(p.pillar3a ? { paid: p.pillar3a } : {}),
      ...(p.pillar3aCatchUp && P.taxYear !== 2025 ? { catchUp: p.pillar3aCatchUp } : {}),
      hasFund: hasPensionFund,
      gross: mainSalary.gross + sideSalary.gross,
      social: mainSalary.social + sideSalary.social,
      self: 0,
      earnedFrom: [mainSalary.tr, sideSalary.tr],
      ...(business ? { business: business.for3a('icc') } : {}),
    },
  );
  for (const n of r3a.notCounted) notes.add(notes.notCounted, n);
  for (const l of r3a.limits) {
    notes.limits.push({
      code: '13.2',
      person: p.id,
      tax: 'icc',
      kind: l.kind,
      given: l.given,
      limit: l.limit,
      counted: l.counted,
      source: l.param.source,
      ...(l.param.estimate ? { estimate: true } : {}),
      rule: 'pillar3a',
    });
  }
  if (r3a.limits.some((l) => l.given > l.counted)) notes.add(notes.notCounted, NOTE.pillar3aAbove);
  if (r3a.deduction && r3a.deduction.amount < 0) {
    // Salaries and a business together: none when they make a loss (guide p. 26).
    const left = Math.max(0, earned - professional);
    let amount = r3a.deduction.amount;
    let how = r3a.deduction.how;
    if (-amount > left) {
      amount = -left;
      notes.add(notes.notCounted, NOTE.pillar3aEarned);
      r3a.deduction.trace.src('ag-2025-guide-wegleitung p. 26 (13.2)');
      how = t(
        `${how.en} At most the earned income after professional costs: ${chf(left)}.`,
        `${how.fr} Au plus le revenu d’activité après frais professionnels${NB}: ${chf(left)}.`,
        `${how.de} Höchstens das Erwerbseinkommen nach Berufskosten: ${chf(left)}.`,
        `${how.it} Al massimo il reddito da attività lucrativa dopo le spese professionali: ${chf(left)}.`,
      );
    }
    if (amount < 0) {
      pillar3a = -amount;
      items.push(item('13.2', p.id, r3a.deduction.trace, amount, how));
    }
  }

  // Pension fund buy-ins paid directly (13.1) and professional training (15.5).
  let buyInDirect = 0;
  if (p.pensionBuyIn) {
    const tr = new Trace();
    buyInDirect = total(tr, [p.pensionBuyIn]);
    if (buyInDirect > 0) items.push(item('13.1', p.id, tr, -buyInDirect, given(buyInDirect)));
  }
  if (p.trainingCosts) {
    const tr = new Trace();
    const paid = total(tr, [p.trainingCosts]);
    const cap = tr.p(A.trainingMax);
    const ded = Math.min(paid, cap);
    notes.limit('training', A.trainingMax, '15.5', p.id, 'cap', paid, cap, ded);
    if (ded > 0) {
      items.push(
        item(
          '15.5',
          p.id,
          tr,
          -ded,
          t(
            `Paid ${chf(paid)}, at most ${chf(cap)} for each person: ${chf(ded)}.`,
            `Payé ${chf(paid)}, au plus ${chf(cap)} par personne${NB}: ${chf(ded)}.`,
            `Bezahlt ${chf(paid)}, höchstens ${chf(cap)} pro Person: ${chf(ded)}.`,
            `Pagato ${chf(paid)}, al massimo ${chf(cap)} per persona: ${chf(ded)}.`,
          ),
        ),
      );
    }
  }

  return {
    id: p.id,
    earned,
    earlierLosses: Math.abs(business?.parts('icc').losses?.amount ?? 0),
    works: mainSalary.net + sideSalary.net > 0 || business !== undefined,
    ...(business ? { business } : {}),
    professional,
    pillar3a,
    buyInSalary: mainSalary.buyIn + sideSalary.buyIn,
    buyInDirect,
  };
}

interface CountedChild {
  band: ChildBand;
  livesWithYou: boolean;
}

/** The household's church confession: one, both spouses in the same church; undefined otherwise. */
function householdConfession(
  input: AgEngineInput,
  couple: boolean,
  notes: Notes,
): Confession | undefined {
  const members: Confession[] = [
    input.church?.p1 ?? 'none',
    ...(couple ? [input.church?.p2 ?? 'none'] : []),
  ];
  const churches = new Set(members.filter((m) => m !== 'none'));
  if (!churches.size) return 'none';
  if (churches.size > 1 || (couple && members.includes('none'))) {
    notes.add(notes.floor, NOTE.churchMixed);
    return undefined;
  }
  if (input.children?.length) notes.add(notes.assumptions, NOTE.childrenChurch);
  return [...churches][0]!;
}

/** Under 14 for childcare: as given, else from the age band, else unknown. */
const under14Of = (ch: ChildInput): boolean | undefined =>
  ch.under14 ?? (ch.band ? ch.band === 'under14' : undefined);

/**
 * Childcare paid for the household as a whole (the invoices of a crèche, say): the limit is per
 * child (StG § 40 Abs. 1 lit. n; ag-2026-deductions-kinderbetreuungskosten p. 7, 4.6 and 4.7). It
 * is that child's when one child can have it, or when the whole amount is within each child's
 * limit; otherwise how it splits decides the deduction, and the tax is not computed without it
 * (fail closed).
 */
function withHouseholdChildcare(
  input: AgEngineInput,
  A: AgYearParams['amounts'],
  couple: boolean,
  notes: Notes,
): readonly ChildInput[] {
  const children = input.children ?? [];
  const care = input.household?.childcare;
  if (!care) return children;
  if (children.some((ch) => ch.childcare)) {
    throw new AgInputError('Childcare: give it per child or for the household, not both.');
  }
  const eligible = children
    .map((ch, i) => ({ ch, i }))
    .filter(({ ch }) => (ch.livesWithYou ?? true) && under14Of(ch) !== false);
  const paid = total(new Trace(), [care]);
  const cap = (ch: ChildInput) =>
    !couple && ch.custody === 'shared'
      ? A.childcare.value.perParentShared
      : A.childcare.value.perChild;
  const within = eligible.every(({ ch }) => paid <= cap(ch));
  if (eligible.length === 1 || (eligible.length > 1 && within)) {
    const at = eligible[0]!.i;
    return children.map((ch, i) => (i === at ? { ...ch, childcare: care } : ch));
  }
  if (eligible.length > 1) notes.add(notes.unsupported, NOTE.childcareSplit);
  else if (paid > 0) notes.add(notes.notCounted, NOTE.childcareNoChild);
  return children;
}

const BAND_TEXT: Record<ChildBand, Text> = {
  under14: t('under 14', 'moins de 14 ans', 'unter 14', 'meno di 14 anni'),
  under18: t('14 to 17', '14 à 17 ans', '14 bis 17', 'da 14 a 17 anni'),
  adult: t(
    'of age, in education',
    'majeur, en formation',
    'volljährig, in Ausbildung',
    'maggiorenne, in formazione',
  ),
};

/**
 * The return of a household: a full year's, or with `run` a part year's own period (./part-year.ts),
 * its yearly amounts reduced and its tax at the rate of the year already computed.
 */
export function computeReturn(input: AgEngineInput, run?: PartYearRun<AgTaxResult>): AgTaxResult {
  const P = run ? agPeriodParams(agParamsFor(input.taxYear), run.py) : agParamsFor(input.taxYear);
  const A = P.amounts;
  const commune = communeOf(input.taxYear, input.commune);
  const notes = new Notes();
  const couple = input.civilStatus === 'married';
  const people = [...input.people].sort((a, b) => a.id.localeCompare(b.id));
  if (!people.some((p) => p.id === 'p1')) throw new AgInputError('people must include p1');
  if (!couple && people.some((p) => p.id === 'p2')) {
    throw new AgInputError('p2 is the spouse: only for a married couple');
  }
  const hh = input.household ?? {};
  const confession = input.church ? householdConfession(input, couple, notes) : undefined;
  notes.add(notes.notCounted, NOTE.fireLevy);

  // Children: who counts them (StG § 42 Abs. 1 lit. a; guide 19.1), and the tariff (§ 43 Abs. 2).
  const children = withHouseholdChildcare(input, A, couple, notes);
  const shared = children.filter((ch) => ch.custody === 'shared');
  if (couple && shared.length) notes.add(notes.unsupported, NOTE.coupleShared);
  if (!couple && shared.length && !input.childSupport) {
    notes.add(notes.unsupported, NOTE.childSupport);
  }
  const counted: CountedChild[] = [];
  const childSources: string[] = [];
  for (const ch of children) {
    const band = ch.band ?? (ch.under14 ? 'under14' : undefined);
    const livesWithYou = ch.livesWithYou ?? true;
    let counts = couple || ch.custody === 'full';
    if (!couple && ch.custody === 'shared') {
      childSources.push(sharedChildren().source);
      if (input.childSupport === 'receives') counts = true;
      else if (input.childSupport === 'pays') notes.add(notes.assumptions, NOTE.childSupportPaid);
      else if (input.childSupport === 'none') {
        if (input.mainUpkeep === undefined) notes.add(notes.unsupported, NOTE.mainUpkeep);
        else if (input.mainUpkeep) counts = true;
        else notes.add(notes.assumptions, NOTE.notMainUpkeep);
      }
    }
    if (!counts) continue;
    if (!band) {
      notes.add(notes.unsupported, NOTE.childBand);
      continue;
    }
    counted.push({ band, livesWithYou });
  }
  let tariff: 'A' | 'B' = 'A';
  const tariffSources: string[] = [];
  if (couple) tariff = 'B';
  else if (counted.some((ch) => ch.livesWithYou)) {
    tariff = 'B';
    tariffSources.push(tariffRule(input.taxYear).source, ...childSources);
  }

  const items: Item[] = [];
  const figures = people.map((p) => personItems(P, p, items, notes));
  // Self-employment (./business.ts): its lines in both taxes.
  const own = businessLines(
    figures.map((f) => f.business),
    AG_BUSINESS,
    item,
  );
  items.push(...own.icc);

  // Accounts and securities (4, 20.1): income and value, a minor child's too.
  const incomeTr = new Trace();
  const valueTr = new Trace();
  const movableIncome = total(
    incomeTr,
    (input.movable ?? []).map((m) => m.income),
  );
  const movableValue = total(
    valueTr,
    (input.movable ?? []).map((m) => m.value),
  );
  if (movableIncome > 0) {
    items.push(
      item(
        '4',
        'household',
        incomeTr,
        movableIncome,
        t(
          `Gross income of the accounts and securities: ${chf(movableIncome)}.`,
          `Rendement brut des comptes et titres${NB}: ${chf(movableIncome)}.`,
          `Bruttoertrag der Konten und Wertschriften: ${chf(movableIncome)}.`,
          `Reddito lordo di conti e titoli: ${chf(movableIncome)}.`,
        ),
      ),
    );
  }
  const householdGiven = (
    code: RubricCode,
    amounts: readonly (Amount | undefined)[],
    sign: 1 | -1,
  ) => {
    if (!amounts.some(Boolean)) return 0;
    const tr = new Trace();
    const value = total(tr, amounts);
    if (value <= 0) return 0;
    items.push(item(code, 'household', tr, sign * value, given(value)));
    return value;
  };
  householdGiven('5.2', [hh.childSupportReceived], 1);
  householdGiven('5.5', [hh.otherIncome], 1);
  householdGiven('15.4', [hh.bankFees], -1);

  // The home its owners live in (./home.ts): 6.1 its rental value, 6.5 its upkeep, 21 its value.
  const home = input.home ? ownHome(AG_HOME, input.home, input.taxYear, input.commune) : undefined;
  const homeItems = home ? homeLinesOf(home, 'icc') : [];
  items.push(...homeItems);
  if (home) notes.limits.push(...homeLimits(home, 'icc', UPKEEP_CODE));

  // Private debt interest (11), up to the gross income from wealth (4 and 6.4: the home's rental
  // value) plus CHF 50,000 (guide p. 25).
  if (hh.debtInterest) {
    const tr = new Trace().with(incomeTr);
    const paid = total(tr, [hh.debtInterest]);
    const extra = tr.p(A.debtInterestExtra);
    tr.from(home?.icc.rental);
    const cap = movableIncome + (home?.gross.icc ?? 0) + extra;
    const ded = Math.min(paid, cap);
    if (home && paid > cap) notes.add(notes.unsupported, AG_INTEREST_ABOVE);
    notes.limit('debt_interest', A.debtInterestExtra, '11', 'household', 'cap', paid, cap, ded);
    if (ded > 0) {
      items.push(
        item(
          '11',
          'household',
          tr,
          -ded,
          t(
            `Paid ${chf(paid)}, at most the income from wealth plus ${chf(extra)} (${chf(cap)}): ${chf(ded)}.`,
            `Payé ${chf(paid)}, au plus le rendement de la fortune plus ${chf(extra)} (${chf(cap)})${NB}: ${chf(ded)}.`,
            `Bezahlt ${chf(paid)}, höchstens der Vermögensertrag plus ${chf(extra)} (${chf(cap)}): ${chf(ded)}.`,
            `Pagato ${chf(paid)}, al massimo il reddito della sostanza più ${chf(extra)} (${chf(cap)}): ${chf(ded)}.`,
          ),
        ),
      );
    }
  }
  householdGiven('12.1', [hh.alimonyPaid], -1);
  householdGiven('12.2', [hh.childSupportPaid], -1);

  // Insurance premiums and savings interest (14): the flat amount, whatever was paid.
  {
    const tr = new Trace();
    const ins = tr.p(A.insurance);
    const ded = couple ? ins.married : ins.other;
    notes.add(notes.assumptions, NOTE.insuranceFlat);
    items.push(
      item(
        '14',
        'household',
        tr,
        -ded,
        t(
          `The flat amount for ${couple ? 'a married couple' : 'other taxpayers'}, whatever was paid: ${chf(ded)}.`,
          `Le forfait ${couple ? 'des couples mariés' : 'des autres contribuables'}, quel que soit le montant payé${NB}: ${chf(ded)}.`,
          `Die Pauschale für ${couple ? 'ein Ehepaar' : 'andere Steuerpflichtige'}, egal wie viel bezahlt wurde: ${chf(ded)}.`,
          `Il forfait per ${couple ? 'una coppia sposata' : 'altri contribuenti'}, qualunque sia l’importo pagato: ${chf(ded)}.`,
        ),
      ),
    );
  }

  // Political parties (15.2): at most CHF 10,000 per return.
  if (hh.politicalParty) {
    const tr = new Trace();
    const paid = total(tr, [hh.politicalParty]);
    const max = tr.p(A.partyMax);
    const ded = Math.min(paid, max);
    notes.limit('party', A.partyMax, '15.2', 'household', 'cap', paid, max, ded);
    if (ded > 0) {
      items.push(
        item(
          '15.2',
          'household',
          tr,
          -ded,
          t(
            `Paid ${chf(paid)}, at most ${chf(max)} for the return: ${chf(ded)}.`,
            `Payé ${chf(paid)}, au plus ${chf(max)} par déclaration${NB}: ${chf(ded)}.`,
            `Bezahlt ${chf(paid)}, höchstens ${chf(max)} pro Steuererklärung: ${chf(ded)}.`,
            `Pagato ${chf(paid)}, al massimo ${chf(max)} per dichiarazione: ${chf(ded)}.`,
          ),
        ),
      );
    }
  }

  // Childcare (15.0): a child under 14 living with you; both spouses, or the parent, work.
  const withCare = children
    .map((ch, i) => ({ ...ch, n: i + 1 }))
    .filter((ch) => ch.childcare && (ch.livesWithYou ?? true));
  if (withCare.length) {
    const working = couple
      ? figures.length === 2 && figures.every((f) => f.works)
      : figures.some((f) => f.works);
    if (!working) {
      notes.add(notes.notCounted, NOTE.childcareWork);
    } else {
      const tr = new Trace();
      const cc = tr.p(A.childcare);
      let ded = 0;
      const parts: string[] = [];
      for (const ch of withCare) {
        const under14 = ch.under14 ?? (ch.band ? ch.band === 'under14' : undefined);
        if (under14 === false) {
          notes.add(notes.notCounted, NOTE.childcareOver14);
          continue;
        }
        if (under14 === undefined) notes.add(notes.assumptions, NOTE.under14);
        const halfShared = !couple && ch.custody === 'shared';
        if (halfShared) notes.add(notes.assumptions, NOTE.sharedChildcare);
        const paid = total(tr, [ch.childcare]);
        const cap = halfShared ? cc.perParentShared : cc.perChild;
        notes.limit(
          'childcare',
          A.childcare,
          '15.0',
          `child${ch.n}`,
          'cap',
          paid,
          cap,
          Math.min(paid, cap),
        );
        ded += Math.min(paid, cap);
        parts.push(chf(Math.min(paid, cap)));
      }
      if (ded > 0) {
        if (!run) notes.add(notes.assumptions, NOTE.childcareYear);
        items.push(
          item(
            '15.0',
            'household',
            tr,
            -ded,
            t(
              `Per child under 14, what was paid, at most ${chf(cc.perChild)} (${chf(cc.perParentShared)} for each parent when parents living apart share the child): ${parts.join(' + ')} = ${chf(ded)}.`,
              `Par enfant de moins de 14 ans, ce qui a été payé, au plus ${chf(cc.perChild)} (${chf(cc.perParentShared)} par parent quand des parents vivant séparés partagent l’enfant)${NB}: ${parts.join(' + ')} = ${chf(ded)}.`,
              `Pro Kind unter 14 das Bezahlte, höchstens ${chf(cc.perChild)} (${chf(cc.perParentShared)} pro Elternteil, wenn getrennt lebende Eltern sich das Kind teilen): ${parts.join(' + ')} = ${chf(ded)}.`,
              `Per ogni figlio di meno di 14 anni l’importo pagato, al massimo ${chf(cc.perChild)} (${chf(cc.perParentShared)} per genitore quando genitori che vivono separati si condividono il figlio): ${parts.join(' + ')} = ${chf(ded)}.`,
            ),
          ),
        );
      }
    }
  }

  // Both spouses earn (16): CHF 600, at most what the second earner has left.
  if (couple && figures.length === 2 && figures.every((f) => f.earned > 0)) {
    const tr = new Trace();
    const amount = tr.p(A.twoEarner);
    // What the second earner has left, `losses` off each one's income or not.
    const leftOf = (losses: boolean) => {
      const of = (f: PersonFigures) => f.earned - (losses ? f.earlierLosses : 0);
      const second = [...figures].sort((a, b) => of(a) - of(b))[0]!;
      return of(second) - second.professional - second.pillar3a - second.buyInDirect;
    };
    const left = leftOf(false);
    const ded = twoEarnerDeduction(left, amount);
    if (twoEarnerDeduction(leftOf(true), amount) !== ded) {
      notes.add(notes.unverified, NOTE.twoEarnerLosses);
    }
    if (ded > 0) {
      items.push(
        item(
          '16',
          'household',
          tr,
          -ded,
          t(
            `${chf(amount)}, at most the second earner’s income after professional costs, pillar 3a and buy-ins (${chf(left)}): ${chf(ded)}.`,
            `${chf(amount)}, au plus le revenu du deuxième revenu après frais professionnels, pilier 3a et rachats (${chf(left)})${NB}: ${chf(ded)}.`,
            `${chf(amount)}, höchstens das Einkommen der zweitverdienenden Person nach Berufskosten, Säule 3a und Einkäufen (${chf(left)}): ${chf(ded)}.`,
            `${chf(amount)}, al massimo il secondo reddito dopo spese professionali, pilastro 3a e riscatti (${chf(left)}): ${chf(ded)}.`,
          ),
        ),
      );
    }
  }

  // Medical costs (17.1, 18): above 5 % of the income less §§ 35 to 40, this deduction included.
  if (hh.medicalCosts) {
    const tr = new Trace().from(...items);
    const costs = total(tr, [hh.medicalCosts]);
    const base = items.reduce((s, i) => s + i.amount, 0);
    const bp = tr.p(A.medicalThresholdBp);
    const m = medicalDeduction(costs, base, bp);
    if (costs > 0) {
      notes.limit(
        'medical',
        A.medicalThresholdBp,
        '17.1',
        'household',
        'threshold',
        costs,
        m.addBack,
        m.deduction,
      );
      notes.add(notes.unverified, NOTE.medicalRounding);
      if (hh.donations) notes.add(notes.unverified, NOTE.medicalOrder);
      if (m.deduction === 0) notes.add(notes.notCounted, NOTE.medicalBelow);
      const trCosts = new Trace();
      total(trCosts, [hh.medicalCosts]);
      items.push(item('17.1', 'household', trCosts, -costs, given(costs)));
      items.push(
        item(
          '18',
          'household',
          tr,
          m.addBack,
          t(
            `Net income after the costs (${chf(base)} - ${chf(costs)} = ${chf(base - costs)}) x 5 : 95 = ${chf(m.selbstbehalt)}${m.addBack < m.selbstbehalt ? `, at most the costs ${chf(costs)}` : ''}: ${chf(m.addBack)} added back, so ${chf(m.deduction)} is deducted.`,
            `Revenu net après les frais (${chf(base)} - ${chf(costs)} = ${chf(base - costs)}) x 5 : 95 = ${chf(m.selbstbehalt)}${m.addBack < m.selbstbehalt ? `, au plus les frais ${chf(costs)}` : ''}${NB}: ${chf(m.addBack)} réintégrés, soit ${chf(m.deduction)} déduits.`,
            `Reineinkommen nach den Kosten (${chf(base)} - ${chf(costs)} = ${chf(base - costs)}) x 5 : 95 = ${chf(m.selbstbehalt)}${m.addBack < m.selbstbehalt ? `, höchstens die Kosten ${chf(costs)}` : ''}: ${chf(m.addBack)} werden aufgerechnet, also werden ${chf(m.deduction)} abgezogen.`,
            `Reddito netto dopo le spese (${chf(base)} - ${chf(costs)} = ${chf(base - costs)}) x 5 : 95 = ${chf(m.selbstbehalt)}${m.addBack < m.selbstbehalt ? `, al massimo le spese ${chf(costs)}` : ''}: ${chf(m.addBack)} ripresi, quindi sono dedotti ${chf(m.deduction)}.`,
          ),
        ),
      );
    }
  }

  // Donations (15.3): at least CHF 100, at most 20 % of the income less §§ 35 to 40.
  if (hh.donations) {
    const tr = new Trace().from(...items);
    const gifts = total(tr, [hh.donations]);
    const base = items.reduce((s, i) => s + i.amount, 0);
    const p = tr.p(A.donations);
    const d = donationDeduction(gifts, base, p.shareBp, p.min);
    if (gifts > 0) {
      notes.limit(
        'donations',
        A.donations,
        '15.3',
        'household',
        'minimum',
        gifts,
        p.min,
        d.deduction,
      );
      if (gifts >= p.min) {
        notes.limit(
          'donations',
          A.donations,
          '15.3',
          'household',
          'cap',
          gifts,
          d.cap,
          d.deduction,
        );
      }
    }
    if (d.deduction > 0) {
      items.push(
        item(
          '15.3',
          'household',
          tr,
          -d.deduction,
          t(
            `${chf(gifts)}, at most 20 % of the income after the other deductions ${chf(base)} (${chf(d.cap)}): ${chf(d.deduction)}.`,
            `${chf(gifts)}, au plus 20${NB}% du revenu après les autres déductions ${chf(base)} (${chf(d.cap)})${NB}: ${chf(d.deduction)}.`,
            `${chf(gifts)}, höchstens 20 % des Einkommens nach den anderen Abzügen ${chf(base)} (${chf(d.cap)}): ${chf(d.deduction)}.`,
            `${chf(gifts)}, al massimo il 20 % del reddito dopo le altre deduzioni ${chf(base)} (${chf(d.cap)}): ${chf(d.deduction)}.`,
          ),
        ),
      );
    } else if (gifts > 0 && gifts < p.min) notes.add(notes.notCounted, NOTE.donationsMin);
  }

  // Sozialabzüge (19.1): the child deduction by age band, in full for each child counted.
  if (counted.length) {
    const tr = new Trace().src(...childSources);
    const per = tr.p(A.child);
    const amounts = counted.map((ch) => per[ch.band]);
    const ded = roundFranc(amounts.reduce((s, a) => s + a, 0));
    items.push(
      item(
        '19.1',
        'household',
        tr,
        -ded,
        t(
          `Per child by age at the end of the year: ${counted.map((ch, i) => `${chf(amounts[i]!)} (${BAND_TEXT[ch.band].en})`).join(' + ')} = ${chf(ded)}.`,
          `Par enfant selon l’âge à la fin de l’année${NB}: ${counted.map((ch, i) => `${chf(amounts[i]!)} (${BAND_TEXT[ch.band].fr})`).join(' + ')} = ${chf(ded)}.`,
          `Pro Kind nach Alter am Jahresende: ${counted.map((ch, i) => `${chf(amounts[i]!)} (${BAND_TEXT[ch.band].de})`).join(' + ')} = ${chf(ded)}.`,
          `Per ogni figlio secondo l’età a fine anno: ${counted.map((ch, i) => `${chf(amounts[i]!)} (${BAND_TEXT[ch.band].it})`).join(' + ')} = ${chf(ded)}.`,
        ),
      ),
    );
  }

  // Low incomes (24): by the step of the Reineinkommen less the Sozialabzüge. For part of a year,
  // the full year's in proportion to the days (§ 42 Abs. 3).
  let lowIncomeStep: { taxableThere: number; above: number } | undefined;
  if (run) {
    const full = run.year.icc!.items.find((i) => i.code === '24');
    const s = yearShare(full, run.py, AG_PART_YEAR.sources.social);
    if (s) items.push(item('24', 'household', s.trace, s.amount, s.how));
  } else {
    const after = items.reduce((s, i) => s + i.amount, 0);
    const tr = new Trace().from(...items);
    const steps = tr.p(A.lowIncome);
    const low = lowIncomeDeduction(after, steps);
    if (low.previous) {
      const francs = Math.floor(after / 100) * 100;
      lowIncomeStep = {
        taxableThere: Math.max(0, low.previous.top - low.previous.deduction),
        above: francs - low.previous.top,
      };
    }
    if (low.deduction > 0) {
      tr.src(lowIncomeSteps().source);
      items.push(
        item(
          '24',
          'household',
          tr,
          -low.deduction,
          t(
            `Net income after the social deductions ${chf(after)}: the step up to ${chf(steps.find(([top]) => Math.floor(after / 100) * 100 <= top)![0])} gives ${chf(low.deduction)}.`,
            `Revenu net après déductions sociales ${chf(after)}${NB}: le palier jusqu’à ${chf(steps.find(([top]) => Math.floor(after / 100) * 100 <= top)![0])} donne ${chf(low.deduction)}.`,
            `Reineinkommen nach den Sozialabzügen ${chf(after)}: Die Stufe bis ${chf(steps.find(([top]) => Math.floor(after / 100) * 100 <= top)![0])} ergibt ${chf(low.deduction)}.`,
            `Reddito netto dopo le deduzioni sociali ${chf(after)}: lo scaglione fino a ${chf(steps.find(([top]) => Math.floor(after / 100) * 100 <= top)![0])} dà ${chf(low.deduction)}.`,
          ),
        ),
      );
    }
  }

  // Wealth (20, 34) and the steuerfreie Beträge (StG § 54).
  const wealthItems: Item[] = [];
  if (movableValue > 0) {
    wealthItems.push(
      item(
        '20.1',
        'household',
        valueTr,
        movableValue,
        t(
          `Tax value ${wealthDay(run).en} of the accounts and securities: ${chf(movableValue)}.`,
          `Valeur fiscale ${wealthDay(run).fr} des comptes et titres${NB}: ${chf(movableValue)}.`,
          `Steuerwert der Konten und Wertschriften ${wealthDay(run).de}: ${chf(movableValue)}.`,
          `Valore fiscale di conti e titoli ${wealthDay(run).it}: ${chf(movableValue)}.`,
        ),
      ),
    );
  }
  const asset = (code: RubricCode, amounts: readonly (Amount | undefined)[], sign: 1 | -1) => {
    if (!amounts.some(Boolean)) return 0;
    const tr = new Trace();
    const value = total(tr, amounts);
    if (value > 0) wealthItems.push(item(code, 'household', tr, sign * value, given(value)));
    return value;
  };
  asset('20.2', [hh.cash], 1);
  asset('20.3', [hh.lifeInsuranceValue], 1);
  asset('20.5', [hh.vehicles], 1);
  asset('20.6', [hh.otherAssets], 1);
  if (home?.value) {
    const tr = new Trace().from(home.value).src(...home.value.sources);
    wealthItems.push(item('21', 'household', tr, home.value.amount, home.value.how));
  }
  // The assets and the debts of the household's businesses.
  for (const [code, part] of [
    [AG_BUSINESS_WEALTH.assets, addParts(figures.map((f) => f.business?.assets))],
    [AG_BUSINESS_WEALTH.debts, addParts(figures.map((f) => f.business?.debts))],
  ] as const) {
    if (part) wealthItems.push(item(code, 'household', part.trace, part.amount, part.how));
  }
  asset('34', [hh.debts], -1);
  {
    const tr = new Trace();
    const wf = tr.p(A.wealthFree);
    const own = couple ? wf.married : wf.other;
    wealthItems.push(
      item(
        'steuerfrei',
        'household',
        tr,
        -own,
        t(
          `${couple ? 'Married couple taxed together' : 'Other taxpayers'}: ${chf(own)}.`,
          `${couple ? 'Couple marié imposé ensemble' : 'Autres contribuables'}${NB}: ${chf(own)}.`,
          `${couple ? 'Gemeinsam besteuertes Ehepaar' : 'Andere Steuerpflichtige'}: Betrag ${chf(own)}.`,
          `${couple ? 'Coppia sposata tassata insieme' : 'Altri contribuenti'}: importo ${chf(own)}.`,
        ),
      ),
    );
    if (counted.length) {
      const trc = new Trace().src(...childSources);
      trc.p(A.wealthFree);
      const ded = wf.perChild * counted.length;
      wealthItems.push(
        item(
          'steuerfrei-kinder',
          'household',
          trc,
          -ded,
          t(
            `${chf(wf.perChild)} for each child with the child deduction: ${counted.length} x ${chf(wf.perChild)} = ${chf(ded)}.`,
            `${chf(wf.perChild)} par enfant donnant droit à la déduction pour enfants${NB}: ${counted.length} x ${chf(wf.perChild)} = ${chf(ded)}.`,
            `${chf(wf.perChild)} für jedes Kind mit Kinderabzug: ${counted.length} x ${chf(wf.perChild)} = ${chf(ded)}.`,
            `${chf(wf.perChild)} per ogni figlio che dà diritto alla deduzione per i figli: ${counted.length} x ${chf(wf.perChild)} = ${chf(ded)}.`,
          ),
        ),
      );
    }
  }

  const status = (lines: readonly Line[]) => ({
    estimates: lines.some((l) => l.estimates?.includes('input-estimate'))
      ? [{ id: 'input-estimate', what: ESTIMATE_TEXT['input-estimate'] }]
      : [],
    needsOk: lines.filter((l) => l.needsOk).length,
    complete: !lines.some((l) => l.incomplete) && !notes.floor.length,
    incomplete: lines.filter((l) => l.incomplete).map((l) => l.label),
    ...(notes.floor.length ? { floor: notes.floor } : {}),
  });
  const base = {
    canton: 'AG' as const,
    taxYear: input.taxYear,
    commune: communeRef(commune),
    assumptions: notes.assumptions,
    notCounted: notes.notCounted,
  };
  const unsupported = (): AgTaxResult => ({
    ...base,
    ...status([...items, ...wealthItems]),
    unsupported: notes.unsupported,
    icc: null,
    ifd: null,
    total: null,
    unverifiedRules: [],
    limits: notes.limits,
  });
  if (notes.unsupported.length) return unsupported();

  // In the form's order, person 1 before person 2 (the sort is stable).
  const order: readonly string[] = RUBRIC_ORDER;
  const byForm = (x: Item, y: Item) => order.indexOf(x.code) - order.indexOf(y.code);
  const federalItems = joinItems(federalLines(items, own)).sort(byForm);
  items.splice(0, items.length, ...joinItems(items));
  items.sort(byForm);
  wealthItems.splice(0, wealthItems.length, ...joinItems(wealthItems));
  wealthItems.sort(byForm);
  // The base of the maximum burden: the Reineinkommen with the pension fund buy-ins and the upkeep
  // above the flat deduction added back.
  const buyIns = figures.reduce((s, f) => s + f.buyInSalary + f.buyInDirect, 0);
  const upkeep = home?.limits.find((l) => l.tax === 'icc');
  const aboveFlat = upkeep ? Math.max(0, upkeep.counted - upkeep.limit) : 0;
  const addedBack = [
    ...(buyIns
      ? [
          t(
            `the pension fund buy-ins deducted ${chf(buyIns)}`,
            `les rachats de prévoyance déduits ${chf(buyIns)}`,
            `die abgezogenen Einkäufe in die Pensionskasse ${chf(buyIns)}`,
            `i riscatti nella cassa pensione dedotti ${chf(buyIns)}`,
          ),
        ]
      : []),
    ...(aboveFlat
      ? [
          t(
            `the upkeep of your home above its flat deduction ${chf(aboveFlat)}`,
            `l’entretien de votre logement au-delà du forfait ${chf(aboveFlat)}`,
            `der Unterhalt deines Zuhauses über seiner Pauschale ${chf(aboveFlat)}`,
            `la manutenzione della tua abitazione oltre il forfait ${chf(aboveFlat)}`,
          ),
        ]
      : []),
  ];
  const net = incomeTotals(items).netIncome;
  const maxBurdenBase = addedBack.length
    ? new Trace()
        .from(net)
        .src('ag-na-law-steuergesetz § 56 Abs. 1 (p. 33)')
        .line(
          net.amount + buyIns + aboveFlat,
          t(
            'Net income for the maximum burden (Reineinkommen, § 56)',
            'Revenu net pour la charge maximale (Reineinkommen, § 56)',
            'Reineinkommen für die Höchstbelastung (§ 56)',
            'Reddito netto per l’onere massimo (Reineinkommen, § 56)',
          ),
          t(
            `Net income ${chf(net.amount)} plus ${addedBack.map((x) => x.en).join(' plus ')}: ${chf(net.amount + buyIns + aboveFlat)}.`,
            `Revenu net ${chf(net.amount)} plus ${addedBack.map((x) => x.fr).join(' plus ')}${NB}: ${chf(net.amount + buyIns + aboveFlat)}.`,
            `Reineinkommen ${chf(net.amount)} plus ${addedBack.map((x) => x.de).join(' plus ')}: ${chf(net.amount + buyIns + aboveFlat)}.`,
            `Reddito netto ${chf(net.amount)} più ${addedBack.map((x) => x.it).join(' più ')}: ${chf(net.amount + buyIns + aboveFlat)}.`,
          ),
        )
    : undefined;
  try {
    const icc = assess({
      taxYear: input.taxYear,
      commune,
      tariff,
      tariffSources,
      ...(input.church && confession !== undefined
        ? {
            church: {
              confession,
              ...(input.church.parish !== undefined ? { parish: input.church.parish } : {}),
            },
          }
        : {}),
      ...(maxBurdenBase ? { maxBurdenBase } : {}),
      ...(lowIncomeStep ? { lowIncomeStep } : {}),
      ...(run ? { run } : {}),
      incomeItems: items,
      wealthItems,
    });
    const unverified = [NOTE.rounding, ...notes.unverified];
    if (icc.taxes.maxBurden) {
      unverified.push(NOTE.maxBurdenRounding);
      if (icc.taxes.church) notes.add(notes.assumptions, NOTE.maxBurdenChurch);
      if (figures.some((f) => f.earlierLosses > 0)) notes.add(notes.floor, NOTE.maxBurdenLosses);
    }

    // The federal tax (./ifd.ts): the same income lines, the federal deductions. Who counts the
    // children follows the federal rules (circular 30): in full, half in shared custody without
    // child support, not for the parent who pays it.
    const sharedAlone = !couple && children.some((ch) => ch.custody === 'shared');
    const support = sharedAlone ? input.childSupport : undefined;
    const federalSources =
      support === 'receives'
        ? [`${CIRCULAR30} p. 24 and 33 (ch. 13.4.2, 14.5)`]
        : support === 'pays'
          ? [`${CIRCULAR30} p. 24, 32 and 33 (ch. 13.4.2, 14.5)`]
          : support === 'none' && input.ifdParentalScale !== undefined
            ? [`${CIRCULAR30} p. 19, 24 and 32 (ch. 10.2, 13.4.2, 14.4)`]
            : [];
    const federalChildren: FederalChild[] = [];
    for (const ch of children) {
      const under14 = under14Of(ch);
      const child = {
        livesWithYou: ch.livesWithYou ?? true,
        ...(under14 !== undefined ? { under14 } : {}),
        ...(ch.childcare ? { childcare: ch.childcare } : {}),
      };
      if (couple || ch.custody === 'full' || input.childSupport === 'receives') {
        federalChildren.push({ weight: 1, ...child });
      } else if (input.childSupport === 'none') {
        federalChildren.push({ weight: 0.5, ...child });
      }
    }
    const federalHome = home ? homeLinesOf(home, 'ifd') : [];
    const federal = federalReturn(
      {
        input,
        ...(run ? { run } : {}),
        couple,
        incomeItems: withHome(
          federalItems.filter((i) => INCOME.has(i.code) && i.code !== '6.1'),
          federalHome,
          '6.1',
        ),
        inFull: withHome(
          federalItems.filter((i) => IN_FULL.has(i.code)),
          federalHome,
          UPKEEP_CODE,
        ),
        children: federalChildren,
        childSources: federalSources,
        wealthIncome: movableIncome + (home?.gross.ifd ?? 0),
      },
      people.map((p) => ({
        input: p,
        earnings: items.filter((i) => i.person === p.id && EARNED.has(i.code)),
        business: figures.find((f) => f.id === p.id)?.business,
      })),
    );
    const ifd = federal.ifd;
    for (const x of federal.notes.notCounted) notes.add(notes.notCounted, x);
    const lines = [...new Set<Line>([...items, ...wealthItems, ...(ifd?.items ?? [])])];
    return {
      ...base,
      ...status(lines),
      unsupported: [...federal.notes.unsupported],
      icc,
      ifd,
      total: ifd ? icc.taxes.total.amount + ifd.tax.amount : null,
      unverifiedRules: [...unverified, ...federal.notes.unverified],
      limits: bothTaxes(notes.limits, [
        ...federal.notes.limits,
        ...(home && ifd ? homeLimits(home, 'ifd', UPKEEP_CODE) : []),
      ]),
    };
  } catch (e) {
    if (!(e instanceof AgUnsupported)) throw e;
    notes.add(notes.unsupported, e.note);
    return unsupported();
  }
}

/** The home's income and upkeep in one tax, on their lines (6.1, 6.5). */
function homeLinesOf(home: HomeFigures, tax: 'icc' | 'ifd'): Item[] {
  const { rental, upkeep } = home[tax];
  const on = (code: '6.1' | '6.5', l: Line | undefined) =>
    l ? [item(code, 'household', new Trace().from(l).src(...l.sources), l.amount, l.how)] : [];
  return [...on('6.1', rental), ...on('6.5', upkeep)];
}

/** The items of one tax with the home's own line in it, if there is a home. */
const withHome = (items: readonly Item[], home: readonly Item[], code: string): Item[] => [
  ...items,
  ...home.filter((i) => i.code === code),
];

/** ESTV circular 30 on the taxation of spouses and the family: separated parents, the scales. */
const CIRCULAR30 = 'ch-na-circulaire-30-epoux-famille';
/**
 * Deductions in full in both taxes: buy-ins paid directly (13.1), alimony and child support paid
 * (12.1, 12.2), the costs of managing securities (15.4) and a business's losses of earlier years
 * (15.6, each tax with its own).
 */
const IN_FULL = new Set(['12.1', '12.2', '13.1', '15.4', '15.6']);
/** The income that counts as earned for the federal two-earner deduction: salaries, allowances. */
const EARNED = new Set(['1.1', '1.2', '3-alv', '3-taggelder']);

/**
 * The limits of both taxes, a limit applied alike in each (same line, rule kind and amounts, as
 * the pillar 3a cap) said once for both: the final check then shows it once (SPEC.md 10.0).
 */
function bothTaxes(icc: readonly LimitApplied[], ifd: readonly LimitApplied[]): LimitApplied[] {
  const out = icc.map((l) => ({ ...l }));
  for (const f of ifd) {
    const same = out.find(
      (l) =>
        l.tax === 'icc' &&
        l.code === f.code &&
        l.person === f.person &&
        l.kind === f.kind &&
        l.given === f.given &&
        l.limit === f.limit &&
        l.counted === f.counted &&
        l.rule === f.rule &&
        Boolean(l.estimate) === Boolean(f.estimate),
    );
    if (same) same.tax = 'both';
    else out.push(f);
  }
  return out;
}

/** Every computed line of a result, for checks and for the explanation tree. */
export function allLines(r: Pick<AgTaxResult, 'icc'> & { ifd?: AgTaxResult['ifd'] }): Line[] {
  const f = r.ifd;
  const federal: Line[] = f
    ? [
        ...f.items,
        f.grossIncome,
        f.totalDeductions,
        f.baseIncome,
        f.netIncome,
        f.taxableIncome,
        f.scaleIncome,
        f.scaleTax,
        f.childReduction,
        f.tax,
      ]
    : [];
  if (!r.icc) return federal;
  const x = r.icc;
  return [
    ...x.items,
    x.grossIncome,
    x.totalDeductions,
    x.netIncome,
    x.socialDeductions,
    x.afterSocial,
    x.taxableIncome,
    ...x.wealth.items,
    x.wealth.grossWealth,
    x.wealth.taxableWealth,
    x.taxes.simpleIncome,
    x.taxes.simpleWealth,
    x.taxes.simple,
    x.taxes.cantonal,
    x.taxes.communal,
    ...(x.taxes.church ? [x.taxes.church] : []),
    ...(x.taxes.maxBurden ? [x.taxes.maxBurden] : []),
    x.taxes.total,
    ...federal,
  ];
}
