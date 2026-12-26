// The one entry point: computeReturn(input) gives the lines of the Lucerne return by Ziffer and
// person, the subtotals and the state, communal, (when asked for) church and personal tax, and the
// federal tax as the canton's Ergänzungsblatt derives it from the return (./ifd.ts), each line
// explained with its sources. First stage here (household figures to the lines of the return,
// every cap, floor and threshold of the Lucerne documents, with the limits each applied for the
// final check), second stage in ./assess.ts (lines to taxes). The same two stages, with the same
// names, as packages/rules-be/src/compute.ts.
import {
  answered,
  chf,
  daysText,
  forDays,
  homeLimits,
  homeNet,
  ownHome,
  PART_YEAR_MAXIMUM_DAYS,
  pillar3a as federalPillar3a,
  roundFranc,
  Trace,
  wealthDay,
  yearShare,
  type Amount,
  type LimitApplied,
  type PartYearRun,
  text as t,
  addParts,
  type BusinessFigures,
  businessLines,
  businessOf,
  joinItems,
} from '@taxpresso/rules-ch';
import { assess, communeOf, communeRef, LuInputError, LuUnsupported } from './assess.js';
import { ESTIMATE_TEXT, NOTE } from './explain.js';
import { LU_BUSINESS, LU_BUSINESS_WEALTH } from './business.js';
import { formularL, LU_HOME } from './home.js';
import { federalReturn, type FederalChild } from './ifd.js';
import { familyTariff, sharedChildren } from './law.js';
import { luParamsFor, type LuYearParams } from './params.js';
import {
  FORM_ORDER,
  PERSON_CODES,
  RUBRICS,
  WEALTH_RUBRICS,
  type RubricCode,
  type WealthCode,
} from './rubrics.js';
import {
  assetManagementFlat,
  careDeduction,
  degressiveDeduction,
  donationDeduction,
  drivingCost,
  flatShare,
  insuranceDeduction,
  mealsDeduction,
  medicalDeduction,
  twoEarnerDeduction,
} from './rules.js';
import type {
  ChildInput,
  Confession,
  EmploymentInput,
  Item,
  ItemPerson,
  Line,
  LuEngineInput,
  LuTaxResult,
  PersonInput,
  Text,
} from './types.js';
import { luPeriodParams, LU_PART_YEAR } from './part-year.js';

const NB = ' ';

/**
 * The lines whose federal amount is the cantonal one (lu-2025-guide-wegleitung p. 54: the federal
 * income and deductions are the cantonal ones but for the differences listed): a limit applied on
 * them applies to both taxes. Travel (208t, 209t), insurance (270) and the additional and social
 * deductions differ, and the federal ones are on the Ergänzungsblatt (./ifd.ts).
 */
const BOTH_TAXES = new Set<string>([
  '212',
  '213',
  '214',
  '215',
  '220',
  '221',
  '236',
  '237',
  '248',
  '249',
  '190',
  '252',
  '260',
  '261',
]);

class Notes {
  readonly assumptions: Text[] = [];
  readonly notCounted: Text[] = [];
  readonly unsupported: Text[] = [];
  readonly unverified: Text[] = [];
  readonly limits: LimitApplied[] = [];
  add(list: Text[], text: Text) {
    if (!list.some((x) => x.en === text.en)) list.push(text);
  }
  /**
   * A limit a cantonal rule applied (SPEC.md 10.0), on `code` for `person`, cited by the constant
   * that sets it: `given` before the rule, `counted` after it. `rule` names it as the federal
   * concepts are (packages/rules-ch, ifd/items.ts). On a line the federal tax takes as it is, the
   * limit is both taxes'.
   */
  limit(
    rule: string,
    p: { source: string; estimate?: unknown },
    code: string,
    person: LimitApplied['person'],
    given: number,
    limit: number,
    counted: number,
    kind: LimitApplied['kind'] = 'cap',
  ) {
    this.limits.push({
      code,
      person,
      tax: BOTH_TAXES.has(code) ? 'both' : 'icc',
      kind,
      given,
      limit,
      counted,
      source: p.source,
      ...(p.estimate ? { estimate: true } : {}),
      rule,
    });
  }
}

/** An item for this line and person; its label and the form's page come from the catalogue. */
function item(
  code: RubricCode | WealthCode,
  person: ItemPerson,
  tr: Trace,
  amount: number,
  how: Text,
): Item {
  const r = code in RUBRICS ? RUBRICS[code as RubricCode] : WEALTH_RUBRICS[code as WealthCode];
  tr.src(r.source);
  return { code, person, ...tr.line(amount, r.label, how) };
}

/** Sum of amounts read into a trace, to the franc (the form takes whole francs). */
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

/** The person's own Ziffer of a line the form has per person. */
const own = (codes: readonly [RubricCode, RubricCode], person: 'p1' | 'p2') =>
  codes[person === 'p1' ? 0 : 1];

interface Salary {
  /** Box 11, the net salary: box 8 less boxes 9 and 10, to the franc (Wegleitung p. 21). */
  net: number;
  gross: number;
  social: number;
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
  return { net: roundFranc(Math.max(0, gross - social - fund - buyIn)), gross, social, tr };
}

/** Travel to work before the cap, and how it was found (no final full stop). */
function travel(
  A: LuYearParams['amounts'],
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
      if (mode.days > 220) notes.add(notes.assumptions, NOTE.days220);
      const rate = tr.p(A.commuteKm)[mode.by];
      const cost = drivingCost(mode.kmOneWay, mode.days, rate);
      return {
        cost,
        how: t(
          `travel ${chf(cost)} (${mode.kmOneWay} km x 2 x ${mode.days} days x CHF 0.${String(rate).padStart(2, '0')})`,
          `déplacement ${chf(cost)} (${mode.kmOneWay} km x 2 x ${mode.days} jours x CHF 0.${String(rate).padStart(2, '0')})`,
          `Fahrtkosten ${chf(cost)} (${mode.kmOneWay} km x 2 x ${mode.days} Tage x CHF 0.${String(rate).padStart(2, '0')})`,
          `tragitto ${chf(cost)} (${mode.kmOneWay} km x 2 x ${mode.days} giorni x CHF 0.${String(rate).padStart(2, '0')})`,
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
   * Net salaries (main and side), replacement income and the balance of a business's accounts: the
   * Erwerbseinkommen (StV § 13).
   */
  earned: number;
  /** Earns, or runs a business, also in a year of loss (childcare). */
  works: boolean;
  business?: BusinessFigures;
  /** Professional costs, main job and side job. */
  professional: number;
  pillar3a: number;
  /** Buy-ins paid directly (280/282). */
  buyInDirect: number;
  /** Pays into a pension fund or pillar 3a (the insurance deduction, § 40 Abs. 1 lit. g). */
  contributes: boolean;
  /** 248/249, the training deduction. */
  training: number;
}

function personItems(
  P: LuYearParams,
  p: PersonInput,
  items: Item[],
  notes: Notes,
  /** Part of a year: its own note says how the flat costs are reduced (./part-year.ts). */
  part: boolean,
): PersonFigures {
  const A = P.amounts;
  const main = (p.employments ?? []).filter((e) => !e.side);
  const side = (p.employments ?? []).filter((e) => e.side);
  const mainSalary = salary(main);
  const sideSalary = salary(side);
  // Self-employment (110 to 115; ./business.ts).
  const business = businessOf(LU_BUSINESS, p, P.taxYear);
  const salaryHow = (net: number) =>
    t(
      `Gross salary less social and pension fund contributions and buy-ins (salary certificate boxes 8 - 9 - 10 = box 11): ${chf(net)}.`,
      `Salaire brut moins cotisations sociales, cotisations et rachats de prévoyance (certificat de salaire, cases 8 - 9 - 10 = case 11)${NB}: ${chf(net)}.`,
      `Bruttolohn minus Sozialbeiträge, Pensionskassenbeiträge und Einkäufe (Lohnausweis Ziffern 8 - 9 - 10 = Ziffer 11): ${chf(net)}.`,
      `Salario lordo meno contributi sociali, contributi alla cassa pensione e riscatti (certificato di salario, cifre 8 - 9 - 10 = cifra 11): ${chf(net)}.`,
    );
  if (main.length) {
    items.push(
      item(
        own(PERSON_CODES.salary, p.id),
        p.id,
        mainSalary.tr,
        mainSalary.net,
        salaryHow(mainSalary.net),
      ),
    );
  }
  if (side.length) {
    items.push(
      item(
        own(PERSON_CODES.side, p.id),
        p.id,
        sideSalary.tr,
        sideSalary.net,
        salaryHow(sideSalary.net),
      ),
    );
  }

  // Pensions and other income of the person.
  const ownIncome = (
    codes: readonly [RubricCode, RubricCode],
    amounts: readonly (Amount | undefined)[],
    note?: Text,
  ) => {
    if (!amounts.some(Boolean)) return { value: 0, tr: new Trace() };
    const tr = new Trace();
    const value = total(tr, amounts);
    if (value <= 0) return { value: 0, tr };
    if (note) notes.add(notes.assumptions, note);
    items.push(item(own(codes, p.id), p.id, tr, value, given(value)));
    return { value, tr };
  };
  ownIncome(PERSON_CODES.avs, [p.pensionAvs]);
  ownIncome(PERSON_CODES.occupational, [p.pensionOccupational], NOTE.pensions100);
  ownIncome(PERSON_CODES.otherPension, [p.pensionOther], NOTE.otherPensions);
  const replacement = ownIncome(PERSON_CODES.replacement, [
    p.replacementIncome,
    p.unemploymentBenefits,
  ]);
  if (p.alimonyReceived) {
    const tr = new Trace();
    const value = total(tr, [p.alimonyReceived]);
    if (value > 0) items.push(item('160', p.id, tr, value, given(value)));
  }

  // Professional costs of the main job (form B: 208t/209t, 212 to 215, 220/221).
  let professional = 0;
  const erwerb = mainSalary.net + replacement.value;
  if (main.length) {
    const trTravel = new Trace().with(mainSalary.tr);
    const tv = travel(A, p, main, trTravel, notes);
    const cap = trTravel.p(A.commuteMax);
    const travelCost = Math.min(tv.cost, cap);
    if (tv.cost > 0) {
      notes.limit(
        'commute',
        A.commuteMax,
        own(PERSON_CODES.commute, p.id),
        p.id,
        tv.cost,
        cap,
        travelCost,
      );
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
    if (travelCost > 0) {
      items.push(
        item(
          own(PERSON_CODES.commute, p.id),
          p.id,
          trTravel,
          -travelCost,
          t(`${travelHow.en}.`, `${travelHow.fr}.`, `${travelHow.de}.`, `${travelHow.it}.`),
        ),
      );
      professional += travelCost;
    }

    if (p.commuteMode?.by === 'home') {
      notes.add(notes.assumptions, NOTE.workFromHome);
    } else if ((p.mealDays ?? 0) > 0) {
      const trMeals = answered(p.mealFacts);
      const canteen = main.some((e) => e.canteen);
      const m = trMeals.p(A.meals);
      const meals = mealsDeduction(p.mealDays ?? 0, canteen, m);
      const [perDay, perYear] = canteen ? [m.halfPerDay, m.halfPerYear] : [m.perDay, m.perYear];
      if (meals > 0) {
        notes.limit(
          'meals',
          A.meals,
          own(canteen ? PERSON_CODES.mealsReduced : PERSON_CODES.meals, p.id),
          p.id,
          (p.mealDays ?? 0) * perDay,
          perYear,
          meals,
        );
        items.push(
          item(
            own(canteen ? PERSON_CODES.mealsReduced : PERSON_CODES.meals, p.id),
            p.id,
            trMeals,
            -meals,
            t(
              `${p.mealDays} days x ${chf(perDay)}${canteen ? ' (half: canteen or meal vouchers, box G)' : ''}, at most ${chf(perYear)} a year: ${chf(meals)}.`,
              `${p.mealDays} jours x ${chf(perDay)}${canteen ? ` (moitié${NB}: cantine ou bons de repas, case G)` : ''}, au plus ${chf(perYear)} par an${NB}: ${chf(meals)}.`,
              `${p.mealDays} Tage x ${chf(perDay)}${canteen ? ' (die Hälfte: Kantine oder Lunch-Checks, Feld G)' : ''}, höchstens ${chf(perYear)} pro Jahr: ${chf(meals)}.`,
              `${p.mealDays} giorni x ${chf(perDay)}${canteen ? ' (la metà: mensa o buoni pasto, casella G)' : ''}, al massimo ${chf(perYear)} all’anno: ${chf(meals)}.`,
            ),
          ),
        );
        professional += meals;
      }
    }
  }
  // Other professional costs: 3 % of the net salary (replacement income counts like a salary), at
  // least the minimum, at most the maximum, never more than that income.
  if (erwerb > 0) {
    const trOther = new Trace().with(mainSalary.tr, replacement.tr);
    const flatP = trOther.p(A.professionalFlat);
    const flat = Math.min(flatShare(erwerb, flatP), erwerb);
    let other = flat;
    let otherHow = t(
      `3 % of the net salary${replacement.value ? ' and daily allowances' : ''} ${chf(erwerb)}, at least ${chf(flatP.min)}, at most ${chf(flatP.max)}${flat === erwerb ? ', never more than that income' : ''}: ${chf(flat)}.`,
      `3${NB}% du salaire net${replacement.value ? ' et des indemnités journalières' : ''} ${chf(erwerb)}, au moins ${chf(flatP.min)}, au plus ${chf(flatP.max)}${flat === erwerb ? ', jamais plus que ce revenu' : ''}${NB}: ${chf(flat)}.`,
      `3 % des Nettolohns${replacement.value ? ' und der Taggelder' : ''} ${chf(erwerb)}, mindestens ${chf(flatP.min)}, höchstens ${chf(flatP.max)}${flat === erwerb ? ', nie mehr als dieses Einkommen' : ''}: ${chf(flat)}.`,
      `3 % del salario netto${replacement.value ? ' e delle indennità giornaliere' : ''} ${chf(erwerb)}, almeno ${chf(flatP.min)}, al massimo ${chf(flatP.max)}${flat === erwerb ? ', mai più di quel reddito' : ''}: ${chf(flat)}.`,
    );
    if (replacement.value) notes.add(notes.assumptions, NOTE.flatReplacement);
    if (p.otherProfessionalCosts) {
      // The actual costs count, and so whether they still need the user's OK, only when used.
      const trActual = new Trace();
      const actual = total(trActual, [p.otherProfessionalCosts]);
      if (actual) {
        notes.limit(
          'professional.flat',
          A.professionalFlat,
          own(PERSON_CODES.otherCosts, p.id),
          p.id,
          actual,
          flat,
          Math.max(actual, flat),
          'choice',
        );
      }
      if (actual > flat) {
        trOther.with(trActual);
        other = actual;
        otherHow = t(
          `Actual costs: ${chf(actual)}.`,
          `Frais effectifs${NB}: ${chf(actual)}.`,
          `Tatsächliche Kosten: ${chf(actual)}.`,
          `Spese effettive: ${chf(actual)}.`,
        );
        notes.add(notes.assumptions, NOTE.actualCosts);
      }
    }
    if (!part) notes.add(notes.assumptions, NOTE.partYear);
    items.push(item(own(PERSON_CODES.otherCosts, p.id), p.id, trOther, -other, otherHow));
    professional += other;
  }

  // A side job: 20 % of its net income, between the minimum and the maximum, at most that income.
  if (side.length) {
    const tr = new Trace().with(sideSalary.tr);
    const sp = tr.p(A.sideJobFlat);
    const flat = Math.min(flatShare(sideSalary.net, sp), sideSalary.net);
    if (flat > 0) {
      items.push(
        item(
          own(PERSON_CODES.sideCosts, p.id),
          p.id,
          tr,
          -flat,
          t(
            `20 % of the side job's net income ${chf(sideSalary.net)}, at least ${chf(sp.min)}, at most ${chf(sp.max)}, never more than that income: ${chf(flat)}.`,
            `20${NB}% du revenu net de l’activité accessoire ${chf(sideSalary.net)}, au moins ${chf(sp.min)}, au plus ${chf(sp.max)}, jamais plus que ce revenu${NB}: ${chf(flat)}.`,
            `20 % des Nettoeinkommens aus dem Nebenerwerb ${chf(sideSalary.net)}, mindestens ${chf(sp.min)}, höchstens ${chf(sp.max)}, nie mehr als dieses Einkommen: ${chf(flat)}.`,
            `20 % del reddito netto dell’attività accessoria ${chf(sideSalary.net)}, almeno ${chf(sp.min)}, al massimo ${chf(sp.max)}, mai più di quel reddito: ${chf(flat)}.`,
          ),
        ),
      );
      professional += flat;
    }
  }

  // Professional training (248/249).
  let training = 0;
  if (p.trainingCosts) {
    const tr = new Trace();
    const paid = total(tr, [p.trainingCosts]);
    const cap = tr.p(A.trainingMax);
    training = Math.min(paid, cap);
    notes.limit(
      'training',
      A.trainingMax,
      own(PERSON_CODES.training, p.id),
      p.id,
      paid,
      cap,
      training,
    );
    if (training > 0) {
      items.push(
        item(
          own(PERSON_CODES.training, p.id),
          p.id,
          tr,
          -training,
          t(
            `Paid ${chf(paid)}, at most ${chf(cap)}: ${chf(training)}.`,
            `Payé ${chf(paid)}, au plus ${chf(cap)}${NB}: ${chf(training)}.`,
            `Bezahlt ${chf(paid)}, höchstens ${chf(cap)}: ${chf(training)}.`,
            `Pagato ${chf(paid)}, al massimo ${chf(cap)}: ${chf(training)}.`,
          ),
        ),
      );
    }
  }

  // Pillar 3a (260/261): the federal limits (packages/rules-ch), and a catch-up for a gap from 2025
  // on top, from 2026 (Steuerbuch § 40 Nr. 5, ch. 3).
  const hasPensionFund =
    p.hasPensionFund ??
    main.some((e) => (e.pensionFund?.value ?? 0) > 0 || (e.pensionBuyIn?.value ?? 0) > 0);
  let pillar3a = 0;
  if (p.pillar3aCatchUp && P.taxYear === 2025) notes.add(notes.unsupported, NOTE.catchUp2025);
  const makesUp = P.taxYear === 2025 ? undefined : p.pillar3aCatchUp;
  const r3a = federalPillar3a(
    { pillar3a: A.pillar3a },
    {
      ...(p.pillar3a ? { paid: p.pillar3a } : {}),
      ...(makesUp
        ? { catchUp: makesUp, cantonalLaw: ['lu-2026-deductions-steuerbuch-band1 p. 169'] }
        : {}),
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
    notes.limit(
      'pillar3a',
      l.param,
      own(PERSON_CODES.pillar3a, p.id),
      p.id,
      l.given,
      l.limit,
      l.counted,
      l.kind,
    );
  }
  if (r3a.limits.some((l) => l.given > l.counted)) notes.add(notes.notCounted, NOTE.pillar3aAbove);
  // The line even when nothing is deducted (no earned income): the payment given still needs the
  // user's OK, as on the other cantons' forms.
  if (r3a.deduction) {
    pillar3a = -r3a.deduction.amount || 0;
    items.push(
      item(
        own(PERSON_CODES.pillar3a, p.id),
        p.id,
        r3a.deduction.trace,
        -pillar3a || 0,
        r3a.deduction.how,
      ),
    );
  }

  // Pension fund buy-ins paid directly (280/282).
  let buyInDirect = 0;
  if (p.pensionBuyIn) {
    const tr = new Trace();
    buyInDirect = total(tr, [p.pensionBuyIn]);
    if (buyInDirect > 0) {
      items.push(item(own(PERSON_CODES.buyIn, p.id), p.id, tr, -buyInDirect, given(buyInDirect)));
    }
  }

  const earned = mainSalary.net + sideSalary.net + replacement.value + (business?.earned ?? 0);
  return {
    id: p.id,
    earned,
    works: earned > 0 || business !== undefined,
    ...(business ? { business } : {}),
    professional,
    pillar3a,
    buyInDirect,
    contributes: hasPensionFund || (p.pillar3a?.value ?? 0) > 0 || buyInDirect > 0,
    training,
  };
}

interface CountedChild {
  index: number;
  weight: 1 | 0.5;
  livesWithYou: boolean;
  child: ChildInput;
}

/**
 * The return of a household: a full year's, or with `run` a part year's own period (./part-year.ts),
 * its yearly amounts reduced and its tax at the rate of the year already computed.
 */
export function computeReturn(input: LuEngineInput, run?: PartYearRun<LuTaxResult>): LuTaxResult {
  const P = run ? luPeriodParams(luParamsFor(input.taxYear), run.py) : luParamsFor(input.taxYear);
  const A = P.amounts;
  const y = input.taxYear;
  const commune = communeOf(y, input.commune);
  const notes = new Notes();
  const couple = input.civilStatus === 'married';
  const people = [...input.people].sort((a, b) => a.id.localeCompare(b.id));
  if (!people.some((p) => p.id === 'p1')) throw new LuInputError('people must include p1');
  if (!couple && people.some((p) => p.id === 'p2')) {
    throw new LuInputError('p2 is the spouse: only for a married couple');
  }
  if (new Set(people.map((p) => p.id)).size !== people.length) {
    throw new LuInputError('each person once');
  }
  const hh = input.household ?? {};
  notes.add(notes.notCounted, NOTE.fireLevy);
  if (run?.py.kind !== 'departure') notes.add(notes.assumptions, NOTE.personalTax);

  // Children: who counts them (StG § 42 Abs. 2), and the tariff (§ 57 Abs. 2).
  const children = withHouseholdChildcare(input, P, couple, notes);
  if (input.church?.children && input.church.children.length > children.length) {
    throw new LuInputError('church.children has more entries than children');
  }
  const counted: CountedChild[] = [];
  const childSources: string[] = [];
  for (const [index, ch] of children.entries()) {
    const base = { index, livesWithYou: ch.livesWithYou ?? true, child: ch };
    if (couple || ch.custody === 'full') {
      counted.push({ weight: 1, ...base });
      continue;
    }
    childSources.push(sharedChildren(y).source);
    if (input.childSupport === 'receives') {
      counted.push({ weight: 1, ...base });
      if (ch.childcare || ch.under14 !== false) notes.add(notes.assumptions, NOTE.receivesShared);
    } else if (input.childSupport === 'none') counted.push({ weight: 0.5, ...base });
    else if (input.childSupport === 'pays') notes.add(notes.assumptions, NOTE.childSupportPaid);
    else notes.add(notes.unsupported, NOTE.childSupport);
  }
  const childWeight = counted.reduce((s, ch) => s + ch.weight, 0);
  let tariff: 'single' | 'family' = 'single';
  const tariffSources: string[] = [];
  if (couple) {
    tariff = 'family';
  } else if (counted.some((ch) => ch.weight === 1 && ch.livesWithYou)) {
    tariff = 'family';
    tariffSources.push(familyTariff(y).source, ...childSources);
  } else if (counted.some((ch) => ch.weight === 0.5 && ch.livesWithYou)) {
    tariffSources.push(familyTariff(y).source, ...childSources);
    if (input.familyTariff === undefined) notes.add(notes.unsupported, NOTE.familyTariff);
    else if (input.familyTariff) tariff = 'family';
  }

  const items: Item[] = [];
  const figures = people.map((p) => personItems(P, p, items, notes, Boolean(run)));
  // Self-employment (./business.ts): its lines, which the federal tax takes from the return.
  const own_ = businessLines(
    figures.map((f) => f.business),
    LU_BUSINESS,
    item,
  );
  items.splice(0, items.length, ...joinItems([...items, ...own_.icc]));

  // Accounts and securities (Wertschriftenverzeichnis): gross income (WV 4), the costs of keeping
  // them (WV 6) and their value (400); a minor child's too.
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
        'WV4',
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
    const tr = new Trace().with(valueTr, incomeTr);
    const am = tr.p(A.assetManagement);
    // A flat amount for a year: for part of it, in proportion (Steuerbuch p. 218).
    const flat = Math.min(
      movableIncome,
      forDays(
        assetManagementFlat(am, { value: movableValue, income: Infinity }),
        run?.py.days ?? 360,
      ),
    );
    if (run) tr.src(LU_PART_YEAR.sources.limits);
    const flatDays = run ? daysText(run.py) : t('', '', '', '');
    let costs = flat;
    let how = t(
      `Flat: 0.3 % of the tax value ${chf(movableValue)} up to CHF 3 million, 0.1 % above${flatDays.en}, at most the income ${chf(movableIncome)}: ${chf(flat)}.`,
      `Forfait${NB}: 0,3${NB}% de la valeur fiscale ${chf(movableValue)} jusqu’à CHF 3 millions, 0,1${NB}% au-delà${flatDays.fr}, au plus le rendement ${chf(movableIncome)}${NB}: ${chf(flat)}.`,
      `Pauschale: 0.3 % des Steuerwerts ${chf(movableValue)} bis CHF 3 Millionen, 0.1 % darüber${flatDays.de}, höchstens der Ertrag ${chf(movableIncome)}: ${chf(flat)}.`,
      `Forfait: 0,3 % del valore fiscale ${chf(movableValue)} fino a CHF 3 milioni, 0,1 % oltre${flatDays.it}, al massimo il reddito ${chf(movableIncome)}: ${chf(flat)}.`,
    );
    if (hh.bankFees) {
      const actual = total(tr, [hh.bankFees]);
      if (actual > flat) {
        costs = actual;
        how = t(
          `Actual costs, as given: ${chf(actual)}.`,
          `Frais effectifs, tels que donnés${NB}: ${chf(actual)}.`,
          `Tatsächliche Kosten, wie angegeben: ${chf(actual)}.`,
          `Spese effettive, come indicate: ${chf(actual)}.`,
        );
        notes.add(notes.assumptions, NOTE.assetActual);
      }
    }
    if (costs === flat && flat > 0) notes.add(notes.assumptions, NOTE.assetFlat);
    if (costs > 0) items.push(item('WV6', 'household', tr, -costs, how));
  } else if (hh.bankFees) {
    // Costs without income: the flat is at most the income, and actual costs reduce the income.
    const tr = new Trace();
    const actual = total(tr, [hh.bankFees]);
    if (actual > 0) {
      notes.add(notes.assumptions, NOTE.assetActual);
      items.push(item('WV6', 'household', tr, -actual, given(actual)));
    }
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
  householdGiven('161', [hh.childSupportReceived], 1);
  householdGiven('166', [hh.otherIncome], 1);

  // The home its owners live in (190, 420; ./home.ts, Formular L): both taxes take the same figures.
  const home = input.home ? ownHome(LU_HOME, input.home, input.taxYear, input.commune) : undefined;
  const net = home && homeNet(home.icc);
  if (home && net) {
    items.push(item('190', 'household', net.trace, net.amount, net.how));
    const both = homeLimits(home, 'icc', '190').map((l) => ({ ...l, tax: 'both' as const }));
    notes.limits.push(...both);
  }

  // Private debt interest (252): up to the income from wealth, the rental value included, plus
  // CHF 50,000.
  if (hh.debtInterest) {
    const tr = new Trace().with(incomeTr);
    const paid = total(tr, [hh.debtInterest]);
    const extra = tr.p(A.debtInterestExtra);
    tr.from(home?.icc.rental);
    const cap = movableIncome + (home?.gross.icc ?? 0) + extra;
    const ded = Math.min(paid, cap);
    notes.limit('debt_interest', A.debtInterestExtra, '252', 'household', paid, cap, ded);
    if (ded > 0) {
      items.push(
        item(
          '252',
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
  householdGiven('254', [hh.alimonyPaid], -1);
  householdGiven('255', [hh.childSupportPaid], -1);

  // Insurance premiums and savings interest (270; form V).
  {
    const tr = new Trace();
    const premiums = [
      hh.healthPremiums,
      hh.accidentPremiums,
      hh.lifeInsurancePremiums,
      hh.savingsInterest,
    ];
    const paid = Math.max(0, total(tr, premiums) - total(tr, [hh.healthSubsidy]));
    const contributing = figures.some((f) => f.contributes);
    const ins = insuranceDeduction(tr.p(A.insurance), { couple, contributing, childWeight, paid });
    if (paid > 0) {
      notes.limit('insurance', A.insurance, '270', 'household', paid, ins.cap, ins.deduction);
    }
    if (counted.some((ch) => ch.weight === 0.5)) tr.src(sharedChildren(y).source);
    const kids = childWeight
      ? ` + ${String(childWeight)} x ${chf(A.insurance.value.perChild)} for children`
      : '';
    const kidsFr = childWeight
      ? ` + ${String(childWeight).replace('.', ',')} x ${chf(A.insurance.value.perChild)} pour les enfants`
      : '';
    const kidsDe = childWeight
      ? ` + ${String(childWeight)} x ${chf(A.insurance.value.perChild)} für Kinder`
      : '';
    const kidsIt = childWeight
      ? ` + ${String(childWeight).replace('.', ',')} x ${chf(A.insurance.value.perChild)} per i figli`
      : '';
    if (ins.deduction > 0) {
      const base = ins.cap - Math.round(A.insurance.value.perChild * childWeight);
      items.push(
        item(
          '270',
          'household',
          tr,
          -ins.deduction,
          t(
            `Paid ${chf(paid)}, at most ${chf(base)} (${couple ? 'spouses' : 'single'}, ${contributing ? 'with' : 'without'} pension fund or pillar 3a contributions)${kids} = ${chf(ins.cap)}: ${chf(ins.deduction)}.`,
            `Payé ${chf(paid)}, au plus ${chf(base)} (${couple ? 'époux' : 'personne seule'}, ${contributing ? 'avec' : 'sans'} cotisations à une caisse de pension ou au pilier 3a)${kidsFr} = ${chf(ins.cap)}${NB}: ${chf(ins.deduction)}.`,
            `Bezahlt ${chf(paid)}, höchstens ${chf(base)} (${couple ? 'Ehegatten' : 'Alleinstehende'}, ${contributing ? 'mit' : 'ohne'} Beiträge an Pensionskasse oder Säule 3a)${kidsDe} = ${chf(ins.cap)}: ${chf(ins.deduction)}.`,
            `Pagato ${chf(paid)}, al massimo ${chf(base)} (${couple ? 'coniugi' : 'persona sola'}, ${contributing ? 'con' : 'senza'} contributi a una cassa pensione o al pilastro 3a)${kidsIt} = ${chf(ins.cap)}: ${chf(ins.deduction)}.`,
          ),
        ),
      );
    }
  }

  // The Nettoeinkommen (310): the base of the medical costs and the donations. The law takes it
  // before professional training (§ 40 Abs. 1 lit. h and i: "um die Aufwendungen nach den §§ 33–40
  // Absatz 1g verminderten steuerbaren Einkünfte"), the form after it (Ziffer 310): when the two
  // give different deductions, they are not computed (NOTE.trainingBase).
  const net310 = items.reduce((s, i) => s + i.amount, 0);
  const trainingTotal = figures.reduce((s, f) => s + f.training, 0);
  const lawBase = net310 + trainingTotal;
  if (hh.medicalCosts) {
    const tr = new Trace();
    const costs = total(tr, [hh.medicalCosts]);
    const rate = tr.p(A.medicalThresholdBp);
    const m = medicalDeduction(costs, net310, rate);
    if (medicalDeduction(costs, lawBase, rate).deduction !== m.deduction) {
      notes.add(notes.unsupported, NOTE.trainingBase);
    } else {
      if (costs > 0) {
        notes.limit(
          'medical',
          A.medicalThresholdBp,
          '320',
          'household',
          costs,
          m.threshold,
          m.deduction,
          'threshold',
        );
      }
      if (m.deduction > 0) {
        items.push(
          item(
            '320',
            'household',
            tr,
            -m.deduction,
            t(
              `${chf(costs)} less 5 % of the Nettoeinkommen ${chf(net310)} (${chf(m.threshold)}): ${chf(m.deduction)}.`,
              `${chf(costs)} moins 5${NB}% du revenu net ${chf(net310)} (${chf(m.threshold)})${NB}: ${chf(m.deduction)}.`,
              `${chf(costs)} minus 5 % des Nettoeinkommens ${chf(net310)} (${chf(m.threshold)}): ${chf(m.deduction)}.`,
              `${chf(costs)} meno 5 % del reddito netto (Nettoeinkommen) ${chf(net310)} (${chf(m.threshold)}): ${chf(m.deduction)}.`,
            ),
          ),
        );
      } else if (costs > 0) notes.add(notes.notCounted, NOTE.medicalBelow);
    }
  }
  if (hh.donations) {
    const tr = new Trace();
    const gifts = total(tr, [hh.donations]);
    const dp = tr.p(A.donations);
    const d = donationDeduction(gifts, net310, dp.shareBp, dp.min);
    if (donationDeduction(gifts, lawBase, dp.shareBp, dp.min).deduction !== d.deduction) {
      notes.add(notes.unsupported, NOTE.trainingBase);
    } else {
      if (gifts > 0) {
        notes.limit(
          'donations',
          A.donations,
          '324',
          'household',
          gifts,
          dp.min,
          d.deduction,
          'minimum',
        );
        if (gifts >= dp.min) {
          notes.limit('donations', A.donations, '324', 'household', gifts, d.cap, d.deduction);
        }
      }
      if (d.deduction > 0) {
        items.push(
          item(
            '324',
            'household',
            tr,
            -d.deduction,
            t(
              `${chf(gifts)}, at most 20 % of the Nettoeinkommen ${chf(net310)} (${chf(d.cap)}): ${chf(d.deduction)}.`,
              `${chf(gifts)}, au plus 20${NB}% du revenu net ${chf(net310)} (${chf(d.cap)})${NB}: ${chf(d.deduction)}.`,
              `${chf(gifts)}, höchstens 20 % des Nettoeinkommens ${chf(net310)} (${chf(d.cap)}): ${chf(d.deduction)}.`,
              `${chf(gifts)}, al massimo 20 % del reddito netto (Nettoeinkommen) ${chf(net310)} (${chf(d.cap)}): ${chf(d.deduction)}.`,
            ),
          ),
        );
      } else if (gifts > 0) notes.add(notes.notCounted, NOTE.donationsMin);
    }
  }

  // Political parties (325): at most CHF 5,600 for the return.
  if (hh.politicalParty) {
    const tr = new Trace();
    const paid = total(tr, [hh.politicalParty]);
    const max = tr.p(A.partyMax);
    const ded = Math.min(paid, max);
    notes.limit('party', A.partyMax, '325', 'household', paid, max, ded);
    if (ded > 0) {
      items.push(
        item(
          '325',
          'household',
          tr,
          -ded,
          t(
            `Paid ${chf(paid)}, at most ${chf(max)}: ${chf(ded)}.`,
            `Payé ${chf(paid)}, au plus ${chf(max)}${NB}: ${chf(ded)}.`,
            `Bezahlt ${chf(paid)}, höchstens ${chf(max)}: ${chf(ded)}.`,
            `Pagato ${chf(paid)}, al massimo ${chf(max)}: ${chf(ded)}.`,
          ),
        ),
      );
    }
  }

  // Both spouses earn (326; StV § 13): the fixed amount from the lower earned income, at most what
  // is left of it after its professional costs and pension fund and pillar 3a contributions.
  if (couple && figures.length === 2 && figures.every((f) => f.earned > 0)) {
    const tr = new Trace();
    const max = tr.p(A.twoEarner);
    const lower = [...figures].sort((a, b) => a.earned - b.earned)[0]!;
    const left = lower.earned - lower.professional - lower.buyInDirect - lower.pillar3a;
    const ded = twoEarnerDeduction(max, left);
    if (ded > 0) {
      items.push(
        item(
          '326',
          'household',
          tr,
          -ded,
          t(
            `${chf(max)}, at most the lower earned income (${chf(lower.earned)}) less its professional costs and pension contributions (${chf(left)}): ${chf(ded)}.`,
            `${chf(max)}, au plus le plus bas revenu du travail (${chf(lower.earned)}) moins ses frais professionnels et cotisations de prévoyance (${chf(left)})${NB}: ${chf(ded)}.`,
            `${chf(max)}, höchstens das tiefere Erwerbseinkommen (${chf(lower.earned)}) minus seine Berufskosten und Vorsorgebeiträge (${chf(left)}): ${chf(ded)}.`,
            `${chf(max)}, al massimo il reddito del lavoro più basso (${chf(lower.earned)}) meno le sue spese professionali e i contributi previdenziali (${chf(left)}): ${chf(ded)}.`,
          ),
        ),
      );
    }
  }

  // The degressive social deduction (340), on the Reineinkommen (330). For part of a year, the full
  // year's in proportion to the days (§ 42 Abs. 4).
  if (run) {
    const full = run.year.icc!.items.find((i) => i.code === '340');
    const s = yearShare(full, run.py, LU_PART_YEAR.sources.social);
    if (s) items.push(item('340', 'household', s.trace, s.amount, s.how));
  } else {
    const net330 = items.reduce((s, i) => s + i.amount, 0);
    const tr = new Trace().from(...items);
    const dp = tr.p(A.degressive);
    const d = degressiveDeduction(dp, { family: tariff === 'family', netIncome: net330 });
    if (d.deduction > 0) {
      tr.src(...tariffSources);
      items.push(
        item(
          '340',
          'household',
          tr,
          -d.deduction,
          t(
            `14 % of (${chf(d.limit)}, the limit of the ${tariff === 'family' ? 'family' : 'single'} tariff, less the Reineinkommen ${chf(net330)} = ${chf(d.difference)}): ${chf(d.deduction)}.`,
            `14${NB}% de (${chf(d.limit)}, la limite du barème ${tariff === 'family' ? 'des familles' : 'des personnes seules'}, moins le Reineinkommen ${chf(net330)} = ${chf(d.difference)})${NB}: ${chf(d.deduction)}.`,
            `14 % von (${chf(d.limit)}, der Grenze des ${tariff === 'family' ? 'Familientarifs' : 'Tarifs für Alleinstehende'}, minus Reineinkommen ${chf(net330)} = ${chf(d.difference)}): ${chf(d.deduction)}.`,
            `14 % di (${chf(d.limit)}, il limite della tariffa ${tariff === 'family' ? 'per famiglie' : 'per persone sole'}, meno il Reineinkommen ${chf(net330)} = ${chf(d.difference)}): ${chf(d.deduction)}.`,
          ),
        ),
      );
    }
  }

  // Child deductions (350, 352).
  const childAmounts = counted.map((ch) => {
    const tr = new Trace().src(...(ch.weight === 0.5 ? [sharedChildren(y).source] : []));
    const c = tr.p(A.child);
    if (ch.child.away) notes.add(notes.assumptions, NOTE.childAway);
    return { ch, tr, amount: Math.round((ch.child.away ? c.away : c.base) * ch.weight) };
  });
  for (const [code, away] of [
    ['350', false],
    ['352', true],
  ] as const) {
    const these = childAmounts.filter((x) => Boolean(x.ch.child.away) === away);
    if (!these.length) continue;
    const tr = new Trace().with(...these.map((x) => x.tr));
    for (const x of these) for (const s of x.tr.sources) tr.src(s);
    const ded = roundFranc(these.reduce((s, x) => s + x.amount, 0));
    const per = away ? A.child.value.away : A.child.value.base;
    const weight = these.reduce((s, x) => s + x.ch.weight, 0);
    items.push(
      item(
        code,
        'household',
        tr,
        -ded,
        t(
          `${chf(per)} per child, half for a child whose deduction the parents share: ${String(weight)} x ${chf(per)} = ${chf(ded)}.`,
          `${chf(per)} par enfant, la moitié pour un enfant dont les parents partagent la déduction${NB}: ${String(weight).replace('.', ',')} x ${chf(per)} = ${chf(ded)}.`,
          `${chf(per)} pro Kind, die Hälfte für ein Kind, dessen Abzug sich die Eltern teilen: ${String(weight)} x ${chf(per)} = ${chf(ded)}.`,
          `${chf(per)} per figlio, la metà per un figlio la cui deduzione è divisa tra i genitori: ${String(weight)} x ${chf(per)} = ${chf(ded)}.`,
        ),
      ),
    );
  }

  // Own care (353) and childcare by others (360) of each child under 14 living with you.
  {
    const careWorking = couple
      ? figures.length === 2 && figures.every((f) => f.works)
      : figures.some((f) => f.works);
    const trOwn = new Trace();
    const trThird = new Trace();
    let ownTotal = 0;
    let thirdTotal = 0;
    const ownParts: string[] = [];
    const thirdParts: string[] = [];
    let capReached = false;
    for (const ch of counted) {
      if (!ch.livesWithYou) {
        if (ch.child.childcare?.value) notes.add(notes.notCounted, NOTE.childcareNotCounted);
        continue;
      }
      const under14 = ch.child.under14 ?? (ch.child.childcare ? true : undefined);
      if (under14 === undefined) {
        notes.add(notes.unsupported, NOTE.under14);
        continue;
      }
      if (!under14) {
        if (ch.child.childcare?.value) notes.add(notes.notCounted, NOTE.childcareNotCounted);
        continue;
      }
      const shared = ch.weight === 0.5;
      const limits = shared
        ? trOwn.p(A.sharedCare)
        : { own: trOwn.p(A.ownCare), max: A.childcareMax.value };
      if (shared) notes.add(notes.assumptions, NOTE.sharedCare);
      let paid = 0;
      if (ch.child.childcare) {
        paid = total(trThird, [ch.child.childcare]);
        if (shared) trThird.p(A.sharedCare);
        else trThird.p(A.childcareMax);
      }
      const care = careDeduction(limits, { childcare: paid, childcareAllowed: careWorking });
      if (paid > 0 && careWorking) {
        notes.limit(
          'childcare',
          shared ? A.sharedCare : A.childcareMax,
          '360',
          `child${ch.index + 1}`,
          paid,
          care.thirdPartyCap,
          care.thirdParty,
        );
      }
      ownTotal += care.own;
      ownParts.push(chf(care.own));
      if (paid > 0 && !careWorking) notes.add(notes.notCounted, NOTE.childcareWork);
      if (care.thirdParty > 0) {
        thirdTotal += care.thirdParty;
        thirdParts.push(chf(care.thirdParty));
        if (paid > care.thirdPartyCap) capReached = true;
      }
    }
    if (ownTotal > 0) {
      items.push(
        item(
          '353',
          'household',
          trOwn,
          -ownTotal,
          t(
            `${chf(A.ownCare.value)} per child under 14 living with you (${chf(A.sharedCare.value.own)} for a child living with each parent in turn): ${ownParts.join(' + ')} = ${chf(ownTotal)}.`,
            `${chf(A.ownCare.value)} par enfant de moins de 14 ans vivant avec vous (${chf(A.sharedCare.value.own)} pour un enfant vivant tour à tour chez chaque parent)${NB}: ${ownParts.join(' + ')} = ${chf(ownTotal)}.`,
            `${chf(A.ownCare.value)} pro Kind unter 14 Jahren, das bei dir lebt (${chf(A.sharedCare.value.own)} für ein Kind, das abwechselnd bei beiden Elternteilen lebt): ${ownParts.join(' + ')} = ${chf(ownTotal)}.`,
            `${chf(A.ownCare.value)} per ogni figlio sotto i 14 anni che vive con te (${chf(A.sharedCare.value.own)} per un figlio che vive alternativamente con ciascun genitore): ${ownParts.join(' + ')} = ${chf(ownTotal)}.`,
          ),
        ),
      );
    }
    if (thirdTotal > 0) {
      if (capReached) notes.add(notes.unverified, NOTE.childcareCap);
      const cap = A.childcareMax.value - A.ownCare.value;
      items.push(
        item(
          '360',
          'household',
          trThird,
          -thirdTotal,
          t(
            `Per child under 14, the childcare paid, at most ${chf(cap)} on top of own care (${chf(A.sharedCare.value.max - A.sharedCare.value.own)} for a child living with each parent in turn): ${thirdParts.join(' + ')} = ${chf(thirdTotal)}.`,
            `Par enfant de moins de 14 ans, les frais de garde payés, au plus ${chf(cap)} en plus de la garde par les parents (${chf(A.sharedCare.value.max - A.sharedCare.value.own)} pour un enfant vivant tour à tour chez chaque parent)${NB}: ${thirdParts.join(' + ')} = ${chf(thirdTotal)}.`,
            `Pro Kind unter 14 Jahren die bezahlte Kinderbetreuung, höchstens ${chf(cap)} zusätzlich zur Eigenbetreuung (${chf(A.sharedCare.value.max - A.sharedCare.value.own)} für ein Kind, das abwechselnd bei beiden Elternteilen lebt): ${thirdParts.join(' + ')} = ${chf(thirdTotal)}.`,
            `Per ogni figlio sotto i 14 anni, le spese di custodia pagate, al massimo ${chf(cap)} oltre alla custodia propria (${chf(A.sharedCare.value.max - A.sharedCare.value.own)} per un figlio che vive alternativamente con ciascun genitore): ${thirdParts.join(' + ')} = ${chf(thirdTotal)}.`,
          ),
        ),
      );
    }
  }

  // Wealth (page 4) and the tax-free amounts (472 to 474).
  const wealthItems: Item[] = [];
  if (movableValue > 0) {
    wealthItems.push(
      item(
        '400',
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
  const asset = (code: WealthCode, amounts: readonly (Amount | undefined)[], sign: 1 | -1) => {
    if (!amounts.some(Boolean)) return;
    const tr = new Trace();
    const value = total(tr, amounts);
    if (value > 0) wealthItems.push(item(code, 'household', tr, sign * value, given(value)));
  };
  asset('404', [hh.cash], 1);
  asset('410', [hh.lifeInsuranceValue], 1);
  asset('412', [hh.vehicles], 1);
  asset('416', [hh.otherAssets], 1);
  if (home?.value) {
    const tr = new Trace().from(home.value).src(...home.value.sources);
    wealthItems.push(item('420', 'household', tr, home.value.amount, home.value.how));
  }
  for (const f of figures) {
    const part = f.business?.assets;
    if (!part) continue;
    const code = LU_BUSINESS_WEALTH.assets[f.id];
    wealthItems.push(item(code, f.id, part.trace, part.amount, part.how));
  }
  // The debts (462): the private ones and those of the businesses, one amount.
  asset('462', [hh.debts], -1);
  const businessDebts = addParts(figures.map((f) => f.business?.debts));
  if (businessDebts) {
    const { trace, amount, how } = businessDebts;
    const all = [...wealthItems, item(LU_BUSINESS_WEALTH.debts, 'household', trace, amount, how)];
    wealthItems.splice(0, wealthItems.length, ...joinItems(all));
  }
  {
    const tr = new Trace();
    const wf = tr.p(A.wealthFree);
    wealthItems.push(
      couple
        ? item(
            '472',
            'household',
            tr,
            -wf.married,
            t(
              `Spouses: ${chf(wf.married)}.`,
              `Époux${NB}: ${chf(wf.married)}.`,
              `Ehepaar: ${chf(wf.married)}.`,
              `Coniugi: ${chf(wf.married)}.`,
            ),
          )
        : item(
            '473',
            'household',
            tr,
            -wf.other,
            t(`${chf(wf.other)}.`, `${chf(wf.other)}.`, `${chf(wf.other)}.`, `${chf(wf.other)}.`),
          ),
    );
    if (counted.length) {
      const trc = new Trace().src(...childSources);
      trc.p(A.wealthFree);
      const ded = Math.round(wf.perChild * childWeight);
      wealthItems.push(
        item(
          '474',
          'household',
          trc,
          -ded,
          t(
            `${chf(wf.perChild)} per child with the child deduction, half for a child whose deduction the parents share: ${String(childWeight)} x ${chf(wf.perChild)} = ${chf(ded)}.`,
            `${chf(wf.perChild)} par enfant donnant droit à la déduction pour enfant, la moitié pour un enfant dont les parents la partagent${NB}: ${String(childWeight).replace('.', ',')} x ${chf(wf.perChild)} = ${chf(ded)}.`,
            `${chf(wf.perChild)} pro Kind mit Kinderabzug, die Hälfte für ein Kind, dessen Abzug sich die Eltern teilen: ${String(childWeight)} x ${chf(wf.perChild)} = ${chf(ded)}.`,
            `${chf(wf.perChild)} per ogni figlio con la deduzione per figli, la metà per un figlio la cui deduzione è divisa tra i genitori: ${String(childWeight)} x ${chf(wf.perChild)} = ${chf(ded)}.`,
          ),
        ),
      );
    }
  }

  // The church tax: each member's confession (§ 240 Abs. 2): the taxpayers and the children counted
  // on the return.
  let church: Confession[] | undefined;
  if (input.church) {
    const c = input.church;
    church = [c.p1 ?? 'none', ...(couple ? [c.p2 ?? 'none'] : [])];
    for (const ch of counted) {
      const confession = c.children?.[ch.index];
      if (confession === undefined) {
        notes.add(notes.unsupported, NOTE.childConfession);
        break;
      }
      church.push(confession);
    }
    const churches = new Set(church.filter((m) => m !== 'none'));
    if (churches.size && (churches.size > 1 || church.includes('none'))) {
      notes.add(notes.unverified, NOTE.churchShares);
    }
  }
  if (
    couple &&
    figures.filter((f) => f.training > 0).length === 2 &&
    trainingTotal > A.trainingMax.value
  ) {
    notes.add(notes.unverified, NOTE.trainingCouple);
  }

  // The losses of earlier years by tax: the return has one line for both (290).
  const lossesOf = (tax: 'icc' | 'ifd') =>
    addParts(figures.map((f) => f.business?.parts(tax).losses));
  const losses = { icc: lossesOf('icc'), ifd: lossesOf('ifd') };
  if ((losses.icc?.amount ?? 0) !== (losses.ifd?.amount ?? 0)) {
    notes.add(notes.assumptions, NOTE.lossesDiffer);
  }

  const allLines: Line[] = [...items, ...wealthItems];
  const base = {
    canton: 'LU' as const,
    taxYear: y,
    commune: communeRef(commune),
    estimates: allLines.some((l) => l.estimates?.includes('input-estimate'))
      ? [{ id: 'input-estimate', what: ESTIMATE_TEXT['input-estimate'] }]
      : [],
    needsOk: allLines.filter((l) => l.needsOk).length,
    complete: !allLines.some((l) => l.incomplete),
    incomplete: allLines.filter((l) => l.incomplete).map((l) => l.label),
    assumptions: notes.assumptions,
    notCounted: notes.notCounted,
  };
  const unsupported = (): LuTaxResult => ({
    ...base,
    unsupported: notes.unsupported,
    icc: null,
    ifd: null,
    total: null,
    unverifiedRules: [],
    limits: notes.limits,
  });
  if (notes.unsupported.length) return unsupported();

  // In the form's order, person 1 before person 2 (the sort is stable).
  const order: readonly string[] = FORM_ORDER;
  const byForm = (x: Item, z: Item) => order.indexOf(x.code) - order.indexOf(z.code);
  items.sort(byForm);
  wealthItems.sort(byForm);
  const partA = input.home && formularL(input.home, input.taxYear, input.commune);
  try {
    const assessed = assess({
      taxYear: y,
      commune: input.commune,
      tariff,
      tariffSources,
      ...(church ? { church } : {}),
      ...(run ? { run } : {}),
      incomeItems: items,
      wealthItems,
    });
    const icc = partA ? { ...assessed, formularL: partA } : assessed;
    const unverified = [NOTE.rounding, ...notes.unverified];
    if (icc.taxes.incomeCap || icc.taxes.wealthCap) unverified.push(NOTE.capShare);
    if (run && icc.taxes.wealthCap) unverified.push(PART_YEAR_MAXIMUM_DAYS);
    const federal = federalReturn({
      input,
      ...(run ? { run } : {}),
      couple,
      icc,
      losses,
      ...federalChildren(input, children, couple),
      persons: people.map((p) => {
        const id = p.id;
        const mine = (codes: readonly (readonly [string, string])[]) => {
          const set = new Set(codes.map((c) => c[id === 'p1' ? 0 : 1]));
          return icc.items.filter((i) => i.person === id && set.has(i.code));
        };
        const C = PERSON_CODES;
        return {
          input: p,
          business: figures.find((f) => f.id === id)?.business,
          earnings: mine([C.salary, C.side, C.replacement]),
          costs: mine([
            C.commute,
            C.meals,
            C.mealsReduced,
            C.otherCosts,
            C.sideCosts,
            C.pillar3a,
            C.buyIn,
          ]),
        };
      }),
    });
    for (const x of federal.notes.notCounted) notes.add(notes.notCounted, x);
    const ifd = federal.ifd;
    return {
      ...base,
      unsupported: [...federal.notes.unsupported],
      icc,
      ifd,
      total: ifd ? icc.taxes.total.amount + ifd.tax.amount : null,
      unverifiedRules: [...unverified, ...federal.notes.unverified],
      limits: [...notes.limits, ...federal.notes.limits],
    };
  } catch (e) {
    if (!(e instanceof LuUnsupported)) throw e;
    notes.add(notes.unsupported, e.note);
    return unsupported();
  }
}

/** ESTV circular 30 on the taxation of spouses and the family: separated parents, the scales. */
const CIRCULAR30 = 'ch-na-circulaire-30-epoux-famille';

/**
 * The children as the federal tax counts them (circular 30): in full, half in shared custody without
 * child support, not for the parent who pays it; and where that attribution comes from.
 */
function federalChildren(
  input: LuEngineInput,
  children: readonly ChildInput[],
  couple: boolean,
): { children: FederalChild[]; childSources: string[] } {
  const sharedAlone = !couple && children.some((ch) => ch.custody === 'shared');
  const support = sharedAlone ? input.childSupport : undefined;
  const childSources =
    support === 'receives'
      ? [`${CIRCULAR30} p. 24 and 33 (ch. 13.4.2, 14.5)`]
      : support === 'pays'
        ? [`${CIRCULAR30} p. 24, 32 and 33 (ch. 13.4.2, 14.5)`]
        : support === 'none' && input.ifdParentalScale !== undefined
          ? [`${CIRCULAR30} p. 19, 24 and 32 (ch. 10.2, 13.4.2, 14.4)`]
          : [];
  const out: FederalChild[] = [];
  for (const ch of children) {
    const child = {
      livesWithYou: ch.livesWithYou ?? true,
      ...(ch.under14 !== undefined ? { under14: ch.under14 } : {}),
      ...(ch.childcare ? { childcare: ch.childcare } : {}),
    };
    if (couple || ch.custody === 'full' || input.childSupport === 'receives') {
      out.push({ weight: 1, ...child });
    } else if (input.childSupport === 'none') {
      out.push({ weight: 0.5, ...child });
    }
  }
  return { children: out, childSources };
}

/**
 * Childcare paid for the household as a whole (the invoices of a crèche, say): the limit is per
 * child under 14 living with you, on top of the deduction for own care (StG § 42 Abs. 1 lit. b; StV
 * § 14b for a child living with each parent in turn). It is that child's when one child can have
 * it; with several, any split gives the same when the whole amount is within the smallest of their
 * limits; otherwise how it splits decides the deduction, and the tax is not computed without it
 * (fail closed).
 */
function withHouseholdChildcare(
  input: LuEngineInput,
  P: LuYearParams,
  couple: boolean,
  notes: Notes,
): readonly ChildInput[] {
  const children = input.children ?? [];
  const care = input.household?.childcare;
  if (!care) return children;
  if (children.some((ch) => ch.childcare)) {
    throw new LuInputError('Childcare: give it per child or for the household, not both.');
  }
  const A = P.amounts;
  const capOf = (ch: ChildInput): number | undefined => {
    if (couple || ch.custody === 'full' || input.childSupport === 'receives') {
      return A.childcareMax.value - A.ownCare.value;
    }
    if (input.childSupport === 'none') return A.sharedCare.value.max - A.sharedCare.value.own;
    return undefined;
  };
  const eligible = children
    .map((ch, i) => ({ ch, i, cap: capOf(ch) }))
    .filter(
      (x): x is { ch: ChildInput; i: number; cap: number } =>
        x.cap !== undefined && (x.ch.livesWithYou ?? true) && x.ch.under14 !== false,
    );
  const paid = total(new Trace(), [care]);
  const smallest = Math.min(...eligible.map((x) => x.cap));
  if (eligible.length === 1 || (eligible.length > 1 && paid <= smallest)) {
    const at = eligible[0]!.i;
    return children.map((ch, i) => (i === at ? { ...ch, childcare: care } : ch));
  }
  if (eligible.length > 1) notes.add(notes.unsupported, NOTE.childcareSplit);
  else if (paid > 0) notes.add(notes.notCounted, NOTE.childcareNotCounted);
  return children;
}

/** Every computed line of a result, for checks and for the explanation tree. */
export function allLines(r: Pick<LuTaxResult, 'icc'> & { ifd?: LuTaxResult['ifd'] }): Line[] {
  const f = r.ifd;
  const federal: Line[] = f
    ? [
        ...f.items,
        f.grossIncome,
        f.subtotal,
        f.incomeAfterDeductions,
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
    x.incomeAfterDeductions,
    x.additionalDeductions,
    x.netIncome,
    x.socialDeductions,
    x.taxableIncome,
    ...x.wealth.items,
    x.wealth.grossWealth,
    x.wealth.netWealth,
    x.wealth.taxableWealth,
    x.taxes.incomePerUnit,
    x.taxes.wealthPerUnit,
    x.taxes.perUnit,
    x.taxes.cantonal,
    x.taxes.communal,
    ...(x.taxes.church ? [x.taxes.church] : []),
    ...(x.taxes.incomeCap ? [x.taxes.incomeCap] : []),
    ...(x.taxes.wealthCap ? [x.taxes.wealthCap] : []),
    x.taxes.personal,
    x.taxes.total,
    ...federal,
  ];
}
